import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { getAdSenseConfig } from "@/lib/adsense";
import { getSiteUrl } from "@/lib/site-config";
import "./globals.css";

export function generateMetadata(): Metadata {
  const siteUrl = getSiteUrl();

  return {
    ...(siteUrl ? { metadataBase: new URL(siteUrl) } : {}),
    title: {
      default: "FormFit — Prepare Photos & PDFs for Online Forms",
      template: "%s",
    },
    description:
      "Browser-based tools to combine document photos into PDFs, compress images to KB limits, and resize photos or signatures for student and job applications.",
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const adsense = getAdSenseConfig();

  return (
    <html lang="en">
      <head>
        {adsense.publisherId && (
          <meta name="google-adsense-account" content={adsense.publisherId} />
        )}
        {adsense.adsEnabled && adsense.publisherId && (
          <script
            async
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(adsense.publisherId)}`}
            crossOrigin="anonymous"
          />
        )}
      </head>
      <body className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
        <Header />
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
