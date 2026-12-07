import mongoose from "mongoose";
import bcryptjs from "bcryptjs";

const otpSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: [true, "Email is required"],
      lowercase: true,
      trim: true,
      index: true,
      match: [
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        "Please provide a valid email address",
      ],
    },
    purpose: {
      type: String,
      enum: ["register", "password-reset"],
      required: true,
    },
    otp: {
      type: String,
      required: [true, "OTP is required"],
      trim: true,
      match: [/^\d{6}$/, "OTP must be exactly 6 digits"],
    },
    userData: {
      type: mongoose.Schema.Types.Mixed,
    },
    expiresAt: {
      type: Date,
      required: [true, "Expiration time is required"],
      index: { expires: 0 },
    },
  },
  {
    timestamps: true,
  }
);

otpSchema.pre("save", async function () {
  if (!this.isModified("otp")) {
    return;
  }
  this.otp = await bcryptjs.hash(this.otp, 8);
});

otpSchema.methods.compareOtp = async function (enteredOtp) {
  return await bcryptjs.compare(enteredOtp, this.otp);
};

const OtpModel = mongoose.model("Otp", otpSchema);

export { OtpModel };