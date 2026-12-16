import Joi from "joi";
import mongoose from "mongoose";

const objectId = (value, helpers) => {
  if (!mongoose.Types.ObjectId.isValid(value) || value.length !== 24) {
    return helpers.message("Invalid product ID format");
  }
  return value;
};

const productIdSchema = Joi.string().hex().length(24).custom(objectId);

export const addCartItemBodySchema = Joi.object({
  productId: productIdSchema.required(),
  quantity: Joi.number().integer().min(1).max(100).default(1),
});

export const updateCartItemBodySchema = Joi.object({
  productId: productIdSchema.required(),
  quantity: Joi.number().integer().min(1).max(100).required(),
});

export const cartProductIdParamSchema = Joi.object({
  productId: productIdSchema.required(),
});

const allowedCoupons = ["SAVE10", "SAVE20", "SAVE50", "SAVE80", "OFF50"];

export const applyCouponBodySchema = Joi.object({
  code: Joi.string()
    .trim()
    .uppercase()
    .valid(...allowedCoupons)
    .required()
    .messages({
      "string.empty": "Coupon code is required",
      "any.required": "Coupon code is required",
      "any.only": `Coupon code must be one of: ${allowedCoupons.join(", ")}`,
    }),
});