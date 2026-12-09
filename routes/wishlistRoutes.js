import { Router } from "express";
import { addToWishlist, removeFromWishlist, getMyWishlist, clearWishlist, } from "../controllers/wishlistController.js";
import { validateRequest } from "../middleware/validationMiddleware.js";
import { wishlistProductParamsSchema } from "../validation/couponWishlistValidation.js";
import { protect } from "../middleware/authMiddleware.js";

const router = Router();

// Add product to wishlist
router.post("/add/:productId", protect, validateRequest({ params: wishlistProductParamsSchema }), addToWishlist);

// Remove product from wishlist
router.delete("/remove/:productId", protect, validateRequest({ params: wishlistProductParamsSchema }), removeFromWishlist);

// Get my wishlist
router.get("/my", protect, getMyWishlist);

// Clear wishlist
router.delete("/clear", protect, clearWishlist);

export default router;