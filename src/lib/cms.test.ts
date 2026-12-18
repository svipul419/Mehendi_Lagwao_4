// Release-blocking scenarios from the plan (§9.1 T-01..T-08, T-11), run against an in-memory DB.
process.env.DB_PATH = ":memory:";
process.env.SEED_PASSWORD = "test-password";

import { test } from "node:test";
import assert from "node:assert/strict";

const { db } = await import("./db.ts");
const cms = await import("./cms.ts");
const { validateInquiry, createInquiry } = await import("./inquiries.ts");
const { AppError } = await import("./perms.ts");
type User = import("./perms.ts").User;

const user = (role: string) => db().prepare("SELECT id, email, name, role FROM users WHERE role = ?").get(role) as User;
const editor = user("editor");
const publisher = user("publisher");
const home = () => cms.getPage((db().prepare("SELECT id FROM pages WHERE path = '/'").get() as { id: number }).id);
const liveTypes = () => cms.getPublished("/")!.content.sections.filter((s) => !s.hidden).map((s) => s.type);
const draft = () => JSON.parse(home().draft_json);
const code = (fn: () => unknown) => {
  try { fn(); } catch (e) { return e instanceof AppError ? e.code : "other"; }
  return "none";
};

test("T-01/T-06: hidden section stays live until a publisher publishes; editor cannot publish", () => {
  const c = draft();
  c.sections.find((s: { type: string }) => s.type === "PortfolioGrid").hidden = true;
  const v = cms.saveDraft(editor, home().id, home().draft_version, c);
  assert.ok(liveTypes().includes("PortfolioGrid"), "live page unchanged by draft");
  assert.equal(code(() => cms.publish(editor, home().id, v)), "forbidden");
  assert.ok(liveTypes().includes("PortfolioGrid"));
});

test("T-02: publishing removes the hidden section from the live page; retry is idempotent", () => {
  const p = home();
  const n = cms.publish(publisher, p.id, p.draft_version);
  assert.equal(cms.publish(publisher, p.id, p.draft_version), n, "same version publishes once");
  assert.ok(!liveTypes().includes("PortfolioGrid"));
});

test("T-03: restoring in a draft does not change live until published", () => {
  const c = draft();
  c.sections.find((s: { type: string }) => s.type === "PortfolioGrid").hidden = false;
  cms.saveDraft(editor, home().id, home().draft_version, c);
  assert.ok(!liveTypes().includes("PortfolioGrid"));
});

test("T-04: reorder persists to the live page after publishing", () => {
  const c = draft();
  c.sections.reverse();
  const v = cms.saveDraft(editor, home().id, home().draft_version, c);
  cms.publish(publisher, home().id, v);
  assert.equal(liveTypes()[0], "CTA");
});

test("T-05: stale version is rejected with a conflict", () => {
  const p = home();
  assert.equal(code(() => cms.saveDraft(editor, p.id, p.draft_version - 1, draft())), "conflict");
});

test("CTA and Testimonials keep an optional photo; image paths outside the media library are rejected", () => {
  const c = draft();
  Object.assign(c.sections.find((s: { type: string }) => s.type === "CTA").data, { image: "/art/closing.svg", imageAlt: "Closing photo" });
  cms.saveDraft(editor, home().id, home().draft_version, c);
  const saved = draft().sections.find((s: { type: string }) => s.type === "CTA").data;
  assert.equal(saved.image, "/art/closing.svg");
  assert.equal(saved.imageAlt, "Closing photo");
  const bad = draft();
  bad.sections.find((s: { type: string }) => s.type === "Testimonials").data.image = "https://example.com/x.webp";
  assert.equal(code(() => cms.saveDraft(editor, home().id, home().draft_version, bad)), "invalid");
});

test("T-08: rollback republishes revision 1 as a new revision", () => {
  const p = home();
  const rev1 = cms.listRevisions(p.id).find((r) => r.number === 1)!;
  const before = cms.listRevisions(p.id).length;
  const v = cms.restoreRevision(publisher, p.id, rev1.id);
  const n = cms.publish(publisher, p.id, v);
  assert.equal(n, before + 1);
  assert.equal(liveTypes()[0], "Hero");
  assert.equal(code(() => cms.restoreRevision(editor, p.id, rev1.id)), "forbidden");
});

test("editors cannot change protected legal pages; unsafe content is rejected", () => {
  const terms = cms.getPage((db().prepare("SELECT id FROM pages WHERE path = '/terms'").get() as { id: number }).id);
  assert.equal(code(() => cms.saveDraft(editor, terms.id, terms.draft_version, JSON.parse(terms.draft_json))), "forbidden");
  const c = draft();
  c.sections[0].data.ctaHref = "javascript:alert(1)";
  assert.equal(code(() => cms.saveDraft(editor, home().id, home().draft_version, c)), "invalid");
  assert.equal(code(() => cms.saveDraft(editor, home().id, home().draft_version, { seo: {}, sections: [{ id: "abcd", type: "constructor", data: {} }] })), "invalid");
});

test("T-11: valid bridal inquiry stored once per idempotency key; invalid gets field errors", () => {
  const ok = validateInquiry({ name: "Asha", phone: "+91 98765 43210", service: "Bridal Mehandi", eventDate: "2099-01-01" }, new Date("2098-06-01"));
  assert.ok(ok.ok);
  const a = createInquiry(ok.value, "key-1", "/contact");
  const b = createInquiry(ok.value, "key-1", "/contact");
  assert.equal(a.reference, b.reference);
  assert.ok(a.created && !b.created);
  const bad = validateInquiry({ name: "", phone: "12", service: "Bridal Mehandi" });
  assert.ok(!bad.ok && bad.errors.name && bad.errors.phone && bad.errors.eventDate);
});

// ---------- added features ----------
const { totp, verifyTotp, base32 } = await import("./totp.ts");
const sched = await import("./schedule.ts");
const redirects = await import("./redirects.ts");
const preview = await import("./preview.ts");
const notify = await import("./notify.ts");
const users = await import("./users.ts");
const admin = user("admin");

test("TOTP matches the RFC 6238 test vector", () => {
  const secret = base32(Buffer.from("12345678901234567890"));
  assert.equal(secret, "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
  assert.equal(totp(secret, 59_000), "287082");
  assert.ok(verifyTotp(secret, "287082", 59_000 + 30_000), "previous step accepted for clock drift");
  assert.ok(!verifyTotp(secret, "287082", 59_000 + 120_000));
});

test("WMS-10: scheduled publish runs once; edits after scheduling fail safe", () => {
  const p = home();
  const c = draft();
  c.sections[0].data.heading = "Scheduled heading";
  const v = cms.saveDraft(editor, p.id, p.draft_version, c);
  assert.equal(code(() => sched.schedulePublish(editor, p.id, v, Date.now() + 120_000)), "forbidden");
  sched.schedulePublish(publisher, p.id, v, Date.now() + 120_000);
  assert.equal(sched.runDueJobs(Date.now()), 0, "not due yet");
  assert.equal(sched.runDueJobs(Date.now() + 180_000), 1);
  assert.equal(cms.getPublished("/")!.content.sections[0].data.heading, "Scheduled heading");
  assert.equal(sched.runDueJobs(Date.now() + 180_000), 0, "never runs twice");

  const v2 = cms.saveDraft(editor, p.id, home().draft_version, { ...draft(), seo: { ...draft().seo, title: "Changed" } });
  sched.schedulePublish(publisher, p.id, v2, Date.now() + 120_000);
  cms.saveDraft(editor, p.id, home().draft_version, { ...draft(), seo: { ...draft().seo, title: "Edited after scheduling" } });
  sched.runDueJobs(Date.now() + 180_000);
  assert.notEqual(cms.getPublished("/")!.content.seo.title, "Edited after scheduling", "unreviewed edit not published");
});

test("SEO-02: redirects reject loops, chains and live pages", () => {
  redirects.addRedirect(publisher, "/old-bridal", "/services/bridal-mehndi");
  assert.equal(redirects.findRedirect("/old-bridal/"), "/services/bridal-mehndi");
  assert.equal(code(() => redirects.addRedirect(publisher, "/about", "/")), "invalid", "cannot shadow a live page");
  assert.equal(code(() => redirects.addRedirect(publisher, "/x", "/old-bridal")), "invalid", "no chains");
  assert.equal(code(() => redirects.addRedirect(publisher, "/y", "/y")), "invalid", "no self loop");
  assert.equal(code(() => redirects.addRedirect(editor, "/z", "/")), "forbidden");
});

test("WMS-07: signed preview links verify only for their page and until expiry", () => {
  const { token } = preview.previewToken(5);
  assert.ok(preview.verifyPreviewToken(5, token));
  assert.ok(!preview.verifyPreviewToken(6, token));
  assert.ok(!preview.verifyPreviewToken(5, token.replace(/.$/, (ch) => (ch === "a" ? "b" : "a"))));
  assert.ok(!preview.verifyPreviewToken(5, preview.previewToken(5, -1).token));
});

test("LEAD-03: enquiry alerts are queued and delivered by the worker", async () => {
  const ok = validateInquiry({ name: "Neha", phone: "+91 98765 11111", service: "Arabic Designs" });
  assert.ok(ok.ok);
  createInquiry(ok.value, "key-2", "/contact");
  const before = notify.notificationHealth();
  assert.ok((before.pending ?? 0) >= 1);
  await notify.runDueNotifications(); // no SMTP configured in tests → logged and marked sent
  assert.equal(notify.notificationHealth().pending, 0);
});

test("SEC-02: user management guards", () => {
  assert.equal(code(() => users.createUser(publisher, "a@b.co", "A", "editor", "long-enough-pass")), "forbidden");
  assert.equal(code(() => users.createUser(admin, "a@b.co", "A", "editor", "short")), "invalid");
  users.createUser(admin, "new@b.co", "New Editor", "editor", "long-enough-pass");
  assert.equal(code(() => users.updateUser(admin, admin.id, "editor", false)), "invalid", "cannot demote self");
});
