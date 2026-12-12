import { randomInt } from 'node:crypto';
import { UserModel } from '../models/userModel.js';
import { OtpModel } from '../models/otpModel.js';
import { CreateAppError } from '../middleware/errorHandler.js';
import { sendEmail } from '../utils/sendEmail.js';

const OTP_EXPIRATION_MINUTES = 10;

const register = async (req, res) => {
  const { username, email, password } = req.body;
  const normalizedEmail = email.trim().toLowerCase();

  let user = await UserModel.findOne({ email: normalizedEmail });

  if (user?.isVerified) {
    throw new CreateAppError('An account with this email already exists.', 409);
  }

  if (user) {
    // Allow an unverified user to submit registration again and receive a fresh code.
    user.username = username;
    user.password = password;
    await user.save();
  } else {
    user = await UserModel.create({
      username,
      email: normalizedEmail,
      password,
      isVerified: false,
    });
  }

  const otp = String(randomInt(100000, 1000000));
  const expiresAt = new Date(Date.now() + OTP_EXPIRATION_MINUTES * 60 * 1000);

  // Keep only the latest active registration code for this email.
  await OtpModel.deleteMany({ email: normalizedEmail });
  await OtpModel.create({
    email: normalizedEmail,
    otp,
    expiresAt,
  });

  try {
    await sendEmail({
      to: normalizedEmail,
      subject: 'Verify your email address',
      text: `Your verification code is ${otp}. It expires in ${OTP_EXPIRATION_MINUTES} minutes.`,
      html: `
        <div style="font-family: Arial, sans-serif; line-height: 1.6;">
          <h2>Verify your email address</h2>
          <p>Use the following code to verify your account:</p>
          <p style="font-size: 28px; font-weight: bold; letter-spacing: 6px;">${otp}</p>
          <p>This code expires in ${OTP_EXPIRATION_MINUTES} minutes.</p>
          <p>If you did not request this, you can ignore this email.</p>
        </div>
      `,
    });
  } catch (error) {
    await OtpModel.deleteMany({ email: normalizedEmail });
    throw error;
  }

  return res.status(200).json({
    success: true,
    message: 'Verification code sent to your email.',
  });
};

const verifyEmail = async (req, res) => {
  const { email, otp } = req.body;
  const normalizedEmail = email.trim().toLowerCase();

  const user = await UserModel.findOne({ email: normalizedEmail });
  if (!user) {
    throw new CreateAppError('No registration was found for this email.', 404);
  }

  if (user.isVerified) {
    throw new CreateAppError('This email is already verified.', 400);
  }

  const otpRecord = await OtpModel.findOne({ email: normalizedEmail }).sort({ createdAt: -1 });
  if (!otpRecord) {
    throw new CreateAppError('Verification code is invalid or expired.', 400);
  }

  if (otpRecord.expiresAt.getTime() <= Date.now()) {
    await OtpModel.deleteMany({ email: normalizedEmail });
    throw new CreateAppError('Verification code has expired.', 400);
  }

  const isOtpValid = await otpRecord.compareOtp(otp);
  if (!isOtpValid) {
    throw new CreateAppError('Verification code is incorrect.', 400);
  }

  user.isVerified = true;
  await user.save();
  await OtpModel.deleteMany({ email: normalizedEmail });

  return res.status(200).json({
    success: true,
    message: 'Email verified and account activated successfully.',
  });
};

export { register, verifyEmail };
