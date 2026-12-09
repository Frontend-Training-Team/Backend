import { Router } from "express";
import { addUserSchema, updateUserSchema, idParamSchema, } from "../validation/userValidation.js";
import { validateRequest } from "../middleware/validationMiddleware.js";
import { getAllUsers, addUser, getUserById, updateUser, deleteUser, } from "../controllers/userController.js";
import { protect, adminOnly } from "../middleware/authMiddleware.js";

const router = Router();

// Get all users
router.get("/all", protect, adminOnly, getAllUsers);

// add a new user 
router.post("/add", protect, adminOnly, validateRequest({ body: addUserSchema }), addUser);

// Return one user 
router.get("/:id", protect, adminOnly, validateRequest({ params: idParamSchema }), getUserById);

// Update the user data 
router.patch("/:id", protect, validateRequest({ params: idParamSchema, body: updateUserSchema, }), updateUser);

//Delete one user
router.delete("/:id", protect, adminOnly, validateRequest({ params: idParamSchema }), deleteUser);

export default router;