import { cartModel } from "../models/cartModel.js";
import asyncHandler from "../utils/asyncHandler.js";
import { CreateAppError } from "../middleware/errorHandler.js";

const COUPONS = {
  SAVE10: { discountType: "percentage", discountValue: 10 },
  SAVE20: { discountType: "percentage", discountValue: 20 },
  SAVE50: { discountType: "percentage", discountValue: 50 },
  SAVE80: { discountType: "percentage", discountValue: 80 },
  OFF50: { discountType: "fixed", discountValue: 50 },
};

const getUserId = (req) =>
  req.user?._id || req.user?.id || req.body?.userId || req.params?.userId;

export const applyCoupon = asyncHandler(async (req, res, next) => {
  const userId = getUserId(req);
  if (!userId) {
    return next(new CreateAppError("User identifier is required", 400));
  }

  const rawCode = req.body?.code || req.body?.couponCode;
  if (!rawCode || typeof rawCode !== "string") {
    return next(new CreateAppError("Coupon code is required", 400));
  }

  const code = rawCode.trim().toUpperCase();
  const couponData = COUPONS[code];

  if (!couponData) {
    return next(new CreateAppError("Invalid or unsupported coupon code", 400));
  }

  const cart = await cartModel.findOne({ user: userId });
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

  const cartData = cart.toObject({ virtuals: true });

  res.status(200).json({
    success: true,
    message: "Coupon applied successfully",
    data: {
      cart: cartData,
      summary: {
        subtotal: cartData.subtotal,
        discountAmount: cartData.discountAmount,
        total: cartData.total,
        itemCount: cartData.itemCount,
      },
    },
  });
});

export const removeCoupon = asyncHandler(async (req, res, next) => {
  const userId = getUserId(req);
  if (!userId) {
    return next(new CreateAppError("User identifier is required", 400));
  }

  const cart = await cartModel.findOne({ user: userId });
  if (!cart) {
    return next(new CreateAppError("Cart not found", 404));
  }

  if (!cart.coupon || !cart.coupon.code) {
    return next(new CreateAppError("No coupon applied to this cart", 400));
  }

  cart.coupon = undefined;
  await cart.save();

  const cartData = cart.toObject({ virtuals: true });

  res.status(200).json({
    success: true,
    message: "Coupon removed successfully",
    data: {
      cart: cartData,
      summary: {
        subtotal: cartData.subtotal,
        discountAmount: cartData.discountAmount,
        total: cartData.total,
        itemCount: cartData.itemCount,
      },
    },
  });
});