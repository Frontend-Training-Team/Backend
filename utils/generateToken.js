import jwt from "jsonwebtoken";
import { CreateAppError } from "../middleware/errorHandler.js";

// Cookie name shared with the protect middleware (reads req.cookies.token).
export const COOKIE_NAME = "token";

// Same options must be used when setting and clearing the cookie.
export const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
};

// Creates a signed JWT with the agreed payload: { id, role }.
export const generateToken = (user) => {
  if (!process.env.JWT_SECRET) {
    throw new CreateAppError("JWT_SECRET is not configured", 500);
  }

  return jwt.sign(
    { id: user._id.toString(), role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRE || "7d" }
  );
};

// Generates a token and stores it in an HTTP-only cookie. Returns the token.
export const sendTokenCookie = (res, user) => {
  const token = generateToken(user);

  // Cookie lifetime follows the token's own lifetime (works for any JWT_EXPIRE value).
  const { iat, exp } = jwt.decode(token);

  res.cookie(COOKIE_NAME, token, {
    ...cookieOptions,
    maxAge: (exp - iat) * 1000,
  });

  return token;
};