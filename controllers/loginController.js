import { UserModel } from "../models/userModel.js";
import { CreateAppError } from "../middleware/errorHandler.js";
import asyncHandler from "../utils/asyncHandler.js";
import {
  COOKIE_NAME,
  cookieOptions,
  sendTokenCookie,
} from "../utils/generateToken.js";

// POST /auth/login
export const login = asyncHandler(async (req, res, next) => {
  const { email, password } = req.body;

  // password is select:false in the model, so it must be requested explicitly.
  const user = await UserModel.findOne({ email: email.toLowerCase() }).select(
    "+password"
  );

  // Same message for both cases so attackers can't tell which one failed.
  if (!user || !(await user.comparePassword(password))) {
    return next(new CreateAppError("Invalid email or password", 401));
  }

  // Accounts that haven't completed OTP verification can't log in.
  if (!user.isVerified) {
    return next(
      new CreateAppError(
        "Account is not verified. Please verify your account first.",
        401
      )
    );
  }

  const token = sendTokenCookie(res, user);

  const safeUser = user.toObject();
  delete safeUser.password;
  delete safeUser.resetPasswordToken;
  delete safeUser.resetPasswordExpire;
  delete safeUser.__v;

  res.status(200).json({
    success: true,
    message: "Logged in successfully",
    token,
    user: safeUser,
  });
});

// POST /auth/logout
export const logout = asyncHandler(async (req, res) => {
  res.clearCookie(COOKIE_NAME, cookieOptions);

  res.status(200).json({
    success: true,
    message: "Logged out successfully",
  });
});