import { Router } from "express";
import { addToWishlist, removeFromWishlist, getMyWishlist, clearWishlist,} from "../controllers/wishlistController.js";
import { validateRequest } from "../middleware/validationMiddleware.js";
import { wishlistProductParamsSchema } from "../validation/couponWishlistValidation.js";
import { protect } from "../middleware/authMiddleware.js";

const router = Router();

// Add a product to the wishlist 
router.post( "/add/:productId", protect, validateRequest({ params: wishlistProductParamsSchema }), addToWishlist);

// Remove a product from the wishlis
router.delete( "/remove/:productId", protect, validateRequest({ params: wishlistProductParamsSchema }), removeFromWishlist);

// Get the user's wishlist
router.get("/my", protect, getMyWishlist);

// Clear the wishlist 
router.delete("/clear", protect, clearWishlist);

export default router;