import express from "express";
import { getProductReviews, createProductReview, deleteProductReview, } from "../controllers/reviewController.js";
import { protect } from "../middleware/authMiddleware.js";
import { validateRequest } from "../middleware/validationMiddleware.js";
import { checkProductExists, preventDuplicateReview, checkReviewDeletePermission, } from "../middleware/reviewMiddleware.js";
import { productReviewParamsSchema, deleteReviewParamsSchema, createReviewBodySchema, getReviewsQuerySchema, } from "../validation/reviewValidation.js";

const router = express.Router({ mergeParams: true });

// Get all reviews for a product
router.get("/", (req, _res, next) => {
    Object.defineProperty(req, "query", { value: req.query, configurable: true, });
    next();
}, validateRequest({ params: productReviewParamsSchema, query: getReviewsQuerySchema, }), getProductReviews);

// Create a review for a product
router.post("/", protect, validateRequest({ params: productReviewParamsSchema, body: createReviewBodySchema, }), checkProductExists, preventDuplicateReview, createProductReview);

// Delete a review (Owner or Admin)
router.delete("/:reviewId", protect, validateRequest({ params: deleteReviewParamsSchema, }), checkProductExists, checkReviewDeletePermission, deleteProductReview);

export default router;