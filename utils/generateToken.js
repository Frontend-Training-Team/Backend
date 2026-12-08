import jwt from "jsonwebtoken";

// Cookie name shared with the protect middleware (reads req.cookies.token).
export const COOKIE_NAME = "token";

const EXPIRES_IN_DAYS = Number(process.env.JWT_EXPIRES_DAYS) || 7;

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
    throw new Error("JWT_SECRET is not configured");
  }

  return jwt.sign(
    { id: user._id.toString(), role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: `${EXPIRES_IN_DAYS}d` }
  );
};

// Generates a token and stores it in an HTTP-only cookie. Returns the token.
export const sendTokenCookie = (res, user) => {
  const token = generateToken(user);

  res.cookie(COOKIE_NAME, token, {
    ...cookieOptions,
    maxAge: EXPIRES_IN_DAYS * 24 * 60 * 60 * 1000,
  });

  return token;
};
