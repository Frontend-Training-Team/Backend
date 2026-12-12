import { Router } from "express";
import { applyCoupon, removeCoupon } from "../controllers/cartCouponController.js";
import { addCartItem, clearCart, getMyCart, removeCartItem, updateCartItem, } from "../controllers/cartController.js";
import { validateRequest } from "../middleware/validationMiddleware.js";
import { applyCouponBodySchema } from "../validation/couponWishlistValidation.js";
import { addCartItemBodySchema, cartProductIdParamSchema, updateCartItemBodySchema, } from "../validation/cartValidation.js";
import { protect } from "../middleware/authMiddleware.js";

const router = Router();

// Get my cart
router.get("/", protect, getMyCart);

// Add item to cart
router.post("/items", protect, validateRequest({ body: addCartItemBodySchema }), addCartItem);

// Update item quantity
router.patch("/items", protect, validateRequest({ body: updateCartItemBodySchema }), updateCartItem);

// Remove item from cart
router.delete("/items/:productId", protect, validateRequest({ params: cartProductIdParamSchema }), removeCartItem);

// Apply coupon
router.post("/coupon", protect, validateRequest({ body: applyCouponBodySchema }), applyCoupon);

// Remove coupon 
router.delete("/coupon", protect, removeCoupon);

// Clear cart
router.delete("/clear", protect, clearCart);

export default router;