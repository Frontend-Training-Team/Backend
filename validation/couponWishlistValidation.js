import Joi from "joi";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;
const allowedCoupons = ["SAVE10", "SAVE20", "SAVE50", "SAVE80", "OFF50"];

export const wishlistProductParamsSchema = Joi.object({
  productId: Joi.string().pattern(objectIdRegex).required().messages({
    "string.pattern.base": "Product ID must be a valid MongoDB ObjectId",
    "string.empty": "Product ID is required",
    "any.required": "Product ID is required",
  }),
});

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