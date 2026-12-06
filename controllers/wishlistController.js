import { WishlistModel } from "../models/wishlistModel.js";
import ProductModel from "../models/productModel.js";
import asyncHandler from "../utils/asyncHandler.js";
import { CreateAppError } from "../middleware/errorHandler.js";

export const addToWishlist = asyncHandler(async (req, res, next) => {
  const { productId } = req.params;
  const userId = req.user?._id;

  if (!userId) {
    return next(new CreateAppError("User identifier is required", 401));
  }

  const productExists = await ProductModel.findById(productId);
  if (!productExists) {
    return next(new CreateAppError("Product not found", 404));
  }

  const wishlist = await WishlistModel.findOneAndUpdate(
    { user: userId },
    { $addToSet: { products: productId } },
    { new: true, upsert: true, runValidators: true }
  ).populate("products");

  res.status(200).json({
    success: true,
    message: "Product added to wishlist successfully",
    data: wishlist,
  });
});

export const removeFromWishlist = asyncHandler(async (req, res, next) => {
  const { productId } = req.params;
  const userId = req.user?._id;

  if (!userId) {
    return next(new CreateAppError("User identifier is required", 401));
  }

  const wishlist = await WishlistModel.findOne({ user: userId });
  if (!wishlist) {
    return next(new CreateAppError("Wishlist not found", 404));
  }

  const productInWishlist = wishlist.products.some(
    (item) => (item?._id ? item._id.toString() : item.toString()) === productId
  );

  if (!productInWishlist) {
    return next(new CreateAppError("Product not found in wishlist", 404));
  }

  const updatedWishlist = await WishlistModel.findOneAndUpdate(
    { user: userId },
    { $pull: { products: productId } },
    { new: true, runValidators: true }
  ).populate("products");

  res.status(200).json({
    success: true,
    message: "Product removed from wishlist successfully",
    data: updatedWishlist,
  });
});

export const getMyWishlist = asyncHandler(async (req, res, next) => {
  const userId = req.user?._id;

  if (!userId) {
    return next(new CreateAppError("User identifier is required", 401));
  }

  let wishlist = await WishlistModel.findOne({ user: userId }).populate("products");

  if (!wishlist) {
    const createdWishlist = await WishlistModel.create({ user: userId, products: [] });
    wishlist = await WishlistModel.findById(createdWishlist._id).populate("products");

    return res.status(201).json({
      success: true,
      message: "Wishlist created successfully",
      count: wishlist.products.length,
      data: wishlist,
    });
  }

  res.status(200).json({
    success: true,
    count: wishlist.products.length,
    data: wishlist,
  });
});

export const clearWishlist = asyncHandler(async (req, res, next) => {
  const userId = req.user?._id;

  if (!userId) {
    return next(new CreateAppError("User identifier is required", 401));
  }

  const wishlist = await WishlistModel.findOneAndUpdate(
    { user: userId },
    { $set: { products: [] } },
    { new: true, runValidators: true }
  ).populate("products");

  if (!wishlist) {
    return next(new CreateAppError("Wishlist not found", 404));
  }

  res.status(200).json({
    success: true,
    message: "Wishlist cleared successfully",
    data: wishlist,
  });
});