import { Router } from 'express';
import { validateRequest } from "../middleware/validationMiddleware.js";
import { addUserSchema, updateUserSchema, idParamSchema, } from "../validation/userValidation.js";
import { getAllUsers, addUser, getUserById, updateUser, deleteUser, } from "../controllers/userController.js";
import { protect, adminOnly } from "../middleware/authMiddleware.js";

const router = Router();

// Get all users (Admin)
router.get("/all", protect, adminOnly, getAllUsers);

// Add user from admin panel (Admin)
router.post("/add", protect, adminOnly, validateRequest({ body: addUserSchema }), addUser);

// Get single user (Admin)
router.get("/:id", protect, adminOnly, validateRequest({ params: idParamSchema }), getUserById);

// Update user profile
router.patch("/:id", protect, validateRequest({ params: idParamSchema, body: updateUserSchema, }), updateUser);

// Delete user (Admin)
router.delete("/:id", protect, adminOnly, validateRequest({ params: idParamSchema }), deleteUser);

export default router;