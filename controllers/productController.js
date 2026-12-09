import ProductModel from "../models/productModel.js";
import asyncHandler from "../utils/asyncHandler.js";
import { CreateAppError } from "../middleware/errorHandler.js";
import {
  uploadProductImages,
  deleteProductImages,
} from "../utils/uploadToCloudinary.js";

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
      // Fallback to comma-separated values
    }
  }

  return trimmed
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
};

// POST /products
export const createProduct = asyncHandler(async (req, res) => {
  const files = Array.isArray(req.files) ? req.files : [];

  if (files.length < 1 || files.length > 4) {
    throw new CreateAppError("Product must have between 1 and 4 images", 400);
  }

  const sku = req.body.sku ? String(req.body.sku).trim() : "";
  if (sku) {
    const existingSku = await ProductModel.findOne({ sku }).lean();
    if (existingSku) {
      throw new CreateAppError("SKU already exists", 400);
    }
  }

  const uploadedImages = await uploadProductImages(files);

  try {
    const payload = {
      ...req.body,
      ...(sku ? { sku } : {}),
      images: uploadedImages,
      createdBy: req.user._id,
    };

    if (req.body.tags !== undefined) {
      payload.tags = parseStringList(req.body.tags);
    }

    const product = await ProductModel.create(payload);

    return res.status(201).json({
      success: true,
      data: product,
    });
  } catch (dbError) {
    try {
      await deleteProductImages(uploadedImages.map((img) => img.public_id));
    } catch {
      // Ignore cleanup error so original database error is preserved
    }
    throw dbError;
  }
});

// GET /products
export const getAllProducts = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
  const skip = (page - 1) * limit;

  const filter = { isActive: true };
  const [products, total] = await Promise.all([
    ProductModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    ProductModel.countDocuments(filter),
  ]);

  return res.status(200).json({
    success: true,
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
    data: products,
  });
});

// GET /products/:id
export const getProductById = asyncHandler(async (req, res) => {
  const product = await ProductModel.findById(req.params.id);
  if (!product) {
    throw new CreateAppError("Product not found", 404);
  }

  return res.status(200).json({
    success: true,
    data: product,
  });
});

// PATCH /products/update/:id
export const updateProduct = asyncHandler(async (req, res) => {
  const product = await ProductModel.findById(req.params.id);
  if (!product) {
    throw new CreateAppError("Product not found", 404);
  }

  const { deletedImages, ...restBody } = req.body;

  const effectivePrice =
    restBody.price !== undefined ? restBody.price : product.price;
  if (
    restBody.discountPrice !== undefined &&
    restBody.discountPrice !== null &&
    restBody.discountPrice > effectivePrice
  ) {
    throw new CreateAppError(
      "Discount price cannot exceed product price",
      400
    );
  }

  const sku = restBody.sku ? String(restBody.sku).trim() : "";
  if (sku && sku !== product.sku) {
    const existingSku = await ProductModel.findOne({
      sku,
      _id: { $ne: product._id },
    }).lean();
    if (existingSku) {
      throw new CreateAppError("SKU already exists", 400);
    }
  }

  const files = Array.isArray(req.files) ? req.files : [];
  const idsToDelete =
    deletedImages !== undefined ? parseStringList(deletedImages) : [];

  const currentImages = product.images || [];
  const remainingImages = currentImages.filter(
    (img) => !idsToDelete.includes(img.public_id)
  );
  const removedImages = currentImages.filter((img) =>
    idsToDelete.includes(img.public_id)
  );

  const finalCount = remainingImages.length + files.length;
  if (finalCount < 1 || finalCount > 4) {
    throw new CreateAppError("Product must have between 1 and 4 images", 400);
  }

  const newlyUploadedImages = await uploadProductImages(files);

  Object.assign(product, restBody);
  if (sku) {
    product.sku = sku;
  }
  if (req.body.tags !== undefined) {
    product.tags = parseStringList(req.body.tags);
  }
  product.images = [...remainingImages, ...newlyUploadedImages];

  try {
    await product.save();
  } catch (saveError) {
    try {
      await deleteProductImages(newlyUploadedImages.map((img) => img.public_id));
    } catch {
      // Ignore cleanup error so original save error is preserved
    }
    throw saveError;
  }

  if (removedImages.length > 0) {
    try {
      await deleteProductImages(removedImages.map((img) => img.public_id));
    } catch {
      // Avoid failing the request if deleting old cloud images fails
    }
  }

  return res.status(200).json({
    success: true,
    data: product,
  });
});

// DELETE /products/:id
export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await ProductModel.findById(req.params.id);
  if (!product) {
    throw new CreateAppError("Product not found", 404);
  }

  const imagesToDelete = [...(product.images || [])];
  await product.deleteOne();

  try {
    await deleteProductImages(imagesToDelete.map((img) => img.public_id));
  } catch {
    // Keep response successful even if Cloudinary cleanup fails after DB deletion
  }

  return res.status(200).json({
    success: true,
    message: "Product deleted successfully",
  });
});