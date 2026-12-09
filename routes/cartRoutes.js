import { Router } from "express";
import { applyCoupon, removeCoupon } from "../controllers/cartCouponController.js";
import { validateRequest } from "../middleware/validationMiddleware.js";
import { applyCouponBodySchema } from "../validation/couponWishlistValidation.js";
import { protect } from "../middleware/authMiddleware.js";

const router = Router();

// Apply a discount coupon
router.post("/coupon", protect, validateRequest({ body: applyCouponBodySchema }), applyCoupon);

// Remove the currently applied coupon 
router.delete("/coupon", protect, removeCoupon);

export default router;