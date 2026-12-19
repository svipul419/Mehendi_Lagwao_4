# Development status — Mehendi Lagwao

Permanent progress record. A feature counts as done only after it has been run or checked in a browser or test.

## Repository
- GitHub: https://github.com/svipul419/Mehendi_Lagwao_2 (branch `main`)
- Latest pushed commit: see `git log -1` (this file is updated with each push)

## Six issues (root causes from docs/review/design-critique.md)
The user has not named the six issues. This list uses the six root causes in the design critique, the only list of six in the repo. Confirm or correct it.

| # | Root cause | Status |
|---|---|---|
| 1 | Stills not from the films' lamplit world; one global saturate/sepia filter | **Not done.** Needs curation and offline grading of a hero-grade still set. |
| 2 | Draft and internal copy live | **Done.** Bracketed draft notes, FAQ answers with unverified lead-time and travel claims, the "no hidden extras" promise, the unapproved price placeholder and bullet-list business claims removed. Checked on rendered pages: none remain. |
| 3 | Signature (portrait and story) hidden | **Not done.** Hero copy is protected; the chapter label for the portrait photo still reads "Contemporary Art". |
| 4 | Inner pages leave the world (plain dark, stock components) | **Not done.** |
| 5 | Mid-scroll states look broken (staggered word rise, overlapping captions) | **Not done.** The word-stagger CSS is shared with hero titles, which are protected; needs a scoped change. |
| 6 | System drift | **Partly done.** Spelling is now "Mehendi" in all visible copy (titles, service options, portfolio label, settings text). Slugs `bridal-mehndi`, `party-event-mehndi`, the email domain `mehandilagwao.com` and social handles are kept on purpose. Accent is one copper (`--gold` already aliases copper). **Not done:** ghost-only buttons, four left edges, mixed service taxonomies. |

Also done: `.sx-shot` corners squared (services chapter photos).

## Verified (with evidence)
| Item | Evidence |
|---|---|
| Typecheck, lint | `tsc --noEmit` and `eslint src scripts next.config.ts` exit 0 |
| Tests | `npm test`: 15 pass, 0 fail |
| Static production build | `NEXT_PUBLIC_STATIC_SITE=1 next build` exit 0 |
| Clean clone from GitHub (`6ab1163`) | install, lint, typecheck, tests and static build all pass |
| Public routes | `/`, `/about`, `/contact`, `/portfolio`, `/services/bridal-mehndi`, `/services/party-event-mehndi`, `/faq` return 200; `/admin` and the enquiry API return 404 on the static build |
| Security headers on public site | X-Frame-Options DENY, X-Content-Type-Options nosniff, Referrer-Policy and Permissions-Policy present (curl) |
| Browser QA, 12 pages × 3 widths | 36 page views, 0 issues (console errors, failed requests, broken images, horizontal overflow) — run after the copy cleanup, after the headers, and after the spelling change |
| Secrets scan of tracked files | no .env, .db, key or API-key patterns tracked |

## Not done (full list)
| Item | Status |
|---|---|
| Full redesign of 12 pages | Not done beyond media integration and the items above. |
| 13 security findings in docs/SITE-AUDIT.md | Not fixed. Most concern the admin app, which the static deployment switches off. Only the public-site headers were added. |
| Admin dashboard end-to-end test | Not run. |
| Tablet and mobile check of video modal and WhatsApp/phone links | Not run. |
| Vercel size and plan limits | Not verified against current Vercel docs. Repo media is ~120 MB including duplicates (`media/new` and `public/media/new`). |
| Vercel deployment | Not done by the assistant. Deployment is handled by the user (steps given in the chat). |

## Vercel
- The Vercel team `stratlabsin-4402s-projects` already has a project named `mehendi-lagwao`, linked to a different repo (`stratlabsin-byte/mehendi-marketplace`) and live on `mehendi-lagwao.vercel.app`. Do not deploy to it or relink it for this repo.

## Needed from the user
1. Confirm the six issues (or name the correct six).
2. Real artist biography, service inclusions and service areas. Draft lines were removed, so some pages now show less text.
3. WhatsApp number to use, once confirmed.
4. Decide whether to keep the duplicate media folder (`media/new`) in the repo.
