import {
  canvasToBlob,
  decodeImageToCanvas,
  releaseCanvas,
} from "./image-decode";
import { getFileExtension } from "./image-validation";
import { computePdfPageLayout, type PdfPageMode } from "./pdf-layout";

export interface PdfInputItem {
  id: string;
  file: File;
}

export interface PdfConversionProgress {
  currentPage: number;
  totalPages: number;
  currentFileName: string;
}

export interface PdfConversionResult {
  blob: Blob;
  pageCount: number;
  sizeBytes: number;
}

export class ImageConversionError extends Error {
  readonly itemId: string;
  readonly fileName: string;

  constructor(itemId: string, fileName: string, message: string) {
    super(message);
    this.name = "ImageConversionError";
    this.itemId = itemId;
    this.fileName = fileName;
  }
}

async function encodeCanvasForPdf(
  canvas: HTMLCanvasElement,
  file: File
): Promise<{ bytes: Uint8Array; format: "png" | "jpeg" }> {
  const isPngInput =
    file.type.toLowerCase() === "image/png" ||
    getFileExtension(file.name) === "png";

  // Preserve crisp text/lines for reasonably sized PNGs; use JPEG for photos/WebP/large images
  const usePng = isPngInput && canvas.width * canvas.height <= 4_000_000;
  const mime = usePng ? "image/png" : "image/jpeg";
  const quality = usePng ? undefined : 0.9;

  const blob = await canvasToBlob(canvas, mime, quality);
  const buffer = await blob.arrayBuffer();
  return {
    bytes: new Uint8Array(buffer),
    format: usePng ? "png" : "jpeg",
  };
}

/**
 * Dynamically loads pdf-lib and generates a multi-page PDF entirely in the browser.
 */
export async function convertImagesToPdf(
  items: PdfInputItem[],
  pageMode: PdfPageMode,
  onProgress?: (progress: PdfConversionProgress) => void
): Promise<PdfConversionResult> {
  if (items.length === 0) {
    throw new Error("Add at least one image before converting to PDF.");
  }

  // Lazy-load pdf-lib only when the user converts
  const { PDFDocument } = await import("pdf-lib");
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setCreator("FormFit");
  pdfDoc.setProducer("FormFit Browser PDF Converter");

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    onProgress?.({
      currentPage: i + 1,
      totalPages: items.length,
      currentFileName: item.file.name,
    });

    // Yield briefly so progress state paints cleanly on large batches
    await new Promise<void>((resolve) => setTimeout(resolve, 0));

    let decoded: Awaited<ReturnType<typeof decodeImageToCanvas>> | null = null;
    try {
      decoded = await decodeImageToCanvas(item.file, "#ffffff");
      const { bytes, format } = await encodeCanvasForPdf(
        decoded.canvas,
        item.file
      );

      const embeddedImage =
        format === "png"
          ? await pdfDoc.embedPng(bytes)
          : await pdfDoc.embedJpg(bytes);

      const layout = computePdfPageLayout(
        embeddedImage.width,
        embeddedImage.height,
        pageMode
      );

      const page = pdfDoc.addPage([layout.pageWidth, layout.pageHeight]);
      page.drawImage(embeddedImage, {
        x: layout.drawX,
        y: layout.drawY,
        width: layout.drawWidth,
        height: layout.drawHeight,
      });
    } catch (err) {
      const detail =
        err instanceof Error && err.message
          ? err.message
          : "The file could not be decoded.";
      throw new ImageConversionError(
        item.id,
        item.file.name,
        `Failed on "${item.file.name}" (page ${i + 1}): ${detail}`
      );
    } finally {
      if (decoded) {
        releaseCanvas(decoded.canvas);
      }
    }
  }

  const pdfBytes = await pdfDoc.save();
  const arrayBuffer = new ArrayBuffer(pdfBytes.byteLength);
  new Uint8Array(arrayBuffer).set(pdfBytes);
  const blob = new Blob([arrayBuffer], { type: "application/pdf" });

  return {
    blob,
    pageCount: pdfDoc.getPageCount(),
    sizeBytes: blob.size,
  };
}
