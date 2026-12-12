import asyncHandler from "../utils/asyncHandler.js";

// GET /auth/me 
export const getMe = asyncHandler(async (req, res) => {
  const user = req.user.toObject ? req.user.toObject() : { ...req.user };
  delete user.password;
  delete user.resetPasswordToken;
  delete user.resetPasswordExpire;

  res.status(200).json({
    success: true,
    user,
  });
});

// GET /auth/admin-test 
export const adminTest = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome Admin!",
  });
});