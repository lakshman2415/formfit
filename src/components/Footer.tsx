import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-3">
          <div>
            <p className="text-base font-bold text-slate-900">FormFit</p>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Simple file preparation tools for students and job applicants.
              Files are processed in your browser and are not uploaded to a
              server.
            </p>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Tools
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link
                  href="/image-to-pdf"
                  className="text-slate-600 hover:text-blue-700"
                >
                  Image to PDF
                </Link>
              </li>
              <li>
                <Link
                  href="/compress-image"
                  className="text-slate-600 hover:text-blue-700"
                >
                  Image Compressor
                </Link>
              </li>
              <li>
                <Link
                  href="/resize-photo"
                  className="text-slate-600 hover:text-blue-700"
                >
                  Photo &amp; Signature Resizer
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Information
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link
                  href="/about"
                  className="text-slate-600 hover:text-blue-700"
                >
                  About
                </Link>
              </li>
              <li>
                <Link
                  href="/privacy"
                  className="text-slate-600 hover:text-blue-700"
                >
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/contact"
                  className="text-slate-600 hover:text-blue-700"
                >
                  Contact
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 border-t border-slate-100 pt-6 text-xs text-slate-500">
          FormFit — Browser-based document and photo preparation.
        </div>
      </div>
    </footer>
  );
}
