import mongoose from "mongoose";

const otpSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: [true, "Email is required"],
      lowercase: true,
      trim: true,
      match: [
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        "Please provide a valid email address",
      ],
    },
    otp: {
      type: String,
      required: [true, "OTP is required"],
      trim: true,
      minlength: [4, "OTP must meet security length requirements"],
    },
    userData: {
      type: mongoose.Schema.Types.Mixed,
      required: [true, "Temporary user registration data is required"],
    },
    expiresAt: {
      type: Date,
      required: [true, "Expiration time is required"],
      index: { expires: 0 }, // TTL Index: يحذف الوثيقة تلقائيًا من MongoDB فور حلول وقت expiresAt
    },
  },
  {
    timestamps: true,
  }
);

const OtpModel = mongoose.model("Otp", otpSchema);

export { OtpModel };