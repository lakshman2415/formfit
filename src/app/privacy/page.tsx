import type { Metadata } from "next";
import { getAdSenseConfig } from "@/lib/adsense";
import { getCanonicalUrl } from "@/lib/site-config";

export function generateMetadata(): Metadata {
  const canonical = getCanonicalUrl("/privacy");
  return {
    title: "Privacy Policy | FormFit",
    description:
      "How FormFit handles your files and browser data. Document and image tools run locally in your browser without server uploads.",
    ...(canonical ? { alternates: { canonical } } : {}),
  };
}

export default function PrivacyPage() {
  const adsense = getAdSenseConfig();

  return (
    <article className="mx-auto max-w-3xl space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
        Privacy Policy
      </h1>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-900">
          1. Browser-side file processing
        </h2>
        <p className="text-sm leading-relaxed text-slate-700">
          FormFit&apos;s Image to PDF, Image Compressor, and Photo &amp;
          Signature Resizer tools process files exclusively in your browser
          memory. Your images and generated PDFs are not uploaded to FormFit
          servers, are not stored after your browser session ends, and are not
          shared with third parties.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-900">
          2. Filenames, document contents, and accounts
        </h2>
        <p className="text-sm leading-relaxed text-slate-700">
          FormFit does not require registration or user accounts, and does not
          send your filenames, image metadata, or document contents to analytics
          services. Temporary object URLs created for image previews and file
          downloads exist only in your browser tab and are revoked when cleared
          or when you leave the page.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-900">
          3. Standard web hosting logs
        </h2>
        <p className="text-sm leading-relaxed text-slate-700">
          Like standard websites, the hosting provider serving FormFit pages may
          record basic HTTP request metadata (such as requested page URL, browser
          user-agent, and IP address) for reliability and security. This metadata
          does not include the files you process inside the tools.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-900">
          4. Advertising (Google AdSense)
        </h2>
        {adsense.adsEnabled && adsense.publisherId ? (
          <p className="text-sm leading-relaxed text-slate-700">
            This deployment has Google AdSense enabled. Google and its partners
            may use cookies or device identifiers to display and measure ads in
            accordance with Google&apos;s advertising policies. FormFit tools
            continue to operate locally even if advertising scripts are blocked.
          </p>
        ) : (
          <p className="text-sm leading-relaxed text-slate-700">
            Advertising scripts are currently disabled in this deployment. If
            Google AdSense is enabled in the future by the site operator, third-party
            advertising cookies or identifiers may be used by Google in
            accordance with its policies.
          </p>
        )}
      </section>
    </article>
  );
}
