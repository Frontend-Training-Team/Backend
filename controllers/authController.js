import User from "../models/User.js";
import asyncHandler from "../utils/asyncHandler.js";
import CreateAppError from "../utils/CreateAppError.js";
import sendEmail from "../utils/sendEmail.js";

export const changeUserRole = asyncHandler(async (req, res, next) => {
  const { userId, role } = req.body;

  // Prevent an admin from accidentally changing their own role
  if (req.user._id.toString() === userId) {
    return next(new CreateAppError("You cannot change your own role", 400));
  }

  const user = await User.findByIdAndUpdate(
    userId,
    { role },
    { new: true, runValidators: true }
  ).select("-password");

  if (!user) {
    return next(new CreateAppError("User not found", 404));
  }

  try {
    await sendEmail({
      to: user.email,
      subject: "Your Account Role Has Been Updated",
      text: `Hello ${user.name || "User"}, your account role on Lamsa has been updated to "${role}".`,
    });
  } catch (err) {
    return next(new CreateAppError("Role updated, but failed to send email notification", 500));
  }

  res.status(200).json({
    status: "success",
    message: "User role updated and notification email sent successfully",
    data: { user },
  });
});