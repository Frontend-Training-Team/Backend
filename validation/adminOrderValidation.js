import Joi from "joi";

const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "returned",
];

const PAYMENT_STATUSES = ["pending", "paid", "failed", "refunded"];
const ALLOWED_SORT_FIELDS = ["createdAt", "totalPrice", "status", "paymentStatus", "updatedAt"];

// Query validation for GET /orders/admin/carts
export const adminCartsQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
});

// Query validation for GET /orders/admin
export const adminOrdersQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  status: Joi.string()
    .trim()
    .lowercase()
    .valid(...ORDER_STATUSES)
    .optional()
    .messages({
      "any.only": `Status must be one of: ${ORDER_STATUSES.join(", ")}`,
    }),
  paymentStatus: Joi.string()
    .trim()
    .lowercase()
    .valid(...PAYMENT_STATUSES)
    .optional()
    .messages({
      "any.only": `Payment status must be one of: ${PAYMENT_STATUSES.join(", ")}`,
    }),
  from: Joi.date().iso().optional(),
  to: Joi.date()
    .iso()
    .when("from", {
      is: Joi.exist(),
      then: Joi.date().min(Joi.ref("from")).messages({
        "date.min": "End date must be on or after start date",
      }),
    })
    .optional(),
  sortBy: Joi.string()
    .trim()
    .valid(...ALLOWED_SORT_FIELDS)
    .default("createdAt")
    .messages({
      "any.only": `sortBy must be one of: ${ALLOWED_SORT_FIELDS.join(", ")}`,
    }),
  sortDir: Joi.string().trim().lowercase().valid("asc", "desc").default("desc"),
});

// Param validation for /orders/admin/:id routes
export const adminOrderIdParamSchema = Joi.object({
  id: Joi.string().trim().hex().length(24).required().messages({
    "string.hex": "Invalid order ID format",
    "string.length": "Order ID must be 24 characters long",
    "string.empty": "Order ID is required",
    "any.required": "Order ID is required",
  }),
});

// Body validation for PATCH /orders/admin/:id/status
export const updateOrderStatusSchema = Joi.object({
  status: Joi.string()
    .trim()
    .lowercase()
    .valid(...ORDER_STATUSES)
    .required()
    .messages({
      "any.only": `Status must be one of: ${ORDER_STATUSES.join(", ")}`,
      "string.empty": "Order status is required",
      "any.required": "Order status is required",
    }),
  adminNote: Joi.string().trim().max(1000).empty("").optional().messages({
    "string.max": "Admin note cannot exceed 1000 characters",
  }),
});