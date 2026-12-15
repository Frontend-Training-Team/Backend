import mongoose from "mongoose";
import { OrderModel } from "../models/orderModel.js";
import { CartModel } from "../models/cartModel.js";
import ProductModel from "../models/productModel.js";
import { UserModel } from "../models/userModel.js";
import asyncHandler from "../utils/asyncHandler.js";
import { CreateAppError } from "../middleware/errorHandler.js";
import { sendEmail } from "../utils/sendEmail.js";
import { buildOrderStatusEmailHtml } from "../utils/buildOrderStatusEmailHtml.js";

const ACTIVE_REVENUE_MATCH = { status: { $nin: ["cancelled", "returned"] } };

const roundAmount = (num) => Math.round((Number(num) || 0) * 100) / 100;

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

// Send status email after commit; ignore SMTP errors
const notifyStatusUpdateEmail = async (order) => {
  if (!order.user?.email) return;

  try {
    await sendEmail({
      to: order.user.email,
      subject: `Lamsa - تحديث حالة طلبك #${order._id}`,
      text: `تم تحديث حالة طلبك رقم ${order._id} إلى: ${order.status}`,
      html: buildOrderStatusEmailHtml({
        order,
        customerName: order.user.username,
      }),
    });
  } catch (error) {
    console.error("Order status email failed:", error.message);
  }
};

// GET /orders/admin/dashboard
export const getAdminDashboard = asyncHandler(async (_req, res) => {
  const now = new Date();
  const startOfThisMonth = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)
  );
  const startOfLastMonth = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1)
  );
  const sevenDaysAgo = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 6)
  );

  const [
    ordersByStatus,
    revenueStats,
    recentOrders,
    topProductsRaw,
    dailyRevenueRaw,
    totalCustomers,
  ] = await Promise.all([
    OrderModel.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    OrderModel.aggregate([
      { $match: ACTIVE_REVENUE_MATCH },
      {
        $facet: {
          total: [{ $group: { _id: null, amount: { $sum: "$totalPrice" } } }],
          thisMonth: [
            { $match: { createdAt: { $gte: startOfThisMonth } } },
            { $group: { _id: null, amount: { $sum: "$totalPrice" } } },
          ],
          lastMonth: [
            {
              $match: {
                createdAt: { $gte: startOfLastMonth, $lt: startOfThisMonth },
              },
            },
            { $group: { _id: null, amount: { $sum: "$totalPrice" } } },
          ],
        },
      },
    ]),
    OrderModel.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .populate("user", "username email"),
    OrderModel.aggregate([
      { $match: ACTIVE_REVENUE_MATCH },
      { $unwind: "$items" },
      {
        $group: {
          _id: "$items.product",
          name: { $first: "$items.name" },
          image: { $first: "$items.image" },
          totalSold: { $sum: "$items.quantity" },
          revenue: { $sum: { $multiply: ["$items.price", "$items.quantity"] } },
        },
      },
      { $sort: { totalSold: -1, revenue: -1 } },
      { $limit: 5 },
    ]),
    OrderModel.aggregate([
      {
        $match: {
          ...ACTIVE_REVENUE_MATCH,
          createdAt: { $gte: sevenDaysAgo },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          revenue: { $sum: "$totalPrice" },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    UserModel.countDocuments({ role: "customer" }),
  ]);

  const statusCounts = {
    total: 0,
    pending: 0,
    confirmed: 0,
    processing: 0,
    shipped: 0,
    delivered: 0,
    cancelled: 0,
    returned: 0,
  };

  for (const item of ordersByStatus) {
    if (item._id in statusCounts) {
      statusCounts[item._id] = item.count;
    }
    statusCounts.total += item.count;
  }

  const revFacet = revenueStats[0] || {};
  const totalRevenue = roundAmount(revFacet.total?.[0]?.amount);
  const thisMonthRevenue = roundAmount(revFacet.thisMonth?.[0]?.amount);
  const lastMonthRevenue = roundAmount(revFacet.lastMonth?.[0]?.amount);
  const growthPercent =
    lastMonthRevenue === 0
      ? null
      : roundAmount(((thisMonthRevenue - lastMonthRevenue) / lastMonthRevenue) * 100);

  const topProducts = topProductsRaw.map((item) => ({
    ...item,
    revenue: roundAmount(item.revenue),
  }));

  const dailyRevenue = dailyRevenueRaw.map((day) => ({
    ...day,
    revenue: roundAmount(day.revenue),
  }));

  res.status(200).json({
    success: true,
    dashboard: {
      orders: statusCounts,
      revenue: {
        total: totalRevenue,
        thisMonth: thisMonthRevenue,
        lastMonth: lastMonthRevenue,
        growthPercent,
      },
      recentOrders,
      topProducts,
      ordersByStatus,
      dailyRevenue,
      totalCustomers,
    },
  });
});

// GET /orders/admin/carts
export const getAdminActiveCarts = asyncHandler(async (req, res) => {
  const { page, limit, skip } = req.pagination;
  const filter = { "items.0": { $exists: true } };

  const [carts, total] = await Promise.all([
    CartModel.find(filter)
      .populate("user", "username email")
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit),
    CartModel.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    total,
    currentPage: page,
    totalPages: Math.ceil(total / limit),
    carts,
  });
});

// GET /orders/admin
export const getAdminOrders = asyncHandler(async (req, res) => {
  const { page, limit, skip } = req.pagination;
  const { status, paymentStatus, from, to, sortBy = "createdAt", sortDir = "desc" } = req.query;

  const filter = {};
  if (status) filter.status = status;
  if (paymentStatus) filter.paymentStatus = paymentStatus;

  if (from || to) {
    filter.createdAt = {};
    if (from) filter.createdAt.$gte = new Date(from);
    if (to) {
      // Include full end day up to 23:59:59.999 UTC
      const endDate = new Date(to);
      endDate.setUTCHours(23, 59, 59, 999);
      filter.createdAt.$lte = endDate;
    }
  }

  const sortOrder = sortDir === "asc" ? 1 : -1;

  const [orders, total] = await Promise.all([
    OrderModel.find(filter)
      .populate("user", "username email")
      .sort({ [sortBy]: sortOrder, _id: -1 })
      .skip(skip)
      .limit(limit),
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

// GET /orders/admin/:id
export const getAdminOrderById = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    order: req.order,
  });
});

// PATCH /orders/admin/:id/status
export const updateAdminOrderStatus = asyncHandler(async (req, res) => {
  const { status, adminNote } = req.body;
  const order = req.order;

  if (order.status === "cancelled") {
    throw new CreateAppError("Cancelled order cannot be updated", 400);
  }

  if (order.status === status) {
    throw new CreateAppError(`Order is already in "${status}" status`, 400);
  }

  const updateFields = { status };
  if (adminNote !== undefined) {
    updateFields.adminNote = adminNote;
  }
  if (status === "delivered" && !order.deliveredAt) {
    updateFields.deliveredAt = new Date();
  }
  if (status === "cancelled" && !order.cancelledAt) {
    updateFields.cancelledAt = new Date();
  }

  const updatedOrder = await runInTransaction(async (session) => {
    // Atomic guard prevents duplicate cancellation and double stock restoration
    const savedOrder = await OrderModel.findOneAndUpdate(
      { _id: order._id, status: { $ne: "cancelled" } },
      { $set: updateFields },
      { session, returnDocument: "after" }
    ).populate("user", "username email phone");

    if (!savedOrder) {
      throw new CreateAppError("Cancelled order cannot be updated", 400);
    }

    if (status === "cancelled") {
      for (const item of savedOrder.items) {
        await ProductModel.updateOne(
          { _id: item.product },
          { $inc: { stock: item.quantity } },
          { session }
        );
      }
    }

    return savedOrder;
  });

  await notifyStatusUpdateEmail(updatedOrder);

  res.status(200).json({
    success: true,
    message: "Order status updated successfully",
    order: updatedOrder,
  });
});