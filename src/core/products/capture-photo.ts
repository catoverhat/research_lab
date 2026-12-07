// Reduces a phone photo in the browser before it is uploaded (docs/product-capture.md, decision 11):
// the long side to 2048 px at most and JPEG at 0.8, which keeps a nutrition label readable. A photo the
// browser cannot read (an iPhone's HEIC outside Safari) or that would not get smaller goes up as it is.

/** The private bucket of the capture photos, under '<owner_id>/<capture id>/'. */
export const CAPTURE_BUCKET = "product-captures";

// The long side of a reduced photo, in px.
const MAX_SIDE = 2048;
const QUALITY = 0.8;

/** The size that fits `max` on the long side, keeping the proportions; a smaller photo stays as it is. */
export function fitWithin(width: number, height: number, max = MAX_SIDE) {
  const scale = Math.min(1, max / Math.max(width, height));
  return {
    width: Math.round(width * scale),
    height: Math.round(height * scale),
  };
}

// The types the product-captures bucket accepts, with their file extension.
const extensions: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
  "image/heif": "heif",
};

/** «foto-2.jpg»: the name of the photo of a slot (0-based) in its capture's folder; null if the bucket would refuse its type. */
export function photoName(slot: number, type: string) {
  const extension = extensions[type];
  return extension ? `foto-${slot + 1}.${extension}` : null;
}

export type Photo = { blob: Blob; reduced: boolean };

/** The photo to upload: reduced when the browser can, the original otherwise. */
export async function reducePhoto(file: File): Promise<Photo> {
  try {
    // Straightened by its EXIF orientation; re-encoding also drops its metadata (the GPS location).
    const bitmap = await createImageBitmap(file, {
      imageOrientation: "from-image",
    });
    const { width, height } = fitWithin(bitmap.width, bitmap.height);
    const canvas = new OffscreenCanvas(width, height);
    const context = canvas.getContext("2d");
    if (!context) return { blob: file, reduced: false };
    context.imageSmoothingQuality = "high";
    context.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();
    const blob = await canvas.convertToBlob({
      type: "image/jpeg",
      quality: QUALITY,
    });
    // A browser that cannot encode JPEG hands back a PNG without saying so.
    if (blob.type !== "image/jpeg" || blob.size >= file.size)
      return { blob: file, reduced: false };
    return { blob, reduced: true };
  } catch {
    return { blob: file, reduced: false };
  }
}
