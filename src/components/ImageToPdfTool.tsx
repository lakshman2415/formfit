"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  Download,
  FileText,
  ImagePlus,
  Loader2,
  Trash2,
  Upload,
} from "lucide-react";
import { formatBytes } from "@/lib/format";
import { probeImageDimensions } from "@/lib/image-decode";
import {
  convertImagesToPdf,
  ImageConversionError,
  type PdfConversionProgress,
} from "@/lib/image-to-pdf";
import {
  MAX_RECOMMENDED_BATCH_COUNT,
  moveArrayItem,
  partitionImageFiles,
  sanitizePdfFilename,
} from "@/lib/image-validation";
import type { PdfPageMode } from "@/lib/pdf-layout";

interface ImageQueueItem {
  id: string;
  file: File;
  previewUrl: string;
  width?: number;
  height?: number;
}

interface PdfOutputState {
  url: string;
  sizeBytes: number;
  pageCount: number;
  filename: string;
}

const PAGE_MODE_OPTIONS: Array<{
  value: PdfPageMode;
  label: string;
  description: string;
}> = [
  {
    value: "a4-portrait",
    label: "A4 Portrait (Default)",
    description: "Standard A4 upright pages with a small margin.",
  },
  {
    value: "a4-landscape",
    label: "A4 Landscape",
    description: "Wide A4 pages for horizontal documents or certificates.",
  },
  {
    value: "fit-to-image",
    label: "Fit to Image",
    description: "Matches each PDF page size to its image with no margin.",
  },
];

function createItemId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `img-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function ImageToPdfTool() {
  const inputId = useId();
  const filenameInputId = useId();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const convertingLockRef = useRef(false);

  const [items, setItems] = useState<ImageQueueItem[]>([]);
  const [pageMode, setPageMode] = useState<PdfPageMode>("a4-portrait");
  const [rawFilename, setRawFilename] = useState("formfit-images.pdf");
  const [showOptions, setShowOptions] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isAddingFiles, setIsAddingFiles] = useState(false);

  const [isConverting, setIsConverting] = useState(false);
  const [progress, setProgress] = useState<PdfConversionProgress | null>(null);
  const [pdfOutput, setPdfOutput] = useState<PdfOutputState | null>(null);

  const [warnings, setWarnings] = useState<string[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [failedItemId, setFailedItemId] = useState<string | null>(null);

  // Track object URLs so all temporary URLs are reliably revoked on cleanup/unmount
  const activePreviewUrlsRef = useRef<Set<string>>(new Set());
  const activeDownloadUrlRef = useRef<string | null>(null);

  const revokeDownloadUrl = useCallback(() => {
    if (activeDownloadUrlRef.current) {
      URL.revokeObjectURL(activeDownloadUrlRef.current);
      activeDownloadUrlRef.current = null;
    }
    setPdfOutput(null);
  }, []);

  useEffect(() => {
    const previewUrls = activePreviewUrlsRef.current;
    return () => {
      for (const url of previewUrls) {
        URL.revokeObjectURL(url);
      }
      previewUrls.clear();
      if (activeDownloadUrlRef.current) {
        URL.revokeObjectURL(activeDownloadUrlRef.current);
        activeDownloadUrlRef.current = null;
      }
    };
  }, []);

  const addFiles = useCallback(
    async (incomingFiles: FileList | File[]) => {
      const fileArray = Array.from(incomingFiles);
      if (fileArray.length === 0) return;

      setIsAddingFiles(true);
      setErrorMessage(null);
      setFailedItemId(null);

      const { accepted, rejected } = partitionImageFiles(fileArray);
      const nextWarnings = rejected.map((r) => `${r.fileName}: ${r.reason}`);

      const validatedItems: ImageQueueItem[] = [];

      for (const file of accepted) {
        try {
          const dims = await probeImageDimensions(file);
          const previewUrl = URL.createObjectURL(file);
          activePreviewUrlsRef.current.add(previewUrl);
          validatedItems.push({
            id: createItemId(),
            file,
            previewUrl,
            width: dims.width,
            height: dims.height,
          });
        } catch {
          nextWarnings.push(
            `${file.name}: Could not read this file. It may be corrupted or not a valid image.`
          );
        }
      }

      if (validatedItems.length > 0) {
        revokeDownloadUrl();
        setItems((prev) => [...prev, ...validatedItems]);
      }

      setWarnings(nextWarnings);
      setIsAddingFiles(false);
    },
    [revokeDownloadUrl]
  );

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      void addFiles(e.target.files);
    }
    // Reset value so the same file can be re-selected later
    e.target.value = "";
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      void addFiles(e.dataTransfer.files);
    }
  };

  const handleRemoveItem = (id: string) => {
    revokeDownloadUrl();
    setErrorMessage(null);
    if (failedItemId === id) {
      setFailedItemId(null);
    }
    setItems((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
        activePreviewUrlsRef.current.delete(target.previewUrl);
      }
      return prev.filter((item) => item.id !== id);
    });
  };

  const handleClearAll = () => {
    revokeDownloadUrl();
    setWarnings([]);
    setErrorMessage(null);
    setFailedItemId(null);
    setItems((prev) => {
      for (const item of prev) {
        URL.revokeObjectURL(item.previewUrl);
        activePreviewUrlsRef.current.delete(item.previewUrl);
      }
      return [];
    });
  };

  const handleMove = (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= items.length) return;
    revokeDownloadUrl();
    setItems((prev) => moveArrayItem(prev, index, targetIndex));
  };

  const handlePageModeChange = (mode: PdfPageMode) => {
    setPageMode(mode);
    revokeDownloadUrl();
  };

  const handleConvert = async () => {
    if (convertingLockRef.current || items.length === 0) return;

    convertingLockRef.current = true;
    setIsConverting(true);
    setErrorMessage(null);
    setFailedItemId(null);
    revokeDownloadUrl();
    setProgress({
      currentPage: 1,
      totalPages: items.length,
      currentFileName: items[0].file.name,
    });

    try {
      const result = await convertImagesToPdf(
        items.map((item) => ({ id: item.id, file: item.file })),
        pageMode,
        (nextProgress) => setProgress(nextProgress)
      );

      const url = URL.createObjectURL(result.blob);
      activeDownloadUrlRef.current = url;

      setPdfOutput({
        url,
        sizeBytes: result.sizeBytes,
        pageCount: result.pageCount,
        filename: sanitizePdfFilename(rawFilename),
      });
    } catch (err) {
      if (err instanceof ImageConversionError) {
        setFailedItemId(err.itemId);
        setErrorMessage(
          `${err.message} Valid images remain in your list — remove the failing image and try again.`
        );
      } else {
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "PDF conversion failed. Try fewer images or smaller files."
        );
      }
    } finally {
      convertingLockRef.current = false;
      setIsConverting(false);
      setProgress(null);
    }
  };

  const totalInputBytes = items.reduce((sum, item) => sum + item.file.size, 0);
  const isLargeBatch =
    items.length > MAX_RECOMMENDED_BATCH_COUNT ||
    totalInputBytes > 80 * 1024 * 1024;

  const progressPercent =
    progress && progress.totalPages > 0
      ? Math.round((progress.currentPage / progress.totalPages) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* Step 1: Add images */}
      <section aria-labelledby="add-images-heading" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="add-images-heading" className="text-base font-semibold text-slate-900">
              1. Add document photos
            </h2>
            <p className="text-sm text-slate-600">
              Select or drop JPG, JPEG, PNG, or WebP files. One image becomes one PDF page.
            </p>
          </div>
          {items.length > 0 && (
            <button
              type="button"
              onClick={handleClearAll}
              disabled={isConverting}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Clear all
            </button>
          )}
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (!isDragging) setIsDragging(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setIsDragging(false);
          }}
          onDrop={handleDrop}
          className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-8 text-center transition-colors ${
            isDragging
              ? "border-blue-600 bg-blue-50"
              : "border-slate-300 bg-slate-50/70 hover:border-slate-400"
          }`}
        >
          <Upload className="mb-3 h-8 w-8 text-blue-700" aria-hidden="true" />
          <p className="text-sm font-medium text-slate-800">
            Drag and drop images here, or choose files from your device
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Supports JPG, JPEG, PNG, and WebP • Processed locally in your browser
          </p>

          <input
            ref={fileInputRef}
            id={inputId}
            type="file"
            multiple
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            onChange={handleFileInputChange}
            className="sr-only"
            aria-label="Choose image files to convert to PDF"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isAddingFiles || isConverting}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-blue-800 disabled:opacity-60"
          >
            {isAddingFiles ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <ImagePlus className="h-4 w-4" aria-hidden="true" />
            )}
            {items.length > 0 ? "Add more images" : "Select images"}
          </button>
        </div>

        {/* Rejected / corrupt file warnings */}
        {warnings.length > 0 && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
              <div className="space-y-1">
                <p className="font-medium">
                  Some files could not be added (valid images were kept):
                </p>
                <ul className="list-disc space-y-0.5 pl-4 text-xs">
                  {warnings.map((warning, idx) => (
                    <li key={`${warning}-${idx}`}>{warning}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* Large batch advisory */}
        {isLargeBatch && (
          <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-xs text-blue-900">
            Large batch selected ({items.length} images, {formatBytes(totalInputBytes)}).
            Conversion runs locally on your device and may take a little longer on mobile.
          </div>
        )}
      </section>

      {/* Page list and reordering */}
      {items.length > 0 && (
        <section
          aria-labelledby="page-order-heading"
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 id="page-order-heading" className="text-base font-semibold text-slate-900">
                2. Review and order pages ({items.length})
              </h2>
              <p className="text-sm text-slate-600">
                Total input size: {formatBytes(totalInputBytes)}. Use Move up and Move down to set page order.
              </p>
            </div>
          </div>

          <ol className="space-y-3">
            {items.map((item, index) => {
              const isFailed = failedItemId === item.id;
              return (
                <li
                  key={item.id}
                  data-testid="image-queue-item"
                  className={`flex flex-col gap-3 rounded-xl border p-3 sm:flex-row sm:items-center sm:justify-between ${
                    isFailed
                      ? "border-red-300 bg-red-50/70"
                      : "border-slate-200 bg-slate-50/60"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="inline-flex h-7 shrink-0 items-center rounded-md bg-slate-200 px-2 text-xs font-semibold text-slate-800">
                      Page {index + 1}
                    </span>

                    <div className="h-16 w-14 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-white">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.previewUrl}
                        alt={`Preview of ${item.file.name}`}
                        className="h-full w-full object-contain"
                      />
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">
                        {item.file.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {formatBytes(item.file.size)}
                        {item.width && item.height
                          ? ` • ${item.width} × ${item.height} px`
                          : ""}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 self-end sm:self-center">
                    <button
                      type="button"
                      onClick={() => handleMove(index, "up")}
                      disabled={index === 0 || isConverting}
                      aria-label={`Move ${item.file.name} up`}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                      Move up
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMove(index, "down")}
                      disabled={index === items.length - 1 || isConverting}
                      aria-label={`Move ${item.file.name} down`}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                      Move down
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(item.id)}
                      disabled={isConverting}
                      aria-label={`Remove ${item.file.name}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Remove
                    </button>
                  </div>
                </li>
              );
            })}
          </ol>

          {/* Optional page settings */}
          <div className="mt-5 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={() => setShowOptions((prev) => !prev)}
              aria-expanded={showOptions}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-700 hover:text-blue-700"
            >
              <ChevronDown
                className={`h-4 w-4 transition-transform ${showOptions ? "rotate-180" : ""}`}
                aria-hidden="true"
              />
              Optional page settings (Current:{" "}
              {PAGE_MODE_OPTIONS.find((o) => o.value === pageMode)?.label})
            </button>

            {showOptions && (
              <div className="mt-4 space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <fieldset>
                  <legend className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Page size and orientation
                  </legend>
                  <div className="mt-2 grid gap-2.5 sm:grid-cols-3">
                    {PAGE_MODE_OPTIONS.map((option) => {
                      const selected = pageMode === option.value;
                      return (
                        <label
                          key={option.value}
                          className={`flex cursor-pointer flex-col rounded-lg border p-3 text-sm transition-colors ${
                            selected
                              ? "border-blue-600 bg-blue-50/70 text-slate-900"
                              : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                          }`}
                        >
                          <span className="flex items-center gap-2 font-medium">
                            <input
                              type="radio"
                              name="pdf-page-mode"
                              value={option.value}
                              checked={selected}
                              onChange={() => handlePageModeChange(option.value)}
                              className="h-4 w-4 accent-blue-700"
                            />
                            {option.label}
                          </span>
                          <span className="mt-1 pl-6 text-xs text-slate-500">
                            {option.description}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>

                <div>
                  <label
                    htmlFor={filenameInputId}
                    className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
                  >
                    Output PDF filename
                  </label>
                  <input
                    id={filenameInputId}
                    type="text"
                    value={rawFilename}
                    onChange={(e) => {
                      setRawFilename(e.target.value);
                      revokeDownloadUrl();
                    }}
                    placeholder="formfit-images.pdf"
                    className="mt-1.5 w-full max-w-sm rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Step 3: Convert & Download */}
      <section
        aria-labelledby="convert-download-heading"
        className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
      >
        <h2 id="convert-download-heading" className="text-base font-semibold text-slate-900">
          3. Convert and download PDF
        </h2>

        {errorMessage && (
          <div
            role="alert"
            className="mt-3 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        )}

        {isConverting && progress && (
          <div role="status" aria-live="polite" className="mt-4 space-y-2">
            <div className="flex items-center justify-between text-xs font-medium text-slate-700">
              <span>
                Converting page {progress.currentPage} of {progress.totalPages}:{" "}
                {progress.currentFileName}
              </span>
              <span>{progressPercent}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-blue-700 transition-all duration-150"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleConvert}
            disabled={items.length === 0 || isConverting}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {isConverting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Converting...
              </>
            ) : (
              <>
                <FileText className="h-4 w-4" aria-hidden="true" />
                Convert to PDF
              </>
            )}
          </button>

          {pdfOutput && !isConverting && (
            <a
              href={pdfOutput.url}
              download={pdfOutput.filename}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-emerald-800"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Download PDF ({formatBytes(pdfOutput.sizeBytes)})
            </a>
          )}
        </div>

        {pdfOutput && !isConverting && (
          <div
            role="status"
            className="mt-4 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950"
          >
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <p className="font-medium">
                PDF ready: {pdfOutput.filename} ({pdfOutput.pageCount}{" "}
                {pdfOutput.pageCount === 1 ? "page" : "pages"},{" "}
                {formatBytes(pdfOutput.sizeBytes)})
              </p>
              <p className="text-xs text-emerald-900">
                Compare {formatBytes(pdfOutput.sizeBytes)} against your application portal&apos;s
                maximum PDF size limit before uploading.
              </p>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
