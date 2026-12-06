import express from "express";
import {
  createProduct,
  getAllProducts,
  getProductById,
  updateProduct,
  deleteProduct,
} from "../controllers/productController.js";
import { uploadMultiple } from "../middleware/uploadMiddleware.js";
import validate from "../middleware/validationMiddleware.js";
import {
  createProductSchema,
  updateProductSchema,
} from "../validation/productValidation.js";
import { protect, adminOnly } from "../middleware/authMiddleware.js";
import { recordStreamErrors } from "nodemailer/lib/shared";

const router = express.Router();

// Public routes
router.get("/", getAllProducts);

// Static routes (like /search from TASK #17) should be placed above /:id
router.get("/:id", getProductById);

// Protected Admin routes
router.post(
  "/",
  protect,
  adminOnly,
  uploadMultiple("images", 5),
  validate(createProductSchema),
  createProduct
);

router.patch(
  "/:id",
  protect,
  adminOnly,
  uploadMultiple("images", 5),
  validate(updateProductSchema),
  updateProduct
);

router.delete("/:id", protect, adminOnly, deleteProduct);

export default router;