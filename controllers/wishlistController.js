import { WishlistModel } from "../models/wishlistModel.js";
import ProductModel from "../models/productModel.js";
import asyncHandler from "../utils/asyncHandler.js";
import { CreateAppError } from "../middleware/errorHandler.js";

// 1. إضافة منتج إلى قائمة الرغبات: POST /wishlists/add/:productId
export const addToWishlist = asyncHandler(async (req, res, next) => {
  const { productId } = req.params;
  const userId = req.user._id;

  const productExists = await ProductModel.findById(productId);
  if (!productExists) {
    return next(new CreateAppError("Product not found", 404));
  }

  const wishlist = await WishlistModel.findOneAndUpdate(
    { user: userId },
    { $addToSet: { products: productId } },
    { new: true, upsert: true }
  ).populate("products");

  res.status(200).json({
    success: true,
    message: "Product added to wishlist successfully",
    data: wishlist,
  });
});

// 2. إزالة منتج من قائمة الرغبات: DELETE /wishlists/remove/:productId
export const removeFromWishlist = asyncHandler(async (req, res, next) => {
  const { productId } = req.params;
  const userId = req.user._id;

  const wishlist = await WishlistModel.findOneAndUpdate(
    { user: userId },
    { $pull: { products: productId } },
    { new: true }
  ).populate("products");

  if (!wishlist) {
    return next(new CreateAppError("Wishlist not found", 404));
  }

  res.status(200).json({
    success: true,
    message: "Product removed from wishlist successfully",
    data: wishlist,
  });
});

// 3. عرض قائمة رغبات المستخدم الحالية: GET /wishlists/my
export const getMyWishlist = asyncHandler(async (req, res, next) => {
  const userId = req.user._id;

  let wishlist = await WishlistModel.findOne({ user: userId }).populate("products");

  if (!wishlist) {
    wishlist = await WishlistModel.create({ user: userId, products: [] });
  }

  res.status(200).json({
    success: true,
    count: wishlist.products.length,
    data: wishlist,
  });
});

// 4. تفريغ قائمة الرغبات بالكامل: DELETE /wishlists/clear
export const clearWishlist = asyncHandler(async (req, res, next) => {
  const userId = req.user._id;

  const wishlist = await WishlistModel.findOneAndUpdate(
    { user: userId },
    { $set: { products: [] } },
    { new: true }
  );

  if (!wishlist) {
    return next(new CreateAppError("Wishlist not found", 404));
  }

  res.status(200).json({
    success: true,
    message: "Wishlist cleared successfully",
    data: wishlist,
  });
});