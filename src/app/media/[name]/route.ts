import fs from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import { EXT_MIME, MEDIA_FILE_RE, uploadDir } from "@/lib/media";

// Media files are immutable (new upload = new UUID), so they can be cached forever.
// Range requests are required for video seeking and for Safari to play MP4 at all.
export async function GET(req: Request, { params }: RouteContext<"/media/[name]">) {
  const { name } = await params;
  const m = MEDIA_FILE_RE.exec(name);
  if (!m) return new Response("Not found", { status: 404 });
  const file = path.join(uploadDir(), name);
  let size: number;
  try {
    size = (await fs.promises.stat(file)).size;
  } catch {
    return new Response("Not found", { status: 404 });
  }
  const headers: Record<string, string> = {
    "content-type": EXT_MIME[m[2]],
    "cache-control": "public, max-age=31536000, immutable",
    "x-content-type-options": "nosniff",
    "accept-ranges": "bytes",
  };
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("range") ?? "");
  if (range && (range[1] || range[2])) {
    const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
    const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    if (start > end || start >= size) return new Response(null, { status: 416, headers: { "content-range": `bytes */${size}` } });
    const body = Readable.toWeb(fs.createReadStream(file, { start, end })) as ReadableStream;
    return new Response(body, { status: 206, headers: { ...headers, "content-range": `bytes ${start}-${end}/${size}`, "content-length": String(end - start + 1) } });
  }
  const body = Readable.toWeb(fs.createReadStream(file)) as ReadableStream;
  return new Response(body, { headers: { ...headers, "content-length": String(size) } });
}
