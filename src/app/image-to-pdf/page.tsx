import type { Metadata } from "next";
import { AdSenseSlot } from "@/components/AdSenseSlot";
import { ImageToPdfTool } from "@/components/ImageToPdfTool";
import { getAdSenseConfig } from "@/lib/adsense";
import { FORMFIT_TOOLS, getCanonicalUrl } from "@/lib/site-config";

const toolMeta = FORMFIT_TOOLS.find((t) => t.slug === "image-to-pdf")!;

export function generateMetadata(): Metadata {
  const canonical = getCanonicalUrl(toolMeta.href);
  return {
    title: toolMeta.metaTitle,
    description: toolMeta.metaDescription,
    ...(canonical ? { alternates: { canonical } } : {}),
  };
}

export default function ImageToPdfPage() {
  const adsense = getAdSenseConfig();

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Image to PDF Converter
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
          Combine multiple document photos, certificates, mark sheets, or ID
          scans (JPG, JPEG, PNG, and WebP) into a single PDF for online form
          uploads. Everything runs inside your browser with no file uploads.
        </p>
      </div>

      <ImageToPdfTool />

      {/* Informational guide kept well separated from Convert/Download controls */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="text-base font-semibold text-slate-900">
          How to combine document photos into one PDF
        </h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-slate-600">
          <li>
            Add your JPG, PNG, or WebP files using <strong>Select images</strong>{" "}
            or drag and drop.
          </li>
          <li>
            Use <strong>Move up</strong> and <strong>Move down</strong> to arrange
            pages in the exact order required by your admission, scholarship, or
            job form.
          </li>
          <li>
            Keep the default <strong>A4 Portrait</strong> layout for standard
            documents, or open <strong>Optional page settings</strong> for A4
            Landscape or Fit to Image.
          </li>
          <li>
            Click <strong>Convert to PDF</strong>, check the generated PDF file
            size, and select <strong>Download PDF</strong>.
          </li>
        </ol>
        <p className="mt-4 text-xs text-slate-500">
          Transparent PNG and WebP images are placed on a white background, and
          aspect ratios are preserved without cropping or stretching.
        </p>
      </section>

      <AdSenseSlot
        publisherId={adsense.publisherId}
        slotId={adsense.guideSlotId}
        adsEnabled={adsense.adsEnabled}
      />
    </div>
  );
}
