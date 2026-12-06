import { WishlistModel } from "../models/wishlistModel.js";
import ProductModel from "../models/productModel.js";
import asyncHandler from "../utils/asyncHandler.js";
import { CreateAppError } from "../middleware/errorHandler.js";

export const getMyWishlist = asyncHandler(async (req, res, next) => {
  const userId = req.user?._id;
  if (!userId) {
    return next(new CreateAppError("User identifier is required", 401));
  }

  let wishlist = await WishlistModel.findOne({ user: userId }).populate(
    "products"
  );

  if (!wishlist) {
    const createdWishlist = await WishlistModel.create({
      user: userId,
      products: [],
    });
    wishlist = await WishlistModel.findById(createdWishlist._id).populate(
      "products"
    );
  }

  const products = wishlist.products || [];

  return res.status(200).json({
    success: true,
    totalProducts: products.length,
    wishlist,
  });
});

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

  let wishlist = await WishlistModel.findOne({ user: userId });
  let isNewWishlist = false;

  if (!wishlist) {
    wishlist = await WishlistModel.create({
      user: userId,
      products: [productId],
    });
    isNewWishlist = true;
  } else {
    const alreadyExists = wishlist.products.some(
      (item) =>
        (item?._id ? item._id.toString() : item.toString()) ===
        productId.toString()
    );

    if (alreadyExists) {
      await wishlist.populate("products");
      return res.status(200).json({
        success: true,
        message: "Product already in wishlist",
        wishlist,
      });
    }

    wishlist.products.push(productId);
    await wishlist.save();
  }

  await wishlist.populate("products");

  return res.status(isNewWishlist ? 201 : 200).json({
    success: true,
    message: isNewWishlist
      ? "Wishlist created and product added successfully"
      : "Product added to wishlist successfully",
    wishlist,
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
    (item) =>
      (item?._id ? item._id.toString() : item.toString()) ===
      productId.toString()
  );

  if (!productInWishlist) {
    return next(new CreateAppError("Product not found in wishlist", 404));
  }

  const updatedWishlist = await WishlistModel.findOneAndUpdate(
    { user: userId },
    { $pull: { products: productId } },
    { new: true, runValidators: true }
  ).populate("products");

  return res.status(200).json({
    success: true,
    message: "Product removed from wishlist successfully",
    wishlist: updatedWishlist,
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

  return res.status(200).json({
    success: true,
    message: "Wishlist cleared successfully",
    wishlist,
  });
});