import Stripe from "stripe";
import mongoose from "mongoose";
import { OrderModel } from "../models/orderModel.js";
import { CartModel } from "../models/cartModel.js";
import ProductModel from "../models/productModel.js";
import asyncHandler from "../utils/asyncHandler.js";
import { CreateAppError } from "../middleware/errorHandler.js";
import { sendEmail } from "../utils/sendEmail.js";
import { buildOrderConfirmationHtml, buildOrderCancelledHtml } from "../utils/buildOrderEmailHtml.js";
import { UserModel } from "../models/userModel.js";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

// Execute DB writes in a transaction; rollback on error
const runInTransaction = async (work) => {
  const session = await mongoose.startSession();
  try {
    session.startTransaction();
    const result = await work(session);
    await session.commitTransaction();
    return result;
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }
    throw error;
  } finally {
    await session.endSession();
  }
};

// Send email after commit; never fail the request
const notifyCustomerEmail = async ({ user, subject, text, html }) => {
  if (!user?.email) return;

  try {
    await sendEmail({ to: user.email, subject, text, html });
  } catch (error) {
    console.error("Order email failed:", error.message);
  }
};

// Match CartModel coupon discount logic
const calculateOrderDiscount = (coupon, subtotal) => {
  if (!coupon?.discountType) return 0;

  const value = Number(coupon.discountValue) || 0;
  if (coupon.discountType === "percentage") {
    const percent = Math.min(Math.max(value, 0), 100);
    return Math.round(((subtotal * percent) / 100) * 100) / 100;
  }
  if (coupon.discountType === "fixed") {
    return Math.round(Math.min(Math.max(value, 0), subtotal) * 100) / 100;
  }
  return 0;
};

// POST /orders
export const createOrder = asyncHandler(async (req, res, next) => {
  const { shippingAddress, paymentMethod, customerNote } = req.body;

  // 1. حالة الدفع عبر Stripe
  if (paymentMethod === "stripe") {
    const cart = await CartModel.findOne({ user: req.user._id });
    if (!cart || cart.items.length === 0) {
      return next(new CreateAppError("Your cart is empty", 400));
    }

    const lineItems = [];
    let rawSubtotal = 0;

    for (const item of cart.items) {
      const product = await ProductModel.findById(item.product);
      if (!product || product.isActive === false) {
        return next(new CreateAppError(`Product "${item.name}" is no longer available`, 400));
      }
      if (product.stock < item.quantity) {
        return next(new CreateAppError(`Insufficient stock for "${product.name}". Available: ${product.stock}`, 400));
      }

      const currentPrice = product.discountPrice > 0 ? product.discountPrice : product.price;
      rawSubtotal += currentPrice * item.quantity;

      lineItems.push({
        price_data: {
          currency: "egp",
          product_data: {
            name: product.name,
            ...(product.images?.[0]?.url && { images: [product.images[0].url] }),
          },
          unit_amount: Math.round(currentPrice * 100),
        },
        quantity: item.quantity,
      });
    }

    const subtotal = Math.round(rawSubtotal * 100) / 100;
    const tax = Math.round(subtotal * 0.14 * 100) / 100;
    if (tax > 0) {
      lineItems.push({
        price_data: { currency: "egp", product_data: { name: "VAT (14%)" }, unit_amount: Math.round(tax * 100) },
        quantity: 1,
      });
    }

    const shippingFee = subtotal >= 1000 ? 0 : 50;
    const discountAmount = calculateOrderDiscount(cart.coupon, subtotal);
    const discounts = [];

    if (discountAmount > 0) {
      const stripeCoupon = await stripe.coupons.create({
        amount_off: Math.round(discountAmount * 100),
        currency: "egp",
        duration: "once",
        name: cart.coupon?.code || "Discount",
      });
      discounts.push({ coupon: stripeCoupon.id });
    }

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: req.user.email,
      line_items: lineItems,
      shipping_options: [{
        shipping_rate_data: {
          type: "fixed_amount",
          fixed_amount: { amount: shippingFee * 100, currency: "egp" },
          display_name: shippingFee === 0 ? "Free Shipping" : "Standard Shipping",
        },
      }],
      ...(discounts.length > 0 && { discounts }),
      metadata: {
        userId: req.user._id.toString(),
        cartId: cart._id.toString(),
        shippingAddress: JSON.stringify(shippingAddress),
        ...(customerNote && { customerNote }),
      },
      success_url: `${process.env.FRONTEND_URL}/orders?status=success`,
      cancel_url: `${process.env.FRONTEND_URL}/cart?status=cancel`,
    });

    return res.status(200).json({
      success: true,
      paymentMethod: "stripe",
      checkoutUrl: session.url,
    });
  }

  // 2. حالة الدفع عند الاستلام (Cash)
  const order = await runInTransaction(async (session) => {
    const cart = await CartModel.findOne({ user: req.user._id }).session(session);
    if (!cart || cart.items.length === 0) {
      throw new CreateAppError("Your cart is empty", 400);
    }

    const orderItems = [];
    let rawSubtotal = 0;

    for (const cartItem of cart.items) {
      const product = await ProductModel.findOneAndUpdate(
        { _id: cartItem.product, isActive: true, stock: { $gte: cartItem.quantity } },
        { $inc: { stock: -cartItem.quantity } },
        { session, returnDocument: "after" }
      );

      if (!product) {
        const existing = await ProductModel.findById(cartItem.product).session(session);
        if (!existing || existing.isActive === false) {
          throw new CreateAppError(`Product "${cartItem.name}" is no longer available`, 400);
        }
        throw new CreateAppError(`Insufficient stock for "${existing.name}". Available: ${existing.stock}`, 400);
      }

      const currentPrice = product.discountPrice > 0 ? product.discountPrice : product.price;
      orderItems.push({
        product: product._id,
        name: product.name,
        image: product.images?.[0]?.url || "",
        price: currentPrice,
        quantity: cartItem.quantity,
      });
      rawSubtotal += currentPrice * cartItem.quantity;
    }

    const subtotal = Math.round(rawSubtotal * 100) / 100;
    const discount = calculateOrderDiscount(cart.coupon, subtotal);

    const [createdOrder] = await OrderModel.create(
      [{ user: req.user._id, items: orderItems, shippingAddress, paymentMethod, discount, ...(customerNote ? { customerNote } : {}) }],
      { session }
    );

    await CartModel.updateOne({ _id: cart._id }, { $set: { items: [] }, $unset: { coupon: 1 } }, { session });

    return createdOrder;
  });

  await notifyCustomerEmail({
    user: req.user,
    subject: `Lamsa - تأكيد طلبك #${order._id}`,
    text: `تم استلام طلبك رقم ${order._id} بنجاح. الإجمالي النهائي: ${order.totalPrice} EGP`,
    html: buildOrderConfirmationHtml({ order, customerName: req.user.username }),
  });

  res.status(201).json({
    success: true,
    message: "Order placed successfully",
    order,
  });
});

// POST /orders/webhook
export const stripeWebhook = asyncHandler(async (req, res) => {
  const sig = req.headers["stripe-signature"];
  let event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object;
    const { userId, cartId, shippingAddress, customerNote } = session.metadata;

    const existingOrder = await OrderModel.findOne({ stripeSessionId: session.id });
    if (existingOrder) {
      return res.status(200).json({ received: true });
    }

    const createdOrder = await runInTransaction(async (dbSession) => {
      const cart = await CartModel.findById(cartId).session(dbSession);
      if (!cart || cart.items.length === 0) return null;

      const orderItems = [];
      let rawSubtotal = 0;

      for (const cartItem of cart.items) {
        const product = await ProductModel.findOneAndUpdate(
          { _id: cartItem.product, isActive: true, stock: { $gte: cartItem.quantity } },
          { $inc: { stock: -cartItem.quantity } },
          { session: dbSession, returnDocument: "after" }
        );

        if (!product) {
          throw new CreateAppError(`Insufficient stock for "${cartItem.name}"`, 400);
        }

        const currentPrice = product.discountPrice > 0 ? product.discountPrice : product.price;
        orderItems.push({
          product: product._id,
          name: product.name,
          image: product.images?.[0]?.url || "",
          price: currentPrice,
          quantity: cartItem.quantity,
        });
        rawSubtotal += currentPrice * cartItem.quantity;
      }

      const subtotal = Math.round(rawSubtotal * 100) / 100;
      const discount = calculateOrderDiscount(cart.coupon, subtotal);

      const [order] = await OrderModel.create(
        [{
          user: userId,
          items: orderItems,
          shippingAddress: JSON.parse(shippingAddress),
          paymentMethod: "stripe",
          paymentStatus: "paid",
          transactionId: session.payment_intent || null,
          stripeSessionId: session.id,
          discount,
          status: "confirmed",
          ...(customerNote ? { customerNote } : {}),
        }],
        { session: dbSession }
      );

      await CartModel.updateOne({ _id: cart._id }, { $set: { items: [] }, $unset: { coupon: 1 } }, { session: dbSession });

      return order;
    });

    if (createdOrder) {
      const user = await UserModel.findById(userId);
      await notifyCustomerEmail({
        user,
        subject: `Lamsa - تأكيد طلبك #${createdOrder._id}`,
        text: `تم استلام طلبك رقم ${createdOrder._id} بنجاح. الإجمالي النهائي: ${createdOrder.totalPrice} EGP`,
        html: buildOrderConfirmationHtml({ order: createdOrder, customerName: user?.username }),
      });
    }
  }

  res.status(200).json({ received: true });
});

// GET /orders/my
export const getMyOrders = asyncHandler(async (req, res) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  const filter = { user: req.user._id };
  if (req.query.status) {
    filter.status = req.query.status;
  }

  const [orders, total] = await Promise.all([
    OrderModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    OrderModel.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    total,
    currentPage: page,
    totalPages: Math.ceil(total / limit),
    orders,
  });
});

// GET /orders/my/:id
export const getMyOrderById = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    order: req.order,
  });
});

// PATCH /orders/my/:id/cancel
export const cancelMyOrder = asyncHandler(async (req, res) => {
  const CANCELLABLE_STATUSES = ["pending", "confirmed"];

  if (!CANCELLABLE_STATUSES.includes(req.order.status)) {
    throw new CreateAppError(`Cannot cancel order in "${req.order.status}" status`, 400);
  }

  const cancelledOrder = await runInTransaction(async (session) => {
    // Atomic status guard prevents duplicate cancellation
    const updatedOrder = await OrderModel.findOneAndUpdate(
      {
        _id: req.order._id,
        user: req.user._id,
        status: { $in: CANCELLABLE_STATUSES },
      },
      {
        $set: {
          status: "cancelled",
          cancelledAt: new Date(),
        },
      },
      { session, returnDocument: "after" }
    );

    if (!updatedOrder) {
      throw new CreateAppError("Order can no longer be cancelled", 400);
    }

    for (const item of updatedOrder.items) {
      await ProductModel.updateOne(
        { _id: item.product },
        { $inc: { stock: item.quantity } },
        { session }
      );
    }

    return updatedOrder;
  });

  await notifyCustomerEmail({
    user: req.user,
    subject: `Lamsa - تأكيد إلغاء طلبك #${cancelledOrder._id}`,
    text: `تم إلغاء طلبك رقم ${cancelledOrder._id} بنجاح.`,
    html: buildOrderCancelledHtml({
      order: cancelledOrder,
      customerName: req.user.username,
    }),
  });

  res.status(200).json({
    success: true,
    message: "Order cancelled successfully",
    order: cancelledOrder,
  });
});