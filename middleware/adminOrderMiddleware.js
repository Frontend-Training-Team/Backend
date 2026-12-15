import { OrderModel } from "../models/orderModel.js";
import asyncHandler from "../utils/asyncHandler.js";
import { CreateAppError } from "./errorHandler.js";

// Fetch order with customer contact info or return 404
export const checkAdminOrderExists = asyncHandler(async (req, res, next) => {
  const order = await OrderModel.findById(req.params.id).populate(
    "user",
    "username email phone"
  );

  if (!order) {
    return next(new CreateAppError("Order not found", 404));
  }

  req.order = order;
  next();
});

// Extract pagination values using admin defaults
export const parseAdminOrderPagination = (req, _res, next) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 20;
  const skip = (page - 1) * limit;

  req.pagination = { page, limit, skip };
  next();
};