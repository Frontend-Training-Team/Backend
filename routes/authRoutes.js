import { Router } from 'express';
import {
  register,
  verifyEmail,
} from '../controllers/authController.js';
import {
  registerSchema,
  verifyEmailSchema,
} from '../validation/authValidation.js';
import { validateRequest } from '../middleware/validationMiddleware.js';
import asyncHandler from '../utils/asyncHandler.js';

const router = Router();

// ==================== Registration & Email Verification (TASK #11) ====================
router.post(
  '/register',
  validateRequest({ body: registerSchema }),
  asyncHandler(register)
);

router.post(
  '/verify-email',
  validateRequest({ body: verifyEmailSchema }),
  asyncHandler(verifyEmail)
);


export default router;
