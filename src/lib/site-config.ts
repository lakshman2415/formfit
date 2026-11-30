/**
 * Site configuration and environment-derived metadata helpers.
 * Never invents a production domain or contact email when unset.
 */

const PLACEHOLDER_HOST_PATTERN =
  /(example\.com|example\.org|example\.net|your-domain|yourdomain|localhost\.localdomain|placeholder)/i;

function normalizeHttpUrl(raw: string | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed || PLACEHOLDER_HOST_PATTERN.test(trimmed)) return null;

  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  try {
    const parsed = new URL(withProtocol);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.origin;
  } catch {
    return null;
  }
}

/**
 * Returns the canonical site origin when explicitly configured or provided by Vercel.
 * Returns null if no real production/deployment URL is available.
 */
export function getSiteUrl(): string | null {
  const explicit = normalizeHttpUrl(process.env.NEXT_PUBLIC_SITE_URL);
  if (explicit) return explicit;

  const vercelProd = normalizeHttpUrl(
    process.env.VERCEL_PROJECT_PRODUCTION_URL
  );
  if (vercelProd) return vercelProd;

  const vercelPreview = normalizeHttpUrl(process.env.VERCEL_URL);
  if (vercelPreview) return vercelPreview;

  return null;
}

/**
 * Returns a full canonical URL for a given path when a real site URL is configured.
 */
export function getCanonicalUrl(path: string): string | undefined {
  const base = getSiteUrl();
  if (!base) return undefined;
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return new URL(normalizedPath, base).toString();
}

/**
 * Returns the configured public contact email if valid, or null if not set.
 */
export function getContactEmail(): string | null {
  const raw = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim();
  if (!raw) return null;
  if (PLACEHOLDER_HOST_PATTERN.test(raw)) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw)) return null;
  return raw;
}

export interface ToolInfo {
  slug: string;
  href: string;
  name: string;
  shortDescription: string;
  metaTitle: string;
  metaDescription: string;
  badge?: string;
}

export const FORMFIT_TOOLS: ToolInfo[] = [
  {
    slug: "image-to-pdf",
    href: "/image-to-pdf",
    name: "Image to PDF",
    shortDescription:
      "Combine multiple JPG, PNG, and WebP document photos into one PDF in the exact page order.",
    metaTitle: "Image to PDF Converter — Combine Photos into One PDF | FormFit",
    metaDescription:
      "Combine multiple JPG, PNG, and WebP document photos into a single PDF entirely in your browser. Reorder pages, choose A4 or fit-to-image, and download immediately.",
    badge: "New",
  },
  {
    slug: "compress-image",
    href: "/compress-image",
    name: "Image Compressor",
    shortDescription:
      "Reduce JPG or WebP image file size toward a KB target for exam and job portal upload limits.",
    metaTitle: "Image Compressor — Reduce Photo File Size in KB | FormFit",
    metaDescription:
      "Compress JPG, PNG, and WebP photos in your browser to meet strict KB upload limits on scholarship, exam, and job application forms.",
  },
  {
    slug: "resize-photo",
    href: "/resize-photo",
    name: "Photo & Signature Resizer",
    shortDescription:
      "Resize and fit passport photos or signatures to exact pixel dimensions with a clean background.",
    metaTitle: "Photo & Signature Resizer — Exact Pixel Dimensions | FormFit",
    metaDescription:
      "Resize passport photos and scanned signatures to exact pixel widths and heights in your browser without distortion or server uploads.",
  },
];
