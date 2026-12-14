import ProductModel from "../models/productModel.js";
import asyncHandler from "../utils/asyncHandler.js";
import { CreateAppError } from "../middleware/errorHandler.js";

export const getProductReviews = asyncHandler(async (req, res, next) => {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const skip = (page - 1) * limit;

    const product = await ProductModel.findById(req.params.id)
        .select("reviews averageRating numReviews isActive")
        .populate("reviews.user", "username avatar");

    if (!product || !product.isActive) {
        return next(new CreateAppError("Product not found", 404));
    }

    const sortedReviews = [...product.reviews].sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );

    const totalReviews = sortedReviews.length;
    const totalPages = Math.ceil(totalReviews / limit);
    const paginatedReviews = sortedReviews.slice(skip, skip + limit);

    res.status(200).json({
        success: true,
        averageRating: product.averageRating || 0,
        numReviews: totalReviews,
        pagination: {
            currentPage: page,
            totalPages,
            limit,
            totalItems: totalReviews,
        },
        reviews: paginatedReviews,
    });
});

export const createProductReview = asyncHandler(async (req, res, next) => {
    const { rating, comment } = req.body;
    const product = req.product;

    product.reviews.push({
        user: req.user._id,
        rating,
        comment,
    });

    product.calcAverageRating();
    await product.save();

    await product.populate("reviews.user", "username avatar");
    const createdReview = product.reviews[product.reviews.length - 1];

    res.status(201).json({
        success: true,
        message: "Review added successfully",
        review: createdReview,
        averageRating: product.averageRating || 0,
        numReviews: product.numReviews || 0,
    });
});

export const deleteProductReview = asyncHandler(async (req, res, next) => {
    const product = req.product;

    req.targetReview.deleteOne();
    product.calcAverageRating();
    await product.save();

    res.status(200).json({
        success: true,
        message: "Review deleted successfully",
        averageRating: product.averageRating || 0,
        numReviews: product.numReviews || 0,
    });
});