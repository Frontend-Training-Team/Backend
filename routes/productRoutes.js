import { Router } from 'express';
import { searchProducts } from '../controllers/productSearchController.js';
import { validateRequest } from '../middleware/validationMiddleware.js';
import { productSearchValidationSchema } from '../validation/productSearchValidation.js';

const router = Router();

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

export default router;
