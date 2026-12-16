import { WishlistModel } from "../models/wishlistModel.js";
import ProductModel from "../models/productModel.js";
import asyncHandler from "../utils/asyncHandler.js";
import { CreateAppError } from "../middleware/errorHandler.js";
import { UserModel } from "../models/userModel.js";

export const getMyWishlist = asyncHandler(async (req, res, next) => {
  const userId = req.user?._id;
  if (!userId) {
    return next(new CreateAppError("User identifier is required", 401));
  }

  let wishlist = await WishlistModel.findOne({ user: userId }).populate("products");

  if (!wishlist) {
    const createdWishlist = await WishlistModel.create({
      user: userId,
      products: [],
    });
    wishlist = await WishlistModel.findById(createdWishlist._id).populate("products");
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
  let wasEmptyBeforeAdd = false;

  if (!wishlist) {
    wasEmptyBeforeAdd = true;
    wishlist = await WishlistModel.create({
      user: userId,
      products: [productId],
    });
  } else {
    wasEmptyBeforeAdd = wishlist.products.length === 0;

    const alreadyExists = wishlist.products.some(
      (item) =>
        (item?._id ? item._id.toString() : item.toString()) ===
        productId.toString()
    );

    if (alreadyExists) {
      await UserModel.findByIdAndUpdate(userId, {
        $addToSet: { wishlist: productId },
      });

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

  await UserModel.findByIdAndUpdate(userId, {
    $addToSet: { wishlist: productId },
  });

  await wishlist.populate("products");

  return res.status(wasEmptyBeforeAdd ? 201 : 200).json({
    success: true,
    message: wasEmptyBeforeAdd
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

  await UserModel.findByIdAndUpdate(userId, {
    $pull: { wishlist: productId },
  });

  return res.status(200).json({
    success: true,
    message: "Product removed from wishlist successfully",
    wishlist: updatedWishlist,
  });
});

export const clearWishlist = asyncHandler(async (req, res, next) => {
  const userId = req.user?._id || req.user?.id;
  if (!userId) {
    return next(new CreateAppError("User identifier is required", 401));
  }

  const existingWishlist = await WishlistModel.findOne({ user: userId });
  const existingUser = await UserModel.findById(userId).select("wishlist");

  const hasWishlistProducts = Array.isArray(existingWishlist?.products) && existingWishlist.products.length > 0;
  const hasUserWishlistItems = Array.isArray(existingUser?.wishlist) && existingUser.wishlist.length > 0;

  if (!existingWishlist || (!hasWishlistProducts && !hasUserWishlistItems)) {
    return next(new CreateAppError("Wishlist not found", 404));
  }

  const wishlist = await WishlistModel.findOneAndUpdate(
    { user: userId },
    { $set: { products: [] } },
    { new: true }
  );

  await UserModel.findByIdAndUpdate(
    userId,
    { $set: { wishlist: [] } }
  );

  return res.status(200).json({
    success: true,
    message: "Wishlist cleared successfully",
    wishlist,
  });
});