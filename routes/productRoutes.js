import express from "express";
import { searchProducts } from "../controllers/productSearchController.js";
import { productSearchValidationSchema } from "../validation/productSearchValidation.js";
import { CreateAppError } from "../middleware/errorHandler.js";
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

const requireAdmin = (_req, _res, next) =>
  next(new CreateAppError('Product administration requires the team auth middleware.', 503));

// Public routes
router.get("/", getAllProducts);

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
router.get("/:id", getProductById);

// Protected Admin routes
router.post(
  "/",
  requireAdmin,
  uploadMultiple("images", 5),
  validateRequest({ body: createProductSchema }),
  createProduct
);

router.patch(
  "/:id",
  requireAdmin,
  uploadMultiple("images", 5),
  validateRequest({ body: updateProductSchema }),
  updateProduct
);

router.delete("/:id", requireAdmin, deleteProduct);

export default router;
