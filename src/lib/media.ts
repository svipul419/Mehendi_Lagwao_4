// Media library: every image is re-encoded to WebP (1600px + 640px derivative) so originals (often 5–15 MB phone
// photos) never reach visitors. Videos must already be web MP4 (H.264); the import script transcodes with ffmpeg.
import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import heicConvert from "heic-convert";
import { dataDir, db } from "./db.ts";
import { AppError, assertCan, type User } from "./perms.ts";
import { audit } from "./cms.ts";

export const uploadDir = () => path.join(dataDir(), "uploads");
export const EXT_MIME: Record<string, string> = { webp: "image/webp", mp4: "video/mp4" };
export const MEDIA_FILE_RE = /^[0-9a-f-]{36}(-640)?\.(webp|mp4)$/;
export const MAX_IMAGE = 15 * 1024 * 1024;
export const MAX_VIDEO = 60 * 1024 * 1024;

export type Crop = { left: number; top: number; width: number; height: number };
export type MediaRow = {
  id: number; file: string; kind: "image" | "video"; original_name: string; size: number; alt: string;
  width: number | null; height: number | null; poster: string | null; created_at: string;
};

/** Detect type from the file signature; browser-supplied MIME types and extensions are not trusted. SVG is never accepted. */
export function sniff(b: Buffer): "jpeg" | "png" | "webp" | "avif" | "heic" | "mp4" | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpeg";
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") return "webp";
  if (b.toString("ascii", 4, 8) !== "ftyp") return null;
  const brand = b.toString("ascii", 8, 12);
  if (["avif", "avis"].includes(brand)) return "avif";
  if (["heic", "heix", "hevc", "mif1", "msf1"].includes(brand)) return "heic";
  if (["isom", "iso2", "mp41", "mp42", "avc1", "M4V ", "dash"].includes(brand)) return "mp4";
  return null;
}

async function writeImage(id: string, input: Buffer, crop?: Crop) {
  const decoded = sniff(input) === "heic" ? Buffer.from(await heicConvert({ buffer: input, format: "JPEG", quality: 0.92 })) : input;
  const base = sharp(decoded, { limitInputPixels: 80_000_000 }).rotate();
  const src = crop ? await base.extract(crop).toBuffer() : await base.toBuffer();
  const big = await sharp(src).resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true }).webp({ quality: 80 }).toBuffer({ resolveWithObject: true });
  const small = await sharp(src).resize({ width: 640, height: 640, fit: "inside", withoutEnlargement: true }).webp({ quality: 76 }).toBuffer();
  fs.mkdirSync(uploadDir(), { recursive: true });
  fs.writeFileSync(path.join(uploadDir(), `${id}.webp`), big.data);
  fs.writeFileSync(path.join(uploadDir(), `${id}-640.webp`), small);
  return { file: `${id}.webp`, size: big.info.size, width: big.info.width, height: big.info.height };
}

/** Upload one image or MP4 video. For videos, `poster` (an image) becomes the still shown before playback. */
export async function addMedia(user: User, originalName: string, bytes: Buffer, alt: string, opts: { crop?: Crop; poster?: Buffer } = {}) {
  assertCan(user, "media.upload");
  if (bytes.length === 0) throw new AppError("invalid", "Choose a file to upload.");
  if (!alt.trim() || alt.length > 200) throw new AppError("invalid", "Describe the image or video (alt text, max 200 characters).");
  const type = sniff(bytes);
  if (!type) throw new AppError("invalid", "Only JPEG, PNG, WebP, AVIF, HEIC images or MP4 videos are allowed.");
  const id = randomUUID();
  const name = originalName.slice(0, 200);
  if (type === "mp4") {
    if (bytes.length > MAX_VIDEO) throw new AppError("invalid", "Videos must be 60 MB or smaller — export a shorter or 720p MP4.");
    fs.mkdirSync(uploadDir(), { recursive: true });
    fs.writeFileSync(path.join(uploadDir(), `${id}.mp4`), bytes);
    const poster = opts.poster ? await writeImage(id, opts.poster) : null;
    db().prepare("INSERT INTO media (file, kind, original_name, mime, size, alt, width, height, poster, uploaded_by) VALUES (?, 'video', ?, 'video/mp4', ?, ?, ?, ?, ?, ?)")
      .run(`${id}.mp4`, name, bytes.length, alt.trim(), poster?.width ?? null, poster?.height ?? null, poster?.file ?? null, user.id);
    audit(user.id, "media.upload", "media", `${id}.mp4`, name);
    return `/media/${id}.mp4`;
  }
  if (bytes.length > MAX_IMAGE) throw new AppError("invalid", "Images must be 15 MB or smaller.");
  let img;
  try {
    img = await writeImage(id, bytes, opts.crop);
  } catch {
    throw new AppError("invalid", "That image could not be read. Try exporting it as JPEG.");
  }
  db().prepare("INSERT INTO media (file, kind, original_name, mime, size, alt, width, height, uploaded_by) VALUES (?, 'image', ?, 'image/webp', ?, ?, ?, ?, ?)")
    .run(img.file, name, img.size, alt.trim(), img.width, img.height, user.id);
  audit(user.id, "media.upload", "media", img.file, name);
  return `/media/${img.file}`;
}

export const listMedia = () => db().prepare("SELECT * FROM media ORDER BY id DESC").all() as MediaRow[];
