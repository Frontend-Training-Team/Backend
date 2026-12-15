import { OrderModel } from "../models/orderModel.js";
import asyncHandler from "../utils/asyncHandler.js";
import { CreateAppError } from "./errorHandler.js";

// Ensure order exists and belongs to current user
export const checkOrderOwnership = asyncHandler(async (req, res, next) => {
  const order = await OrderModel.findById(req.params.id);

  if (!order) {
    return next(new CreateAppError("Order not found", 404));
  }

  if (order.user?.toString() !== req.user._id.toString()) {
    return next(
      new CreateAppError("Order not found!", 404)
    );
  }

  req.order = order;
  next();
});