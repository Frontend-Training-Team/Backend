import { Router } from "express";
import { addToWishlist, removeFromWishlist, getMyWishlist, clearWishlist, } from "../controllers/wishlistController.js";
import { validateRequest } from "../middleware/validationMiddleware.js";
import { wishlistProductParamsSchema } from "../validation/couponWishlistValidation.js";
import { getAllWishlists, getWishlistStats, } from "../controllers/adminWishlistController.js";
import { protect, adminOnly } from "../middleware/authMiddleware.js";
import { parseWishlistPagination } from "../middleware/adminWishlistMiddleware.js";
import { getAdminWishlistsQuerySchema } from "../validation/adminWishlistValidation.js";

const router = Router();

// Add product to wishlist
router.post("/add/:productId", protect, validateRequest({ params: wishlistProductParamsSchema }), addToWishlist);

// Remove product from wishlist
router.delete("/remove/:productId", protect, validateRequest({ params: wishlistProductParamsSchema }), removeFromWishlist);

// Get my wishlist
router.get("/my", protect, getMyWishlist);

// Clear wishlist
router.delete("/clear", protect, clearWishlist);

// Get all wishlists (Admin)
router.get("/admin/all", protect, adminOnly, (req, _res, next) => {
    Object.defineProperty(req, "query", { value: req.query, configurable: true });
    next();
}, validateRequest({ query: getAdminWishlistsQuerySchema }), parseWishlistPagination, getAllWishlists);

// Wishlist statistics (Admin)
router.get("/admin/stats", protect, adminOnly, getWishlistStats);

export default router;