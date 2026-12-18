// Signed, expiring draft-preview links for reviewers without an account (plan WMS-07).
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { db } from "./db.ts";

/** Random per-installation signing secret (or APP_SECRET env), persisted in settings. */
export function serverSecret(): string {
  if (process.env.APP_SECRET) return process.env.APP_SECRET;
  const row = db().prepare("SELECT value FROM settings WHERE key = 'app_secret'").get() as { value: string } | undefined;
  if (row) return row.value;
  const s = randomBytes(32).toString("hex");
  db().prepare("INSERT OR IGNORE INTO settings (key, value) VALUES ('app_secret', ?)").run(s);
  return (db().prepare("SELECT value FROM settings WHERE key = 'app_secret'").get() as { value: string }).value;
}

const sign = (pageId: number, exp: number) => createHmac("sha256", `preview:${serverSecret()}`).update(`${pageId}.${exp}`).digest("base64url");

export function previewToken(pageId: number, hours = 48) {
  const exp = Date.now() + hours * 3_600_000;
  return { token: `${exp}.${sign(pageId, exp)}`, exp };
}

export function verifyPreviewToken(pageId: number, token: string | undefined): boolean {
  const [expRaw, sig] = (token ?? "").split(".");
  const exp = Number(expRaw);
  if (!sig || !Number.isFinite(exp) || exp < Date.now()) return false;
  const want = Buffer.from(sign(pageId, exp));
  const got = Buffer.from(sig);
  return want.length === got.length && timingSafeEqual(want, got);
}
