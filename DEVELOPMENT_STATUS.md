# Development status — Mehendi Lagwao

Permanent progress record. Update it with every verified change. A feature is "done" only after it has been run and checked in a browser or by a test.

## Verified (2026-11-23 → 2026-12-18)
| Item | Evidence |
|---|---|
| Static public site builds with `NEXT_PUBLIC_STATIC_SITE=1` | `next build` passed; routes return 200; `/admin`, `/api`, `/preview` return 404 |
| Typecheck, lint, tests | `tsc --noEmit` clean; `eslint src scripts` clean; `npm test` 15/15 |
| Browser QA baseline, 12 pages × 3 widths | 36 page views, 0 console errors, 0 failed requests, 0 broken images, 0 horizontal overflow (`docs/qa/` reports, see below) |
| New client clips integrated | Portfolio tiles and modal use MP4 + WebM (new clips only) + posters; 8 media-map replacements, 3 appends applied |
| Export workflow | `npm run export:static` writes `src/content/site.json` and `public/media/`; missing media-map targets fail the export |
| Enquiry form on static site | Replaced by WhatsApp and phone links (no fake submit) |

## Not done
| Item | Blocker / next step |
|---|---|
| Push to GitHub | No git remote; `gh` not logged in. **Needs you:** `gh auth login` and the repo URL (or run `git remote add origin <url>`). |
| Vercel preview | Vercel CLI not installed; no project linked. **Needs you:** project connection (or link via the Vercel dashboard). |
| Full redesign of 12 pages | Not started beyond media. Design critique root causes in `docs/review/design-critique.md` remain. |
| Draft copy on live pages | Eight bracketed "[Draft copy]" lines are published (About, Bridal, Pricing, FAQ). **Needs client copy.** |
| The "six issues" | Not defined in any repo file. Candidates: `docs/review/design-critique.md` (six root causes) or the 13 findings in `docs/SITE-AUDIT.md`. **Needs your choice.** |
| Security findings (`docs/SITE-AUDIT.md`) | Open: #1 spoofable enquiry rate limit, #2 lockout by email only, #3 silent failed scheduled publish, #4 non-atomic enquiry save, #5 seed failure leaves empty DB, #6 shared seed password, #7 no clickjacking headers, #8 upload before auth, #9 malformed URL → 500, #10 SITE_URL localhost fallback, #11 review link not revocable, #12 TOTP reuse, #13 login timing leak. |
| Clean-checkout build | Not yet run. |
| Vercel deployment limits for ~75 MB media | Not verified against current Vercel docs. |

## Known limits
- Static public site reads a snapshot; admin edits reach it only after `npm run export:static` and a redeploy.
- The three hero films are re-encoded (H.264, CRF 22); the loader and hero layout are unchanged.

## Test artefacts
- Browser QA scripts: `scratchpad` only (not committed). Results summarised above.
