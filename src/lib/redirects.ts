// 301 redirects for moved/old URLs (plan SEO-02). Applied only when no published page owns the path,
// so a redirect can never hide a live page. Loops and chains are rejected at save time.
import { db } from "./db.ts";
import { AppError, assertCan, type User } from "./perms.ts";
import { audit } from "./cms.ts";

const PATH_RE = /^\/[\w\-./~%]*$/;
const bad = (m: string) => new AppError("invalid", m);
const norm = (p: string) => (p.length > 1 ? p.replace(/\/+$/, "") : p);

export const findRedirect = (path: string) =>
  (db().prepare("SELECT to_path FROM redirects WHERE from_path = ?").get(norm(path)) as { to_path: string } | undefined)?.to_path;

export const listRedirects = () =>
  db().prepare("SELECT r.id, r.from_path, r.to_path, r.created_at, u.name AS by FROM redirects r LEFT JOIN users u ON u.id = r.created_by ORDER BY r.from_path").all() as
    { id: number; from_path: string; to_path: string; created_at: string; by: string | null }[];

export function addRedirect(user: User, fromRaw: string, toRaw: string) {
  assertCan(user, "page.publish");
  const from = norm(fromRaw.trim());
  const to = toRaw.trim();
  if (!PATH_RE.test(from) || from === "/" || from.length > 200) throw bad("“From” must be a path like /old-page.");
  if (!(PATH_RE.test(to) || /^https:\/\/\S+$/.test(to)) || to.length > 300) throw bad("“To” must be a path like /new-page or an https:// address.");
  if (norm(to) === from) throw bad("A page cannot redirect to itself.");
  if (db().prepare("SELECT 1 FROM pages WHERE path = ?").get(from)) throw bad(`${from} is an existing page — redirects only apply to URLs without a page.`);
  if (db().prepare("SELECT 1 FROM redirects WHERE from_path = ?").get(norm(to))) throw bad(`${to} is itself redirected — point straight at the final page to avoid chains.`);
  if (db().prepare("SELECT 1 FROM redirects WHERE to_path = ?").get(from)) throw bad(`Other redirects point to ${from}; update those instead of creating a chain.`);
  db().prepare("INSERT INTO redirects (from_path, to_path, created_by) VALUES (?, ?, ?) ON CONFLICT(from_path) DO UPDATE SET to_path = excluded.to_path")
    .run(from, to, user.id);
  audit(user.id, "redirect.save", "redirect", from, `→ ${to}`);
}

export function deleteRedirect(user: User, id: number) {
  assertCan(user, "page.publish");
  const r = db().prepare("DELETE FROM redirects WHERE id = ? RETURNING from_path").get(id) as { from_path: string } | undefined;
  if (r) audit(user.id, "redirect.delete", "redirect", r.from_path);
}
