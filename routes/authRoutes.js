import express from "express";
import {
  sendResetOtp,
  verifyResetOtp,
} from "../controllers/passwordResetController.js";

import {
  sendResetOtpSchema,
  verifyResetOtpSchema,
} from "../validation/passwordResetValidation.js";

import { validateRequest } from "../middleware/validationMiddleware.js";

const router = express.Router();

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
