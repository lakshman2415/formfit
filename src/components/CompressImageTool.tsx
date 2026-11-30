"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  ImagePlus,
  Loader2,
  Minimize2,
  Trash2,
} from "lucide-react";
import { formatBytes, stripExtension } from "@/lib/format";
import { probeImageDimensions } from "@/lib/image-decode";
import { compressImageToTarget } from "@/lib/image-tools";
import { partitionImageFiles } from "@/lib/image-validation";

interface CompressedOutput {
  url: string;
  sizeBytes: number;
  width: number;
  height: number;
  qualityUsed: number;
  reachedTarget: boolean;
  filename: string;
}

const PRESET_KB_TARGETS = [20, 50, 100, 200, 500];

export function CompressImageTool() {
  const fileInputId = useId();
  const targetInputId = useId();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewUrlRef = useRef<string | null>(null);
  const downloadUrlRef = useRef<string | null>(null);
  const lockRef = useRef(false);

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [dimensions, setDimensions] = useState<{
    width: number;
    height: number;
  } | null>(null);
  const [targetKb, setTargetKb] = useState<number>(100);
  const [outputFormat, setOutputFormat] = useState<"image/jpeg" | "image/webp">(
    "image/jpeg"
  );
  const [isProcessing, setIsProcessing] = useState(false);
  const [output, setOutput] = useState<CompressedOutput | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const clearOutput = useCallback(() => {
    if (downloadUrlRef.current) {
      URL.revokeObjectURL(downloadUrlRef.current);
      downloadUrlRef.current = null;
    }
    setOutput(null);
  }, []);

  const clearInput = useCallback(() => {
    clearOutput();
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setPreviewUrl(null);
    setFile(null);
    setDimensions(null);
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
      setDimensions(dims);
    } catch {
      setErrorMessage(
        `Could not read "${selected.name}". The file may be corrupted or unsupported.`
      );
    }
  };

  const handleCompress = async () => {
    if (!file || lockRef.current) return;
    lockRef.current = true;
    setIsProcessing(true);
    setErrorMessage(null);
    clearOutput();

    try {
      const result = await compressImageToTarget(file, targetKb, outputFormat);
      const url = URL.createObjectURL(result.blob);
      downloadUrlRef.current = url;
      const ext = outputFormat === "image/webp" ? "webp" : "jpg";
      setOutput({
        url,
        sizeBytes: result.blob.size,
        width: result.width,
        height: result.height,
        qualityUsed: result.qualityUsed,
        reachedTarget: result.reachedTarget,
        filename: `${stripExtension(file.name)}-compressed.${ext}`,
      });
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to compress image."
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
              1. Choose an image
            </h2>
            <p className="text-sm text-slate-600">
              Select a JPG, PNG, or WebP file to compress toward your portal&apos;s KB limit.
            </p>
          </div>
          {file && (
            <button
              type="button"
              onClick={clearInput}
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
          aria-label="Choose an image to compress"
        />

        <div className="mt-4">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isProcessing}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
          >
            <ImagePlus className="h-4 w-4" aria-hidden="true" />
            {file ? "Choose a different image" : "Select image"}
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
                Original size: {formatBytes(file.size)}
                {dimensions ? ` • ${dimensions.width} × ${dimensions.height} px` : ""}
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
          2. Set target size and compress
        </h2>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor={targetInputId}
              className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
            >
              Target maximum size (KB)
            </label>
            <input
              id={targetInputId}
              type="number"
              min={10}
              max={5000}
              value={targetKb}
              onChange={(e) => {
                const parsed = Number(e.target.value);
                setTargetKb(Number.isFinite(parsed) ? Math.max(10, parsed) : 100);
                clearOutput();
              }}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {PRESET_KB_TARGETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setTargetKb(preset);
                    clearOutput();
                  }}
                  className={`rounded-md border px-2.5 py-1 text-xs font-medium ${
                    targetKb === preset
                      ? "border-blue-600 bg-blue-50 text-blue-700"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {preset} KB
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">
              Output format
            </p>
            <div className="mt-1.5 flex gap-2">
              {(
                [
                  { value: "image/jpeg", label: "JPG (Most forms)" },
                  { value: "image/webp", label: "WebP" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setOutputFormat(opt.value);
                    clearOutput();
                  }}
                  className={`rounded-lg border px-3 py-2 text-sm font-medium ${
                    outputFormat === opt.value
                      ? "border-blue-600 bg-blue-50 text-blue-700"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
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
            onClick={handleCompress}
            disabled={!file || isProcessing}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {isProcessing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Compressing...
              </>
            ) : (
              <>
                <Minimize2 className="h-4 w-4" aria-hidden="true" />
                Compress Image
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
            className={`mt-4 flex items-start gap-2.5 rounded-xl border p-4 text-sm ${
              output.reachedTarget
                ? "border-emerald-200 bg-emerald-50 text-emerald-950"
                : "border-amber-200 bg-amber-50 text-amber-950"
            }`}
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-medium">
                Output size: {formatBytes(output.sizeBytes)} ({output.width} ×{" "}
                {output.height} px)
              </p>
              <p className="mt-0.5 text-xs">
                {output.reachedTarget
                  ? `Meets your ${targetKb} KB target. Verify image legibility before uploading.`
                  : `Closest size reached is ${formatBytes(output.sizeBytes)}, which is still above ${targetKb} KB. Try a smaller dimension with the Photo Resizer.`}
              </p>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
