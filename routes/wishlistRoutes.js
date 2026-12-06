import { Router } from "express";
import {
  addToWishlist,
  removeFromWishlist,
  getMyWishlist,
  clearWishlist,
} from "../controllers/wishlistController.js";
import { validateRequest } from "../middleware/validationMiddleware.js";
import { wishlistProductParamsSchema } from "../validation/couponWishlistValidation.js";

const router = Router();

router.post(
  "/add/:productId",
  validateRequest({ params: wishlistProductParamsSchema }),
  addToWishlist
);

router.delete(
  "/remove/:productId",
  validateRequest({ params: wishlistProductParamsSchema }),
  removeFromWishlist
);

router.get("/my", getMyWishlist);

router.delete("/clear", clearWishlist);

export default router;