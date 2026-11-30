import type { MetadataRoute } from "next";
import { FORMFIT_TOOLS, getSiteUrl } from "@/lib/site-config";

export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteUrl();
  if (!siteUrl) {
    return [];
  }

  const staticPaths = ["/", "/about", "/privacy", "/contact"];
  const toolPaths = FORMFIT_TOOLS.map((tool) => tool.href);
  const allPaths = [...staticPaths, ...toolPaths];

  return allPaths.map((path) => ({
    url: new URL(path, siteUrl).toString(),
    changeFrequency: path === "/" ? "weekly" : "monthly",
    priority: path === "/" ? 1 : path.startsWith("/about") || path.startsWith("/privacy") || path.startsWith("/contact") ? 0.5 : 0.9,
  }));
}
