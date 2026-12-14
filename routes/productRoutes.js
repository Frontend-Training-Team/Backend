import express from "express";
import { createProduct, getAllProducts, getProductById, updateProduct, deleteProduct, } from "../controllers/productController.js";
import { protect, adminOnly } from "../middleware/authMiddleware.js";
import { uploadMultiple } from "../middleware/uploadMiddleware.js";
import { validateRequest } from "../middleware/validationMiddleware.js";
import { createProductSchema, updateProductSchema, productIdParamSchema, } from "../validation/productValidation.js";
import { searchProducts } from '../controllers/productSearchController.js';
import { productSearchValidationSchema } from '../validation/productSearchValidation.js';
import reviewRoutes from "./reviewRoutes.js";

const router = express.Router();

// Get all products
router.get("/", getAllProducts);

// Create product (Admin)
router.post("/", protect, adminOnly, uploadMultiple("images", 5), validateRequest({ body: createProductSchema }), createProduct);

// Search product
router.get(
  '/search',
  (req, _res, next) => {
    // Express 5 reparses the query on each read unless we keep this request's copy.
    Object.defineProperty(req, 'query', { value: req.query, configurable: true });
    next();
  },
  validateRequest({ query: productSearchValidationSchema }),
  searchProducts
);

// Get product by ID
router.get("/:id", validateRequest({ params: productIdParamSchema }), getProductById);

// Delete product (Admin)
router.delete("/:id", protect, adminOnly, validateRequest({ params: productIdParamSchema }), deleteProduct);

// Update product (Admin)
router.patch("/update/:id", protect, adminOnly, uploadMultiple("images", 5), validateRequest({ body: updateProductSchema, params: productIdParamSchema }), updateProduct);

// Nested route for product reviews
router.use("/:id/reviews", reviewRoutes);

export default router;
