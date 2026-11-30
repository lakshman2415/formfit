import type { Metadata } from "next";
import { CompressImageTool } from "@/components/CompressImageTool";
import { FORMFIT_TOOLS, getCanonicalUrl } from "@/lib/site-config";

const toolMeta = FORMFIT_TOOLS.find((t) => t.slug === "compress-image")!;

export function generateMetadata(): Metadata {
  const canonical = getCanonicalUrl(toolMeta.href);
  return {
    title: toolMeta.metaTitle,
    description: toolMeta.metaDescription,
    ...(canonical ? { alternates: { canonical } } : {}),
  };
}

export default function CompressImagePage() {
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Image Compressor
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
          Reduce JPG, PNG, or WebP photo file sizes toward a specific KB limit
          for online exam, scholarship, and job application forms. All
          compression runs locally in your browser.
        </p>
      </div>

      <CompressImageTool />

      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="text-base font-semibold text-slate-900">
          How to compress an image for an online form
        </h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-slate-600">
          <li>Select your JPG, PNG, or WebP file from your device.</li>
          <li>
            Enter the maximum file size in KB required by your form (or pick a
            common preset like 50 KB or 100 KB).
          </li>
          <li>
            Click <strong>Compress Image</strong>, verify the actual output size
            and clarity, and click <strong>Download</strong>.
          </li>
        </ol>
      </section>
    </div>
  );
}
