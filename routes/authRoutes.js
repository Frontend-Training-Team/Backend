import { Router } from "express";
import { loginSchema } from "../validation/loginValidation.js";
import { validateRequest } from "../middleware/validationMiddleware.js";
import { login, logout } from "../controllers/loginController.js";

const router = Router();

// POST /auth/login
router.post("/login", validateRequest({ body: loginSchema }), login);

// POST /auth/logout
router.post("/logout", logout);

export default router;
