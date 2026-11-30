# FormFit

FormFit is a browser-based suite of document and image preparation tools for students and job applicants.

## Tools

- **Image to PDF** (`/image-to-pdf`): Combine multiple JPG, JPEG, PNG, and WebP document photos into one PDF (`formfit-images.pdf` by default) in the selected order. Supports A4 Portrait (default), A4 Landscape, and Fit to Image, handles phone photo orientation and transparent backgrounds, and lazy-loads `pdf-lib` only during conversion.
- **Image Compressor** (`/compress-image`): Reduce JPG or WebP file size toward a KB upload target.
- **Photo & Signature Resizer** (`/resize-photo`): Resize passport photos and signatures to exact pixel dimensions.

All file conversions run locally in the user's browser. Files are not uploaded to a server or stored after the session.

## Local Development

Install dependencies:

```bash
npm install
```

Run the development server:

```bash
npm run dev
```

Run checks:

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## Vercel Deployment Settings

FormFit uses the Next.js App Router, so `/image-to-pdf`, `/about`, `/privacy`, `/contact`, `/ads.txt`, `/robots.txt`, and `/sitemap.xml` are served directly without custom SPA rewrite rules.

- **Framework Preset**: Next.js
- **Install Command**: `npm install`
- **Build Command**: `npm run build`
- **Output Directory**: Leave as Vercel's Next.js default (`.next`)

## Environment Variables

Copy `.env.example` to `.env.local` (or set these in Vercel Project Settings -> Environment Variables):

| Variable | Purpose | Required |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Canonical site origin (e.g. `https://your-domain.com`, no trailing slash) for `sitemap.xml`, `robots.txt`, and canonical links. On Vercel, `VERCEL_PROJECT_PRODUCTION_URL` is used automatically if this is unset. | Recommended for production |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Public contact email displayed on `/contact`. Leave unset if not ready. | Optional |
| `NEXT_PUBLIC_ADSENSE_PUBLISHER_ID` | Authorized Google AdSense publisher ID (`ca-pub-XXXXXXXXXXXXXXXX`). Renders the `<meta name="google-adsense-account" ...>` verification tag in HTML `<head>`. | Optional |
| `ADSENSE_ADS_TXT` | Exact `ads.txt` entry provided by Google AdSense (served as `text/plain` at `/ads.txt`). | Optional |
| `NEXT_PUBLIC_ADSENSE_ENABLE_ADS` | Set to `true` only after Google AdSense approves the domain and you want to load `adsbygoogle.js`. Defaults to `false`. | Optional |
| `NEXT_PUBLIC_ADSENSE_SLOT_GUIDE` | Optional AdSense display slot ID placed in informational guide sections away from Convert/Download controls. | Optional |

## Google AdSense Setup Steps (For Eligible Account Holders)

1. Deploy FormFit to your final production domain on Vercel.
2. Set `NEXT_PUBLIC_SITE_URL` (if using a custom domain) and add your authorized `NEXT_PUBLIC_ADSENSE_PUBLISHER_ID` and `ADSENSE_ADS_TXT` in Vercel Environment Variables, then redeploy.
3. Verify that `<meta name="google-adsense-account" content="ca-pub-...">` appears in the HTML `<head>` and `/ads.txt` returns `text/plain` with your exact Google entry.
4. In Google AdSense, add your final FormFit domain, complete ownership verification, and request site review.
5. Only after AdSense approves the site, enable Auto ads in AdSense or set `NEXT_PUBLIC_ADSENSE_ENABLE_ADS=true` (and optionally `NEXT_PUBLIC_ADSENSE_SLOT_GUIDE`) and redeploy.
