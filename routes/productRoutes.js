import express from "express";
import {
  createProduct,
  getAllProducts,
  getProductById,
  updateProduct,
  deleteProduct,
} from "../controllers/productController.js";
import { protect, adminOnly } from "../middleware/authMiddleware.js";
import { uploadMultiple } from "../middleware/uploadMiddleware.js";
import { validateRequest } from "../middleware/validationMiddleware.js";
import {
  createProductSchema,
  updateProductSchema,
  productIdParamSchema,
} from "../validation/productValidation.js";

const router = express.Router();

router.get("/", getAllProducts);

router.get(
  "/:id",
  validateRequest({ params: productIdParamSchema }),
  getProductById
);

router.post(
  "/",
  protect,
  adminOnly,
  uploadMultiple("images", 4),
  validateRequest({ body: createProductSchema }),
  createProduct
);

router.patch(
  "/update/:id",
  protect,
  adminOnly,
  uploadMultiple("images", 4),
  validateRequest({ params: productIdParamSchema, body: updateProductSchema }),
  updateProduct
);

router.delete(
  "/:id",
  protect,
  adminOnly,
  validateRequest({ params: productIdParamSchema }),
  deleteProduct
);

export default router;