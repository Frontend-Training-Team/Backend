import Stripe from "stripe";
import mongoose from "mongoose";
import { OrderModel } from "../models/orderModel.js";
import { CartModel } from "../models/cartModel.js";
import ProductModel from "../models/productModel.js";
import asyncHandler from "../utils/asyncHandler.js";
import { CreateAppError } from "../middleware/errorHandler.js";
import { sendEmail } from "../utils/sendEmail.js";
import { buildOrderConfirmationHtml, buildOrderCancelledHtml } from "../utils/buildOrderEmailHtml.js";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

export const createCheckoutSession = asyncHandler(async (req, res, next) => {
  const cart = await CartModel.findOne({ user: req.user._id });
  if (!cart || cart.items.length === 0) {
    return next(new CreateAppError("Cart is empty", 400));
  }

  // 1. تجهيز كل منتج في السلة كعنصر مستقل بصورته واسمه وسعره
  const lineItems = cart.items.map((item) => ({
    price_data: {
      currency: "egp",
      product_data: {
        name: item.name,
        ...(item.image && { images: [item.image] }), // يبعت الصورة لو موجودة
      },
      unit_amount: Math.round(item.price * 100),
    },
    quantity: item.quantity,
  }));

  // 2. إضافة سطر الضريبة (14%) عشان الإجمالي يطابق OrderModel بالظبط
  const subtotal = cart.subtotal;
  const tax = Math.round(subtotal * 0.14 * 100) / 100;
  if (tax > 0) {
    lineItems.push({
      price_data: {
        currency: "egp",
        product_data: {
          name: "VAT (14%)",
        },
        unit_amount: Math.round(tax * 100),
      },
      quantity: 1,
    });
  }

  // 3. تجهيز مصاريف الشحن (مجاني لو >= 1000 وإلا 50 جنيه)
  const shippingFee = subtotal >= 1000 ? 0 : 50;

  // 4. لو فيه كوبون خصم مطبق في السلة، نعمله خصم يظهر في Stripe
  const discounts = [];
  if (cart.discountAmount > 0) {
    const stripeCoupon = await stripe.coupons.create({
      amount_off: Math.round(cart.discountAmount * 100),
      currency: "egp",
      duration: "once",
      name: cart.coupon?.code || "Discount",
    });
    discounts.push({ coupon: stripeCoupon.id });
  }

  // 5. إنشاء الجلسة بكل التفاصيل
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    customer_email: req.user.email,
    line_items: lineItems,
    shipping_options: [
      {
        shipping_rate_data: {
          type: "fixed_amount",
          fixed_amount: {
            amount: shippingFee * 100,
            currency: "egp",
          },
          display_name: shippingFee === 0 ? "Free Shipping" : "Standard Shipping",
        },
      },
    ],
    ...(discounts.length > 0 && { discounts }),
    metadata: {
      userId: req.user._id.toString(),
      cartId: cart._id.toString(),
      shippingAddress: JSON.stringify(req.body.shippingAddress),
    },
    success_url: `${process.env.FRONTEND_URL}/orders?status=success`,
    cancel_url: `${process.env.FRONTEND_URL}/cart?status=cancel`,
  });

  res.status(200).json({
    status: "success",
    checkoutUrl: session.url,
  });
});

export const stripeWebhook = asyncHandler(async (req, res) => {
  const sig = req.headers["stripe-signature"];
  let event;

  try {
    // التحقق إن الرسالة جاية فعلاً من Stripe مش من حد بيزيفها
    event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  // لما الدفع يتم بنجاح
  if (event.type === "checkout.session.completed") {
    const session = event.data.object;
    const { userId, cartId, shippingAddress } = session.metadata;

    // 1. نجيب السلة عشان ناخد المنتجات والخصم
    const cart = await CartModel.findById(cartId);
    if (cart && cart.items.length > 0) {
      // 2. إنشاء الأوردر (OrderModel هيحسب subtotal و tax و shippingFee و totalPrice لوحده)
      await OrderModel.create({
        user: userId,
        items: cart.items,
        shippingAddress: JSON.parse(shippingAddress),
        paymentMethod: "stripe",
        paymentStatus: "paid",
        transactionId: session.payment_intent,
        stripeSessionId: session.id,
        discount: cart.discountAmount || 0,
        status: "confirmed",
      });

      // 3. خصم الكميات من المخزون في ProductModel
      const bulkOps = cart.items.map((item) => ({
        updateOne: {
          filter: { _id: item.product },
          update: { $inc: { stock: -item.quantity } },
        },
      }));
      await ProductModel.bulkWrite(bulkOps);

      // 4. تفريغ السلة وتصفير الكوبون
      cart.items = [];
      cart.coupon = undefined;
      await cart.save();
    }
  }

  res.status(200).json({ received: true });
});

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
export const createOrder = asyncHandler(async (req, res) => {
  const { shippingAddress, paymentMethod, customerNote } = req.body;

  const order = await runInTransaction(async (session) => {
    const cart = await CartModel.findOne({ user: req.user._id }).session(session);
    if (!cart || cart.items.length === 0) {
      throw new CreateAppError("Your cart is empty", 400);
    }

    const orderItems = [];
    let rawSubtotal = 0;

    for (const cartItem of cart.items) {
      // Verify active product & stock, then deduct atomically
      const product = await ProductModel.findOneAndUpdate(
        {
          _id: cartItem.product,
          isActive: true,
          stock: { $gte: cartItem.quantity },
        },
        { $inc: { stock: -cartItem.quantity } },
        { session, returnDocument: "after" }
      );

      if (!product) {
        const existing = await ProductModel.findById(cartItem.product).session(session);
        if (!existing || existing.isActive === false) {
          throw new CreateAppError(
            `Product "${cartItem.name}" is no longer available`,
            400
          );
        }
        throw new CreateAppError(
          `Insufficient stock for "${existing.name}". Available: ${existing.stock}`,
          400
        );
      }

      const currentPrice =
        product.discountPrice > 0 ? product.discountPrice : product.price;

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

    // Mongoose create() requires an array when passing { session }
    const [createdOrder] = await OrderModel.create(
      [
        {
          user: req.user._id,
          items: orderItems,
          shippingAddress,
          paymentMethod,
          discount,
          ...(customerNote ? { customerNote } : {}),
        },
      ],
      { session }
    );

    // Clear cart items and applied coupon
    await CartModel.updateOne(
      { _id: cart._id },
      { $set: { items: [] }, $unset: { coupon: 1 } },
      { session }
    );

    return createdOrder;
  });

  await notifyCustomerEmail({
    user: req.user,
    subject: `Lamsa - تأكيد طلبك #${order._id}`,
    text: `تم استلام طلبك رقم ${order._id} بنجاح. الإجمالي النهائي: ${order.totalPrice} EGP`,
    html: buildOrderConfirmationHtml({
      order,
      customerName: req.user.username,
    }),
  });

  res.status(201).json({
    success: true,
    message: "Order placed successfully",
    order,
  });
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