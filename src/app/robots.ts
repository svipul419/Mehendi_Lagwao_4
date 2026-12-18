import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const base = process.env.SITE_URL || "http://localhost:3000";
  // Staging/preview environments set NOINDEX=1 so they are never indexed (plan OPS-02).
  if (process.env.NOINDEX === "1") return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/preview", "/api"] },
    sitemap: `${base}/sitemap.xml`,
  };
}
