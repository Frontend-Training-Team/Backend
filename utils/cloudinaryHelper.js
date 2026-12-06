import { uploadToCloudinary, deleteFromCloudinary } from "./uploadToCloudinary.js";

export const uploadProductImages = async (files = [], folder = "lamsa/products") => {
  if (!Array.isArray(files) || files.length === 0) {
    return [];
  }

  const uploaded = await Promise.all(
    files.map((file) => uploadToCloudinary(file.buffer, folder))
  );

  return uploaded.map((item) => ({
    url: item.url,
    public_id: item.publicId,
  }));
};

export const deleteProductImages = async (images = []) => {
  if (!Array.isArray(images) || images.length === 0) {
    return [];
  }

  return Promise.all(
    images
      .map((img) => img?.public_id || img?.publicId)
      .filter(Boolean)
      .map((publicId) => deleteFromCloudinary(publicId))
  );
};

export { uploadToCloudinary, deleteFromCloudinary };