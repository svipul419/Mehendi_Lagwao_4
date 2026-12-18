import { createInquiry, validateInquiry } from "@/lib/inquiries";

const json = (body: unknown, status: number) => Response.json(body, { status, headers: { "cache-control": "no-store" } });

// shortcut: per-process rate limit; use a shared store (Redis/DB) or edge WAF when running several instances.
const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 10 * 60_000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > 8;
}

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  if (limited(ip)) return json({ error: "Too many enquiries from this connection. Please call us instead." }, 429);
  if (!req.headers.get("content-type")?.includes("application/json")) return json({ error: "Expected JSON." }, 415);
  if (Number(req.headers.get("content-length") ?? 0) > 20_000) return json({ error: "Request too large." }, 413);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error();
  } catch {
    return json({ error: "Invalid request." }, 400);
  }
  // Honeypot filled → bot. Answer like a success so it does not retry, but store nothing.
  if (typeof body.website === "string" && body.website) return json({ reference: "ML-000000", status: "received" }, 201);

  const r = validateInquiry(body);
  if (!r.ok) return json({ error: "Please check the highlighted fields.", fields: r.errors }, 422);
  const key = typeof body.idempotencyKey === "string" ? body.idempotencyKey : "";
  const source = typeof body.sourcePath === "string" ? body.sourcePath : "";
  try {
    const { reference, created } = createInquiry(r.value, key, source);
    return json({ reference, status: "received" }, created ? 201 : 200);
  } catch (e) {
    console.error("[lead] failed to store enquiry", e);
    return json({ error: "We could not save your enquiry. Please call us." }, 500);
  }
}
