# Motion audit: Mehendi Lagwao

Date: 2026-11-23. Read-only audit. No project code was changed.
Scope: every animation in `src/app/globals.css`, `HeroVideo.tsx`, `ServiceStory.tsx`, `ScrollFX.tsx`, `Header.tsx`, `Portfolio.tsx`, `Sections.tsx`, `InquiryForm.tsx`, checked against the live dev server (localhost:3000).

Approved concepts, kept in every recommendation: the logo-split doors, the full-screen film sequence with nested zoom, the closing title card with henna develop, and the pinned "Four ways" services chapter. Nothing below removes these. The fixes change how they are timed, shaped and triggered.

## How this was checked

- **Viewports:** 1440x900 at DPR 1, and 390x844 at DPR 3 with mobile and touch emulation. I scrolled the home page at both sizes and took screenshots at specific scroll positions: the dive, a caption at rest, the coda, the services intro, a services handover, the story section, Selected work and Kind words.
- **Other pages:** fetched and inventoried `/about`, `/services`, `/services/bridal-mehndi`, `/services/party-event-mehndi`, `/portfolio`, `/contact`, `/pricing-and-booking` and `/faq`. Screenshotted the `/about` hero and recorded a client-side page transition to `/portfolio`.
- **Performance:**
  - A Chrome performance trace while scrolling home top to bottom, plus a per-frame rAF probe with Long Animation Frame attribution.
  - Three runs: cold (first load), warm (cached), and warm with 4x CPU throttling. The throttled run stands in for a mid-range phone, which is not the same as testing on a real phone.
  - Trace files: `C:\Users\svipu\AppData\Local\Temp\claude\3dce48dff8fe483c\f5eb22b4-803b-4d92-8ee3-c7f38f618a23\scratchpad\home-scroll-trace2.json.gz`
- **Reduced motion:** the DevTools MCP has no reduced-motion switch. An init script patched `matchMedia` (this drives the GSAP gate), and every `prefers-reduced-motion` CSS media rule was flipped in the live stylesheets.
- **Caveat:** everything ran on `next dev`, which adds overhead. The numbers here are lower bounds on smoothness, but the patterns (where time goes) carry over to production.

### Measured numbers (home, 1440x900)

| Run | Hero film (0–3938px) | Services chapter | Rest of page |
| --- | --- | --- | --- |
| Cold (first scroll) | p95 66.7ms, **38% of frames >20ms**, worst 467ms | p95 50ms, **39% >20ms** | Story: one 1.5s frame and one 267ms frame; Kind words and CTA: p95 16.8ms |
| Warm, full CPU | p95 18.4ms, 2% >20ms | p95 18.2ms, 2% | 0% |
| Warm, **4x CPU** | p95 53.6ms, **18% >34ms** (each a dropped frame or worse) | p95 35.7ms, **15% >34ms** | 0% |
| Mobile 390x844, warm | p95 18.3ms, under 1% | p95 18.3ms, 2% | under 1% |

- **Forced reflow (trace insight):** 465ms in total. Two sources were attributed:
  - `HeroVideo.useEffect.size`: 124ms. It reads `hx.clientWidth` inside the per-frame window update.
  - GSAP CSSPlugin `_convertToUnit`: 341ms.
- **Throttled run:** Long Animation Frames show GSAP `_tick` spending 26–47ms per frame in forced style and layout during the dives (scroll 1.8k–2.6k px).
- **Conclusion:** the plain CSS sections hold 60fps. The two pinned GSAP chapters are where frames drop.

### Scroll length

| Viewport | Page height | Pinned at the top (hero + services) |
| --- | --- | --- |
| Desktop | 13,541px (15 screens) | 8,065px: 9 screens, **59% of the page** |
| Mobile | 13,342px (15.8 screens) | 7,719px: 9.1 screens |
| Reduced motion | 8,651px | none |

### Timeline of the first load (from the CSS and GSAP numbers, confirmed live)

| Time | Event |
| --- | --- |
| 0.15–1.25s | Logo fades and scales in |
| 1.5–3.05s | Doors part |
| 2.7–3.5s | Header fades in |
| 2.85s | Title words begin |
| about 4.2s | Last title word lands |
| 3.3–4.4s | Actions rise |

The first readable, clickable state arrives at about **4.4s**. Returning to `/` by the logo link (client-side navigation) **replays the whole door sequence**. This was confirmed: the door animation was running, 0.7s in, after the click.

---

## Skills loaded

All 17 loaded successfully; none failed: `ecc:motion-foundations`, `ecc:motion-advanced`, `animate`, `animation-systems`, `animation-vocabulary`, `60fps-animation`, `animation-performance`, `fixing-motion-performance`, `accessible-animation`, `improve-animations`, `find-animation-opportunities`, `page-transition-animation`, `transitions-dev`, `transitions-polish`, `masked-reveal`, `animation-on-scroll`, `micro-interaction`.

Advice specific to Motion/React was translated to CSS scroll timelines and GSAP 3.15.

---

## Findings by skill

### 1. ecc:motion-foundations (tokens, one source of values, reduced motion, SSR)

- **Tokens exist only in CSS.** `globals.css:36-42` defines:
  - `--ease-out: cubic-bezier(0.16,1,0.3,1)`
  - `--ease-in-out: cubic-bezier(0.37,0,0.63,1)`
  - `--dur-fast .2s`, `--dur .45s`, `--dur-slow .9s`
- **The JS motion ignores them.** Every GSAP file hardcodes its own values:
  - `HeroVideo.tsx`: `power3.out`, `sine.in/out/inOut`, `power2.in`, and durations 1.1, 0.38, 0.45, 0.22, 0.32.
  - `ServiceStory.tsx`: 0.4, 0.35, 0.3, 0.25.
  - `ScrollFX.tsx`: `expo.out` 1.15, `back.out(1.7)`.
  
  This breaks rule 5 ("all values come from the tokens"). Note that `expo.out` is the same curve as the CSS `--ease-out` (0.16,1,0.3,1), while `power3.out`, the one the captions use, is softer (0.33,1,0.68,1). Two "arrive" curves are therefore in use.
- **Reduced motion is correctly the top priority.** The GSAP work sits inside `gsap.matchMedia("(prefers-reduced-motion: no-preference)")`, and the CSS is opt-in through `no-preference` blocks.
- **SSR is safe.** Word masks (`.wr`) render at rest on the server, and the CSS fallback (`.hx-title` fades in at 4s, `globals.css:769`) covers a failed split.
- **Purpose test (guide attention, communicate state, keep spatial continuity):**
  - Magnetic buttons fail it (decoration on a frequently seen element).
  - Fails it in part: the parallax drift in Selected work (`drift-near ±12vh`, `globals.css:343`).

### 2. ecc:motion-advanced (cursor followers, text reveals, interruptibility, cleanup)

- **Cursor follower** (`ScrollFX.tsx:62-82`) uses `gsap.quickTo` (correct, no per-frame re-render). But it enters with `back.out(1.7)`, an overshoot, from `scale: 0` (`globals.css:645`). Overshoot is a playful-brand ease, and starting from nothing breaks the "never from scale(0)" rule.
- **Text reveals** are staggered per word on inline-block spans, which is correct. In the hero and services chapter they are scrubbed to scroll, though, so they are not interruptible in the time sense: stop scrolling and the words freeze half-masked. Seen live in the services intro head at scroll 4250 ("From a full . . . ." frozen mid-rise).
- **Infinite motion pauses off-screen** (the films are paused by IntersectionObserver, `HeroVideo.tsx:81`). There is no `visibilitychange` handler, but browsers already throttle hidden tabs. Low.
- **Cleanup is complete** in all three GSAP components: `mm.revert()`, listeners removed, CSS variables cleared.

### 3. animate (Emil gate: frequency, purpose, ingredients)

| Element | Frequency tier | Verdict |
| --- | --- | --- |
| Door intro | Rare/first-time: delight budget, OK on the first visit | **Fails on repeat.** It replays on every client-side return to `/`, which makes it an occasional or frequent action, and 4.4s to the first actionable state is past any budget for a returning visitor |
| Menu drawer | Occasional | 300ms is in range. Exit equals enter (300ms); should leave faster. The scrim has no exit |
| Buttons | Tens per day | The henna fill (450ms `--ease-out`) and press (0.97, 80ms) pass. The magnetic pull (up to ~8px vertical, ~20px horizontal) fails the "near-imperceptible for hover" rule |
| Lightbox | Occasional | 300ms open and close, `scale .97`. Close should be faster than open |

Ingredients:

- `ease-in` appears only on exits (`power2.in`, `sine.in`), which is correct.
- The keyword `ease-out` is used at `globals.css:765, 769, 772` (header, title fallback, video toggle) instead of the token. The built-in curve is weaker than `--ease-out`.
- No `transition: all` anywhere. Good.

### 4. animation-systems (restraint, choreography, one hero moment)

The site has one huge hero moment (doors, three films, coda), then a second pinned film-scale chapter (services). After that, nearly every section carries its own signature effect:

- photo window clip
- parallax drift
- henna stain
- band widen
- panel settle zoom
- soft rise
- heading word rise

That is about nine reveal languages (listed under Inconsistencies, below). The skill's rule ("one strong hero moment; the rest is supporting motion, in fewer, better-chosen primitives") points to cutting the supporting layer down to three primitives:

1. **Word rise** (headings and captions)
2. **Window open** (photographs)
3. **Henna develop** (quotations and the coda only)

Choreography inside the services chapter is out of order. The caption arrives (`at+0.3`) while its photograph is still a small window (open lasts 0.7 units from `at`), so the words name a picture you cannot see yet (seen on mobile at scroll 4700).

### 5. animation-vocabulary (naming what is on the page)

Use these names in briefs and tickets:

| What it is | Term |
| --- | --- |
| Nested zoom between films | Continuity transition (push-in) + clip-path reveal |
| Logo doors | Split reveal |
| Captions | Masked stagger reveal (word) |
| The `spread()` sideways settle | Tracking-in (closest term: a stagger with an x offset) |
| Coda colour change | Text colour develop. The glossary has no exact term; the closest is "Reveal" |
| Services chapter | Pinned scroll-driven scene |
| Selected-work drift | Parallax |
| Buttons following the pointer | Decorative mouse-tracking |
| Gallery "View" bubble | Cursor follower |
| Photo opening | Clip-path reveal |
| Panel zoom-out | Scale settle |

### 6. 60fps-animation (transform/opacity only, layout thrash)

- **Animated non-compositor properties:**
  - `clip-path` is written per frame from JS: hero windows `HeroVideo.tsx:151-154`, services shots `ServiceStory.tsx:80-99`.
  - `mask-image` is animated through `--lift` (`globals.css:720-724`): a gradient repaint over large type with a 18px text-shadow.
  - `background-size` on buttons and links (small, acceptable).
  - `box-shadow` on field focus (small, acceptable).
  - FAQ `block-size` (accordion exception).
- **Layout thrash (confirmed by the trace):**
  - `size()` (`HeroVideo.tsx:111`) reads `hx.clientWidth` inside the per-frame `onUpdate` at `HeroVideo.tsx:153`, right after GSAP has written styles. That is a forced layout every frame of every dive.
  - `_convertToUnit` (341ms) is GSAP measuring to convert units mid-scrub. The likely source is the percentage `transformOrigin` passed inside the scrubbed `fromTo` (`HeroVideo.tsx:148`), which GSAP converts to px against the element box. **Verify** by moving it to a one-time `gsap.set` and re-tracing.
- **`will-change: transform` is permanent** on all four services photographs (`globals.css:201`). Each is about 1596x1008 → about 6.4MB of GPU memory, roughly 26MB held for the whole visit.

### 7. animation-performance (frame budget, main thread, verify on device)

- **Busy-main-thread pattern.** Both pinned chapters run GSAP on rAF on the main thread while two videos decode and lazy photographs load. That is exactly the "motion during heavy work" case. Cold first scroll: 38–39% of frames over budget. At 4x CPU, 15–18% are dropped even when warm.
- **4K film decode.** The craft film is 2160x3840 (`HeroVideo` film 1). At 1440x900 it needs about 1440x2560 to stay under the 1.15 magnification cap, so the extra decode buys nothing.
- **Unattributed long frames** (no script, tiny render time) on the cold pass: 1,506ms at Kind words (y≈9300) and 267ms at the story photo (y≈7067). The most likely cause is decode and upload of the lazily loaded 1080–1620px photographs (`kw-photo`, `ti-media` images have no `decoding="async"`). **Needs a device recording** to confirm.
- **Verified from code and trace:** the forced reflows, the 4K decode, and the permanent layers.
- **Not verified:** a real phone GPU. CPU throttling models a slow CPU only.

### 8. fixing-motion-performance (rule violations with fixes)

- **"Do not interleave layout reads and writes in the same frame":** violated at `HeroVideo.tsx:111` and `:153`. Fix: cache `W = hx.clientWidth, H = innerHeight` in a `ScrollTrigger.addEventListener("refresh")` handler and read the cache in `windowClip`.
- **"Do not animate paint-heavy properties on large containers":** the `--lift` mask gradient on 4rem type with a large text-shadow (`globals.css:720-724`). Fix: lift the caption with `opacity` + `y` only (`autoAlpha 1→0`, `y 0→-32`, 0.45s `power2.in`). The tween next to it (`HeroVideo.tsx:143`) already does exactly that; the mask adds paint without changing the look much.
- **"Scroll-linked motion via Scroll/View Timelines":** the CSS sections do this, which is correct and the reason they hold 60fps.
- **"Use will-change temporarily":** `globals.css:201`. Scope it to `.sx.is-on .sx-shot img`.

### 9. accessible-animation (tiering, WCAG 2.3.3 / 2.2.2)

Tiering is done well:

- **Tier 1 removed:** doors, nested zoom, pinning, parallax, scroll-jacked scenes, smooth scroll, the cursor follower and the magnetic pull are all off under reduce. Verified live: `.hx` and `.sx` not live, intro `display:none`, the still statement band shown, page 8,651px.
- **Tier 2:** lightbox 0.1s, FAQ 0.01ms.
- **Tier 3 kept:** the button henna fill, the header colour change on scroll (colour only), focus rings.

Gaps:

- **WCAG 2.2.2 (Pause, Stop, Hide):** the films loop for more than 5s. The pause control exists but is visible only on keyboard focus (`globals.css:735`, a client decision). Mouse users have no visible way to stop motion. It is still a mechanism, so this is a Low risk, but say it to the client.
- **The drawer scrim** vanishes in one frame while the drawer fades out over about 350ms (measured: scrim gone at 19ms, nav opacity at 0 at 322ms). Not a vestibular issue, but a jarring flash.
- **Live toggling of the OS setting is not handled.** `gsap.matchMedia` reverts correctly, but `userPaused` (`HeroVideo.tsx:71`) is read once. Low.

### 10. improve-animations (eight-category audit; plans not written, per the brief)

- **Purpose and frequency:** door replay (High); magnetic buttons (Medium).
- **Easing and duration:** three "arrive" curves; `back.out` on the cursor; open = close durations on the drawer and lightbox.
- **Physicality and origin:** the windows use a 14–18px rounded rectangle, the vocabulary of app cards and modals rather than cinema (see H5).
- **Interruptibility:** scrubbed text freezes mid-reveal (H1); the gallery filter has no exit (it hard-cuts, then fades in).
- **Performance:** see sections 6–8.
- **Accessibility:** good (section 9).
- **Cohesion and tokens:** the JS ignores the CSS tokens; two stain start colours; two window radii.
- **Missed opportunities:**
  - interior hero photographs are completely still
  - the gallery-to-lightbox transition has no spatial link
  - Stats has no motion
  - body copy is static next to rising headings

### 11. find-animation-opportunities (gated; at most 7)

| # | Location | Today | Purpose | Frequency | Suggested motion |
| --- | --- | --- | --- | --- | --- |
| 1 | Interior heroes `.hv-media` (all photo-hero pages) | Still photo; only moves on scroll-away | Spatial continuity with the films | Once per page | On load, `scale 1.06 → 1` over 2.4s `cubic-bezier(0.16,1,0.3,1)`, starting together with the title words; transform only; Tier 1, removed under reduce |
| 2 | Gallery tile → lightbox (`Portfolio.tsx:51-60`) | Dialog fades and scales from the centre | Spatial consistency | Occasional | View-transition shared element: `view-transition-name: lb-photo` on the clicked `.ph` and the dialog `img`; `document.startViewTransition(() => showModal())`, guarded; 450ms `--ease-out`; close 260ms |
| 3 | Gallery filter (`Portfolio.tsx:79`) | Old list vanishes, new list fades in 450ms | Preventing a jarring change | Occasional | Wrap `setCat` in `startViewTransition`, with `view-transition-name` per tile so tiles slide to their new places (450ms `--ease-out`); leaving tiles fade out 200ms |
| 4 | Kind words photo `.kw-photo img` | Sticky and frozen | Keeps the films' "camera alive" language | Once per visit | `scale 1 → 1.08` linked to the `.kw` view timeline, `animation-range: cover 0% cover 100%`, linear (camera move) |
| 5 | Body copy after a rising heading (`.ti .prose`, `.sec-head p`, `.wk-head p`, band `p` + `.btn`) | Static while the heading rises | Reading order | Once per section | Fade + 16px rise, 0.9s `--ease-out`, 120ms after the heading's last word, triggered once |
| 6 | Menu icon (`Header.tsx:44-48`) | Hamburger and X swap instantly | State indication | Occasional | The three lines morph into the X: lines 1 and 3 `rotate ±45deg` + `translateY ±5px`, line 2 `opacity 0`; 300ms open / 200ms close `--ease-out` |
| 7 | Enquiry sent (`InquiryForm.tsx:54-57`) | `msg-in` 450ms | Delight (rare) | Once | The reference number develops like henna: colour `#b98f6c → #d0803c → #f7efe4` over 1.2s, characters staggered 40ms, after the card's own fade |

**Rejected:**

- Stats count-up ticker: numbers are read, not watched, and a count-up reads as a SaaS trope.
- Lenis or other smooth-scroll hijack: Tier 1 vestibular risk. GSAP `scrub` already smooths the scenes.
- Error-field shake: shake is a playful idiom; the existing 6px `msg-in` is enough.
- A site-wide custom cursor: decoration on every pointer move.
- Animating FAQ answer text: opened often while reading.

### 12. page-transition-animation (App Router)

- **Implementation:** the page transition uses React `<ViewTransition name="page-content">` (`app/(site)/[[...slug]]/page.tsx:55`) with the header pinned (`Header.tsx:41`). That is the right tool. Exits run without needing a FrozenRouter.
- **Measured:** old page `page-out` 300ms `--ease-in-out`; new page `page-in` 600ms `--ease-out` with a 150ms delay and an 18px rise. The UA group morph (250ms) and the root crossfade (250ms) also run.
- **Double motion:** the new page rises 18px while its title's words are also rising (`wr-in` 0.9s from 0.15s, `globals.css:350-352`). Two vertical motions stack on the first screen, which reads as busy.
- **Fix:**
  - New page: opacity only.
  - Old page: 240ms `cubic-bezier(0.4,0,1,1)` (an ease-in exit).
  - New page: `opacity 0→1` over 420ms `--ease-out`, 60ms delay.
  - Let the title words carry the rise.
- **Reduced motion** is handled (`globals.css:527`).

### 13. transitions-dev (portable recipe fit)

| UI | Recipe | Current values | Recipe values |
| --- | --- | --- | --- |
| Lightbox | Modal | 300/300ms, scale 0.97 | 250/150ms, scale 0.96. For this brand, scale it to **400ms open / 200ms close**, `scale .97`, `--ease-out` |
| Menu icon | Icon swap | Instant | 200ms, blur 2px, start scale 0.25. The line morph from #11 fits this brand better |
| Drawer | Panel reveal | (see transitions-polish) | Applied there |
| "Send enquiry → Sending…" (`InquiryForm.tsx:129`) | Text states swap | Instant text swap | 200ms, 4–8px, blur 2px, applied to the label only |
| Error state shake | Rejected | (see #11) | (see #11) |

### 14. transitions-polish (token audit: usage first)

- **Open/close asymmetry missing:**
  - Drawer: 300/300 (`globals.css:530`). Change to open 400ms / close 220ms; translate `-24px` on enter only.
  - Lightbox: 300/300 (`globals.css:370`). Change to 400/200.
  - Scrim: 450ms in, instant out (`globals.css:540`, `Header.tsx:81`). Change to 400 in / 220 out.
- **Stagger totals:**
  - Nav: 45ms × 7 + 0.6s, about 0.92s total. OK.
  - `wr-in` 60ms per word, uncapped (`globals.css:352`). Cap at `min(var(--i),6)*60ms`.
  - Caption stagger 0.025 timeline units is scroll-scaled, so it is not a time at all (see H1).
- **Distances:** mask rises at 110%, 112% and 115% (three values for one move); soft rise 36px (`globals.css:580`); page-in 18px; nav -14px/-24px; caption exits -28/-40/-50/-60px. Unify:
  - mask rise **110%**
  - block rise **24px**
  - exit lift **-32px**
- **Hover in/out:**
  - Panel image `scale 1.04` over 1.2s in both directions. Acceptable for an editorial lean.
  - Trio 0.8s. Make both 1.0s for one rhythm.
- **Never delay a close:** OK.

### 15. masked-reveal (premium headline reveal)

The skill's defaults:

- trigger when the top reaches 82% of the viewport
- 0.7–0.9s
- word stagger 0.025–0.045s
- `yPercent 110 → 0`
- `power3.out` or `expo.out`
- **reveal once**
- keep the vertical offset clean (no extra effects)

Where the site departs:

- `wr-rise` (`globals.css:339-340`) is scroll-scrubbed with `linear` timing. Stop scrolling and the words sit half-masked, and the speed equals the user's scroll speed, so a flick snaps them in and a crawl looks broken.
- Hero and services captions add a horizontal `spread()` offset (`HeroVideo.tsx:47-56`), which the skill warns against ("keep the vertical offset clean"). On small text (the services head `p`, descriptions) it reads as jitter.
- The first-screen `wr-in` (`globals.css:350-353`) is the one reveal that already matches the skill: 0.9s, `--ease-out`, 60ms stagger, once.

Make every heading behave like `wr-in`, triggered on entry.

### 16. animation-on-scroll (IntersectionObserver, once)

Recommended mechanism: one IntersectionObserver (`threshold 0`, `rootMargin "0px 0px -15% 0px"`, unobserve after first hit) adds `.is-in`.

CSS then transitions:

- `.wr > span`: `translate 0 110% → 0`, 0.9s `--ease-out`, delay `min(var(--i),6) * 60ms`
- `.reveal`: `opacity 0 → 1` + `translate 0 24px → 0`, 0.9s `--ease-out`, delay `var(--i) * 90ms`

That gives time-based, once-only reveals that never sit half-done. It fits in about 15 lines and can replace the dead heading-split block in `ScrollFX.tsx:20-35`. Today `.reveal` (`globals.css:581-585`) scrubs opacity linearly, so gallery tiles and quotes sit at 40–70% opacity while you scroll: muddy, not luxurious.

### 17. micro-interaction (feedback in 100–250ms; enter slower, exit faster)

| Element | Current | Status |
| --- | --- | --- |
| Button press | `scale .97` in 80ms | OK |
| Icon and filter press | `.94` | OK |
| Button hover fill | 450ms | OK (the henna metaphor is good) |
| Link redraw | 0.7s `--ease-in-out` | OK |
| Field focus | Gold bottom line, `box-shadow` 450ms | Slow for a focus cue: 200ms |
| Errors | `msg-in` 6px 450ms | OK |
| Submit state | Instant text swap | Missing feedback; see #13 |
| Filters | Underline grows 450ms | OK |
| Magnetic pull | Strength 0.22 / 0.32 (`ScrollFX.tsx:46-47`), quickTo 0.5s | Moves a 52px-tall button up to about 8px vertically and 20px horizontally. That fights the henna fill, which fills while the box slides away, and reads as a developer-portfolio trope, not a maison. **Remove** (at minimum, remove it from `.hdr-cta` in the header) |

---

## Inconsistencies across the site

**Reveal languages in use (9):**

1. **First-screen word rise:** CSS, timed, 0.9s `--ease-out`, 60ms stagger (`globals.css:350-353`)
2. **Heading word rise:** CSS, scroll-scrubbed, linear (`globals.css:339-340`)
3. **Hero and services captions:** GSAP word rise + `spread` x-offset, scrubbed, `power3.out` (`HeroVideo.tsx:98,161,186`; `ServiceStory.tsx:83,86,87,103,104`)
4. **GSAP line split on headings:** `expo.out` 1.15s (`ScrollFX.tsx:20-35`). **Matches zero headings on all 9 pages**, because every heading uses `.wr`. Dead code.
5. **Soft rise:** opacity + 36px, linear scrub (`globals.css:580-585`)
6. **Photo window:** clip-path inset 22%/30% with **14px** radius, linear scrub (`globals.css:337-338`, `:593`). The hero and services windows use **18px** (`HeroVideo.tsx:41`, `ServiceStory.tsx:62,65`).
7. **Panel settle:** scale 1.22 → 1 (`globals.css:588-589`)
8. **Band widen:** clip inset 7% (`globals.css:604-605`)
9. **Henna develop, two implementations:**
   - CSS starts at `#b98f6c` (`globals.css:572, 600`)
   - the GSAP coda starts at `rgb(247 239 228 / 0.2)`, a ghost ivory (`HeroVideo.tsx:184`)
   
   Seen live, the coda's undeveloped words at 20% ivory over the bride film are nearly unreadable, while the same idea elsewhere starts at a readable paste colour.

**Arrive curves in use:**

| Curve | Where |
| --- | --- |
| `cubic-bezier(.16,1,.3,1)` = GSAP `expo.out` | CSS token |
| `power3.out` | Captions |
| Keyword `ease-out` | `globals.css:765, 769, 772` |
| `linear` | Every scroll reveal |
| `back.out(1.7)` | Cursor |
| `cubic-bezier(.77,0,.18,1)` | Doors (fine as a travel curve) |

**Durations for "a word arrives":** 0.9s (CSS), 1.1s (hero title), 0.38/0.4/0.45 timeline units (scrubbed captions, so the real time depends on scroll speed), 1.15s (dead split).

**Window radius:** 14px vs 18px, and both read as app UI (see H5).

**Mask rise distance:** 110% / 112% / 115%.

## Sections with no motion or the wrong motion

| Section | Today | Problem |
| --- | --- | --- |
| Interior photo heroes (`/about`, `/services`, the service pages, `/pricing-and-booking`) | Still image; title words rise; actions rise 1.1s after 0.6s | The photo never moves on load, so it reads as a template next to home's living film |
| Contact, FAQ, Portfolio | No hero picture; heading rise only | Acceptable (functional pages) |
| Stats (`.facts`) | No motion | Add the soft rise; no ticker |
| Body copy and intros | Static | (see opportunity #5) |
| Kind words photo | Frozen sticky photo | (see opportunity #4) |
| Selected work | Parallax ±12vh on the middle photo and ±5vh on the third (`globals.css:343-346`) | 24vh of travel drags the caption with it. Halve it: **±6vh / ±2.5vh** |
| Panels | Settle from **1.22** on photos about 1100px wide shown about 720px wide | Fine on desktop. On a 1440 screen with the services photos (shown 1596px from 1089–1155px sources), the 1.25–1.3 lean-in in `ServiceStory.tsx:82,100` magnifies to about 1.9x: visibly soft (seen on mobile). Cap photo lean-ins at **1.08** |
| Gallery tiles | Linear scrubbed opacity | Muddy partial opacity |
| Films 2 and 3 | Loop every **7.6s** and **6.4s** | The loop cut falls inside one caption rest and under the coda title card |

## What to remove

1. `ScrollFX.tsx:18-35`: the GSAP heading split (it matches nothing), and `.split-line` (`globals.css:642`).
2. `ScrollFX.tsx:39-59`: the magnetic buttons. At minimum, take `.hdr-cta` out of the selector.
3. `back.out(1.7)` and `scale: 0` on the "View" cursor (`ScrollFX.tsx:78`, `globals.css:645`). Use `scale .6 → 1` + `opacity 0 → 1`, 0.35s `expo.out`; out 0.2s `power2.in`.
4. The `--lift` mask gradient on captions (`globals.css:718-724`, `HeroVideo.tsx:107-108, 136, 142, 169`). The `autoAlpha` + `y` exit tweens already do the job.
5. `spread()` x-offsets on small text (services head `p`, descriptions, `ServiceStory.tsx:83,87,104`). Keep them on display-size titles only, if at all.
6. Permanent `will-change: transform` on `.sx-shot img` (`globals.css:201`).

---

## Ranked list

### High

**H1. Scrubbed text freezes half-drawn: the main reason it does not feel premium.**

- **Where:**
  - captions `HeroVideo.tsx:98,161-162,186-189`
  - services `ServiceStory.tsx:83-87,102-104`
  - every h1/h2 `globals.css:339-340`
  - `.reveal` `globals.css:580-585`
- **What's wrong:** words, lines and tiles move only while the finger moves, at the finger's speed, and park half-masked or half-transparent when scrolling stops (seen at scroll 4250 desktop and 4700 mobile). Sabyasachi and VCA scrub the camera, never the type.
- **Fix:** scrub the camera only (films, windows, photos, shade). Trigger text as timed tweens.
  - Hero and services: build a paused `gsap.timeline` per caption and `play()` it when the master timeline crosses `at + DIVE*0.75` (services: `at + 0.55`); `reverse()` it when scrolling back. Values:
    - words `yPercent 110 → 0` and `opacity 0 → 1`, **0.9s `expo.out`, stagger 0.06s**
    - CTA 0.7s from `y 16`, at +0.35s
    - exit `y -32`, `autoAlpha 0`, **0.45s `power2.in`**, no stagger
  - CSS headings and `.reveal`: the IntersectionObserver in section 16 (rootMargin -15%, once), with transitions:
    - `.wr > span`: 0.9s `cubic-bezier(.16,1,.3,1)`, delay `min(i,6)*60ms`
    - `.reveal`: 24px, 0.9s, `i*90ms`

**H2. The door intro replays on every return home and takes 4.4s to the first actionable state.**

- **Where:** `globals.css:754-772`, `HeroVideo.tsx:98`, `Sections.tsx:106-115`.
- **Fix:**
  - Play the doors once per session: `sessionStorage` flag → add `.hx-seen` to `<html>` from the existing inline script, and `.hx-seen .hx-intro{display:none}`.
  - On repeat, the title starts at 0.2s and the CTA at 0.5s.
  - First visit, compressed:

    | Step | Timing |
    | --- | --- |
    | Logo in | 0.1–0.9s (`--ease-out`) |
    | Doors | **1.1s → 2.4s** (1.3s, same curve) |
    | Header | 2.0s, 0.6s `--ease-out` |
    | Title words | **2.1s**, 0.9s `expo.out`, stagger 0.07 → done about 3.3s |
    | CTA | 2.6s, 0.8s |

    First actionable state: about **3.4s**, down from 4.4s.

**H3. Jank in both pinned chapters.**

- **Where:** `HeroVideo.tsx:111,148,151-154`; `globals.css:201,720-724`; film 1 is 2160x3840.
- **Measured:** cold 38% of frames over 20ms; 4x CPU 15–18% dropped; 465ms of forced reflow.
- **Fix:**
  - (a) Cache width and height on ScrollTrigger refresh; never read `clientWidth` in `onUpdate`.
  - (b) Set `transformOrigin` once with `gsap.set` outside the scrubbed tween. Re-trace to confirm `_convertToUnit` drops.
  - (c) Re-encode film 1 at 1440x2560, H.264 CRF about 20.
  - (d) Drop the `--lift` mask (paint).
  - (e) `will-change` only under `.sx.is-on`.
  - (f) Add `decoding="async"` to the lazy photos (`Sections.tsx:159,236,275,298`).
  - (g) Preload the next chapter film when the previous caption appears, not at progress >1%.
  - **Target:** p95 under 20ms at 4x CPU. Verify on a real mid-range Android.

**H4. Services handover bugs.**

- **Where:** `ServiceStory.tsx:85-87,102-104`.
- **What's wrong:**
  - (a) The description flashes. `.from(descWords, {immediateRender:false})` starts 0.12 units after the card turns visible, so the description shows at rest, then jumps down and rises (seen at scroll 4250).
  - (b) The caption names a photo that is still a small window: the caption fires at `at+0.3`, but the window opens until `at+0.7`.
  - (c) On a 390px phone the window card (centred, 50% of screen height) overlaps the caption's title.
- **Fix:**
  - `.set([nameWords[k], descWords[k]], {yPercent:110, opacity:0}, at)` before the card shows.
  - Move the caption to `at+0.55`.
  - At 700px and below, use window height `min(h*0.38, w*0.62)`, centred at `y = 0.40h`.

**H5. The window shape is a UI card, not cinema.**

- **Where:** `HeroVideo.tsx:36-42` (radius 18), `ServiceStory.tsx:59-65` (18), `globals.css:337` (14).
- **What's wrong:** a rounded rectangle opening over a dimmed film reads as a phone screen or a modal (very visible on mobile).
- **Fix:** open through a **jharokha arch**, using the same `inset()` with elliptical top radii so the interpolation stays valid:

  ```
  inset(T R B L round ${fw/2}px ${fw/2}px 2px 2px / ${fw*0.6}px ${fw*0.6}px 2px 2px)
  ```

  Scale the radii by `(1-e)` as it widens to full screen. Use the same arch at 22%/30% for the CSS `wk-window` and `ti-media` keyframes, so every photograph on the site opens through one brand shape.

**H6. One motion vocabulary.**

- **Where:** `globals.css:36-42` vs every GSAP file.
- **Fix:**
  - Add `src/lib/motion.ts` with:
    - `EASE_OUT = "expo.out"` (equal to the CSS `--ease-out`)
    - `EASE_IN = "power2.in"`
    - `EASE_CAM = "sine.inOut"`
    - `DUR = {fast:.2, ui:.45, word:.9}`
    - `STAGGER = .06`
    - `RISE = 110`
  - Replace `power3.out` with the token.
  - Replace the keyword `ease-out` at `globals.css:765,769,772` with `var(--ease-out)`.
  - Unify the mask rise at 110%, the block rise at 24px, and the exit at -32px.

### Medium

**M1. Remove the dead and off-brand layer.** Covers all six items under "What to remove": the dead split, the magnetic buttons, the cursor bounce and `scale(0)`, the `--lift` mask, `spread` on small text, and the permanent `will-change`.

**M2. Drawer.**

- **Where:** `globals.css:530-541`, `Header.tsx:81, 44-48`.
- **Fix:**
  - Keep the scrim mounted and toggle a class: opacity 0↔1, 400ms in / 220ms out.
  - Drawer: open 400ms, close 220ms `cubic-bezier(0.4,0,1,1)`; translate -24px on enter only.
  - Morph the menu icon into an X (300/200ms).

**M3. Page transition double motion.**

- **Where:** `globals.css:524-526`.
- **Fix:**
  - `page-out`: 240ms `cubic-bezier(.4,0,1,1)`
  - `page-in`: opacity only, 420ms `--ease-out`, 60ms delay (no 18px translate)

**M4. Gallery.** Covers opportunities #2 and #3: the lightbox as a view-transition shared element, filter changes by view transition, and lightbox close 200ms vs open 400ms (`globals.css:366-385`).

**M5. Pinned length is 59% of home (9 screens) before any normal section.**

- **Where:** `HeroVideo.tsx:15-19`, `ServiceStory.tsx:14-17`.
- **Fix:** `UNIT 70 → 58`, `ACT 1.8 → 1.6`, `ServiceStory UNIT 55 → 46`. That trims about 2.3 screens. With H1, captions no longer need long rests to finish drawing.

**M6. Static sections.** Covers opportunities #1, #4 and #5: the interior hero settle `1.06 → 1` over 2.4s; the Kind words photo push `1 → 1.08` on the view timeline; body copy fading up behind headings; Stats getting the 24px rise.

**M7. Coda develop.**

- **Where:** `HeroVideo.tsx:184-189`.
- **Fix:**
  - Start the words at `#b98f6c` at opacity 0.55, not 20% ivory, matching the CSS stain.
  - Raise the shade from 0.5 to 0.62 before the develop starts (`:174`).
  - Overlap the copper→ivory steps: stagger 0.075 → 0.06, ivory step 0.32 → 0.4.

### Low

- **L1.** Films 2 and 3 loop hard every 6–8s. Re-export with a 0.6s crossfade baked into the loop point, or cut them to 12s or more.
- **L2.** Photo lean-ins magnify past the sources' pixels (`ServiceStory.tsx:82,100` 1.3/1.25; `globals.css:588` 1.22). Cap at 1.08, or export 1600px+ sources.
- **L3.** Selected-work parallax: ±12vh/±5vh → **±6vh/±2.5vh** (`globals.css:343-344`).
- **L4.** `wr-in` stagger uncapped (`globals.css:352`): use `min(var(--i),6)*0.06s`.
- **L5.** Field focus `box-shadow` 450ms → 200ms (`globals.css:469`).
- **L6.** The pause control is invisible to mouse users while films loop for more than 5s (`globals.css:735`). Raise it with the client (WCAG 2.2.2).
- **L7.** Submit label swap and the success-reference henna develop (opportunities #7 and transitions-dev).
- **L8.** `userPaused` is not re-synced when the OS reduced-motion setting changes mid-session (`HeroVideo.tsx:71`).
