import Joi from "joi";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const wishlistProductSchema = Joi.object({
  productId: Joi.string().pattern(objectIdRegex).required().messages({
    "string.pattern.base": "Product ID must be a valid MongoDB ObjectId",
    "string.empty": "Product ID is required",
    "any.required": "Product ID is required",
  }),
});