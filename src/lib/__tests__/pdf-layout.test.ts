import { describe, expect, it } from "vitest";
import {
  A4_PORTRAIT_HEIGHT,
  A4_PORTRAIT_WIDTH,
  computePdfPageLayout,
  DEFAULT_A4_MARGIN,
} from "../pdf-layout";

describe("computePdfPageLayout", () => {
  it("uses A4 portrait dimensions and preserves aspect ratio without cropping", () => {
    const layout = computePdfPageLayout(2000, 1000, "a4-portrait");

    expect(layout.pageWidth).toBe(A4_PORTRAIT_WIDTH);
    expect(layout.pageHeight).toBe(A4_PORTRAIT_HEIGHT);
    expect(layout.drawWidth / layout.drawHeight).toBeCloseTo(2, 5);
    expect(layout.drawWidth).toBeCloseTo(
      A4_PORTRAIT_WIDTH - DEFAULT_A4_MARGIN * 2,
      4
    );
    expect(layout.drawX).toBeGreaterThanOrEqual(DEFAULT_A4_MARGIN - 0.01);
    expect(layout.drawY).toBeGreaterThanOrEqual(DEFAULT_A4_MARGIN - 0.01);
  });

  it("uses A4 landscape dimensions and fits tall images inside margins", () => {
    const layout = computePdfPageLayout(1000, 2000, "a4-landscape");

    expect(layout.pageWidth).toBe(A4_PORTRAIT_HEIGHT);
    expect(layout.pageHeight).toBe(A4_PORTRAIT_WIDTH);
    expect(layout.drawWidth / layout.drawHeight).toBeCloseTo(0.5, 5);
    expect(layout.drawHeight).toBeCloseTo(
      A4_PORTRAIT_WIDTH - DEFAULT_A4_MARGIN * 2,
      4
    );
  });

  it("matches image dimensions directly in fit-to-image mode", () => {
    const layout = computePdfPageLayout(1240, 1754, "fit-to-image");

    expect(layout.pageWidth).toBe(1240);
    expect(layout.pageHeight).toBe(1754);
    expect(layout.drawX).toBe(0);
    expect(layout.drawY).toBe(0);
    expect(layout.drawWidth).toBe(1240);
    expect(layout.drawHeight).toBe(1754);
  });

  it("throws for non-positive dimensions", () => {
    expect(() => computePdfPageLayout(0, 100, "a4-portrait")).toThrow();
    expect(() => computePdfPageLayout(100, -5, "fit-to-image")).toThrow();
  });
});
