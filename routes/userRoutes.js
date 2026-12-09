import { Router } from "express";
import { addUserSchema, updateUserSchema, idParamSchema, } from "../validation/userValidation.js";
import { validateRequest } from "../middleware/validationMiddleware.js";
import { getAllUsers, addUser, getUserById, updateUser, deleteUser, } from "../controllers/userController.js";
import { protect, adminOnly } from "../middleware/authMiddleware.js";

const router = Router();

// Get /users/all 
router.get("/all", protect, adminOnly, getAllUsers);

// Post /users/add  
router.post("/add", protect, adminOnly, validateRequest({ body: addUserSchema }), addUser);

// Get /users/:id  
router.get("/:id", protect, adminOnly, validateRequest({ params: idParamSchema }), getUserById);

// Patch /users/:id  
router.patch("/:id", protect, validateRequest({ params: idParamSchema, body: updateUserSchema, }), updateUser);

// Delete /users/:id 
router.delete("/:id", protect, adminOnly, validateRequest({ params: idParamSchema }), deleteUser);

export default router;