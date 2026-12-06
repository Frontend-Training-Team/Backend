import { CartModel } from "../models/cartModel.js";
import asyncHandler from "../utils/asyncHandler.js";
import { CreateAppError } from "../middleware/errorHandler.js";

const COUPONS = {
  SAVE10: { discountType: "percentage", discountValue: 10 },
  SAVE20: { discountType: "percentage", discountValue: 20 },
  SAVE50: { discountType: "percentage", discountValue: 50 },
  SAVE80: { discountType: "percentage", discountValue: 80 },
  OFF50: { discountType: "fixed", discountValue: 50 },
};

export const applyCoupon = asyncHandler(async (req, res, next) => {
  const userId = req.user?._id;
  if (!userId) {
    return next(new CreateAppError("User identifier is required", 401));
  }

  const code = req.body.code.trim().toUpperCase();
  const couponData = COUPONS[code];

  const cart = await CartModel.findOne({ user: userId }).populate(
    "items.product"
  );
  if (!cart) {
    return next(new CreateAppError("Cart not found", 404));
  }

  if (!cart.items || cart.items.length === 0) {
    return next(new CreateAppError("Cannot apply a coupon to an empty cart", 400));
  }

  cart.coupon = {
    code,
    discountType: couponData.discountType,
    discountValue: couponData.discountValue,
  };

  await cart.save();
  await cart.populate("items.product");

  const cartData = cart.toObject({ virtuals: true });
  const subtotal = Number(cartData.subtotal ?? 0);
  const discountAmount = Number(cartData.discountAmount ?? 0);
  const total = Number(cartData.total ?? Math.max(subtotal - discountAmount, 0));

  const message =
    couponData.discountType === "percentage"
      ? `Coupon applied - you save ${couponData.discountValue}%`
      : `Coupon applied - you save ${couponData.discountValue}`;

  return res.status(200).json({
    success: true,
    message,
    subtotal,
    discountAmount,
    total,
    coupon: code,
  });
});

export const removeCoupon = asyncHandler(async (req, res, next) => {
  const userId = req.user?._id;
  if (!userId) {
    return next(new CreateAppError("User identifier is required", 401));
  }

  const existingCart = await CartModel.findOne({ user: userId });
  if (!existingCart) {
    return next(new CreateAppError("Cart not found", 404));
  }

  if (!existingCart.coupon || !existingCart.coupon.code) {
    return next(new CreateAppError("No coupon applied to this cart", 400));
  }

  const updatedCart = await CartModel.findOneAndUpdate(
    { user: userId },
    { $unset: { coupon: "" } },
    { new: true, runValidators: true }
  ).populate("items.product");

  const cartData = updatedCart.toObject({ virtuals: true });
  const subtotal = Number(cartData.subtotal ?? 0);
  const discountAmount = Number(cartData.discountAmount ?? 0);
  const total = Number(cartData.total ?? subtotal);

  return res.status(200).json({
    success: true,
    message: "Coupon removed successfully",
    subtotal,
    discountAmount,
    total,
    coupon: null,
  });
});