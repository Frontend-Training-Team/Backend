import { Router } from "express";
import { applyCoupon, removeCoupon } from "../controllers/cartCouponController.js";
import {
  addCartItem,
  clearCart,
  getMyCart,
  removeCartItem,
  updateCartItem,
} from "../controllers/cartController.js";
import { validateRequest } from "../middleware/validationMiddleware.js";
import { applyCouponBodySchema } from "../validation/couponWishlistValidation.js";
import {
  addCartItemBodySchema,
  cartProductIdParamSchema,
  updateCartItemBodySchema,
} from "../validation/cartValidation.js";
import { protect } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/", protect, getMyCart);

router.post("/items", protect, validateRequest({ body: addCartItemBodySchema }), addCartItem);

router.patch("/items", protect, validateRequest({ body: updateCartItemBodySchema }), updateCartItem);

router.delete(
  "/items/:productId",
  protect,
  validateRequest({ params: cartProductIdParamSchema }),
  removeCartItem
);
router.delete("/clear", protect, clearCart);

// Apply coupon
router.post("/coupon", protect, validateRequest({ body: applyCouponBodySchema }), applyCoupon);

// Remove coupon 
router.delete("/coupon", protect, removeCoupon);

export default router;