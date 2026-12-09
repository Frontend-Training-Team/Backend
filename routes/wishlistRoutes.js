import { Router } from "express";
import { addToWishlist, removeFromWishlist, getMyWishlist, clearWishlist,} from "../controllers/wishlistController.js";
import { validateRequest } from "../middleware/validationMiddleware.js";
import { wishlistProductParamsSchema } from "../validation/couponWishlistValidation.js";
import { protect } from "../middleware/authMiddleware.js";

const router = Router();

// POST /wishlists/add/:productId
router.post( "/add/:productId", protect, validateRequest({ params: wishlistProductParamsSchema }), addToWishlist);

// GET /wishlists/my 
router.get("/my", protect, getMyWishlist);

// DELETE /wishlists/remove/:productId 
router.delete( "/remove/:productId", protect, validateRequest({ params: wishlistProductParamsSchema }), removeFromWishlist);

// DELETE /wishlists/clear  
router.delete("/clear", protect, clearWishlist);

export default router;