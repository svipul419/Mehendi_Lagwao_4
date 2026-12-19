# Development status — Mehendi Lagwao

Permanent progress record. A feature counts as done only after it has been run or checked in a browser or test.

## Repository
- GitHub: https://github.com/svipul419/Mehendi_Lagwao_2 (branch `main`)
- Latest pushed commit: see `git log` (security headers commit)
- Pushed commit: `bb296da` (merge with remote initial commit; remote had only README.md)
- Previous: `6653cc5` copy cleanup, `0fe7bd3` status file, `6b0c783` static site and clips

## Verified (with evidence)
| Item | Evidence |
|---|---|
| Typecheck, lint | `tsc --noEmit` and `eslint src scripts` both exit 0 |
| Tests | `npm test`: 15 pass, 0 fail |
| Static production build | `NEXT_PUBLIC_STATIC_SITE=1 next build` exit 0 |
| Public routes | `/`, `/about`, `/contact`, `/portfolio`, `/services/bridal-mehndi`, `/services/party-event-mehndi`, `/faq` return 200 |
| Staff routes blocked on static build | `/admin` and `/api/public/v1/inquiries` return 404 |
| Draft copy removed from public pages | 0 hits for "Draft copy", "Fixed package", "no hidden extras" on all seven routes above (fresh server) |
| Browser QA baseline, 12 pages × 3 widths | 36 page views, 0 console errors, 0 failed requests, 0 broken images, 0 horizontal overflow (run before the copy cleanup) |
| New client clips integrated | MP4 + WebM (new clips) + posters; media map applied |
| Clean clone from GitHub (`6ab1163`) | npm ci, lint, tsc, 15 tests and static build all pass in a fresh clone |
| Browser QA after copy cleanup and headers | 36 page views, 0 issues (before cleanup: also 0) |
| Security headers on public site | X-Frame-Options DENY, X-Content-Type-Options nosniff, Referrer-Policy, Permissions-Policy present on `/` via curl |
| Secrets scan of tracked files | no .env, .db, key or API-key patterns tracked |

## Not done
| Item | Status / blocker |
|---|---|
| Full redesign of 12 pages | Not started beyond media integration. Root causes in `docs/review/design-critique.md` still open. |
| Security findings in `docs/SITE-AUDIT.md` (13) | Not fixed. The admin/backend path is switched off on the static deployment, so these affect the admin app, not the public site. |
| "Six previously identified issues" | Not defined in any repo file. Needs the user to name them. |
| Admin dashboard end-to-end test | Not run in this pass. |
| Vercel preview | **Blocked.** The Vercel team `stratlabsin-4402s-projects` already has a project named `mehendi-lagwao` linked to a different repo (`stratlabsin-byte/mehendi-marketplace`) with live production on `mehendi-lagwao.vercel.app`. Deploying or relinking it would affect that other codebase, so nothing was done to it. A new project is needed for `Mehendi_Lagwao_2`. |
| Production deployment | Not done. Requires the preview to be verified first. |
| Vercel size/limit check | Not verified against current Vercel docs. Media in repo is ~120 MB including duplicates (`media/new` and `public/media/new`). |
| Tablet/mobile checks of video modal and WhatsApp/phone links | Not run in this pass. |

## Needed from you
1. Confirm the Vercel plan. Should a NEW project be created for `Mehendi_Lagwao_2` (e.g. `mehendi-lagwao-2`), or should the existing `mehendi-lagwao` project be used? The existing one serves another repo and is live, so I would not touch it.
2. Confirm the Vercel GitHub app can access `svipul419/Mehendi_Lagwao_2`.
3. Name the "six issues" to fix.
4. Supply the real artist biography, service inclusions, and service areas. The draft lines were removed, so these pages now show less text.
5. Confirm the WhatsApp number (currently the phone number in settings is used).
