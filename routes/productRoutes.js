import express from "express";
import {
  createProduct,
  getAllProducts,
  getProductById,
  updateProduct,
  deleteProduct,
} from "../controllers/productController.js";
import { uploadMultiple } from "../middleware/uploadMiddleware.js";
import { validateRequest } from "../middleware/validationMiddleware.js";
import {
  createProductSchema,
  updateProductSchema,
} from "../validation/productValidation.js";

const router = express.Router();

// Temporary auth placeholders until authMiddleware.js is added
const protect = (req, res, next) => {
  req.user = { _id: "65f1a2b3c4d5e6f7a8b9c0d1", role: "admin" };
  next();
}; 
const adminOnly = (req, res, next) => next();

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
  validateRequest({ body: createProductSchema }),
  createProduct
);

router.patch(
  "/:id",
  protect,
  adminOnly,
  uploadMultiple("images", 5),
  validateRequest({ body: updateProductSchema }),
  updateProduct
);

router.delete("/:id", protect, adminOnly, deleteProduct);

export default router;