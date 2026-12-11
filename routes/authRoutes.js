import { Router } from "express";
import { protect, adminOnly } from "../middleware/authMiddleware.js";
import { getMe, adminTest } from "../controllers/authCheckController.js";
import { loginSchema } from "../validation/loginValidation.js";
import { validateRequest } from "../middleware/validationMiddleware.js";
import { login, logout } from "../controllers/loginController.js";
import { sendResetOtp, verifyResetOtp, } from "../controllers/passwordResetController.js";
import { sendResetOtpSchema, verifyResetOtpSchema, } from "../validation/passwordResetValidation.js";

const router = Router();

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


export default router;
