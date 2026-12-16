import ProductModel from "../models/productModel.js";
import asyncHandler from "../utils/asyncHandler.js";
import { CreateAppError } from "./errorHandler.js";

// Check if product exists and attach it to req.product
export const checkProductExists = asyncHandler(async (req, res, next) => {
    const product = await ProductModel.findById(req.params.id);

    if (!product || !product.isActive) {
        return next(new CreateAppError("Product not found", 404));
    }

    req.product = product;
    next();
});

// Prevent a user from submitting multiple reviews for the same product
export const preventDuplicateReview = (req, res, next) => {
    const alreadyReviewed = req.product.reviews.some(
        (review) => review.user.toString() === req.user._id.toString()
    );

    if (alreadyReviewed) {
        return next(
            new CreateAppError("You have already reviewed this product", 400)
        );
    }

    next();
};

// Check if review exists and verify ownership or admin role before deletion
export const checkReviewDeletePermission = (req, res, next) => {
    const review = req.product.reviews.id(req.params.reviewId);

    if (!review) {
        return next(new CreateAppError("Review not found", 404));
    }

    const isOwner = review.user.toString() === req.user._id.toString();
    const isAdmin = req.user.role === "admin";

    if (!isOwner && !isAdmin) {
        return next(
            new CreateAppError(
                "Access denied. You can only delete your own review.",
                403
            )
        );
    }

    req.targetReview = review;
    next();
};