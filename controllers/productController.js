import mongoose from "mongoose";
import ProductModel from "../models/productModel.js";
import asyncHandler from "../utils/asyncHandler.js";
import { CreateAppError } from "../middleware/errorHandler.js";
import { uploadProductImages, deleteProductImages } from "../utils/cloudinaryHelper.js";

const parseStringList = (input) => {
  if (!input) return [];
  if (Array.isArray(input)) {
    return input.flatMap((item) => parseStringList(item));
  }

  const trimmed = String(input).trim();
  if (!trimmed) return [];

  if (trimmed.startsWith("[")) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return parsed.map((item) => String(item).trim()).filter(Boolean);
      }
    } catch {
      // Fallback to comma-separated parsing if not valid JSON
    }
  }

  return trimmed
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
};

const normalizeTags = (tags) => parseStringList(tags);

// @desc    Create a new product and upload images to Cloudinary
// @route   POST /products
// @access  Private/Admin
export const createProduct = asyncHandler(async (req, res, next) => {
  const files = Array.isArray(req.files) ? req.files : [];

  if (files.length < 1 || files.length > 5) {
    return next(new CreateAppError("Product must have between 1 and 5 images", 400));
  }

  const uploadedImages = await uploadProductImages(files);

  try {
    const payload = {
      ...req.body,
      images: uploadedImages,
      createdBy: req.user._id,
    };

    if (req.body.tags !== undefined) {
      payload.tags = normalizeTags(req.body.tags);
    }

    const product = await ProductModel.create(payload);

    res.status(201).json({
      success: true,
      message: "Product created successfully",
      data: product,
    });
  } catch (err) {
    await deleteProductImages(uploadedImages);
    return next(err);
  }
});

// @desc    Get all products
// @route   GET /products
// @access  Public
export const getAllProducts = asyncHandler(async (req, res) => {
  const products = await ProductModel.find().sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    results: products.length,
    data: products,
  });
});


export const getProductById = asyncHandler(async (req, res, next) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new CreateAppError("Invalid product ID", 400));
  }

  const product = await ProductModel.findById(id);

  if (!product) {
    return next(new CreateAppError("Product not found", 404));
  }

  res.status(200).json({
    success: true,
    data: product,
  });
});

export const updateProduct = asyncHandler(async (req, res, next) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new CreateAppError("Invalid product ID", 400));
  }

  const product = await ProductModel.findById(id);

  if (!product) {
    return next(new CreateAppError("Product not found", 404));
  }

  const { replaceImages, removeImageIds, ...restBody } = req.body;

  const effectivePrice = restBody.price !== undefined ? restBody.price : product.price;
  if (restBody.discountPrice !== undefined && restBody.discountPrice > effectivePrice) {
    return next(new CreateAppError("Discount price cannot exceed product price", 400));
  }

  const files = Array.isArray(req.files) ? req.files : [];
  const shouldReplaceAll = replaceImages === true || replaceImages === "true";
  const idsToRemove = removeImageIds !== undefined ? parseStringList(removeImageIds) : [];

  let updatedImages = [...(product.images || [])];
  let imagesToDeleteFromCloud = [];
  let newlyUploadedImages = [];

  if (files.length > 0) {
    newlyUploadedImages = await uploadProductImages(files);

    if (shouldReplaceAll) {
      imagesToDeleteFromCloud = [...(product.images || [])];
      updatedImages = newlyUploadedImages;
    } else {
      updatedImages = [...updatedImages, ...newlyUploadedImages];
    }
  }

  if (idsToRemove.length > 0 && !shouldReplaceAll) {
    const kept = [];
    for (const img of updatedImages) {
      if (idsToRemove.includes(img.public_id)) {
        imagesToDeleteFromCloud.push(img);
      } else {
        kept.push(img);
      }
    }
    updatedImages = kept;
  }

  if (updatedImages.length < 1 || updatedImages.length > 5) {
    await deleteProductImages(newlyUploadedImages);
    return next(new CreateAppError("Product must have between 1 and 5 images", 400));
  }

  Object.assign(product, restBody);
  if (req.body.tags !== undefined) {
    product.tags = normalizeTags(req.body.tags);
  }
  product.images = updatedImages;

  try {
    await product.save();
  } catch (err) {
    await deleteProductImages(newlyUploadedImages);
    return next(err);
  }

  if (imagesToDeleteFromCloud.length > 0) {
    await deleteProductImages(imagesToDeleteFromCloud);
  }

  res.status(200).json({
    success: true,
    message: "Product updated successfully",
    data: product,
  });
});
export const deleteProduct = asyncHandler(async (req, res, next) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new CreateAppError("Invalid product ID", 400));
  }

  const product = await ProductModel.findById(id);

  if (!product) {
    return next(new CreateAppError("Product not found", 404));
  }

  const imagesToDelete = [...(product.images || [])];

  await product.deleteOne();

  if (imagesToDelete.length > 0) {
    try {
      await deleteProductImages(imagesToDelete);
    } catch (cloudErr) {
      console.error("Failed to delete product images from Cloudinary:", cloudErr);
    }
  }

  res.status(200).json({
    success: true,
    message: "Product deleted successfully",
  });
});