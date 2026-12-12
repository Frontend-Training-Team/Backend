import 'dotenv/config';
import { randomInt } from 'node:crypto';
import { UserModel } from '../models/userModel.js';
import { OtpModel } from '../models/otpModel.js';
import { CreateAppError } from '../middleware/errorHandler.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendEmail } from '../utils/sendEmail.js';

const OTP_EXPIRATION_MINUTES = Number(process.env.OTP_EXPIRE_MINUTES) || 10;

export const register = asyncHandler(async (req, res, next) => {
  const { username, email, password } = req.body;
  const normalizedEmail = email.trim().toLowerCase();
  const normalizedUsername = username.trim();

  const existingUser = await UserModel.findOne({
    $or: [{ email: normalizedEmail }, { username: normalizedUsername }],
  });

  if (existingUser) {
    const field = existingUser.email === normalizedEmail ? 'email' : 'username';
    return next(new CreateAppError(`An account with this ${field} already exists.`, 400));
  }

  const otp = String(randomInt(100000, 1000000));
  const expiresAt = new Date(Date.now() + OTP_EXPIRATION_MINUTES * 60 * 1000);

  await OtpModel.deleteMany({ email: normalizedEmail });
  await OtpModel.create({
    email: normalizedEmail,
    otp,
    expiresAt,
    userData: {
      username: normalizedUsername,
      email: normalizedEmail,
      password,
    },
  });

  try {
    await sendEmail({
      to: normalizedEmail,
      subject: 'Verify your email address - Lamsa',
      text: `Your verification code is ${otp}. It expires in ${OTP_EXPIRATION_MINUTES} minutes.`,
      html: `
        <div style="font-family: Arial, sans-serif; line-height: 1.6;">
          <h2>Verify your email address</h2>
          <p>Use the following code to verify your Lamsa account:</p>
          <p style="font-size: 28px; font-weight: bold; letter-spacing: 6px;">${otp}</p>
          <p>This code expires in ${OTP_EXPIRATION_MINUTES} minutes.</p>
          <p>If you did not request this, you can ignore this email.</p>
        </div>
      `,
    });
  } catch (error) {
    await OtpModel.deleteMany({ email: normalizedEmail });
    return next(new CreateAppError('Failed to send verification email. Please try again.', 500));
  }

  res.status(200).json({
    success: true,
    message: 'Verification code sent to your email.',
  });
});

export const verifyEmail = asyncHandler(async (req, res, next) => {
  const { email, otp } = req.body;
  const normalizedEmail = email.trim().toLowerCase();

  const otpRecord = await OtpModel.findOne({ email: normalizedEmail }).sort({ createdAt: -1 });
  if (!otpRecord || !otpRecord.userData) {
    return next(new CreateAppError('Verification code is invalid or expired.', 400));
  }

  if (new Date(otpRecord.expiresAt).getTime() <= Date.now()) {
    await OtpModel.deleteMany({ email: normalizedEmail });
    return next(new CreateAppError('Verification code has expired.', 400));
  }

  const isOtpValid = typeof otpRecord.compareOtp === 'function'
    ? await otpRecord.compareOtp(otp)
    : otpRecord.otp === otp;

  if (!isOtpValid) {
    return next(new CreateAppError('Verification code is incorrect.', 400));
  }

  const { username, password } = otpRecord.userData;

  const existingUser = await UserModel.findOne({
    $or: [{ email: normalizedEmail }, { username }],
  });
  if (existingUser) {
    await OtpModel.deleteMany({ email: normalizedEmail });
    return next(new CreateAppError('An account with this email or username already exists.', 400));
  }

  const user = await UserModel.create({
    username,
    email: normalizedEmail,
    password,
    isVerified: true,
  });

  await OtpModel.deleteMany({ email: normalizedEmail });

  const userObj = user.toObject();
  delete userObj.password;

  res.status(201).json({
    success: true,
    message: 'Email verified and account created successfully.',
    user: userObj,
  });
});

export const changeUserRole = asyncHandler(async (req, res, next) => {
  const { userId, role } = req.body;

  // Prevent an admin from accidentally changing their own role
  if (req.user._id.toString() === userId) {
    return next(new CreateAppError('You cannot change your own role', 400));
  }

  const user = await UserModel.findByIdAndUpdate(
    userId,
    { role },
    { new: true, runValidators: true }
  ).select('-password');

  if (!user) {
    return next(new CreateAppError('User not found', 404));
  }

  try {
    await sendEmail({
      to: user.email,
      subject: 'Your Account Role Has Been Updated',
      text: `Hello ${user.name || 'User'}, your account role on Lamsa has been updated to "${role}".`,
    });
  } catch (err) {
    return next(new CreateAppError('Role updated, but failed to send email notification', 500));
  }

  res.status(200).json({
    success: true,
    message: 'User role updated and notification email sent successfully',
    user,
  });
});