export type PdfPageMode = "a4-portrait" | "a4-landscape" | "fit-to-image";

export interface PageLayout {
  pageWidth: number;
  pageHeight: number;
  drawX: number;
  drawY: number;
  drawWidth: number;
  drawHeight: number;
}

// A4 in PDF points (72 pt/inch): 210mm x 297mm = 595.28 x 841.89 pt
export const A4_PORTRAIT_WIDTH = 595.28;
export const A4_PORTRAIT_HEIGHT = 841.89;
export const DEFAULT_A4_MARGIN = 24;

// PDF specification caps page dimensions at 14,400 pt
const MAX_PDF_PAGE_PT = 14400;

/**
 * Computes PDF page dimensions and centered, aspect-ratio-preserving image placement.
 * Never crops or stretches the image.
 */
export function computePdfPageLayout(
  imageWidth: number,
  imageHeight: number,
  mode: PdfPageMode,
  margin: number = DEFAULT_A4_MARGIN
): PageLayout {
  if (imageWidth <= 0 || imageHeight <= 0) {
    throw new Error("Image dimensions must be positive numbers.");
  }

  if (mode === "fit-to-image") {
    let pageWidth = imageWidth;
    let pageHeight = imageHeight;

    if (pageWidth > MAX_PDF_PAGE_PT || pageHeight > MAX_PDF_PAGE_PT) {
      const clampScale = Math.min(
        MAX_PDF_PAGE_PT / pageWidth,
        MAX_PDF_PAGE_PT / pageHeight
      );
      pageWidth *= clampScale;
      pageHeight *= clampScale;
    }

    return {
      pageWidth,
      pageHeight,
      drawX: 0,
      drawY: 0,
      drawWidth: pageWidth,
      drawHeight: pageHeight,
    };
  }

  const pageWidth =
    mode === "a4-landscape" ? A4_PORTRAIT_HEIGHT : A4_PORTRAIT_WIDTH;
  const pageHeight =
    mode === "a4-landscape" ? A4_PORTRAIT_WIDTH : A4_PORTRAIT_HEIGHT;

  const safeMargin = Math.max(
    0,
    Math.min(margin, Math.min(pageWidth, pageHeight) / 4)
  );
  const availableWidth = pageWidth - safeMargin * 2;
  const availableHeight = pageHeight - safeMargin * 2;

  const scale = Math.min(
    availableWidth / imageWidth,
    availableHeight / imageHeight
  );
  const drawWidth = imageWidth * scale;
  const drawHeight = imageHeight * scale;
  const drawX = (pageWidth - drawWidth) / 2;
  const drawY = (pageHeight - drawHeight) / 2;

  return {
    pageWidth,
    pageHeight,
    drawX,
    drawY,
    drawWidth,
    drawHeight,
  };
}
