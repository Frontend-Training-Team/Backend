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
                    PUBLIC_ID: result.public_id,
                });
            }
        );

        Readable.from(buffer).pipe(stream);
    });
};

// Delete image from Cloudinary by PUBLIC_ID
export const deleteFromCloudinary = async (PUBLIC_ID) => {
    if (!PUBLIC_ID) return null;
    return await cloudinary.uploader.destroy(PUBLIC_ID);
};