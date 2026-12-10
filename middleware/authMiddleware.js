import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { UserModel } from "../models/userModel.js";
import { CreateAppError } from "./errorHandler.js";
import asyncHandler from "../utils/asyncHandler.js";

export const protect = asyncHandler(async (req, res, next) => {
  let token;

  // extract the token from header "bearer" or cookies
  if (req.headers.authorization?.startsWith("Bearer ")) {
    token = req.headers.authorization.split(" ")[1];
  } else if (req.cookies?.token) {
    token = req.cookies.token;
  }

  if (!token) {
    return next(new CreateAppError("Not authorized, no token provided", 401));
  }

  // check the secret key
  if (!process.env.JWT_SECRET) {
    return next(new CreateAppError("Internal Server Error.", 500));
  }

  // decoded the token and verify
  const decoded = jwt.verify(token, process.env.JWT_SECRET);

  if (!decoded?.id || !mongoose.Types.ObjectId.isValid(decoded.id)) {
    return next(new CreateAppError("Invalid token payload", 401));
  }

  // get user from DB and check find or not
  const user = await UserModel.findById(decoded.id).select("-password");
  if (!user) {
    return next(
      new CreateAppError("User no longer exists", 401),
    );
  }

  req.user = user;
  next();
});

export const adminOnly = (req, res, next) => {
  if (!req.user || req.user.role !== "admin") {
    return next(new CreateAppError("Access denied. Admins only.", 403));
  }
  next();
};
