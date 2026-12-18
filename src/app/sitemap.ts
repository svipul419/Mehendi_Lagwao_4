import type { MetadataRoute } from "next";
import { publishedForSitemap } from "@/lib/static-site";

export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.SITE_URL || "http://localhost:3000";
  return publishedForSitemap().map((p) => ({ url: base + p.path, lastModified: new Date(p.publishedAt + "Z") }));
}
