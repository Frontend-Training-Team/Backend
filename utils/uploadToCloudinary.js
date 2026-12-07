import { Readable } from "stream";
import cloudinary from "../config/cloudinary.js";

// Upload single buffer to Cloudinary
export const uploadToCloudinary = (buffer, folder = "lamsa/products") => {
  return new Promise((resolve, reject) => {
    if (!buffer) {
      return reject(new Error("File buffer is required for Cloudinary upload"));
    }

    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "image",
      },
      (error, result) => {
        if (error) return reject(error);
        resolve({
          url: result.secure_url,
          public_id: result.public_id,
        });
      }
    );

    Readable.from(buffer).pipe(stream);
  });
};

// Delete single image from Cloudinary by public_id
export const deleteFromCloudinary = async (publicId) => {
  if (!publicId) return null;
  return await cloudinary.uploader.destroy(publicId);
};

// Upload up to 4 product images and clean up on partial failure
export const uploadProductImages = async (files = [], folder = "lamsa/products") => {
  if (!Array.isArray(files) || files.length === 0) return [];
  if (files.length > 4) throw new Error("Maximum 4 images allowed");

  const results = await Promise.allSettled(
    files.map((file) => uploadToCloudinary(file.buffer, folder))
  );

  const uploaded = results
    .filter((r) => r.status === "fulfilled")
    .map((r) => r.value);
  const failed = results.filter((r) => r.status === "rejected");

  if (failed.length > 0) {
    await Promise.allSettled(
      uploaded.map((img) => deleteFromCloudinary(img.public_id))
    );
    throw failed[0].reason;
  }

  return uploaded;
};

// Delete multiple images from Cloudinary by public_id list
export const deleteProductImages = async (publicIds = []) => {
  const ids = (Array.isArray(publicIds) ? publicIds : [publicIds]).filter(Boolean);
  if (ids.length === 0) return [];

  const results = await Promise.allSettled(
    ids.map((id) => deleteFromCloudinary(id))
  );
  const failed = results.filter((r) => r.status === "rejected");
  if (failed.length > 0) throw failed[0].reason;

  return results.map((r) => r.value);
};