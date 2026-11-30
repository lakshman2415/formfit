/**
 * Browser-side image decoding and canvas normalization helpers.
 * Handles EXIF phone orientation (via createImageBitmap / CSS image-orientation),
 * transparent backgrounds (filled with white), and safe mobile canvas bounds.
 */

const MAX_CANVAS_SIDE = 3600;
const MAX_CANVAS_PIXELS = 12_000_000;

export interface DecodedRaster {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  originalWidth: number;
  originalHeight: number;
}

export interface ImageDimensions {
  width: number;
  height: number;
}

function getTargetDimensions(
  width: number,
  height: number
): { targetWidth: number; targetHeight: number } {
  let scale = 1;
  if (width > MAX_CANVAS_SIDE || height > MAX_CANVAS_SIDE) {
    scale = Math.min(scale, MAX_CANVAS_SIDE / Math.max(width, height));
  }
  if (width * height * scale * scale > MAX_CANVAS_PIXELS) {
    scale = Math.min(
      scale,
      Math.sqrt(MAX_CANVAS_PIXELS / (width * height))
    );
  }
  return {
    targetWidth: Math.max(1, Math.round(width * scale)),
    targetHeight: Math.max(1, Math.round(height * scale)),
  };
}

async function loadViaImgElement(file: File): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = "async";
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () =>
        reject(new Error(`Unable to decode "${file.name}".`));
      img.src = url;
    });
    if (img.naturalWidth <= 0 || img.naturalHeight <= 0) {
      throw new Error(`Image "${file.name}" has invalid dimensions.`);
    }
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Validates that a file can be decoded as an image and returns its upright dimensions.
 */
export async function probeImageDimensions(
  file: File
): Promise<ImageDimensions> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file, {
        imageOrientation: "from-image",
      });
      try {
        if (bitmap.width <= 0 || bitmap.height <= 0) {
          throw new Error(`Image "${file.name}" has zero dimensions.`);
        }
        return { width: bitmap.width, height: bitmap.height };
      } finally {
        bitmap.close();
      }
    } catch {
      // Fallback to <img> element in case options or format behaved differently
    }
  }

  const img = await loadViaImgElement(file);
  return { width: img.naturalWidth, height: img.naturalHeight };
}

/**
 * Decodes an image file onto a fresh canvas filled with a solid background (default white).
 */
export async function decodeImageToCanvas(
  file: File,
  backgroundColor: string = "#ffffff"
): Promise<DecodedRaster> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file, {
        imageOrientation: "from-image",
      });
      try {
        if (bitmap.width <= 0 || bitmap.height <= 0) {
          throw new Error(`Image "${file.name}" has invalid dimensions.`);
        }
        const { targetWidth, targetHeight } = getTargetDimensions(
          bitmap.width,
          bitmap.height
        );
        const canvas = document.createElement("canvas");
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          throw new Error("Could not initialize 2D canvas context.");
        }
        if (backgroundColor !== "transparent") {
          ctx.fillStyle = backgroundColor;
          ctx.fillRect(0, 0, targetWidth, targetHeight);
        }
        ctx.drawImage(bitmap, 0, 0, targetWidth, targetHeight);
        return {
          canvas,
          width: targetWidth,
          height: targetHeight,
          originalWidth: bitmap.width,
          originalHeight: bitmap.height,
        };
      } finally {
        bitmap.close();
      }
    } catch {
      // Fallback to HTMLImageElement
    }
  }

  const img = await loadViaImgElement(file);
  const { targetWidth, targetHeight } = getTargetDimensions(
    img.naturalWidth,
    img.naturalHeight
  );
  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Could not initialize 2D canvas context.");
  }
  if (backgroundColor !== "transparent") {
    ctx.fillStyle = backgroundColor;
    ctx.fillRect(0, 0, targetWidth, targetHeight);
  }
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
  return {
    canvas,
    width: targetWidth,
    height: targetHeight,
    originalWidth: img.naturalWidth,
    originalHeight: img.naturalHeight,
  };
}

export function releaseCanvas(canvas: HTMLCanvasElement): void {
  canvas.width = 0;
  canvas.height = 0;
}

export function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality?: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Browser failed to encode the image."));
          return;
        }
        resolve(blob);
      },
      mimeType,
      quality
    );
  });
}
