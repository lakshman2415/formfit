import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  FileText,
  Lock,
  Maximize2,
  Minimize2,
  Smartphone,
} from "lucide-react";
import { FORMFIT_TOOLS, getCanonicalUrl } from "@/lib/site-config";

export function generateMetadata(): Metadata {
  const canonical = getCanonicalUrl("/");
  return {
    title: "FormFit — Prepare Photos & PDFs for Online Forms",
    description:
      "Browser-based tools for students and job applicants to combine document photos into a PDF, compress images to KB limits, and resize photos or signatures.",
    ...(canonical ? { alternates: { canonical } } : {}),
  };
}

const TOOL_ICONS = {
  "image-to-pdf": FileText,
  "compress-image": Minimize2,
  "resize-photo": Maximize2,
} as const;

export default function HomePage() {
  return (
    <div className="space-y-12">
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-10">
        <div className="max-w-2xl space-y-4">
          <span className="inline-flex items-center rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
            100% Browser-Side Processing
          </span>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Prepare photos and documents for online forms
          </h1>
          <p className="text-base leading-relaxed text-slate-600">
            FormFit helps students and job applicants combine document photos
            into PDFs, meet strict KB upload limits, and match exact photo or
            signature dimensions — without uploading files to any server.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/image-to-pdf"
              className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white shadow-xs hover:bg-blue-800"
            >
              Open Image to PDF
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/about"
              className="inline-flex items-center rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              How FormFit works
            </Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="tools-heading" className="space-y-4">
        <div className="flex items-baseline justify-between">
          <h2 id="tools-heading" className="text-xl font-bold text-slate-900">
            Form preparation tools
          </h2>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {FORMFIT_TOOLS.map((tool) => {
            const Icon =
              TOOL_ICONS[tool.slug as keyof typeof TOOL_ICONS] ?? FileText;
            return (
              <Link
                key={tool.slug}
                href={tool.href}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:border-blue-300 hover:shadow-sm"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    {tool.badge && (
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                        {tool.badge}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-4 text-lg font-semibold text-slate-900 group-hover:text-blue-700">
                    {tool.name}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {tool.shortDescription}
                  </p>
                </div>

                <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700">
                  Use tool
                  <ArrowRight
                    className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <Lock className="h-5 w-5 text-blue-700" aria-hidden="true" />
          <h3 className="mt-3 text-sm font-semibold text-slate-900">
            Files stay on your device
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            All conversions run in your browser using Canvas and pdf-lib. Your
            documents are never uploaded or stored on FormFit servers.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <FileText className="h-5 w-5 text-blue-700" aria-hidden="true" />
          <h3 className="mt-3 text-sm font-semibold text-slate-900">
            Honest output sizes
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Every tool reports the actual generated file size so you can check
            it against your portal&apos;s upload requirements before submitting.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <Smartphone className="h-5 w-5 text-blue-700" aria-hidden="true" />
          <h3 className="mt-3 text-sm font-semibold text-slate-900">
            Built for desktop and phone
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Clean controls work on mobile screens so you can convert phone
            photos of certificates right before uploading.
          </p>
        </div>
      </section>
    </div>
  );
}
