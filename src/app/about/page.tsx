import type { Metadata } from "next";
import Link from "next/link";
import { FORMFIT_TOOLS, getCanonicalUrl } from "@/lib/site-config";

export function generateMetadata(): Metadata {
  const canonical = getCanonicalUrl("/about");
  return {
    title: "About FormFit — Browser-Based Form File Tools",
    description:
      "Learn how FormFit helps students and job applicants prepare PDFs, photos, and signatures directly inside their web browser.",
    ...(canonical ? { alternates: { canonical } } : {}),
  };
}

export default function AboutPage() {
  return (
    <article className="mx-auto max-w-3xl space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
        About FormFit
      </h1>

      <p className="text-sm leading-relaxed text-slate-700 sm:text-base">
        FormFit is a focused set of browser-based file utilities built for
        students and job applicants preparing documents, passport photos, and
        signatures for online application portals.
      </p>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-900">
          How FormFit processes your files
        </h2>
        <p className="text-sm leading-relaxed text-slate-700">
          Every tool on FormFit runs entirely inside your browser using
          standard Web APIs (HTML5 Canvas and client-side PDF generation via{" "}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">
            pdf-lib
          </code>
          ). When you select images to convert to PDF, compress, or resize, the
          files stay on your device and are not uploaded to a FormFit backend.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-900">
          Available tools
        </h2>
        <ul className="list-disc space-y-2 pl-5 text-sm text-slate-700">
          {FORMFIT_TOOLS.map((tool) => (
            <li key={tool.slug}>
              <Link
                href={tool.href}
                className="font-medium text-blue-700 hover:underline"
              >
                {tool.name}
              </Link>
              : {tool.shortDescription}
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-900">
          Important note on portal upload rules
        </h2>
        <p className="text-sm leading-relaxed text-slate-700">
          Application portals enforce their own limits on file size, page
          dimensions, and image clarity. FormFit displays the actual generated
          file size and pixel dimensions after each conversion so you can check
          your file before uploading it to a third-party form.
        </p>
      </section>
    </article>
  );
}
