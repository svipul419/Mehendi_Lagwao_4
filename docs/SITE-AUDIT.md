# Site audit: Mehendi Lagwao website + WMS

Read-only audit, 2026-11-23. Method: code reading of every route, server action, and `src/lib` module; `npx tsc --noEmit` (clean) and `npm test` (14/14 pass).
Context assumed: one Node process, SQLite, a handful of staff users, modest public traffic. No High findings.

## Map

- Public: `(site)/[[...slug]]` (published revision + 404 redirect lookup), `(site)/preview/[id]` (staff or signed token), `robots.ts`, `sitemap.ts`, `media/[name]` route, `POST /api/public/v1/inquiries`.
- Admin: `admin/(panel)/*` pages (each calls `requireUser`), all mutations in `admin/actions.ts` via `run()` -> permission checks in `src/lib`.
- No middleware/proxy. Background worker in `instrumentation.ts` (every 20 s: `runDueJobs`, `runDueNotifications`).
- Stores: SQLite (`users, sessions, pages, page_revisions, publish_jobs, notifications, inquiries, settings, redirects, media, audit_logs`), `data/uploads/`, in-memory maps (`auth.failures`, inquiry `hits`, notify `running`).
- Tests: `src/lib/cms.test.ts` only (lib level).

## Findings

1. **[Medium] [confirmed] Enquiry rate limit is spoofable and its memory grows without bound.**
   Where: `src/app/api/public/v1/inquiries/route.ts:limited`, `POST`.
   Effect: The IP is the first `X-Forwarded-For` entry, which the client controls (Next only fills the header when it is missing, `base-server.js` `??=`). A bot that rotates the header gets unlimited enquiries and alert emails. Each new value adds a `hits` entry that is never removed, so memory grows. Failed validations (422) also count, and visitors behind carrier NAT share one bucket of 8 per 10 minutes.
   Fix: Take the IP from a trusted proxy hop (or the last XFF entry your proxy appends), count only accepted submissions, and drop entries older than the window.

2. **[Medium] [confirmed] Anyone can lock any staff member out of login, and attempts are not limited per IP.**
   Where: `src/lib/auth.ts:login` / `fail` / `locked`.
   Effect: The lockout is keyed only by email and is checked before the password. Five wrong passwords every 15 minutes keep the admin, or all three seeded `*.local` accounts, locked out indefinitely. An attacker can still spray many emails, and the `failures` map grows with each email tried.
   Fix: Key the lockout by email+IP (or add a per-IP limit), and expire map entries.

3. **[Medium] [confirmed] A failed scheduled publish can go unnoticed.**
   Where: `src/lib/schedule.ts:failedJobCount`, `admin/(panel)/pages/[id]/page.tsx` (`pendingJob` only), `src/lib/inquiries.ts:listInquiries` (audit spam).
   Effect: `failedJobCount` filters on `created_at > now-7 days`. A job scheduled more than 7 days ahead (up to 366 days is allowed) that fails, for example because the draft was edited or media is missing, never raises the dashboard alert. The page editor shows only pending jobs, and the `page.scheduled_failed` audit row soon drops out of the 15-row feed, because each inbox view writes an `inquiry.list` audit row. A festival page can silently stay unpublished.
   Fix: Count failures by the time the job ran (add a `finished_at` column), and show the last failed job in the page editor.

4. **[Low] [possible] Saving an enquiry is not atomic: a 500 response can still store a lead, and a retry stores a duplicate.**
   Where: `src/lib/inquiries.ts:createInquiry`.
   Effect: The INSERT, the audit row, and the alert enqueue are three separate writes. If a later write fails (for example SQLITE_BUSY after 5 s), the visitor sees "could not save" and the client rotates its idempotency key, so the retry stores a second lead. The first lead may never get an alert.
   Fix: Wrap the three writes in `tx()`.

5. **[Low] [confirmed] If the first seed fails, the process keeps an empty database until restart.**
   Where: `src/lib/db.ts:db` (`g.__mlDb = d` is set before `seed(d)`), `src/lib/seed.ts:seed`.
   Effect: In production without `SEED_PASSWORD`, the first call throws. Every later call returns a database with no users and no pages, so every public URL returns 404 and nobody can log in. The page seed also runs outside a transaction, so if it stops partway the `pages.c > 0` guard prevents it from ever finishing.
   Fix: Run `seed` inside a transaction and assign `g.__mlDb` only after it succeeds.

6. **[Low] [confirmed] All seeded accounts share one password, with no strength rule and no forced change.**
   Where: `src/lib/seed.ts:seed`.
   Effect: All three accounts, with predictable `@mehandilagwao.local` emails, get the same `SEED_PASSWORD`. Any length is accepted, so the 12-character rule in `users.ts` is bypassed.
   Fix: Apply `checkPassword` to `SEED_PASSWORD` and create only the admin account.

7. **[Low] [confirmed] No clickjacking or CSP headers.**
   Where: `next.config.ts` (no `headers()`).
   Effect: Another site can frame `/admin` and trick a signed-in user into clicking publish or user-management buttons.
   Fix: Add `X-Frame-Options: DENY` / `frame-ancestors 'none'` for `/admin` and `/preview`.

8. **[Low] [confirmed] The 70 MB body limit applies to every server action, including unauthenticated ones.**
   Where: `next.config.ts`; `admin/actions.ts:uploadMediaAction` (calls `file.arrayBuffer()` before `run()` checks the session).
   Effect: Anonymous clients can make the server buffer 70 MB per request, for example via `loginAction` or the upload action.
   Fix: Check `getUser()` before reading the file, or move uploads to a route handler with streaming and an auth check.

9. **[Low] [possible] A malformed percent-encoded URL returns 500 instead of 404.**
   Where: `(site)/[[...slug]]/page.tsx:toPath` (`decodeURIComponent`).
   Effect: `/%E0%A4` or a stray `%` throws `URIError`, which gives a 500 and an error log entry.
   Fix: Wrap the decode in try/catch and call `notFound()`.

10. **[Low] [confirmed] `SITE_URL` falls back to localhost in production.**
    Where: `app/layout.tsx`, `robots.ts`, `sitemap.ts`.
    Effect: If the variable is forgotten, canonical URLs, Open Graph tags, the sitemap, and robots.txt all point to `http://localhost:3000`.
    Fix: Throw at startup when `NODE_ENV=production` and `SITE_URL` is unset.

11. **[Low] [confirmed] Review links cannot be revoked and show later drafts too.**
    Where: `src/lib/preview.ts:previewToken`.
    Effect: The token signs only the page id and expiry. For 48 hours the holder sees every later draft of that page, not just the one they were sent.
    Fix: Sign `pageId.draftVersion.exp` and check the version in `Preview`.

12. **[Low] [confirmed] A TOTP code can be reused within its 90-second window.**
    Where: `src/lib/totp.ts:verifyTotp` (documented shortcut).
    Effect: Someone who captures a code can reuse it while it is still valid.
    Fix: Store the last used time step per user and reject codes at or before it.

13. **[Low] [confirmed] Login response time shows whether an email exists.**
    Where: `src/lib/auth.ts:login`.
    Effect: Unknown emails skip scrypt and return faster, so an attacker can find valid accounts.
    Fix: Run scrypt against a dummy hash when the user is not found.

14. **[Low] [confirmed] The audit feed is flooded by inbox views and shows sensitive rows to editors.**
    Where: `src/lib/inquiries.ts:listInquiries`; `admin/(panel)/page.tsx` (`recentActivity`).
    Effect: Each inbox view writes an audit row, which hides real events. Editors see failed-login emails and enquiry references in the feed.
    Fix: Stop auditing list views, and filter the feed by role.

15. **[Low] [confirmed] Enquiry status can move between any two values.**
    Where: `src/lib/inquiries.ts:setInquiryStatus`.
    Effect: Mistakes such as spam -> booked or booked -> new are not blocked, and the inbox shows no history of changes.
    Fix: Accept this by design, or show the status history from `audit_logs` on each enquiry.

16. **[Low] [confirmed] Site settings are last-write-wins and go live with no history.**
    Where: `src/lib/cms.ts:saveSettings`.
    Effect: If two publishers save at once, one save is silently overwritten. A bad save cannot be rolled back.
    Fix: Store the previous value in the audit `detail`, or add a version check.

17. **[Low] [confirmed] Discarding or restoring a draft leaves its scheduled publish pending.**
    Where: `src/lib/cms.ts:discardDraft` / `restoreRevision`.
    Effect: The job later fails safely, but this raises a false "did not run" alert, or none at all (see finding 3).
    Fix: Cancel pending `publish_jobs` for the page inside the same transaction.

18. **[Low] [confirmed] The review rule in the docs is not enforced.**
    Where: `src/lib/cms.ts:publish`, `src/lib/schedule.ts:schedulePublish`.
    Effect: The README says publishers schedule "a reviewed draft", but `in_review` is never required. A publisher can publish their own unreviewed edit.
    Fix: Either update the README or require `draft_status = 'in_review'`.

19. **[Low] [confirmed] The "alerts failed" banner never clears, and failed alerts cannot be retried.**
    Where: `src/lib/notify.ts:notificationHealth` (all-time count), `runDueNotifications`.
    Effect: Once the 6 attempts are used up, an alert stays `failed` forever, and the dashboard warning stays on even after the SMTP settings are fixed.
    Fix: Count only recent failures, and add a "retry failed alerts" action.

20. **[Low] [confirmed] Partial upload failures leave orphan files; HEIC has no pixel limit.**
    Where: `src/lib/media.ts:addMedia` / `writeImage`.
    Effect: If a later step fails, the MP4 or the 1600px WebP stays on disk. `heic-convert` decodes before sharp's `limitInputPixels` applies, so a huge HEIC can use a lot of memory (possible).
    Fix: Unlink written files in a catch, and check HEIC dimensions before converting.

21. **[Low] [confirmed] The enquiry size check trusts `Content-Length`.**
    Where: `inquiries/route.ts:POST`.
    Effect: A chunked request with no `Content-Length` is read in full by `req.json()`.
    Fix: Read the body with a byte cap, for example `req.text()` after a stream length check.

22. **[Low] [confirmed] The riskiest code has no tests.**
    Where: `inquiries/route.ts`, `media/[name]/route.ts` (Range parsing), `auth.ts` (login, lockout, MFA ticket), `media.ts:sniff/addMedia`, `cms.ts:discardDraft`, `saveSettings`.
    Effect: Regressions in the public API, upload checks, and login go unnoticed.
    Fix: Add lib-level tests for `sniff`, lockout, `loginSecondStep` ticket expiry, and Range edge cases.

## Checked and fine

- Every admin page calls `requireUser`, and every action goes through `run()` with a permission check in `src/lib`; MFA is enforced in actions.
- The media route path is whitelisted by regex (`MEDIA_FILE_RE`), so path traversal is not possible. Responses are `nosniff`, and upload types are detected from file signatures (SVG is rejected).
- Content is validated against a typed schema; `LINK_RE` blocks `javascript:`. JSON-LD is escaped.
- Draft and publish use optimistic versions and immutable revisions; publish is idempotent and checks that referenced media exists. A schedule fails safely when the draft was edited.
- Sessions use hashed tokens, are deleted on role change, disable, or password reset, and `getUser` re-reads role and disabled state on every request.
- Redirect loops and chains are rejected, and a published page always wins over a redirect.

## Not read

- Read only in part (grep): `Editor.tsx`, `Sections.tsx`, `Portfolio.tsx`, `ServiceStory.tsx`, `Header.tsx`, `Footer.tsx`, and the bodies of the media, pages-list, users, settings, and redirects admin pages beyond their auth guards.
- Not read: `HeroVideo.tsx`, `ScrollFX.tsx`, the page content in `seed.ts`, `scripts/import-*.ts`, `redesign-copy.ts`, `make-art.mjs`, CSS.
- The running dev server was not exercised.

**Totals:** 22 findings: High 0, Medium 3 (3 confirmed), Low 19 (17 confirmed, 2 possible: #4, #9; the HEIC part of #20 is also possible).
