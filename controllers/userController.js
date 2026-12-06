import mongoose from "mongoose";
import { UserModel } from "../models/userModel.js";
import { CreateAppError } from "../middleware/errorHandler.js";
import asyncHandler from "../utils/asyncHandler.js";

// Remove sensitive fields before sending user data
const safeUserData = (user) => {
    const userObject = user.toObject();
    delete userObject.password;
    delete userObject.resetPasswordToken;
    delete userObject.resetPasswordExpire;
    return userObject;
};

// GET /users/all
export const getAllUsers = asyncHandler(async (req, res) => {
    const users = await UserModel.find().select("-password");

    res.status(200).json({
        success: true,
        users: users.map(safeUserData),
    });
});

// POST /users/add
export const addUser = asyncHandler(async (req, res) => {
    const user = new UserModel(req.body);
    await user.save();

    res.status(201).json({
        success: true,
        message: "User added successfully",
        user: safeUserData(user),
    });
});

// GET /users/:id
export const getUserById = asyncHandler(async (req, res) => {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
        throw new CreateAppError("Invalid user ID", 400);
    }

    const user = await UserModel.findById(id).select("-password");

    if (!user) {
        throw new CreateAppError("User not found", 404);
    }

    res.status(200).json({
        success: true,
        user: safeUserData(user),
    });
});

// PATCH /users/:id
export const updateUser = asyncHandler(async (req, res) => {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
        throw new CreateAppError("Invalid user ID", 400);
    }

    const user = await UserModel.findById(id);

    if (!user) {
        throw new CreateAppError("User not found", 404);
    }

    const isAdmin = req.user.role === "admin";
    const isOwner = req.user.id === id;

    if (!isAdmin && !isOwner) {
        throw new CreateAppError("You are not authorized to update this account", 403);
    }

    if (req.body.email) {
        const existingUser = await UserModel.findOne({
            email: req.body.email.toLowerCase().trim(),
            _id: { $ne: id },
        });

        if (existingUser) {
            throw new CreateAppError("Email already exists", 409);
        }
    }

    user.set(req.body);
    await user.save();

    res.status(200).json({
        success: true,
        message: "User updated successfully",
        user: safeUserData(user),
    });
});

// DELETE /users/:id
export const deleteUser = asyncHandler(async (req, res) => {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
        throw new CreateAppError("Invalid user ID", 400);
    }

    const user = await UserModel.findByIdAndDelete(id);

    if (!user) {
        throw new CreateAppError("User not found", 404);
    }

    res.status(200).json({
        success: true,
        message: "User deleted successfully",
    });
});