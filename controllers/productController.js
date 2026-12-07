import ProductModel from "../models/productModel.js";
import {
  uploadToCloudinary,
  deleteFromCloudinary,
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
export const createProduct = async (req, res, next) => {
  try {
    const files = Array.isArray(req.files) ? req.files : [];
    if (files.length < 1 || files.length > 4) {
      return res.status(400).json({ message: "Product must have between 1 and 4 images" });
    }

    const sku = req.body.sku ? String(req.body.sku).trim() : "";
    if (sku) {
      const existingSku = await ProductModel.findOne({ sku }).lean();
      if (existingSku) {
        return res.status(400).json({ message: "SKU already exists" });
      }
    }

    const uploadedImages = [];
    for (const file of files) {
      const uploaded = await uploadToCloudinary(file.buffer);
      uploadedImages.push({
        url: uploaded.url,
        public_id: uploaded.public_id,
      });
    }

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
      return res.status(201).json(product);
    } catch (dbError) {
      for (const img of uploadedImages) {
        await deleteFromCloudinary(img.public_id);
      }
      throw dbError;
    }
  } catch (err) {
    next(err);
  }
};

// GET /products
export const getAllProducts = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
    const skip = (page - 1) * limit;

    const filter = { isActive: true };
    const [products, total] = await Promise.all([
      ProductModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      ProductModel.countDocuments(filter),
    ]);

    return res.status(200).json({
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      data: products,
    });
  } catch (err) {
    next(err);
  }
};

// GET /products/:id
export const getProductById = async (req, res, next) => {
  try {
    const product = await ProductModel.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }
    return res.status(200).json(product);
  } catch (err) {
    next(err);
  }
};

// PATCH /products/update/:id
export const updateProduct = async (req, res, next) => {
  try {
    const product = await ProductModel.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    const { deletedImages, ...restBody } = req.body;

    const effectivePrice = restBody.price !== undefined ? restBody.price : product.price;
    if (
      restBody.discountPrice !== undefined &&
      restBody.discountPrice !== null &&
      restBody.discountPrice > effectivePrice
    ) {
      return res.status(400).json({ message: "Discount price cannot exceed product price" });
    }

    const sku = restBody.sku ? String(restBody.sku).trim() : "";
    if (sku && sku !== product.sku) {
      const existingSku = await ProductModel.findOne({
        sku,
        _id: { $ne: product._id },
      }).lean();
      if (existingSku) {
        return res.status(400).json({ message: "SKU already exists" });
      }
    }

    const files = Array.isArray(req.files) ? req.files : [];
    const idsToDelete = deletedImages !== undefined ? parseStringList(deletedImages) : [];

    const currentImages = product.images || [];
    const remainingImages = currentImages.filter((img) => !idsToDelete.includes(img.public_id));
    const imagesToDeleteFromCloud = currentImages.filter((img) => idsToDelete.includes(img.public_id));

    const finalCount = remainingImages.length + files.length;
    if (finalCount < 1 || finalCount > 4) {
      return res.status(400).json({ message: "Product must have between 1 and 4 images" });
    }

    const newlyUploadedImages = [];
    for (const file of files) {
      const uploaded = await uploadToCloudinary(file.buffer);
      newlyUploadedImages.push({
        url: uploaded.url,
        public_id: uploaded.public_id,
      });
    }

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
      for (const img of newlyUploadedImages) {
        await deleteFromCloudinary(img.public_id);
      }
      throw saveError;
    }

    for (const img of imagesToDeleteFromCloud) {
      await deleteFromCloudinary(img.public_id);
    }

    return res.status(200).json(product);
  } catch (err) {
    next(err);
  }
};

// DELETE /products/:id
export const deleteProduct = async (req, res, next) => {
  try {
    const product = await ProductModel.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    const imagesToDelete = [...(product.images || [])];
    await product.deleteOne();

    for (const img of imagesToDelete) {
      await deleteFromCloudinary(img.public_id);
    }

    return res.status(200).json({ message: "Product deleted successfully" });
  } catch (err) {
    next(err);
  }
};