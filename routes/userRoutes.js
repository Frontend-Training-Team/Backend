import { Router } from "express";
import { registerSchema, loginSchema } from "../validation/authValidation.js";
import {
    addUserSchema,
    updateUserSchema,
    idParamSchema,
} from "../validation/userValidation.js";
import { validateRequest } from "../middleware/validationMiddleware.js";

import {
    getAllUsers,
    addUser,
    getUserById,
    updateUser,
    deleteUser,
} from "../controllers/userController.js";

const router = Router();

router.post(
    "/register",
    validateRequest({ body: registerSchema }),
    async (req, res) => {
        res.json({ message: "User registered successfully!" });
    }
);

router.post(
    "/login",
    validateRequest({ body: loginSchema }),
    async (req, res) => {
        res.json({ message: "User logged in successfully!" });
    }
);

// TASK #15
router.get("/all", getAllUsers);

router.post(
    "/add",
    validateRequest({ body: addUserSchema }),
    addUser
);

router.get(
    "/:id",
    validateRequest({ params: idParamSchema }),
    getUserById
);

router.patch(
    "/:id",
    validateRequest({
        params: idParamSchema,
        body: updateUserSchema,
    }),
    updateUser
);

router.delete(
    "/:id",
    validateRequest({ params: idParamSchema }),
    deleteUser
);

export default router;