import { Router } from "express";
import { protect, adminOnly } from "../middleware/authMiddleware.js";
import { validateRequest } from "../middleware/validationMiddleware.js";
import { checkAdminOrderExists, parseAdminOrderPagination,} from "../middleware/adminOrderMiddleware.js";
import { adminCartsQuerySchema, adminOrdersQuerySchema, adminOrderIdParamSchema, updateOrderStatusSchema,} from "../validation/adminOrderValidation.js";
import { getAdminDashboard, getAdminActiveCarts, getAdminOrders, getAdminOrderById, updateAdminOrderStatus,} from "../controllers/adminOrderController.js";

const router = Router();

// Get admin dashboard analytics
router.get("/dashboard", protect, adminOnly, getAdminDashboard);

// Get active carts with items
router.get( "/carts", protect, adminOnly, (req, _res, next) => {
    Object.defineProperty(req, "query", { value: req.query, configurable: true });
    next();
}, validateRequest({ query: adminCartsQuerySchema }), parseAdminOrderPagination, getAdminActiveCarts);

// Get all orders with filters and sorting
router.get( "/", protect, adminOnly, (req, _res, next) => {
    Object.defineProperty(req, "query", { value: req.query, configurable: true });
    next();
}, validateRequest({ query: adminOrdersQuerySchema }), parseAdminOrderPagination, getAdminOrders);

// Get single order details
router.get( "/:id", protect, adminOnly, validateRequest({ params: adminOrderIdParamSchema }), checkAdminOrderExists, getAdminOrderById);

// Update order status and send email notification
router.patch( "/:id/status", protect, adminOnly, validateRequest({ params: adminOrderIdParamSchema, body: updateOrderStatusSchema, }), checkAdminOrderExists, updateAdminOrderStatus);

export default router;