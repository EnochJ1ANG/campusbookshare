/**
 * Pure client-side image compression helper for Vercel serverless deployment.
 * Resizes uploaded book photos on an HTML canvas (max width 800px, JPEG quality 0.75)
 * and returns a compact Base64 Data URL (`data:image/jpeg;base64,...`) suitable for PostgreSQL storage.
 */
import { ALLOWED_UPLOAD_TYPES, MAX_UPLOAD_BYTES } from "@/lib/constraints";

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("Failed to read image file."));
    };
    reader.onerror = () => reject(new Error("Failed to read image file."));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Failed to decode image file."));
    img.src = src;
  });
}

export async function compressImageToDataUrl(
  file: File,
  maxWidth = 800,
  quality = 0.75
): Promise<string> {
  if (!ALLOWED_UPLOAD_TYPES.has(file.type)) {
    throw new Error("Unsupported image format. Please upload JPEG, PNG, or WebP.");
  }
  if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
    throw new Error("Image size must be between 1 byte and 5 MB.");
  }

  const rawDataUrl = await readAsDataUrl(file);
  try {
    const img = await loadImage(rawDataUrl);
    const scale = img.width > maxWidth ? maxWidth / img.width : 1;
    const targetW = Math.max(1, Math.round(img.width * scale));
    const targetH = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return rawDataUrl;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);

    return canvas.toDataURL("image/jpeg", quality);
  } catch {
    // Fallback to raw Data URL if canvas decode is unavailable
    return rawDataUrl;
  }
}
