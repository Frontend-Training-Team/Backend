import { Router } from "express";
import { applyCoupon, removeCoupon } from "../controllers/cartCouponController.js";
import { validateRequest } from "../middleware/validationMiddleware.js";
import { applyCouponBodySchema } from "../validation/couponWishlistValidation.js";

const router = Router();

router.post(
  "/coupon",
  validateRequest({ body: applyCouponBodySchema }),
  applyCoupon
);

router.delete("/coupon", removeCoupon);

export default router;