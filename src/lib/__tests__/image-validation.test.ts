import { describe, expect, it } from "vitest";
import {
  moveArrayItem,
  partitionImageFiles,
  sanitizePdfFilename,
} from "../image-validation";

describe("partitionImageFiles", () => {
  it("accepts jpg, jpeg, png, and webp while rejecting unsupported or empty files", () => {
    const jpg = new File(["a"], "photo.jpg", { type: "image/jpeg" });
    const png = new File(["b"], "scan.png", { type: "image/png" });
    const webp = new File(["c"], "doc.webp", { type: "image/webp" });
    const noMimeJpeg = new File(["d"], "camera.JPEG", { type: "" });
    const pdf = new File(["e"], "other.pdf", { type: "application/pdf" });
    const empty = new File([], "empty.jpg", { type: "image/jpeg" });

    const result = partitionImageFiles([jpg, png, webp, noMimeJpeg, pdf, empty]);

    expect(result.accepted.map((f) => f.name)).toEqual([
      "photo.jpg",
      "scan.png",
      "doc.webp",
      "camera.JPEG",
    ]);
    expect(result.rejected).toHaveLength(2);
    expect(result.rejected[0].fileName).toBe("other.pdf");
    expect(result.rejected[1].fileName).toBe("empty.jpg");
  });
});

describe("moveArrayItem", () => {
  it("reorders items immutably and ignores out-of-bounds moves", () => {
    const items = ["a", "b", "c"];
    expect(moveArrayItem(items, 1, 0)).toEqual(["b", "a", "c"]);
    expect(moveArrayItem(items, 0, 2)).toEqual(["b", "c", "a"]);
    expect(moveArrayItem(items, 0, -1)).toEqual(["a", "b", "c"]);
    expect(items).toEqual(["a", "b", "c"]);
  });
});

describe("sanitizePdfFilename", () => {
  it("defaults to formfit-images.pdf and appends .pdf extension when missing", () => {
    expect(sanitizePdfFilename("")).toBe("formfit-images.pdf");
    expect(sanitizePdfFilename("   ")).toBe("formfit-images.pdf");
    expect(sanitizePdfFilename("admission-docs")).toBe("admission-docs.pdf");
    expect(sanitizePdfFilename("transcript.PDF")).toBe("transcript.PDF");
    expect(sanitizePdfFilename("a/b:c")).toBe("a-b-c.pdf");
  });
});
