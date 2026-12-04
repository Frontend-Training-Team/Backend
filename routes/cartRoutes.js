import { Router } from "express";
import { applyCoupon, removeCoupon } from "../controllers/cartCouponController.js";

const router = Router();

router.post("/apply-coupon", applyCoupon);
router.delete("/remove-coupon", removeCoupon);

export default router;