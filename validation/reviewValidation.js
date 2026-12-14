import Joi from "joi";
import mongoose from "mongoose";

const objectIdValidator = (value, helpers) => {
    if (!mongoose.Types.ObjectId.isValid(value)) {
        return helpers.error("any.invalid");
    }
    return value;
};

export const productReviewParamsSchema = Joi.object({
    id: Joi.string().custom(objectIdValidator).required().messages({
        "any.invalid": "Invalid product ID format",
        "any.required": "Product ID is required",
    }),
});

export const deleteReviewParamsSchema = Joi.object({
    id: Joi.string().custom(objectIdValidator).required().messages({
        "any.invalid": "Invalid product ID format",
        "any.required": "Product ID is required",
    }),
    reviewId: Joi.string().custom(objectIdValidator).required().messages({
        "any.invalid": "Invalid review ID format",
        "any.required": "Review ID is required",
    }),
});

export const createReviewBodySchema = Joi.object({
    rating: Joi.number().integer().min(1).max(5).required().messages({
        "number.base": "Rating must be a number",
        "number.integer": "Rating must be an integer",
        "number.min": "Rating must be at least 1",
        "number.max": "Rating cannot exceed 5",
        "any.required": "Rating is required",
    }),
    comment: Joi.string().trim().min(3).max(1000).required().messages({
        "string.base": "Comment must be a string",
        "string.empty": "Comment cannot be empty",
        "string.min": "Comment must be at least 3 characters long",
        "string.max": "Comment cannot exceed 1000 characters",
        "any.required": "Comment is required",
    }),
});

export const getReviewsQuerySchema = Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(50).default(10),
});