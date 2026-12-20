# Branch `video-media`: photos replaced with films

Branched from `main` at dd59617. Nothing was deployed, and `main` was not changed.
Per-slot detail is in [video-media-inventory.md](video-media-inventory.md).

## Summary

| | Count |
|---|---|
| Photo slots on public pages (rendered) | 77 |
| Replaced with a film | 41 |
| Film items whose tile now plays the film (was a poster still) | 9 |
| Kept: protected hero (inner-page hero stills, home hero poster, loader doors) | 7 |
| Kept: no fitting footage, or the only fitting footage is already on that page or is a hero film | 20 |
| Kept: logo/icon (header and footer monogram, favicon) | 3 kinds, on every page |
| Not rendered (data items past a row's 6-item limit) | 3 (in 2 rows) |

On each page, the number of slot films that played, by width (1440 / 820 / 390 px):

| Page | Films |
|---|---|
| `/` | 15 (plus the 3 hero films, unchanged) |
| `/about` | 4 |
| `/contact` | 1 |
| `/faq` | 1 |
| `/portfolio` | 13 |
| `/pricing-and-booking` | 2 |
| `/services` | 5 |
| `/services/bridal-mehndi` | 4 |
| `/services/party-event-mehndi` | 5 |
| legal pages | 0 (no photographs) |

## How it is built

- `src/components/site/Clip.tsx` (new) renders `<video autoPlay muted loop playsInline preload poster>` with a WebM `<source>` first and an MP4 `<source>` second.
  - `preload="auto"` goes on the first slot film in page order, `preload="metadata"` on the rest. The page picks the first film in `Sections`, and each component passes it down as `eager`.
  - `poster` is the first frame of the same clip, encoded as WebP.
  - The poster and the sources are attached only when the video comes within one screen of the viewport (an `IntersectionObserver`), as the photos' `loading="lazy"` did. Without this, `autoplay` made the browser fetch all 15 home-page films and posters at page load, and on a throttled 4G phone the hero's own film started about 1.3 s later (3.7 s against 2.4 s), showing its poster photo meanwhile. With it, the hero starts in about 2.2 s, the same as with the slot films blocked.
  - Chrome did not always autoplay a video whose sources arrive late (the home story film at 1440 px stayed paused), so `Clip` calls `play()` on `canplay` if the video is still paused.
- The round play badge on gallery tiles was removed, because those tiles now play on their own. The lightbox film has no controls either: it autoplays muted and looping, and closing the dialog stops it.
- `src/components/site/clip.css` (new) gives each video the same box, `object-fit: cover`, `object-position`, aspect ratio and motion as the `<img>` it replaces in each slot.
  - Slots covered: `.panel`, `.sx-shot`, `.ti-media`, `.trio`/`.sheet-item`, `.kw-photo`, `.ws-disc`, `.band-photo`, `.contact-photo`.
  - The photos' CSS "lamplit grade" filter is not applied to the films, so their colour is not changed.
- The slots in `Sections.tsx` (TextImage, ServiceGrid, Testimonials, CTA, ContactForm), `ServiceStory.tsx`, `WordScene.tsx` and `Portfolio.tsx` render `Clip` when the item has a `video` and fall back to `<img>` when it does not.
  - The GSAP code in ServiceStory and WordScene now targets the slot's media element, so it works for a video as well as an image.
- The content is in `src/content/media-map.json`: 40 new entries, plus a fix to the existing home "Contemporary Art" entry. `site.json` was regenerated with those entries applied.
  - `scripts/export-static.ts` now accepts a map entry without `index`, which applies to the section itself (needed for the CTA and ContactForm photos).
- `scripts/prepare-video-media.sh` (new) encodes the clips from `C:\Users\svipu\Downloads\ML_Video` into `public/video/`.

## Swaps

| Page · slot | Was (photo) | Now (film) |
|---|---|---|
| `/` Services chapter · Bridal | arms raised, bridal | bridal-ceremony-home |
| `/` Services chapter · Party | evening event | party-flower-arch |
| `/` Services chapter · Arabic | bold floral palm | arabic-palms-candlelit |
| `/` Services chapter · Contemporary | mandala clip poster | black-canvas-mandala |
| `/` "Every curve tells a story" | sofa session | home-session-palm |
| `/` disc · the bride | bride, hands to face | bride-hands-to-face |
| `/` disc · the sangeet | ceremony guest | stage-ceremony |
| `/` disc · Karva Chauth | twin mandala palms | peacock-palm-pair |
| `/` disc · Eid | Arabic flowers | arabic-hand-lamp |
| `/` disc · a portrait of you | portrait palm | portrait-back-hand |
| `/` Kind words | bride, hands to face | wedding-moments |
| `/` closing band | garden session | monument-session |
| `/about` story | phone screenshot, cushion | hand-on-cushion |
| `/about` closing band | garden session | arm-panorama |
| `/contact` photo | sofa session | studio-stations |
| `/faq` closing band | garden session | monument-session |
| `/portfolio` #2, #3, #9, #13, #15, #16, #17, #18, #20 | see inventory | bride-hands-cushion, bridal-feet, peacock-palm-pair, portrait-back-hand, party-flower-arch, stage-ceremony, monument-session, home-session-palm, hand-on-cushion |
| `/portfolio` closing band | garden session | arm-panorama |
| `/pricing-and-booking` "What shapes your quote" | forearm mandala | peacock-arm |
| `/pricing-and-booking` closing band | garden session | bridal-feet |
| `/services` 4 panels | bridal, party, Arabic, portrait | bridal-ceremony-home, party-flower-arch, arabic-palms-candlelit, minimal-vine |
| `/services` "Not sure which style?" | back-hands lattice | peacock-palm-pair |
| `/services/bridal-mehndi` story | bride-and-groom forearm | wedding-story-arm |
| `/services/bridal-mehndi` work #1, #3 | hands framed, feet screenshot | bride-hands-to-face, bridal-feet |
| `/services/party-event-mehndi` work #0, #1, #2, #3, #5 | see inventory | party-flower-arch, stage-ceremony, monument-session, home-session-palm, hand-on-cushion |

Alt text and `aria-label`s were rewritten to describe each clip, because the old text described the old photo. No visible copy changed.

## Reused clips

No clip appears twice on the same page. On `/`, the Arabic chapter and the Eid disc are two different shots cut from one recording (grabfy-DSVXBBIAcjI), which is the only Arabic-style footage.

Across pages, 12 of the 19 new encodes repeat, because there are 41 slots and 19 usable clips. The full table is under "Repeats" in the inventory. The most repeated are:

- party-flower-arch, on 4 pages
- monument-session, on 4 pages
- home-session-palm, stage-ceremony, peacock-palm-pair, hand-on-cushion and bridal-feet, on 3 pages each

No hero film is used outside the hero. `video/bridal-film.mp4` was left unused because it is the hero throne film.

## Media size

| | Size |
|---|---|
| Added: 19 MP4 | 44.4 MB |
| Added: 19 WebM (VP9) | 41.6 MB |
| Added: 19 WebP posters | 1.7 MB |
| **Total added** | **87.6 MB (91,890,417 bytes)** |
| Removed: 2 photos plus their `-640` copies, no references left | 0.34 MB |

The largest file is `home-session-palm.webm` at 3.91 MB. Every new file is under 4 MB.

Encode settings:
- MP4: H.264, `-crf 23 -preset slow`, capped bit rate, `yuv420p`, `-movflags +faststart`.
- WebM: VP9, `-crf 34`, capped.
- No audio track.

Each output keeps its source's resolution, aspect ratio and duration. There was no crop, no scaling and no colour change. The source clips are unchanged: their SHA-256 hashes were checked before and after (87 files, all OK).

## Hero and loader

These files were identified as hero or loader by reading the code:

- `src/components/site/HeroVideo.tsx`
- the `case "Hero"` block of `src/components/site/Sections.tsx` (cinema hero, loader doors, inner-page still hero)
- `src/app/globals.css`, which holds the `.hx`, `.hx-intro` and `.hv` rules, so the whole file was left untouched
- `src/app/(site)/layout.tsx`
- `src/lib/motion.ts`
- `public/brand/logo-door.webp`
- the three hero films and their posters: `f058bf2a`, `02b72707`, `f5b9c106` (`.mp4` and `.webp`)
- the home hero poster `53b9d500` (both sizes)

Checks run:

```
$ git diff origin/main -- <all files above> | wc -l
0
$ sed -n '/case "Hero"/,/case "TextImage"/p' Sections.tsx | diff - <same block from origin/main>
(identical)
site.json: 6 Hero sections compared with main, 0 differ
```

`git diff origin/main --stat` lists no hero or loader file.

## Test commands and results (all run on this branch)

| Command | Result |
|---|---|
| `npm ci` | exit 0, "added 398 packages". npm reported 2 vulnerabilities (1 critical, 1 low) that are already on `main`; see "Found, not fixed". |
| `npx tsc --noEmit` | exit 0, no output |
| `npx eslint src scripts next.config.ts` | exit 0, no output |
| `npm test` | tests 15, pass 15, fail 0 |
| `NEXT_PUBLIC_STATIC_SITE=1 npm run build` | exit 0, "✓ Compiled successfully", static pages generated |

**Browser check.** The build was served with `next start` and loaded in Google Chrome (headless, driven by puppeteer-core). All 12 public pages were opened at 1440, 820 and 390 px, and each video was checked 2.5 s after load:

- 150 video checks, 0 flagged. Every video had `paused === false` and `muted === true`, had the `autoplay`, `loop` and `playsinline` attributes, had a `currentTime` that advanced, and had no media error.
- 0 console errors and 0 failed requests on all 36 page loads.
- No horizontal overflow.
- 0 CSS `background-image` photos.
- `preload="auto"` on exactly one slot film per page.

An earlier run with a 1 s wait flagged 5 films as "not advancing". All 5 were already playing and muted, and a slower recheck showed all of them advancing. The final run uses the longer wait. Screenshots of every slot were reviewed for framing.

**Remaining `<img>` on public pages**, all listed in the inventory:

- the monogram (header and footer)
- the loader doors
- inner-page hero stills
- 20 kept gallery and story photos
- the lightbox still, which only appears for kept photos

**Follow-up (second pass):** after the lazy-loading change, the full check was run again; see "Second pass" below.

The source grep finds `<img>` only in those same components. Each one is the fallback for an item without a film.

## Not verified

- **Real devices:** iOS Safari and Android Chrome were not tested, and Low Power Mode on iOS can block muted autoplay. All checks ran in headless desktop Chrome at three widths.
- **Real browser window:** the Claude-in-Chrome extension's browser could not reach `localhost` (connection refused, so it is probably on another machine), and the DevTools plugin's profile was locked by another instance. Headless Chrome on this machine was used instead.
- **Network speed:** load time on a slow or mobile connection was not measured.
- **Vercel:** the site was not deployed or previewed on Vercel (out of scope).

## Conflicts and risks

- **Reduced motion.** The films autoplay for visitors who set "reduce motion".
  - The site's own code says nothing moves for those visitors, and WCAG 2.2.2 asks for a way to pause video that plays longer than 5 s. Only the hero has a pause button.
  - The brief said not to add a pause, so none was added.
  - Under reduced motion, ServiceStory and WordScene show only their first shot, but the hidden films still download and play.
- **Weight.** The home page has 15 slot films on top of the 3 hero films. Each film and its poster load only when it nears the viewport, so the page's first load is no heavier than on `main`, but scrolling the whole page still downloads them all.
- **Softness.** Most source clips are 720 px wide (two are 576 px). In full-width slots on a large screen (the `.sx-shot` chapter and the 1440 px closing band) they look softer than the photos did. No clip was upscaled.
- **Colour.** The photos had a warm CSS grade and the films do not, so films and kept photos can sit side by side in slightly different tones.
- **Larger existing encodes.** These client encodes were already over 4 MB on `main` and were not changed: `/media/new/` bridal-arm-sleeve (4.7 MB), palanquin-elephant-arm (6.3 / 5.8 MB), black-canvas-mandala (5.3 / 5.6 MB), hand-portrait-in-progress (5.8 MB).
- **No pause control.** The slot films and the lightbox film have no play/pause control. Only the hero keeps its own pause button (hero code is untouched).

## Found, not fixed (outside this brief)

1. `npm audit`: cross-spawn (critical) and minimatch (low), both already on `main`.
2. `media-map.json` uses `alt` for the home ServiceGrid "Contemporary Art" item, but ServiceGrid reads `imageAlt`. On `main`, that tile's alt text described a different photo. It was set to the correct alt here because the slot was swapped. Other entries should be checked for the same mistake.
3. Three "photos" are phone or Instagram screenshots: `575374ea`, `6ca109e8` and `d3c64b30` (the last one carries a photo credit). The first two are no longer shown; `d3c64b30` still is.
4. Trio items #6 and #7 on `/services/bridal-mehndi` and #6 on `/services/party-event-mehndi` are in the content but never render, because the row shows 6.
5. Six images are no longer shown but are still referenced by tracked `.taste-skill/*/report.json` files, so they were kept: `c13e398a`, `f673f0ff`, `5bf15ad4`, `575374ea`, `6ca109e8`, `789de465`.
6. The repo has a top-level `media/new/` that duplicates `public/media/new/`.
7. A stray `remotes/remote-main` ref is present locally.

## Second pass (after review on localhost)

Three issues were raised after the first push:

1. The hero showed a photo instead of its film for a while, especially on mobile.
2. The mobile view differed.
3. Autoplaying tiles still had a play button.

Findings:
- **Hero.** The hero code was not changed, but the branch slowed the hero down. With `autoplay`, all 15 slot films and their posters started downloading at page load. On a throttled 4G phone, the hero film started 1.3 s later, and its poster photo (the bride in red) showed in the meantime.
  - Inner pages (`/about`, `/services` and the rest) have a still-photo hero on `main` too. They were left as they are under the "don't touch the hero" rule.
- **Mobile.** Every slot film has the same size and visibility at 390 px as at 1440 px. The mobile difference came from the hero delay above, which is worse on a slower phone connection.
- **Play button.** The tile play badge was left over from when tiles opened a film on click.

Fixes (`Clip.tsx`, `Portfolio.tsx`; hero files untouched):
- Each slot film's poster and sources load only when it nears the viewport.
- `play()` is called on `canplay` if a film is still paused.
- The tile play badge and the lightbox controls were removed.

Results:

| Check | Result |
|---|---|
| `npx tsc --noEmit` | exit 0 |
| `npx eslint src scripts next.config.ts` | exit 0 |
| `npm test` | 15 pass, 0 fail |
| `NEXT_PUBLIC_STATIC_SITE=1 npm run build` | exit 0 |
| Hero start on throttled 4G (390 px, Android UA, cache off), 2 runs each | branch 2136 / 2258 ms; with slot films blocked, like `main`, 2212 / 2179 ms |
| Slot-film and poster bytes before scrolling | 0 MB (was 1.5 MB) |
| Full browser check, 12 pages × 1440/820/390 | 150 videos: all playing, muted and advancing; 0 console errors; 0 failed requests; no overflow |
| Hero/loader `git diff origin/main` | empty; `Sections.tsx` Hero case identical |
