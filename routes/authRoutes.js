import { Router } from "express";
import { protect, adminOnly } from "../middleware/authMiddleware.js";
import { getMe, adminTest } from "../controllers/authCheckController.js";
import { loginSchema } from "../validation/loginValidation.js";
import { validateRequest } from "../middleware/validationMiddleware.js";
import { login, logout } from "../controllers/loginController.js";

import {
  sendResetOtp,
  verifyResetOtp,
} from "../controllers/passwordResetController.js";

import {
  sendResetOtpSchema,
  verifyResetOtpSchema,
} from "../validation/passwordResetValidation.js";

const router = Router();

// Login
router.post("/login", validateRequest({ body: loginSchema }), login);

// Logout
router.post("/logout", logout);

// Auth check routes
router.get("/me", protect, getMe);
router.get("/admin-test", protect, adminOnly, adminTest);

// Forgot password routes
router.post(
  "/forgot-password/send-otp",
  validateRequest({ body: sendResetOtpSchema }),
  sendResetOtp
);

router.post(
  "/forgot-password/verify-otp",
  validateRequest({ body: verifyResetOtpSchema }),
  verifyResetOtp
);

export default router;
