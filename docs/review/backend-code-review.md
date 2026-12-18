# Backend and CMS code review: Mehendi Lagwao

Read-only review, 2026-11-23. No project code was changed. This file is the only output.

**Scope, read in full:** every file in `src/lib/` (including `cms.test.ts`), `src/app/api/public/v1/inquiries/route.ts`, `src/app/media/[name]/route.ts`, all of `src/app/admin/**` (`actions.ts`, `ui.tsx`, layouts, the login form, every panel page, `Editor.tsx`; `admin.css` was grepped for `url(`/`@import`/`expression` and has none), `robots.ts`, `sitemap.ts`, `next.config.ts`, `package.json`, `README.md`, every file in `scripts/` (`make-art.mjs` only its header, since it only writes SVG art). Also read because they hold backend logic: `src/instrumentation.ts`, `(site)/[[...slug]]/page.tsx`, `(site)/preview/[id]/page.tsx`, `.env.example`, `.github/workflows/ci.yml`, and the image parts of `components/site/Sections.tsx` and `InquiryForm.tsx`.
**No `proxy.ts` or `middleware.ts` exists.**
**Next.js docs checked** (`node_modules/next/dist/docs`): `serverActions` config (Origin/Host CSRF check, 1 MB default body limit), `data-security.md` (actions are public POST endpoints; avoid side effects during render), and `server-actions.md`. The action handler source (`dist/server/app-render/action-handler.js:667-671`) sets busboy `fieldSize` to the action body limit.
**Load assumed** (from the README and code comments): one Node process, SQLite, a few staff users, modest public traffic.

---

## 1. Earlier audit (docs/SITE-AUDIT.md): confirmation table

| # | Audit finding | Status | Reason / evidence |
|---|---|---|---|
| 1 | Enquiry rate limit spoofable, memory grows (Medium) | **Confirmed**, Medium | `inquiries/route.ts:16` takes the first `X-Forwarded-For` entry. `hits` (`:6-13`) only re-sets keys and never deletes them. It counts 415/413/400/422 responses too. |
| 2 | Anyone can lock any staff member out (Medium) | **Confirmed, and worse than stated**, Medium | `auth.ts:25-29,44`. The lockout is checked before the password and keyed by email only. New detail: `count` is never reset when the 15-minute lock ends, so after the first lockout **one** wrong attempt every 15 minutes keeps the account locked (`count >= 5` stays true). The `mfa:<id>` key has the same flaw. |
| 3 | Failed scheduled publish can go unnoticed (Medium) | **Confirmed**, Medium | `schedule.ts:58-59` filters on `created_at`. `pages/[id]/page.tsx:28` shows only the pending job. See also N4: the real error is not logged either. |
| 4 | Enquiry save not atomic, retry duplicates (Low, possible) | **Confirmed** (now certain), Low | `inquiries.ts:71-75` makes three writes without `tx()`. `InquiryForm.tsx` calls `setKey(newKey())` after any non-422 error response, so a retry after a 500 inserts a second lead. |
| 5 | First seed failure leaves an empty DB until restart (Low) | **Confirmed**, Low (but reached by N2) | `db.ts:147-148` sets `g.__mlDb` before `seed(d)`. `seed.ts:241-250` runs without a transaction. N2 shows `.env.example` triggers this even in development (`SEED_PASSWORD=` is empty). |
| 6 | Seeded accounts share one password, no strength rule (Low) | **Confirmed**, Low | `seed.ts:231-236`. Extra: in production, whoever signs in to a seeded publisher or admin account first enrols their own TOTP (`account/page.tsx:10`), so this one shared password decides who owns MFA on all three accounts. |
| 7 | No clickjacking/CSP headers (Low) | **Confirmed**, Low | `next.config.ts` has no `headers()`. The `confirm()` dialogs on publish and discard reduce the impact. |
| 8 | 70 MB body limit on every action, including anonymous ones (Low) | **Confirmed**, Low on its own | `next.config.ts:5`; `actions.ts:159` buffers the file before `run()`. This limit is what makes **N1** (High) possible. |
| 9 | Malformed `%` URL → 500 (Low, possible) | **Not reproduced** (no running server) | `(site)/[[...slug]]/page.tsx:11` calls `decodeURIComponent` without try/catch, so the code path exists. Whether Next passes still-encoded segments in `params` was not checked at runtime. Still "possible". |
| 10 | `SITE_URL` falls back to localhost (Low) | **Confirmed**, Low | `layout.tsx:11`, `robots.ts:4`, `sitemap.ts:7`. Worse with an empty value: `new URL("")` throws in the root layout, so **every page returns 500** (see N2). |
| 11 | Review links not revocable, show later drafts (Low) | **Confirmed**, Low | `preview.ts:15-19` signs `pageId.exp` only. The editor tells the user this ("shows the latest saved draft"), so it is a documented choice, but there is still no way to revoke a link. |
| 12 | TOTP code reusable within 90 s (Low) | **Confirmed**, Low | `totp.ts:45-47`, a documented `shortcut:`. |
| 13 | Login timing reveals which emails exist (Low) | **Confirmed**, Low | `auth.ts:47`: unknown and disabled users skip scrypt. |
| 14 | Audit feed flooded and shown to editors (Low) | **Confirmed**, Low | `inquiries.ts:89` writes an audit row during page render, which goes against the Next guidance on render side effects. `(panel)/page.tsx:37-38` shows every row to every role, including failed-login emails. |
| 15 | Enquiry status can jump between any values (Low) | **Confirmed**, Low | `inquiries.ts:93-99`. A design choice. |
| 16 | Settings last-write-wins, no history (Low) | **Confirmed**, Low | `cms.ts:184-200`. The audit `detail` is empty, so the old value is lost. |
| 17 | Discard/restore leaves the scheduled publish pending (Low) | **Confirmed**, Low | `cms.ts:121-145` does not touch `publish_jobs`. The job later fails with a conflict. |
| 18 | "Reviewed draft" rule not enforced (Low) | **Confirmed**, Low | `cms.ts:98-118` and `schedule.ts:9-24` never check `draft_status`. |
| 19 | "Alerts failed" banner never clears, no retry (Low) | **Confirmed**, Low | `notify.ts:82-85` counts failures over all time. No retry action exists. |
| 20 | Orphan files on partial upload; HEIC has no pixel limit (Low) | **Confirmed**, Low (the HEIC part stays possible) | `media.ts:60-64`: the MP4 is written before the poster and DB insert. `:44-45` writes the WebPs before the insert. `:38` decodes HEIC before sharp's `limitInputPixels`. |
| 21 | Enquiry size check trusts `Content-Length` (Low) | **Confirmed, severity changed → Medium** | `route.ts:19-23`. Route handlers have no body cap and no proxy exists, so a chunked request with no `Content-Length` is buffered in full by `req.json()`, up to V8's roughly 512 MB string limit per request. A few such anonymous requests in parallel exhaust the heap. |
| 22 | Riskiest code untested (Low) | **Confirmed**, Low | There are now 15 tests (a CTA/Testimonials image test was added today). Nothing new covers the listed areas. Full gap list in §4. |

Totals: 21 confirmed, 1 not reproduced (#9). Severity raised: #21 Low → Medium. #2 and #10 are confirmed with worse effects than the audit described.

---

## 2. New findings

### High

**N1. An anonymous login request can write about 70 MB to the database and leak about 70 MB of memory, and the admin dashboard then breaks.**
- Where: `src/lib/auth.ts:43-50` (`fail(email)`, `audit(..., email)`), `auth.ts:24-28` (`failures` map), `src/app/admin/actions.ts:50`, `next.config.ts:5`, `src/app/admin/(panel)/page.tsx:37-38`.
- Failure scenario: `loginAction` is a public server action. Next's multipart parser accepts one field up to the action body limit (`fieldSize: bodySizeLimitBytes`, `action-handler.js:671`), which is 70 MB here. Nothing limits the length of `email`. Each failed login with a 70 MB email (a) stores that string as `audit_logs.detail` (`auth.ts:49`), and (b) keeps it as a key in the never-pruned `failures` map. Changing the email each time avoids the lockout, and there is no per-IP limit. About 40 requests fill the default Node heap and the process crashes. The rows stay on disk after a restart. The dashboard renders the latest 15 audit rows for every staff user, so after a handful of these requests `/admin` tries to render hundreds of MB of HTML and staff cannot use the WMS.
- Fix (smallest): in `login()`, return `null` at once if `email.length > 254` or `password.length > 1024`, before `fail()` or `audit()`. Store `email.slice(0, 254)` in the audit row. Delete `failures` entries when their lock expires. Lower the global `bodySizeLimit` to 1-2 MB and move uploads to a route handler that checks the session before reading the body (this also fixes audit #8).

**N2. Following `.env.example` as written produces a database that is wiped on every restart, lead alerts that never send, and (for one blank) a site that returns 500 on every page.**
- Where: `.env.example` (blank `DB_PATH=`, `DATA_DIR=`, `SEED_PASSWORD=`, `LEAD_NOTIFY_TO=`, `SMTP_FROM=`); `src/lib/db.ts:135,141`; `src/lib/seed.ts:231`; `src/lib/notify.ts:47-48`; `src/app/layout.tsx:11`.
- Failure scenario: the file says "Copy to .env.local". `@next/env` loads `KEY=` as the empty string (verified: `loadEnvConfig` gives `DB_PATH === ""`), and every fallback uses `??`, which does not replace `""`.
  - `DB_PATH=""` → `new DatabaseSync("")` opens a **temporary** SQLite database (verified: `PRAGMA database_list` shows file `""`). Every enquiry, edit, user and publish disappears on restart, and the site re-seeds silently.
  - `SEED_PASSWORD=""` → `"" ?? "mehandi-dev-2026"` is `""` → seed throws "Set SEED_PASSWORD before the first production start" even in development, which leads to audit #5.
  - `LEAD_NOTIFY_TO=""` (the comment says it defaults to the Site-settings email) → `to: ""` → nodemailer rejects with "No recipients defined" → all 6 attempts fail for every lead. `SMTP_FROM=""` has the same problem.
  - `DATA_DIR=""` → uploads and backups go to `./uploads` and `./backups` in the working directory.
  - `SITE_URL=""` → `new URL("")` throws in the root layout → every page returns 500.
- Fix: use `||` instead of `??` for every `process.env.X` fallback (db.ts, seed.ts, notify.ts, layout/robots/sitemap), and comment out the optional keys in `.env.example`. Add one test that sets `DB_PATH=""` and expects a file-backed path or a clear error.

### Medium

**N3. "Discard draft" and "Restore to draft" overwrite the draft without a version check and keep no copy, so a colleague's saved work can be lost silently.**
- Where: `src/lib/cms.ts:121-133` (`restoreRevision`), `:135-145` (`discardDraft`); `actions.ts:127-132`.
- Failure scenario: Editor A opens a page at v5. Editor B saves a large unpublished rewrite as v6. A clicks "Discard draft" (or a publisher restores revision 3). The UPDATE replaces `draft_json` with no `expectedVersion` check, unlike `saveDraft`. B's v6 is gone: drafts have no history, and only published revisions are kept. The confirmation dialog in `Editor.tsx:199,323` warns only about A's own unsaved edits.
- Fix: pass the version the client loaded, as `saveDraft` does, and throw `conflict()` when `page.draft_version !== expectedVersion`. These are two-line changes in each function and in each action.

**N4. A scheduled publish that fails for an unexpected reason is marked failed for good, and the real error is never logged.**
- Where: `src/lib/schedule.ts:42-50`.
- Failure scenario: `publish()` throws a non-`AppError`, for example `SQLITE_BUSY` after the 5 s busy timeout while a backup or import runs. The catch stores `"Unexpected error"` and logs only that string. The original error object is never printed. The job is set to `failed` and never retried, even though the failure was temporary. Together with audit #3 (the alert misses many failures), a festival page can stay unpublished and nobody can find out why.
- Fix: `console.error("[schedule] job", job.id, e)` for non-`AppError` errors, and leave the job `pending` (with a retry count) when the error is not an `AppError`.

### Low

**N5. Multi-step account changes are not atomic, and `run()` then says "nothing was changed" when something was.**
`src/lib/users.ts:51-58` (`adminResetPassword`: password UPDATE, then session DELETE, then audit), `:60-65` (`adminResetMfa`), `:67-74` (`changeOwnPassword`), `:31-32` (`createUser`: insert, then audit), and `media.ts:60-64,71-76`. If a later statement fails (SQLITE_BUSY), the password has already changed but old sessions survive, and `actions.ts:28` tells the admin "Unexpected error — nothing was changed." Fix: wrap each in `tx()` (there are no nested `tx()` calls today, so this is safe), and change the generic message to "Something went wrong — reload to check what was saved." Also, `adminResetMfa` reports success for an id that does not exist.

**N6. An enquiry reference collision returns a 500.** `inquiries.ts:61`: `ML-` plus 6 hex characters is 24 bits. The `ref UNIQUE` violation is caught as a generic 500 in `route.ts:38-40`. Each insert has about a 1-in-(16.7 M / existing rows) chance of hitting this, and the chance that some collision happens grows quadratically (about 50% by ~5,000 leads). The visitor sees "could not save". Fix: retry `newRef()` once on a UNIQUE error, or use 8 hex characters.

**N7. The enquiry inbox shows at most 200 rows with no paging, and "All open" includes closed and booked leads.** `inquiries.ts:86-88`: `LIMIT 200`, and the default filter is `status != 'spam'`. After 200 non-spam leads, older ones (including any still `new`) cannot be reached from the UI. Fix: offset paging (`?page=`), and make "All open" mean `status IN ('new','contacted','quoted')`.

**N8. Impossible event dates are accepted.** `inquiries.ts:45-49`. V8 rolls `2026-02-31T00:00:00Z` over to 3 March (verified), so the range check passes and `2026-02-31` is stored. Fix: compare `d.toISOString().slice(0,10) === v.eventDate`.

**N9. The "change password" check compares trimmed values but stores the untrimmed one.** `actions.ts:61-62`: `str()` trims `next` and `confirm`, but `fd.get("next")` is stored raw. If the user types a trailing space in "new" only, the mismatch check passes and the stored password includes the space. They are then locked out. Fix: compare the raw values.

**N10. Two form actions throw plain `Error`, so production shows a generic error page instead of the reason.** `actions.ts:105-109` (`deleteRedirectAction`) and `:192-196` (`inquiryStatusAction`). Next hides thrown messages in production, so a permission or "not found" result becomes the error boundary. Fix: use `ActionForm`/`useActionState` like the other forms.

**N11. Email alerts: possible duplicates, long hangs, optional TLS, and PII kept forever.** `notify.ts:63-66`: if `sendMail` succeeds but the `sent` UPDATE throws, the catch counts it as a failed delivery and sends the alert again. `:40-45`: no `connectionTimeout`/`socketTimeout`, so nodemailer's defaults (up to 10 min per socket) combined with the `running` flag can stall the queue for a long time. Port 587 has no `requireTLS: true`, so a STARTTLS downgrade sends the SMTP password and lead details in clear text. Lead PII stays in `notifications.payload` and `inquiries` forever, with no delete or retention path, even though the site has a "Data Protection" page. Fix: separate the `sent` UPDATE from the delivery `try`, set timeouts and `requireTLS`, and clear `payload` once a notification is sent.

**N12. A failed migration leaves an open transaction on a leaked connection.** `db.ts:125-133`: `BEGIN` → `exec(MIGRATIONS[i])` throws → no `ROLLBACK` or `close()`. The next `db()` call opens a second connection that waits on the first one's write lock (busy timeout, then error). Fix: try/catch with `ROLLBACK` and `d.close()`.

**N13. Publishing accepts placeholder art that does not exist.** `sections.ts:73` accepts any `/art/<name>.svg`, but `cms.ts:107-109` checks only `/media/` paths. The new test (`cms.test.ts:63`) even saves `/art/closing.svg`, which is not in `public/art`. A broken image can go live. Fix: check `/art/` paths against `fs.existsSync(public/art/...)` at publish time, or limit them to the files listed in `public/art`.

**N14. The import and copy scripts publish whatever unreviewed draft is waiting.** `scripts/import-media.ts:113-126` and `scripts/redesign-copy.ts:100-113` load `page.draft_json`, apply a patch, then `saveDraft` and `publish` as admin. Any editor edits sitting in the draft go live with the script's change, skipping review. `redesign-copy.ts:115-125` also re-saves the menu on every run, undoing later menu edits made in the admin. Fix: start from the published revision (`getPublished`), or refuse to run when `published_from_version !== draft_version`.

**N15. Secrets at rest.** The `APP_SECRET` fallback (`preview.ts:6-13`) and TOTP secrets (`users.ts:82`) are stored as plain text in SQLite, and `scripts/backup.ts` copies them into unencrypted, never-pruned `data/backups/<stamp>/`. Anyone holding a backup can forge preview links and generate any user's TOTP codes. `password.ts:5` uses scrypt N=16384, below OWASP's recommended 2^17. Fix: require `APP_SECRET` in production, keep backups off the server and encrypted, and raise N when hashes are next upgraded.

**N16. Schedule times render in the server's time zone.** `Editor.tsx:56,153,275` (`toLocalInput(Date.now()…)`, `toLocaleString("en-IN")` without `timeZone`) also run during SSR. If the server runs in UTC, the server and client markup differ (hydration warning) and the scheduled time briefly shows in UTC. Fix: pass `timeZone: "Asia/Kolkata"`, as `format.ts` does.

**N17. Dead code and leftover data (lean).**
- `actions.ts:142`: `if (!u)` can never be true, because `run()` already returns when there is no user.
- `seed.ts:83-89` and others: `eyebrow` keys are not in `SECTION_TYPES` and are not rendered (`Editor.tsx:29` is the only reader). They are dropped silently on the first save.
- `redirects.ts:7` allows `%` in paths, but the lookup uses the decoded path (`[[...slug]]/page.tsx:11`), so a percent-encoded "from" path never matches.
- 16 exports are used only in their own file (for example `sniff`, `MAX_IMAGE`, `INQUIRY_SERVICES`, `PageRow`, `Job`).
- The 429 response has no `Retry-After` header (`route.ts:17`).

Checked and fine (beyond the audit's list): every SQL statement is parameterized (the only interpolations are the integer `user_version` and the quote-escaped backup path). Every server action maps to a `src/lib` permission check (role matrix in `perms.ts`), and every admin page calls `requireUser`. Server-action CSRF is covered by Next's Origin/Host check plus `SameSite=Lax` cookies (per the Next docs). The media route's Range handling is correct for open-ended, suffix (`bytes=-0` → 416) and out-of-range requests. MFA tickets are HMAC-signed and compared in constant time. `tx()` is never nested. Lead-alert headers cannot be injected (the email regex excludes `\s`; nodemailer folds the subject). The new CTA/Testimonials `image`/`imageAlt` fields are validated by `IMG_RE`, included in `mediaIn()` for the publish check, rendered only when set (`Sections.tsx:234-236,273-275`), and older revisions without the key still render.

---

## 3. Findings ranked (new and confirmed)

| Severity | Findings |
|---|---|
| Critical | none |
| High | N1 (anonymous login → audit/memory exhaustion), N2 (`.env.example` blanks → temporary DB, no alerts, 500s) |
| Medium | Audit #1, #2 (worse: re-lock after 1 attempt), #3, #21 (raised); N3 (discard/restore destroy concurrent drafts), N4 (scheduled-publish errors swallowed, no retry) |
| Low | Audit #4-#8, #10-#20, #22; N5-N17. Audit #9 not reproduced. |

---

## 4. Tests: what is untested

`npm test` runs `src/lib/cms.test.ts` only (15 lib-level tests). Not covered:
- `auth.ts`: `login`, lockout and its expiry (the re-lock bug in #2 would fail a test), `loginSecondStep` ticket signature and expiry, `getUser` with expired or disabled sessions, `mfaRequired` gating in `run()`.
- `inquiries/route.ts`: rate limit, honeypot, 413/415/422, body size; `createInquiry` reference collision.
- `media.ts`: `sniff`, `addMedia` size limits and cleanup; `media/[name]/route.ts` Range edge cases.
- `cms.ts`: `discardDraft`, `restoreRevision` conflicts (N3), `saveSettings` validation, `createPage` reserved paths.
- `users.ts`: last-admin guard via another admin, `adminResetPassword` deleting sessions, `changeOwnPassword`.
- `schedule.ts`: `failedJobCount`, the non-`AppError` path (N4). `notify.ts`: the failure and backoff path, `MAX_ATTEMPTS`.
- `db.ts`/`seed.ts`: migration idempotency, seed failure (#5), empty env values (N2).
- Preview page authorization (staff vs token vs none).

One test each for N1 (a long email returns `null` and writes no audit row), #2 (lock expiry resets) and N3 (discard with a stale version → conflict) would cover the riskiest gaps.

---

## 5. Command output

`npx tsc --noEmit`:
```
npm notice run mehandi-lagwao@0.1.0 npx
npm notice run ^"tsc^" --noEmit
tsc exit=0
```

`npm test`:
```
> node --test src/lib/cms.test.ts
(node) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///.../src/lib/cms.test.ts is not specified ... Reparsing as ES module
[schedule] job 2 not published: Not published: the draft was edited after it was scheduled. Review it and schedule again.
[lead] (no SMTP configured) New Bridal Mehandi enquiry — Asha (ML-003F02)
[lead] (no SMTP configured) New Arabic Designs enquiry — Neha (ML-DE7AF2)
✔ T-01/T-06: hidden section stays live until a publisher publishes; editor cannot publish
✔ T-02: publishing removes the hidden section from the live page; retry is idempotent
✔ T-03: restoring in a draft does not change live until published
✔ T-04: reorder persists to the live page after publishing
✔ T-05: stale version is rejected with a conflict
✔ CTA and Testimonials keep an optional photo; image paths outside the media library are rejected
✔ T-08: rollback republishes revision 1 as a new revision
✔ editors cannot change protected legal pages; unsafe content is rejected
✔ T-11: valid bridal inquiry stored once per idempotency key; invalid gets field errors
✔ TOTP matches the RFC 6238 test vector
✔ WMS-10: scheduled publish runs once; edits after scheduling fail safe
✔ SEO-02: redirects reject loops, chains and live pages
✔ WMS-07: signed preview links verify only for their page and until expiry
✔ LEAD-03: enquiry alerts are queued and delivered by the worker
✔ SEC-02: user management guards
ℹ tests 15  ℹ pass 15  ℹ fail 0
npm test exit=0
```

Extra checks run (scratchpad, not in the project): `new DatabaseSync("")` opens a temporary database; `@next/env` loads `KEY=` as `""`; `new Date("2026-02-31T00:00:00Z")` gives 2026-03-03.

---

## 6. Skill and mindset receipt

| Skill | Loaded | How it was applied |
|---|---|---|
| `security-review` (built-in) | **Failed**: "needs to run inside a git repository"; this folder is not a git repo | Not applied. Its ground is covered by `ecc:security-review` below. |
| `ecc:security-review` | Loaded | Checklist §1 secrets (N2, N15), §2 input validation and uploads (N1, N8, audit #20/#21), §3 SQL (all parameterized), §4 authN/authZ (every action and page mapped), §5 XSS (the only `dangerouslySetInnerHTML` is escaped JSON-LD; `LINK_RE`), §6 CSRF (Next Origin check plus SameSite, verified in the docs), §7 rate limiting (#1, #2, N1), §8 sensitive data in logs and errors (#14, N11). §9 blockchain does not apply. §10 `npm audit` was not run (CI runs it). |
| `ponytail:ponytail-review` | Loaded | Every finding has a concrete failure case and the smallest fix; load stated (one process, few staff); lean items in N17. |
| `ecc:error-handling` | Loaded | Swallowed errors (N4, N10), misleading user messages (N5), retry only for retriable errors (N4, N11), fire-and-forget outbox (N11). |
| `ecc:api-design` | Loaded | Public `POST /api/public/v1/inquiries`: versioned path, 201 vs 200 for idempotent replay, 422 with field errors, 415/413 correct; missing `Retry-After` on 429 (N17); no paging on the inbox listing (N7). |
| Mindset: silent-failure-hunter | Applied | N2 (temporary DB with no warning), N4, N11, audit #3/#19. |
| Mindset: code-reviewer | Applied | N3, N9, N13, N14, N16, N17. |
| Mindset: database-reviewer (SQLite) | Applied | Transactions (N5, N12, audit #4/#5), WAL, `busy_timeout`, `BEGIN IMMEDIATE`, append-only migrations, unbounded `audit_logs`/`notifications` growth (N1, N11). The worker queries `publish_jobs` and `notifications` without an index on `(status, run_at/next_at)`. That is fine at the expected load, so it is not listed as a finding. |

**Not checked:** runtime behaviour on a live server (audit #9; Next's own `X-Forwarded-For` handling); `npm audit`; front-end components beyond their image and form code.
