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
        count: users.length,
        users: users.map(safeUserData),
    });
});

// POST /users/add
export const addUser = asyncHandler(async (req, res) => {
    const { username, email, password, phone } = req.body;

    const existingUser = await UserModel.findOne({
        email: email.toLowerCase().trim(),
    });

    if (existingUser) {
        throw new CreateAppError("Email already exists", 409);
    }

    const user = new UserModel({
        username,
        email,
        password,
        phone,
    });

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

    const user = await UserModel.findById(id);

    if (!user) {
        throw new CreateAppError("User not found", 404);
    }

    const isAdmin = req.user.role === "admin";
    const isOwner = req.user._id.toString() === id;

    if (!isAdmin && !isOwner) {
        throw new CreateAppError("You are not authorized to update this account", 403);
    }

    const { username, phone, avatar } = req.body;

    if (username !== undefined) user.username = username;
    if (phone !== undefined) user.phone = phone;
    if (avatar !== undefined) user.avatar = avatar;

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

    const user = await UserModel.findByIdAndDelete(id);

    if (!user) {
        throw new CreateAppError("User not found", 404);
    }

    res.status(200).json({
        success: true,
        message: "User deleted successfully",
    });
});