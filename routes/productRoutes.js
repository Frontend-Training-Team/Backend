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
import { searchProducts } from '../controllers/productSearchController.js';
import { productSearchValidationSchema } from '../validation/productSearchValidation.js';

const router = express.Router();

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
// 2. Collection & single product routes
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
  validateRequest({ params: productIdParamSchema }),
  uploadMultiple("images", 4),
  validateRequest({ body: updateProductSchema }),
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
