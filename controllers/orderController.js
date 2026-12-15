import mongoose from "mongoose";
import { OrderModel } from "../models/orderModel.js";
import { CartModel } from "../models/cartModel.js";
import ProductModel from "../models/productModel.js";
import asyncHandler from "../utils/asyncHandler.js";
import { CreateAppError } from "../middleware/errorHandler.js";
import { sendEmail } from "../utils/sendEmail.js";
import { buildOrderConfirmationHtml, buildOrderCancelledHtml} from "../utils/buildOrderEmailHtml.js";

const CANCELLABLE_STATUSES = ["pending", "confirmed"];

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
  if (!CANCELLABLE_STATUSES.includes(req.order.status)) {
    throw new CreateAppError(
      `Cannot cancel order in "${req.order.status}" status`,
      400
    );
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