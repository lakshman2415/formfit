import type { Metadata } from "next";
import { getCanonicalUrl, getContactEmail } from "@/lib/site-config";

export function generateMetadata(): Metadata {
  const canonical = getCanonicalUrl("/contact");
  return {
    title: "Contact | FormFit",
    description:
      "Contact information and troubleshooting guidance for FormFit browser-based form tools.",
    ...(canonical ? { alternates: { canonical } } : {}),
  };
}

export default function ContactPage() {
  const contactEmail = getContactEmail();

  return (
    <article className="mx-auto max-w-3xl space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
        Contact
      </h1>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-900">
          Site contact
        </h2>
        {contactEmail ? (
          <p className="text-sm leading-relaxed text-slate-700">
            For questions, bug reports, or feedback about FormFit, email{" "}
            <a
              href={`mailto:${contactEmail}`}
              className="font-medium text-blue-700 underline"
            >
              {contactEmail}
            </a>
            .
          </p>
        ) : (
          <p className="text-sm leading-relaxed text-slate-700">
            No public contact email address is configured for this deployment
            yet. Site administrators can set{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">
              NEXT_PUBLIC_CONTACT_EMAIL
            </code>{" "}
            in the deployment environment variables to publish an official
            contact address here.
          </p>
        )}
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-900">
          Quick troubleshooting
        </h2>
        <ul className="list-disc space-y-2 pl-5 text-sm text-slate-700">
          <li>
            <strong>File rejected or failed to decode:</strong> Make sure the
            file is a valid JPG, JPEG, PNG, or WebP image (not an HTML page or
            corrupted download renamed to .jpg).
          </li>
          <li>
            <strong>Large batch feels slow on mobile:</strong> Try converting
            in smaller batches or resizing multi-megapixel phone photos first.
          </li>
          <li>
            <strong>PDF is larger than your form&apos;s limit:</strong> Check
            the generated PDF size shown before downloading, or compress
            individual images first with the Image Compressor.
          </li>
        </ul>
      </section>
    </article>
  );
}
