import asyncHandler from "../utils/asyncHandler.js";
import { CreateAppError } from "../middleware/errorHandler.js";
import { UserModel } from "../models/userModel.js";
import { OtpModel } from "../models/otpModel.js";
import crypto from "crypto";
import { sendEmail } from "../utils/sendEmail.js";
import { buildOtpEmailHtml } from "../utils/buildOtpEmailHtml.js";

const verifyResetOtp = asyncHandler(async (req, res) => {
  const { email, otp, newPassword } = req.body;

  const normalizedEmail = email.toLowerCase().trim();

  const user = await UserModel.findOne({ email: normalizedEmail });

  if (!user) {
    throw new CreateAppError("User not found", 404);
  }

  // Find OTP record
  const otpRecord = await OtpModel.findOne({
    email: normalizedEmail,
  });

  if (!otpRecord) {
    throw new CreateAppError("OTP not found or expired", 400);
  }

  // Check OTP expiration
  if (otpRecord.expiresAt <= new Date()) {
    await OtpModel.deleteOne({ _id: otpRecord._id });

    throw new CreateAppError("OTP has expired", 400);
  }

  // Compare entered OTP with hashed OTP
  const isOtpValid = await otpRecord.compareOtp(otp);

  if (!isOtpValid) {
    throw new CreateAppError("Invalid OTP", 400);
  }

  // Update user password
  user.password = newPassword;
  await user.save();

  // Delete OTP after successful password reset
  await OtpModel.deleteOne({ _id: otpRecord._id });

  // Send success response
  res.status(200).json({
    success: true,
    message: "Password updated successfully",
  });
});

const sendResetOtp = asyncHandler(async (req, res) => {
  const { email } = req.body;

  const normalizedEmail = email.toLowerCase().trim();

  const user = await UserModel.findOne({ email: normalizedEmail });

  if (!user) {
    throw new CreateAppError("User not found", 404);
  }

  const otp = crypto.randomInt(100000, 1000000).toString();

  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  // Delete previous OTP for this email
  await OtpModel.deleteMany({
    email: normalizedEmail,
  });

  // Save new OTP
  const otpRecord = await OtpModel.create({
    email: normalizedEmail,
    otp,
    expiresAt,
  });

  // Send OTP by email
  try {
    await sendEmail({
      to: normalizedEmail,
      subject: "Password Reset OTP",
      text: `Your password reset OTP is ${otp}. It expires in 10 minutes.`,
      html: buildOtpEmailHtml({
        otpCode: otp,
        expiresInMinutes: 10
      }),
    });
  } catch (error) {
    console.error("Failed to send reset OTP email:", error.message);

    await OtpModel.deleteOne({ _id: otpRecord._id });

    throw new CreateAppError("Failed to send reset OTP email", 500);
  }

  // Send success response
  res.status(200).json({
    success: true,
    message: "Reset OTP sent successfully",
  });
});

export { sendResetOtp, verifyResetOtp };
