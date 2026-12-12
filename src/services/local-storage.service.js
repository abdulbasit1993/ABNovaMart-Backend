const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const UPLOAD_DIR = path.join(process.cwd(), "uploads", "products");

async function uploadImageBuffer(buffer, originalname) {
  // Ensure upload directory exists
  await fs.promises.mkdir(UPLOAD_DIR, { recursive: true });

  // Generate unique filename
  const extension = path.extname(originalname).toLowerCase();
  const filename = `${crypto.randomUUID()}${extension}`;

  const filePath = path.join(UPLOAD_DIR, filename);

  // Save the image locally
  await fs.promises.writeFile(filePath, buffer);

  // Return publicly accessible image URL
  const url = `${process.env.BASE_URL}/uploads/products/${filename}`;

  return {
    url,
    public_id: filename,
  };
}

async function deleteImage(imageUrl) {
  try {
    const filename = path.basename(new URL(imageUrl).pathname);

    // Prevent deleting files outside the products directory
    if (!filename || filename === "." || filename === "..") {
      throw new Error("Invalid image filename");
    }
    const filePath = path.join(UPLOAD_DIR, filename);

    await fs.promises.unlink(filePath);

    return { success: true };
  } catch (error) {
    if (error.code === "ENOENT") {
      return { success: true, message: "Image already deleted" };
    }
    console.error("Local image deletion error: ", error);

    return {
      success: false,
      message: error.message,
    };
  }
}

module.exports = {
  uploadImageBuffer,
  deleteImage,
};
