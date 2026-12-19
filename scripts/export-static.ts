// Exports what the public site shows to src/content/site.json and copies the media it uses into public/media/.
// The static deployment (Vercel) reads these files instead of the SQLite database, which stays the editing source.
// Run after publishing changes in the admin:  npm run export:static
// Page-level media choices from src/content/media-map.json are applied here; a missing target fails the export.
// Videos above 8 MB are re-encoded for the web (H.264, same size and frame rate, CRF 22, faststart, no audio track).
// Needs ffmpeg: set FFMPEG_PATH, or install the ffmpeg-static binary (npm rebuild ffmpeg-static).
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { db } from "../src/lib/db.ts";
import { getSettings } from "../src/lib/cms.ts";
import { listRedirects } from "../src/lib/redirects.ts";
import { uploadDir } from "../src/lib/media.ts";

const root = process.cwd();
const rows = db().prepare(`SELECT p.path, p.title, r.content_json, r.published_at FROM pages p
  JOIN page_revisions r ON r.id = p.published_revision_id ORDER BY p.path`).all() as
  { path: string; title: string; content_json: string; published_at: string }[];
const pages = rows.map((r) => ({ path: r.path, title: r.title, publishedAt: r.published_at, content: JSON.parse(r.content_json) }));
const redirects = listRedirects().map((r) => ({ from: r.from_path, to: r.to_path }));
const settings = getSettings();

// Apply the page-level media map (replace items, append items). Every target must exist.
type Section = { type: string; data: Record<string, unknown> & { items?: Record<string, unknown>[] } };
type MapEdit = { path: string; section: string; index?: number; set?: Record<string, unknown>; items?: Record<string, unknown>[] };
const map = JSON.parse(fs.readFileSync(path.join(root, "src", "content", "media-map.json"), "utf8")) as { replace: MapEdit[]; append: MapEdit[] };
const sectionOf = (e: MapEdit) => {
  const page = pages.find((p) => p.path === e.path);
  if (!page) throw new Error(`media-map: no published page ${e.path}`);
  const sec = (page.content.sections as Section[]).find((s) => s.type === e.section);
  if (!sec) throw new Error(`media-map: ${e.path} has no ${e.section}`);
  return sec;
};
for (const e of map.replace) {
  // no index: the fields are set on the section itself (a TextImage's or CTA's own image and film)
  const item = e.index === undefined ? sectionOf(e).data : sectionOf(e).data.items?.[e.index];
  if (!item) throw new Error(`media-map: ${e.path} ${e.section} has no item ${e.index}`);
  Object.assign(item, e.set);
}
for (const e of map.append) {
  const sec = sectionOf(e);
  sec.data.items = [...(sec.data.items ?? []), ...(e.items ?? [])];
}

// Every /media/ file the published pages reference, plus the -640 derivative and the poster still of each video.
const refs = new Set<string>();
for (const p of pages) for (const m of JSON.stringify(p.content).matchAll(/\/media\/([0-9a-f-]{36}\.(?:webp|mp4))/g)) {
  refs.add(m[1]);
  if (m[1].endsWith(".mp4")) refs.add(m[1].replace(/\.mp4$/, ".webp"));
  if (m[1].endsWith(".webp")) refs.add(m[1].replace(/\.webp$/, "-640.webp"));
}
const outDir = path.join(root, "public", "media");
fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

const ffmpeg = process.env.FFMPEG_PATH ?? (createRequire(import.meta.url)("ffmpeg-static") as string);
let copied = 0, encoded = 0;
const missing: string[] = [];
for (const name of refs) {
  const src = path.join(uploadDir(), name);
  const dst = path.join(outDir, name);
  if (!fs.existsSync(src)) { if (!name.endsWith("-640.webp")) missing.push(name); continue; } // derivatives may be absent
  if (name.endsWith(".mp4") && fs.statSync(src).size > 8 * 1024 * 1024) {
    execFileSync(ffmpeg, ["-hide_banner", "-loglevel", "error", "-y", "-i", src, "-c:v", "libx264", "-preset", "slow", "-crf", "22",
      "-pix_fmt", "yuv420p", "-an", "-movflags", "+faststart", dst], { stdio: "inherit" });
    encoded++;
  } else {
    fs.copyFileSync(src, dst);
    copied++;
  }
}

// Newly encoded client clips (media/new, committed by scripts/prepare-new-media.sh) go in as they are.
const newSrc = path.join(root, "media", "new");
if (fs.existsSync(newSrc)) {
  fs.mkdirSync(path.join(outDir, "new"), { recursive: true });
  for (const f of fs.readdirSync(newSrc)) { fs.copyFileSync(path.join(newSrc, f), path.join(outDir, "new", f)); copied++; }
}

const outFile = path.join(root, "src", "content", "site.json");
fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, JSON.stringify({ exportedAt: new Date().toISOString(), settings, pages, redirects }, null, 2) + "\n");
console.log(`pages ${pages.length} · redirects ${redirects.length} · media-map ${map.replace.length} replace + ${map.append.length} append · copied ${copied} · re-encoded ${encoded}${missing.length ? ` · MISSING: ${missing.join(", ")}` : ""}`);
