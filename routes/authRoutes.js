import { Router } from "express";
import { protect, adminOnly } from "../middleware/authMiddleware.js";
import { getMe, adminTest } from "../controllers/authCheckController.js";

const router = Router();

// GET /auth/me 
router.get("/me", protect, getMe);

// GET /auth/admin-test 
router.get("/admin-test", protect, adminOnly, adminTest);

export default router;