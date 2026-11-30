import { getAdSenseConfig } from "@/lib/adsense";

export const dynamic = "force-dynamic";

export function GET() {
  const { adsTxtContent } = getAdSenseConfig();

  if (!adsTxtContent) {
    return new Response("ads.txt is not configured for this deployment.\n", {
      status: 404,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  }

  return new Response(`${adsTxtContent}\n`, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
