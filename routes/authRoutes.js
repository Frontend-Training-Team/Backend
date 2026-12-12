import { Router } from "express";
import { protect, adminOnly } from "../middleware/authMiddleware.js";
import { getMe, adminTest } from "../controllers/authCheckController.js";
import { loginSchema } from "../validation/loginValidation.js";
import { validateRequest } from "../middleware/validationMiddleware.js";
import { login, logout } from "../controllers/loginController.js";
import { sendResetOtp, verifyResetOtp, } from "../controllers/passwordResetController.js";
import { sendResetOtpSchema, verifyResetOtpSchema, } from "../validation/passwordResetValidation.js";
import { changeUserRole, register, verifyEmail } from "../controllers/authController.js";
import { changeUserRoleSchema, registerSchema, verifyEmailSchema } from "../validation/authValidation.js";

const router = Router();

// Send registration OTP
router.post('/register/send-otp', validateRequest({ body: registerSchema }), register);

// Verify registration OTP
router.post('/register/verify-otp', validateRequest({ body: verifyEmailSchema }), verifyEmail);

// Login
router.post("/login", validateRequest({ body: loginSchema }), login);

// Logout
router.post("/logout", logout);

// Send password reset OTP
router.post("/forgot-password/send-otp", validateRequest({ body: sendResetOtpSchema }), sendResetOtp);

// Verify reset OTP and set new password
router.post("/forgot-password/verify-otp", validateRequest({ body: verifyResetOtpSchema }), verifyResetOtp);

// Get current user
router.get("/me", protect, getMe);

// Admin test route
router.get("/admin-test", protect, adminOnly, adminTest);

// Change user role (Admin)
router.patch("/change-role", protect, adminOnly, validateRequest({ body: changeUserRoleSchema }), changeUserRole);

export default router;
