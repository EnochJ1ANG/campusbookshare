import { ALLOWED_UPLOAD_TYPES, MAX_UPLOAD_BYTES } from "@/lib/constraints";

/**
 * Serverless-safe upload helper (no local filesystem writes).
 * Validates the uploaded image and returns a Base64 Data URL for PostgreSQL storage.
 */
export async function saveUploadedImage(file: File): Promise<string> {
  if (!ALLOWED_UPLOAD_TYPES.has(file.type)) {
    throw new Error("Unsupported image format. Please upload JPEG, PNG, or WebP.");
  }
  if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
    throw new Error("Image size must be between 1 byte and 5 MB.");
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const base64 = buffer.toString("base64");
  return `data:${file.type};base64,${base64}`;
}
