// Imports the client's phone videos (MOV/MP4, often HEVC and 30–160 MB) as web-ready MP4s:
// H.264 + AAC, longest side ≤ 1280px, max 60s, "faststart" for instant playback, plus a poster still.
// Requires ffmpeg (npm package ffmpeg-static — its install script must be approved) or FFMPEG_PATH.
// Run: node scripts/import-videos.ts "C:/path/to/Mehendi Lagwao Media Gallery"
// Re-runnable: identical files (same content hash) and already-imported names are skipped.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { db } from "../src/lib/db.ts";
import { addMedia } from "../src/lib/media.ts";
import type { User } from "../src/lib/perms.ts";

const src = process.argv[2];
if (!src || !fs.existsSync(src)) throw new Error("Usage: node scripts/import-videos.ts <media folder>");
const ffmpeg = process.env.FFMPEG_PATH ?? (createRequire(import.meta.url)("ffmpeg-static") as string);
if (!ffmpeg || !fs.existsSync(ffmpeg)) {
  throw new Error("ffmpeg not found. Run `npm install-scripts approve ffmpeg-static && npm rebuild ffmpeg-static`, or set FFMPEG_PATH.");
}

const admin = db().prepare("SELECT id, email, name, role FROM users WHERE role = 'admin' AND disabled = 0 ORDER BY id LIMIT 1").get() as User;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ml-video-"));
const seen = new Set<string>();

for (const file of fs.readdirSync(src).filter((f) => /\.(mov|mp4|m4v)$/i.test(f)).sort()) {
  const full = path.join(src, file);
  const hash = createHash("sha1").update(fs.readFileSync(full)).digest("hex");
  if (seen.has(hash)) {
    console.log(`skip ${file} (duplicate)`);
    continue;
  }
  seen.add(hash);
  if (db().prepare("SELECT 1 FROM media WHERE original_name = ? AND kind = 'video'").get(file)) {
    console.log(`skip ${file} (already imported)`);
    continue;
  }
  const mp4 = path.join(tmp, `${hash}.mp4`);
  const poster = path.join(tmp, `${hash}.jpg`);
  const scale = "scale='if(gt(iw,ih),min(1280,iw),-2)':'if(gt(iw,ih),-2,min(1280,ih))'";
  execFileSync(ffmpeg, ["-y", "-loglevel", "error", "-i", full, "-t", "60", "-vf", scale, "-c:v", "libx264", "-preset", "slow", "-crf", "26",
    "-pix_fmt", "yuv420p", "-profile:v", "high", "-movflags", "+faststart", "-c:a", "aac", "-b:a", "96k", "-ac", "2", mp4]);
  execFileSync(ffmpeg, ["-y", "-loglevel", "error", "-ss", "1", "-i", mp4, "-frames:v", "1", "-q:v", "3", poster]);
  const out = await addMedia(admin, file, fs.readFileSync(mp4), `Mehendi video (${file}) — add a description in the media library`, { poster: fs.readFileSync(poster) });
  console.log(`imported ${file} → ${out} (${(fs.statSync(mp4).size / 1048576).toFixed(1)} MB)`);
}
fs.rmSync(tmp, { recursive: true, force: true });
console.log("Done. Videos are in the media library; pick them in a portfolio item's or hero's video field, then publish.");
