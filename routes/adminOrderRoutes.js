import { Router } from "express";
import { protect, adminOnly } from "../middleware/authMiddleware.js";
import { validateRequest } from "../middleware/validationMiddleware.js";
import { checkAdminOrderExists, parseAdminOrderPagination, } from "../middleware/adminOrderMiddleware.js";
import { adminCartsQuerySchema, adminOrdersQuerySchema, adminOrderIdParamSchema, updateOrderStatusSchema, } from "../validation/adminOrderValidation.js";
import { getAdminDashboard, getAdminActiveCarts, getAdminOrders, getAdminOrderById, updateAdminOrderStatus, } from "../controllers/adminOrderController.js";

const router = Router();

// Admin dashboard stats
router.get("/dashboard", protect, adminOnly, getAdminDashboard);

// Get all active carts (Admin)
router.get("/carts", protect, adminOnly, (req, _res, next) => {
    Object.defineProperty(req, "query", { value: req.query, configurable: true });
    next();
}, validateRequest({ query: adminCartsQuerySchema }), parseAdminOrderPagination, getAdminActiveCarts);

// Get all orders (Admin)
router.get("/", protect, adminOnly, (req, _res, next) => {
    Object.defineProperty(req, "query", { value: req.query, configurable: true });
    next();
}, validateRequest({ query: adminOrdersQuerySchema }), parseAdminOrderPagination, getAdminOrders);

// Get single order (Admin)
router.get("/:id", protect, adminOnly, validateRequest({ params: adminOrderIdParamSchema }), checkAdminOrderExists, getAdminOrderById);

// Update order status (Admin)
router.patch("/:id/status", protect, adminOnly, validateRequest({
    params: adminOrderIdParamSchema, body: updateOrderStatusSchema,
}), checkAdminOrderExists, updateAdminOrderStatus);

export default router;