import {
  canvasToBlob,
  decodeImageToCanvas,
  releaseCanvas,
} from "./image-decode";

export type OutputImageFormat = "image/jpeg" | "image/webp" | "image/png";

export interface CompressImageResult {
  blob: Blob;
  width: number;
  height: number;
  qualityUsed: number;
  reachedTarget: boolean;
}

/**
 * Compresses an image toward a target byte size using binary search over JPEG/WebP quality,
 * with optional mild downscaling only if quality reduction alone cannot reach the target.
 */
export async function compressImageToTarget(
  file: File,
  targetKb: number,
  format: "image/jpeg" | "image/webp" = "image/jpeg"
): Promise<CompressImageResult> {
  const targetBytes = Math.max(5, targetKb) * 1024;
  const decoded = await decodeImageToCanvas(file, "#ffffff");

  try {
    let bestBlob = await canvasToBlob(decoded.canvas, format, 0.88);
    let bestQuality = 0.88;
    let bestWidth = decoded.width;
    let bestHeight = decoded.height;

    if (bestBlob.size <= targetBytes) {
      return {
        blob: bestBlob,
        width: bestWidth,
        height: bestHeight,
        qualityUsed: bestQuality,
        reachedTarget: true,
      };
    }

    // Binary search quality between 0.15 and 0.92
    let low = 0.15;
    let high = 0.92;
    for (let step = 0; step < 7; step++) {
      const mid = Number(((low + high) / 2).toFixed(2));
      const candidate = await canvasToBlob(decoded.canvas, format, mid);
      if (candidate.size <= targetBytes) {
        bestBlob = candidate;
        bestQuality = mid;
        low = mid;
      } else {
        if (candidate.size < bestBlob.size) {
          bestBlob = candidate;
          bestQuality = mid;
        }
        high = mid;
      }
    }

    // If still above targetBytes, step down resolution proportionally
    let scale = 0.85;
    while (bestBlob.size > targetBytes && scale >= 0.35) {
      const scaledW = Math.max(120, Math.round(decoded.width * scale));
      const scaledH = Math.max(120, Math.round(decoded.height * scale));
      const tempCanvas = document.createElement("canvas");
      tempCanvas.width = scaledW;
      tempCanvas.height = scaledH;
      const ctx = tempCanvas.getContext("2d");
      if (!ctx) break;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, scaledW, scaledH);
      ctx.drawImage(decoded.canvas, 0, 0, scaledW, scaledH);
      try {
        const candidate = await canvasToBlob(tempCanvas, format, 0.72);
        if (candidate.size < bestBlob.size) {
          bestBlob = candidate;
          bestQuality = 0.72;
          bestWidth = scaledW;
          bestHeight = scaledH;
        }
      } finally {
        releaseCanvas(tempCanvas);
      }
      if (bestBlob.size <= targetBytes) break;
      scale -= 0.15;
    }

    return {
      blob: bestBlob,
      width: bestWidth,
      height: bestHeight,
      qualityUsed: bestQuality,
      reachedTarget: bestBlob.size <= targetBytes,
    };
  } finally {
    releaseCanvas(decoded.canvas);
  }
}

export type ResizeFitMode = "contain" | "cover";

export interface ResizeImageResult {
  blob: Blob;
  width: number;
  height: number;
}

/**
 * Resizes an image to exact pixel dimensions using either "contain" (letterboxed on white,
 * no cropping) or "cover" (center-cropped to fill exact frame without distortion).
 */
export async function resizeImageExact(
  file: File,
  targetWidth: number,
  targetHeight: number,
  fitMode: ResizeFitMode,
  format: OutputImageFormat = "image/jpeg",
  quality: number = 0.92
): Promise<ResizeImageResult> {
  const safeW = Math.max(16, Math.min(4000, Math.round(targetWidth)));
  const safeH = Math.max(16, Math.min(4000, Math.round(targetHeight)));

  const decoded = await decodeImageToCanvas(file, "#ffffff");
  const outCanvas = document.createElement("canvas");
  outCanvas.width = safeW;
  outCanvas.height = safeH;

  try {
    const ctx = outCanvas.getContext("2d");
    if (!ctx) {
      throw new Error("Could not initialize 2D canvas context.");
    }
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, safeW, safeH);

    const scale =
      fitMode === "cover"
        ? Math.max(safeW / decoded.width, safeH / decoded.height)
        : Math.min(safeW / decoded.width, safeH / decoded.height);

    const drawW = decoded.width * scale;
    const drawH = decoded.height * scale;
    const drawX = (safeW - drawW) / 2;
    const drawY = (safeH - drawH) / 2;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(decoded.canvas, drawX, drawY, drawW, drawH);

    const blob = await canvasToBlob(
      outCanvas,
      format,
      format === "image/png" ? undefined : quality
    );

    return {
      blob,
      width: safeW,
      height: safeH,
    };
  } finally {
    releaseCanvas(decoded.canvas);
    releaseCanvas(outCanvas);
  }
}
