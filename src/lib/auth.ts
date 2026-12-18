import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { db } from "./db.ts";
import { verifyPassword } from "./password.ts";
import type { User } from "./perms.ts";
import { verifyTotp } from "./totp.ts";
import { serverSecret } from "./preview.ts";
import { audit } from "./cms.ts";

const COOKIE = "ml_session";
const MFA_COOKIE = "ml_mfa";
const TTL_MS = 8 * 60 * 60 * 1000;
const sha = (t: string) => createHash("sha256").update(t).digest("hex");
const cookieOpts = (maxAge: number) => ({ httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/", maxAge });

export type SessionUser = User & { mfa: boolean };

/** Admins and publishers must use two-step login in production (plan: privileged MFA). Optional in local development. */
export const mfaRequired = (u: SessionUser) => u.role !== "editor" && !u.mfa && process.env.NODE_ENV === "production";

// shortcut: in-memory lockout (single process); move to the DB/Redis when running more than one instance.
const failures = new Map<string, { count: number; until: number }>();
const MAX_TRACKED = 1000; // keys kept before expired entries are swept, so the map cannot grow without bound
const EMAIL_MAX = 254;    // RFC 5321 address limit; longer input is rejected before it is stored anywhere
function fail(key: string) {
  const now = Date.now();
  if (failures.size >= MAX_TRACKED) for (const [k, v] of failures) if (v.until <= now) failures.delete(k);
  const prev = failures.get(key);
  const count = prev && prev.until > 0 && prev.until <= now ? 1 : (prev?.count ?? 0) + 1; // a served lockout starts a fresh count
  failures.set(key, { count, until: count >= 5 ? now + 15 * 60 * 1000 : 0 });
}
const locked = (key: string) => (failures.get(key)?.until ?? 0) > Date.now();

async function startSession(userId: number) {
  const token = randomBytes(32).toString("base64url");
  db().prepare("DELETE FROM sessions WHERE expires_at < ?").run(Date.now());
  db().prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)").run(sha(token), userId, Date.now() + TTL_MS);
  (await cookies()).set(COOKIE, token, cookieOpts(TTL_MS / 1000));
  audit(userId, "auth.login", "user", userId);
}

// Second-step ticket: proves the password was correct for this user within the last 5 minutes.
const signTicket = (userId: number, exp: number) => createHmac("sha256", `mfa:${serverSecret()}`).update(`${userId}.${exp}`).digest("base64url");

export async function login(emailRaw: string, password: string): Promise<"ok" | "mfa" | "locked" | null> {
  const email = emailRaw.trim().toLowerCase();
  if (email.length > EMAIL_MAX) return null; // no account can have it; never log or track it
  if (locked(email)) return "locked";
  const row = db().prepare("SELECT id, password_hash, disabled, totp_enabled FROM users WHERE email = ?").get(email) as
    { id: number; password_hash: string; disabled: number; totp_enabled: number } | undefined;
  if (!row || row.disabled || !verifyPassword(password, row.password_hash)) {
    fail(email);
    audit(row?.id ?? null, "auth.login_failed", "user", row?.id ?? null, email);
    return null;
  }
  failures.delete(email);
  if (row.totp_enabled) {
    const exp = Date.now() + 5 * 60 * 1000;
    (await cookies()).set(MFA_COOKIE, `${row.id}.${exp}.${signTicket(row.id, exp)}`, cookieOpts(300));
    return "mfa";
  }
  await startSession(row.id);
  return "ok";
}

export async function loginSecondStep(code: string): Promise<"ok" | "expired" | "locked" | null> {
  const jar = await cookies();
  const [id, exp, sig] = (jar.get(MFA_COOKIE)?.value ?? "").split(".");
  const userId = Number(id);
  const want = Buffer.from(signTicket(userId, Number(exp)));
  if (!sig || Number(exp) < Date.now() || want.length !== Buffer.from(sig).length || !timingSafeEqual(want, Buffer.from(sig))) return "expired";
  const key = `mfa:${userId}`;
  if (locked(key)) return "locked";
  const row = db().prepare("SELECT totp_secret FROM users WHERE id = ? AND disabled = 0 AND totp_enabled = 1").get(userId) as { totp_secret: string } | undefined;
  if (!row || !verifyTotp(row.totp_secret, code.trim())) {
    fail(key);
    audit(userId, "auth.mfa_failed", "user", userId);
    return null;
  }
  failures.delete(key);
  jar.delete(MFA_COOKIE);
  await startSession(userId);
  return "ok";
}

export const getUser = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const row = db().prepare(`SELECT u.id, u.email, u.name, u.role, u.totp_enabled FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ? AND s.expires_at > ? AND u.disabled = 0`).get(sha(token), Date.now()) as (User & { totp_enabled: number }) | undefined;
  return row ? { id: row.id, email: row.email, name: row.name, role: row.role, mfa: !!row.totp_enabled } : null;
});

export async function currentSessionHash() {
  return sha((await cookies()).get(COOKIE)?.value ?? "");
}

/**
 * Use in every admin page: layouts render in parallel with pages, so a layout redirect alone does not guard page data.
 * Privileged users without two-step login (production) are sent to set it up first.
 */
export async function requireUser({ allowWithoutMfa = false } = {}): Promise<SessionUser> {
  const user = await getUser();
  if (!user) redirect("/admin/login");
  if (!allowWithoutMfa && mfaRequired(user)) redirect("/admin/account?setup=mfa");
  return user;
}

export async function logout() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) db().prepare("DELETE FROM sessions WHERE token_hash = ?").run(sha(token));
  jar.delete(COOKIE);
}
