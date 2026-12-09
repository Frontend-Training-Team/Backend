import { Router } from "express";
import { protect, adminOnly } from "../middleware/authMiddleware.js";
import { getMe, adminTest } from "../controllers/authCheckController.js";
import { loginSchema } from "../validation/loginValidation.js";
import { validateRequest } from "../middleware/validationMiddleware.js";
import { login, logout } from "../controllers/loginController.js";

const router = Router();

// login
router.post("/login", validateRequest({ body: loginSchema }), login);

// logout
router.post("/logout", logout);

// Admin test route
router.get("/me", protect, getMe);

// Change user role (Admin)
router.get("/admin-test", protect, adminOnly, adminTest);

export default router;
