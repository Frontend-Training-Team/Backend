import { uploadToCloudinary, deleteFromCloudinary } from "./uploadToCloudinary.js";

export const uploadProductImages = async (files = [], folder = "lamsa/products") => {
  if (!Array.isArray(files) || files.length === 0) {
    return [];
  }

  const results = await Promise.allSettled(
    files.map((file) => uploadToCloudinary(file.buffer, folder))
  );

  const succeeded = results
    .filter((r) => r.status === "fulfilled")
    .map((r) => r.value);

  const failed = results.filter((r) => r.status === "rejected");

  if (failed.length > 0) {
    await Promise.allSettled(
      succeeded
        .map((item) => item?.PUBLIC_ID || item?.public_id || item?.publicId)
        .filter(Boolean)
        .map((PUBLIC_ID) => deleteFromCloudinary(PUBLIC_ID))
    );
    throw failed[0].reason;
  }
return succeeded.map((item) => ({
  url: item.url,
  public_id: item.PUBLIC_ID || item.public_id || item.publicId,
}));
};
export const deleteProductImages = async (images = []) => {
  const list = Array.isArray(images) ? images : images ? [images] : [];
  if (list.length === 0) {
    return [];
  }

  return Promise.allSettled(
    list
      .map((img) =>
        typeof img === "string"
          ? img
          : img?.public_id || img?.PUBLIC_ID || img?.publicId
      )
      .filter(Boolean)
      .map((publicId) => deleteFromCloudinary(publicId))
  );
};

export { uploadToCloudinary, deleteFromCloudinary };