import { Router } from "express";
import { protect } from "../middleware/authMiddleware.js";
import { validateRequest } from "../middleware/validationMiddleware.js";
import { checkOrderOwnership } from "../middleware/orderMiddleware.js";
import { createOrderSchema, getMyOrdersQuerySchema, orderIdParamSchema, } from "../validation/orderValidation.js";
import { createOrder, getMyOrders, getMyOrderById, cancelMyOrder, createCheckoutSession, } from "../controllers/orderController.js";

const router = Router();

// Place new order from current cart
router.post("/", protect, validateRequest({ body: createOrderSchema }), createOrder);

// Get current user's orders
router.get("/my", protect, (req, _res, next) => {
    Object.defineProperty(req, "query", { value: req.query, configurable: true });
    next();
}, validateRequest({ query: getMyOrdersQuerySchema }), getMyOrders);

// Get single order details
router.get("/my/:id", protect, validateRequest({ params: orderIdParamSchema }), checkOrderOwnership, getMyOrderById);

// Cancel pending or confirmed order
router.patch("/my/:id/cancel", protect, validateRequest({ params: orderIdParamSchema }), checkOrderOwnership, cancelMyOrder);

export default router;
