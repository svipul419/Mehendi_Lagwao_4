// Public-site reads from the exported snapshot (src/content/site.json, written by scripts/export-static.ts).
// Same shapes as the database reads in cms.ts and redirects.ts, so the public pages do not need the database.
import data from "@/content/site.json";
import type { PageContent } from "@/lib/sections";
import type { Settings } from "@/lib/settings";

type Page = { path: string; title: string; publishedAt: string; content: PageContent };
const pages = data.pages as unknown as Page[];
const byPath = new Map(pages.map((p) => [p.path, p]));
const redirects = new Map((data.redirects as { from: string; to: string }[]).map((r) => [r.from, r.to]));

export const getSettings = () => data.settings as Settings;

export function getPublished(pagePath: string) {
  const p = byPath.get(pagePath);
  return p ? { id: 0, path: p.path, title: p.title, content: p.content, published_at: p.publishedAt } : null;
}

export function publishedForSitemap() {
  return pages.filter((p) => !p.content.seo.noindex).map((p) => ({ path: p.path, publishedAt: p.publishedAt }));
}

const norm = (p: string) => (p.length > 1 ? p.replace(/\/+$/, "") : p);
export const findRedirect = (path: string) => redirects.get(norm(path));
