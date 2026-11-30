"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  ImagePlus,
  Loader2,
  Maximize2,
  Trash2,
} from "lucide-react";
import { formatBytes, stripExtension } from "@/lib/format";
import { probeImageDimensions } from "@/lib/image-decode";
import {
  resizeImageExact,
  type OutputImageFormat,
  type ResizeFitMode,
} from "@/lib/image-tools";
import { partitionImageFiles } from "@/lib/image-validation";

const DIMENSION_PRESETS = [
  { label: "Passport Photo (200 × 230 px)", width: 200, height: 230 },
  { label: "Square Photo (300 × 300 px)", width: 300, height: 300 },
  { label: "Signature (140 × 60 px)", width: 140, height: 60 },
  { label: "Wide Signature (300 × 100 px)", width: 300, height: 100 },
];

interface ResizedOutput {
  url: string;
  sizeBytes: number;
  width: number;
  height: number;
  filename: string;
}

export function ResizePhotoTool() {
  const fileInputId = useId();
  const widthId = useId();
  const heightId = useId();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewUrlRef = useRef<string | null>(null);
  const downloadUrlRef = useRef<string | null>(null);
  const lockRef = useRef(false);

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [origDims, setOrigDims] = useState<{
    width: number;
    height: number;
  } | null>(null);

  const [targetWidth, setTargetWidth] = useState(200);
  const [targetHeight, setTargetHeight] = useState(230);
  const [fitMode, setFitMode] = useState<ResizeFitMode>("contain");
  const [format, setFormat] = useState<OutputImageFormat>("image/jpeg");

  const [isProcessing, setIsProcessing] = useState(false);
  const [output, setOutput] = useState<ResizedOutput | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const clearOutput = useCallback(() => {
    if (downloadUrlRef.current) {
      URL.revokeObjectURL(downloadUrlRef.current);
      downloadUrlRef.current = null;
    }
    setOutput(null);
  }, []);

  const clearAll = useCallback(() => {
    clearOutput();
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setFile(null);
    setPreviewUrl(null);
    setOrigDims(null);
    setErrorMessage(null);
  }, [clearOutput]);

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
      if (downloadUrlRef.current) URL.revokeObjectURL(downloadUrlRef.current);
    };
  }, []);

  const handleFileSelected = async (incoming: FileList | File[]) => {
    const selected = Array.from(incoming)[0];
    if (!selected) return;

    setErrorMessage(null);
    const { accepted, rejected } = partitionImageFiles([selected]);
    if (rejected.length > 0 || accepted.length === 0) {
      setErrorMessage(
        rejected[0]?.reason ?? "Please choose a valid JPG, PNG, or WebP image."
      );
      return;
    }

    try {
      const dims = await probeImageDimensions(accepted[0]);
      clearOutput();
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
      const nextPreview = URL.createObjectURL(accepted[0]);
      previewUrlRef.current = nextPreview;
      setFile(accepted[0]);
      setPreviewUrl(nextPreview);
      setOrigDims(dims);
    } catch {
      setErrorMessage(
        `Could not read "${selected.name}". The file may be corrupted or unsupported.`
      );
    }
  };

  const handleResize = async () => {
    if (!file || lockRef.current) return;
    lockRef.current = true;
    setIsProcessing(true);
    setErrorMessage(null);
    clearOutput();

    try {
      const result = await resizeImageExact(
        file,
        targetWidth,
        targetHeight,
        fitMode,
        format
      );
      const url = URL.createObjectURL(result.blob);
      downloadUrlRef.current = url;
      const ext =
        format === "image/png"
          ? "png"
          : format === "image/webp"
            ? "webp"
            : "jpg";
      setOutput({
        url,
        sizeBytes: result.blob.size,
        width: result.width,
        height: result.height,
        filename: `${stripExtension(file.name)}-${result.width}x${result.height}.${ext}`,
      });
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to resize image."
      );
    } finally {
      lockRef.current = false;
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              1. Select photo or signature
            </h2>
            <p className="text-sm text-slate-600">
              Choose a JPG, PNG, or WebP image. Transparent areas are filled with white.
            </p>
          </div>
          {file && (
            <button
              type="button"
              onClick={clearAll}
              disabled={isProcessing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Clear
            </button>
          )}
        </div>

        <input
          ref={fileInputRef}
          id={fileInputId}
          type="file"
          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
          onChange={(e) => {
            if (e.target.files) void handleFileSelected(e.target.files);
            e.target.value = "";
          }}
          className="sr-only"
          aria-label="Choose a photo or signature image to resize"
        />

        <div className="mt-4">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isProcessing}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
          >
            <ImagePlus className="h-4 w-4" aria-hidden="true" />
            {file ? "Choose another image" : "Select image"}
          </button>
        </div>

        {file && previewUrl && (
          <div className="mt-5 flex items-center gap-4 rounded-xl border border-slate-200 bg-slate-50 p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl}
              alt={`Preview of ${file.name}`}
              className="h-20 w-20 rounded-lg border border-slate-200 bg-white object-contain"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-slate-900">
                {file.name}
              </p>
              <p className="text-xs text-slate-600">
                {formatBytes(file.size)}
                {origDims ? ` • ${origDims.width} × ${origDims.height} px` : ""}
              </p>
            </div>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-900"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <h2 className="text-base font-semibold text-slate-900">
          2. Choose exact dimensions
        </h2>

        <div className="mt-3 flex flex-wrap gap-2">
          {DIMENSION_PRESETS.map((preset) => {
            const active =
              targetWidth === preset.width && targetHeight === preset.height;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setTargetWidth(preset.width);
                  setTargetHeight(preset.height);
                  clearOutput();
                }}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                  active
                    ? "border-blue-600 bg-blue-50 text-blue-700"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label
              htmlFor={widthId}
              className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
            >
              Width (px)
            </label>
            <input
              id={widthId}
              type="number"
              min={16}
              max={4000}
              value={targetWidth}
              onChange={(e) => {
                const v = Number(e.target.value);
                setTargetWidth(Number.isFinite(v) ? Math.max(16, v) : 200);
                clearOutput();
              }}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <div>
            <label
              htmlFor={heightId}
              className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
            >
              Height (px)
            </label>
            <input
              id={heightId}
              type="number"
              min={16}
              max={4000}
              value={targetHeight}
              onChange={(e) => {
                const v = Number(e.target.value);
                setTargetHeight(Number.isFinite(v) ? Math.max(16, v) : 230);
                clearOutput();
              }}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">
              Fit mode
            </p>
            <div className="mt-1.5 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setFitMode("contain");
                  clearOutput();
                }}
                className={`rounded-lg border px-3 py-2 text-xs font-medium ${
                  fitMode === "contain"
                    ? "border-blue-600 bg-blue-50 text-blue-700"
                    : "border-slate-200 text-slate-700"
                }`}
              >
                Fit (no crop)
              </button>
              <button
                type="button"
                onClick={() => {
                  setFitMode("cover");
                  clearOutput();
                }}
                className={`rounded-lg border px-3 py-2 text-xs font-medium ${
                  fitMode === "cover"
                    ? "border-blue-600 bg-blue-50 text-blue-700"
                    : "border-slate-200 text-slate-700"
                }`}
              >
                Fill (crop edges)
              </button>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">
              Format
            </p>
            <div className="mt-1.5 flex gap-2">
              {(
                [
                  { value: "image/jpeg", label: "JPG" },
                  { value: "image/png", label: "PNG" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setFormat(opt.value);
                    clearOutput();
                  }}
                  className={`rounded-lg border px-3 py-2 text-xs font-medium ${
                    format === opt.value
                      ? "border-blue-600 bg-blue-50 text-blue-700"
                      : "border-slate-200 text-slate-700"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleResize}
            disabled={!file || isProcessing}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {isProcessing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Resizing...
              </>
            ) : (
              <>
                <Maximize2 className="h-4 w-4" aria-hidden="true" />
                Resize Image
              </>
            )}
          </button>

          {output && !isProcessing && (
            <a
              href={output.url}
              download={output.filename}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Download ({formatBytes(output.sizeBytes)})
            </a>
          )}
        </div>

        {output && !isProcessing && (
          <div
            role="status"
            className="mt-4 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
            <div>
              <p className="font-medium">
                Ready: {output.width} × {output.height} px •{" "}
                {formatBytes(output.sizeBytes)}
              </p>
              <p className="mt-0.5 text-xs">
                Confirm the preview dimensions and file size match your form&apos;s upload rules.
              </p>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
