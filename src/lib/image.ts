/** Longest side of a stored logo, in pixels. */
export const LOGO_SIZE = 128;
/** Upper limit for a stored logo (Firestore documents are capped at 1 MiB). */
export const MAX_LOGO_BYTES = 150_000;

/**
 * Turns an uploaded image (PNG, JPG, WebP, GIF, SVG…) into a small WebP/PNG
 * data URL, at most LOGO_SIZE px on its longest side, to store on the bank.
 */
export async function fileToLogoDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Please choose an image file.");
  if (file.size > 10_000_000) throw new Error("That image is larger than 10 MB.");

  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("This image could not be read."));
      el.src = url;
    });
    // SVGs without a size report 0; draw them at full logo size.
    const w = img.naturalWidth || LOGO_SIZE;
    const h = img.naturalHeight || LOGO_SIZE;
    const scale = Math.min(1, LOGO_SIZE / Math.max(w, h));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("This browser can't process images.");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    // WebP keeps transparency and is small; older browsers fall back to PNG.
    let data = canvas.toDataURL("image/webp", 0.9);
    if (!data.startsWith("data:image/webp")) data = canvas.toDataURL("image/png");
    if (data.length > MAX_LOGO_BYTES) throw new Error("The logo is too large after resizing.");
    return data;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** True for an https:// address or an image data URL produced above. */
export function isValidLogo(value: string): boolean {
  return /^https:\/\/\S+$/i.test(value) || /^data:image\/(webp|png|jpeg|gif);base64,/.test(value);
}
