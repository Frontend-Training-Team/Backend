import express from "express";
import { createCheckoutSession } from "../controllers/orderController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/checkout-session", protect, createCheckoutSession);

export { router as orderRouter };