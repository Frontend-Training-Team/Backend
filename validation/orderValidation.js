import Joi from "joi";

const PAYMENT_METHODS = ["cash", "stripe", "paypal", "paymob"];

const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "returned",
];

const shippingAddressSchema = Joi.object({
  fullName: Joi.string().trim().min(2).max(100).required(),
  phone: Joi.string()
    .trim()
    .pattern(/^[+]?[0-9\s()-]{7,20}$/)
    .required()
    .messages({
      "string.pattern.base": "Please provide a valid phone number",
      "string.empty": "Phone number is required",
      "any.required": "Phone number is required",
    }),
  country: Joi.string().trim().min(2).max(60).required(),
  city: Joi.string().trim().min(2).max(60).required(),
  address: Joi.string().trim().min(5).max(300).required(),
  postalCode: Joi.string().trim().min(2).max(20).required(),
});

export const createOrderSchema = Joi.object({
  shippingAddress: shippingAddressSchema.required(),
  paymentMethod: Joi.string()
    .trim()
    .lowercase()
    .valid(...PAYMENT_METHODS)
    .default("cash")
    .messages({
      "any.only": `Payment method must be one of: ${PAYMENT_METHODS.join(", ")}`,
    }),
  customerNote: Joi.string().trim().max(1000).empty("").optional().messages({
    "string.max": "Customer note cannot exceed 1000 characters",
  }),
});

export const getMyOrdersQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(50).default(10),
  status: Joi.string()
    .trim()
    .lowercase()
    .valid(...ORDER_STATUSES)
    .optional()
    .messages({
      "any.only": `Status must be one of: ${ORDER_STATUSES.join(", ")}`,
    }),
});

export const orderIdParamSchema = Joi.object({
  id: Joi.string().trim().hex().length(24).required().messages({
    "string.hex": "Invalid order ID format",
    "string.length": "Order ID must be 24 characters long",
    "string.empty": "Order ID is required",
    "any.required": "Order ID is required",
  }),
});