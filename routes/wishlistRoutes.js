import { Router } from "express";
import {
  addToWishlist,
  removeFromWishlist,
  getMyWishlist,
  clearWishlist,
} from "../controllers/wishlistController.js";
import { wishlistProductSchema } from "../validation/couponWishlistValidation.js";
import { CreateAppError } from "../middleware/errorHandler.js";

const router = Router();

const validateProductIdParam = (req, res, next) => {
  const { error } = wishlistProductSchema.validate(
    { productId: req.params.productId },
    { abortEarly: false }
  );
  if (error) {
    const message = error.details.map((d) => d.message).join(", ");
    return next(new CreateAppError(message, 400));
  }
  next();
};

router.post("/add/:productId", validateProductIdParam, addToWishlist);
router.delete("/remove/:productId", validateProductIdParam, removeFromWishlist);
router.get("/my", getMyWishlist);
router.delete("/clear", clearWishlist);

export default router;