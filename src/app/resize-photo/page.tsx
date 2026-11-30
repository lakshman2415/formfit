import type { Metadata } from "next";
import { ResizePhotoTool } from "@/components/ResizePhotoTool";
import { FORMFIT_TOOLS, getCanonicalUrl } from "@/lib/site-config";

const toolMeta = FORMFIT_TOOLS.find((t) => t.slug === "resize-photo")!;

export function generateMetadata(): Metadata {
  const canonical = getCanonicalUrl(toolMeta.href);
  return {
    title: toolMeta.metaTitle,
    description: toolMeta.metaDescription,
    ...(canonical ? { alternates: { canonical } } : {}),
  };
}

export default function ResizePhotoPage() {
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Photo &amp; Signature Resizer
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
          Resize passport photos and scanned signatures to exact pixel widths
          and heights in your browser without distortion.
        </p>
      </div>

      <ResizePhotoTool />

      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="text-base font-semibold text-slate-900">
          How to resize a photo or signature
        </h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-slate-600">
          <li>Select your JPG, PNG, or WebP photo or scanned signature.</li>
          <li>
            Pick a preset or enter the exact width and height in pixels from
            your application instructions.
          </li>
          <li>
            Choose <strong>Fit (no crop)</strong> to preserve the full image on
            a white background, or <strong>Fill (crop edges)</strong> to fill the
            frame.
          </li>
          <li>
            Click <strong>Resize Image</strong> and download the output file.
          </li>
        </ol>
      </section>
    </div>
  );
}
