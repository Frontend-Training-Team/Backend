import { Router } from "express";
import { protect, adminOnly } from "../middleware/authMiddleware.js";
import { getMe, adminTest } from "../controllers/authCheckController.js";

const router = Router();

// Admin test route
router.get("/me", protect, getMe);

// Change user role (Admin)
router.get("/admin-test", protect, adminOnly, adminTest);

export default router;