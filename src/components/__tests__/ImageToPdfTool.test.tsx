import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ImageToPdfTool } from "../ImageToPdfTool";
import * as imageDecode from "@/lib/image-decode";
import * as imageToPdf from "@/lib/image-to-pdf";

describe("ImageToPdfTool", () => {
  const createObjectURLMock = vi.fn(() => "blob:mock-url");
  const revokeObjectURLMock = vi.fn();

  beforeEach(() => {
    vi.stubGlobal("URL", {
      ...URL,
      createObjectURL: createObjectURLMock,
      revokeObjectURL: revokeObjectURLMock,
    });
    vi.spyOn(imageDecode, "probeImageDimensions").mockImplementation(
      async (file) => {
        if (file.name.includes("corrupt")) {
          throw new Error("corrupt");
        }
        return { width: 800, height: 1000 };
      }
    );
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    createObjectURLMock.mockClear();
    revokeObjectURLMock.mockClear();
  });

  it("allows reordering with Move up / Move down, keeps valid files when one is corrupt, and converts to PDF", async () => {
    const convertSpy = vi
      .spyOn(imageToPdf, "convertImagesToPdf")
      .mockResolvedValue({
        blob: new Blob(["%PDF-1.7"], { type: "application/pdf" }),
        pageCount: 2,
        sizeBytes: 2048,
      });

    render(<ImageToPdfTool />);

    const input = screen.getByLabelText("Choose image files to convert to PDF");
    const first = new File(["img1"], "first.jpg", { type: "image/jpeg" });
    const corrupt = new File(["bad"], "corrupt.jpg", { type: "image/jpeg" });
    const second = new File(["img2"], "second.png", { type: "image/png" });

    fireEvent.change(input, { target: { files: [first, corrupt, second] } });

    await waitFor(() => {
      expect(screen.getByText("first.jpg")).toBeInTheDocument();
      expect(screen.getByText("second.png")).toBeInTheDocument();
    });

    // Corrupt file warning shown while valid files remain
    expect(screen.getByRole("alert")).toHaveTextContent("corrupt.jpg");

    // Reorder second.png above first.jpg
    fireEvent.click(screen.getByRole("button", { name: "Move second.png up" }));

    const listItems = screen.getAllByTestId("image-queue-item");
    expect(listItems[0]).toHaveTextContent("second.png");
    expect(listItems[1]).toHaveTextContent("first.jpg");

    // Convert to PDF
    fireEvent.click(screen.getByRole("button", { name: "Convert to PDF" }));

    await waitFor(() => {
      expect(
        screen.getByRole("link", { name: /Download PDF/i })
      ).toBeInTheDocument();
    });

    expect(convertSpy).toHaveBeenCalledTimes(1);
    expect(convertSpy.mock.calls[0][0].map((i) => i.file.name)).toEqual([
      "second.png",
      "first.jpg",
    ]);
    expect(convertSpy.mock.calls[0][1]).toBe("a4-portrait");

    const downloadLink = screen.getByRole("link", { name: /Download PDF/i });
    expect(downloadLink).toHaveAttribute("download", "formfit-images.pdf");
    expect(screen.getByRole("status")).toHaveTextContent("2 pages");
    expect(screen.getByRole("status")).toHaveTextContent("2.0 KB");
  });
});
