// Content service. Rule: editing changes only pages.draft_json; the public site reads only
// the immutable revision at pages.published_revision_id. Every privileged call checks permissions here.
import { db, tx } from "./db.ts";
import { AppError, assertCan, type User } from "./perms.ts";
import { cleanContent, mediaIn, LINK_RE, SECTION_TYPES, emptyData, newSectionId, type PageContent } from "./sections.ts";
import { DEFAULT_SETTINGS, type Settings } from "./settings.ts";

export type PageRow = {
  id: number;
  path: string;
  title: string;
  protected: number;
  draft_json: string;
  draft_version: number;
  draft_status: "draft" | "in_review";
  published_revision_id: number | null;
  published_from_version: number | null;
  updated_at: string;
  updated_by_name: string | null;
};

export function audit(userId: number | null, action: string, entity: string, entityId: string | number | null, detail = "") {
  db().prepare("INSERT INTO audit_logs (user_id, action, entity, entity_id, detail) VALUES (?, ?, ?, ?, ?)")
    .run(userId, action, entity, entityId === null ? null : String(entityId), detail);
}

export function recentActivity(limit = 15) {
  return db().prepare(`SELECT a.at, a.action, a.entity, a.entity_id, a.detail, u.name AS user
    FROM audit_logs a LEFT JOIN users u ON u.id = a.user_id ORDER BY a.id DESC LIMIT ?`).all(limit) as
    { at: string; action: string; entity: string; entity_id: string | null; detail: string; user: string | null }[];
}

// ---------- public reads ----------

export function getPublished(pagePath: string) {
  const row = db().prepare(`SELECT p.id, p.path, p.title, r.content_json, r.published_at FROM pages p
    JOIN page_revisions r ON r.id = p.published_revision_id WHERE p.path = ?`).get(pagePath) as
    { id: number; path: string; title: string; content_json: string; published_at: string } | undefined;
  return row ? { ...row, content: JSON.parse(row.content_json) as PageContent } : null;
}

export function publishedForSitemap() {
  return (db().prepare(`SELECT p.path, r.content_json, r.published_at FROM pages p
    JOIN page_revisions r ON r.id = p.published_revision_id ORDER BY p.path`).all() as
    { path: string; content_json: string; published_at: string }[])
    .filter((r) => !(JSON.parse(r.content_json) as PageContent).seo.noindex)
    .map((r) => ({ path: r.path, publishedAt: r.published_at }));
}

// ---------- admin: pages ----------

export function listPages() {
  return db().prepare(`SELECT id, path, title, protected, draft_version, draft_status, published_revision_id,
    published_from_version, updated_at FROM pages ORDER BY path`).all() as Omit<PageRow, "draft_json" | "updated_by_name">[];
}

export function getPage(id: number): PageRow {
  const row = db().prepare(`SELECT p.*, u.name AS updated_by_name FROM pages p LEFT JOIN users u ON u.id = p.updated_by
    WHERE p.id = ?`).get(id) as PageRow | undefined;
  if (!row) throw new AppError("not_found", "Page not found.");
  return row;
}

function assertEditable(user: User, page: PageRow) {
  assertCan(user, "page.edit");
  if (page.protected) assertCan(user, "page.protected");
}

const conflict = () =>
  new AppError("conflict", "This page was changed by someone else since you opened it. Reload to see the latest draft before editing.");

export function saveDraft(user: User, id: number, expectedVersion: number, raw: unknown): number {
  return tx(() => {
    const page = getPage(id);
    assertEditable(user, page);
    if (page.draft_version !== expectedVersion) throw conflict();
    const content = cleanContent(raw);
    db().prepare(`UPDATE pages SET draft_json = ?, draft_version = draft_version + 1, draft_status = 'draft',
      updated_by = ?, updated_at = datetime('now') WHERE id = ?`).run(JSON.stringify(content), user.id, id);
    audit(user.id, "page.save_draft", "page", id, `${page.path} v${expectedVersion + 1}`);
    return expectedVersion + 1;
  });
}

export function submitForReview(user: User, id: number, version: number) {
  tx(() => {
    const page = getPage(id);
    assertEditable(user, page);
    assertCan(user, "page.submit");
    if (page.draft_version !== version) throw conflict();
    if (page.published_from_version === version) throw new AppError("invalid", "There are no unpublished changes to review.");
    db().prepare("UPDATE pages SET draft_status = 'in_review' WHERE id = ?").run(id);
    audit(user.id, "page.submit", "page", id, page.path);
  });
}

/** Idempotent: publishing the same draft version twice yields one publication. */
export function publish(user: User, id: number, version: number): number {
  return tx(() => {
    assertCan(user, "page.publish");
    const page = getPage(id);
    if (page.draft_version !== version) throw conflict();
    const current = db().prepare("SELECT number FROM page_revisions WHERE id = ?").get(page.published_revision_id) as { number: number } | undefined;
    if (page.published_from_version === version && current) return current.number;
    const content = cleanContent(JSON.parse(page.draft_json));
    if (!content.sections.some((s) => !s.hidden)) throw new AppError("invalid", "A page needs at least one visible section before publishing.");
    const missing = mediaIn(content).filter((src) => src.startsWith("/media/") &&
      !db().prepare("SELECT 1 FROM media WHERE file = ?").get(src.slice("/media/".length)));
    if (missing.length) throw new AppError("invalid", `Missing media: ${missing.join(", ")}`);
    const { n } = db().prepare("SELECT COALESCE(MAX(number), 0) + 1 AS n FROM page_revisions WHERE page_id = ?").get(id) as { n: number };
    const { lastInsertRowid } = db().prepare("INSERT INTO page_revisions (page_id, number, content_json, published_by) VALUES (?, ?, ?, ?)")
      .run(id, n, JSON.stringify(content), user.id);
    db().prepare("UPDATE pages SET published_revision_id = ?, published_from_version = ?, draft_status = 'draft' WHERE id = ?")
      .run(lastInsertRowid, version, id);
    audit(user.id, "page.publish", "page", id, `${page.path} → revision ${n}`);
    return n;
  });
}

/** Rollback = copy an old revision into the draft; it goes live only when published again (as a new revision). */
export function restoreRevision(user: User, id: number, revisionId: number): number {
  return tx(() => {
    assertCan(user, "page.restore");
    const page = getPage(id);
    const rev = db().prepare("SELECT number, content_json FROM page_revisions WHERE id = ? AND page_id = ?").get(revisionId, id) as
      { number: number; content_json: string } | undefined;
    if (!rev) throw new AppError("not_found", "Revision not found.");
    db().prepare(`UPDATE pages SET draft_json = ?, draft_version = draft_version + 1, draft_status = 'draft',
      updated_by = ?, updated_at = datetime('now') WHERE id = ?`).run(rev.content_json, user.id, id);
    audit(user.id, "page.restore", "page", id, `${page.path} draft ← revision ${rev.number}`);
    return page.draft_version + 1;
  });
}

export function discardDraft(user: User, id: number) {
  tx(() => {
    const page = getPage(id);
    assertEditable(user, page);
    const live = db().prepare("SELECT content_json FROM page_revisions WHERE id = ?").get(page.published_revision_id) as { content_json: string } | undefined;
    if (!live) throw new AppError("invalid", "This page has never been published, so there is nothing to revert to.");
    db().prepare(`UPDATE pages SET draft_json = ?, draft_version = draft_version + 1, published_from_version = draft_version + 1,
      draft_status = 'draft', updated_by = ?, updated_at = datetime('now') WHERE id = ?`).run(live.content_json, user.id, id);
    audit(user.id, "page.discard_draft", "page", id, page.path);
  });
}

const RESERVED = /^\/(admin|preview|api|media|art|_next)(\/|$)/;
const PATH_RE = /^\/[a-z0-9-]+(\/[a-z0-9-]+)*$/;

export function createPage(user: User, rawPath: string, rawTitle: string): number {
  assertCan(user, "page.create");
  const pagePath = rawPath.trim().toLowerCase();
  const title = rawTitle.trim();
  if (!PATH_RE.test(pagePath) || RESERVED.test(pagePath)) throw new AppError("invalid", "Use a path like /services/mehndi-classes (lowercase letters, numbers, hyphens).");
  if (!title || title.length > 80) throw new AppError("invalid", "Title is required (max 80 characters).");
  if (db().prepare("SELECT 1 FROM pages WHERE path = ?").get(pagePath)) throw new AppError("invalid", "A page with that path already exists.");
  const content: PageContent = {
    seo: { title: `${title} | Mehendi Lagwao`, description: "", noindex: false },
    sections: [{ id: newSectionId(), type: "Hero", hidden: false, data: { ...emptyData(SECTION_TYPES.Hero.fields), heading: title } }],
  };
  const { lastInsertRowid } = db().prepare("INSERT INTO pages (path, title, draft_json, updated_by) VALUES (?, ?, ?, ?)")
    .run(pagePath, title, JSON.stringify(content), user.id);
  audit(user.id, "page.create", "page", Number(lastInsertRowid), pagePath);
  return Number(lastInsertRowid);
}

export function listRevisions(id: number) {
  return db().prepare(`SELECT r.id, r.number, r.published_at, r.note, u.name AS by FROM page_revisions r
    LEFT JOIN users u ON u.id = r.published_by WHERE r.page_id = ? ORDER BY r.number DESC`).all(id) as
    { id: number; number: number; published_at: string; note: string | null; by: string | null }[];
}

export function pendingReviewCount() {
  return (db().prepare("SELECT COUNT(*) AS c FROM pages WHERE draft_status = 'in_review'").get() as { c: number }).c;
}

// ---------- settings ----------

export function getSettings(): Settings {
  const row = db().prepare("SELECT value FROM settings WHERE key = 'site'").get() as { value: string } | undefined;
  return { ...DEFAULT_SETTINGS, ...(row ? (JSON.parse(row.value) as Partial<Settings>) : {}) };
}

export function saveSettings(user: User, s: Settings) {
  assertCan(user, "settings.edit");
  const bad = (m: string) => new AppError("invalid", m);
  for (const [k, v] of Object.entries(s)) if (typeof v === "string" && v.length > 400) throw bad(`${k} is too long.`);
  if (!s.businessName.trim()) throw bad("Business name is required.");
  if (!/^\+?[\d\s()-]{7,20}$/.test(s.phone)) throw bad("Phone number looks invalid.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.email)) throw bad("Email looks invalid.");
  if (s.whatsapp && !/^\+?[\d\s]{7,20}$/.test(s.whatsapp)) throw bad("WhatsApp number looks invalid.");
  for (const u of [s.instagram, s.facebook, s.youtube]) if (u && !/^https:\/\/\S+$/.test(u)) throw bad("Social links must start with https://");
  if (s.nav.length > 8) throw bad("At most 8 menu links.");
  for (const l of [...s.nav, s.navCta]) {
    if (!l.label || l.label.length > 30) throw bad("Menu labels are required (max 30 characters).");
    if (!LINK_RE.test(l.href)) throw bad(`Menu link "${l.label}" must start with / or https://`);
  }
  db().prepare("UPDATE settings SET value = ? WHERE key = 'site'").run(JSON.stringify(s));
  audit(user.id, "settings.update", "settings", "site");
}

