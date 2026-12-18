# Front-end code review: public site

Date: 2026-11-23. Scope: `src/app/globals.css` (all 793 lines), `src/app/layout.tsx`, `src/app/not-found.tsx`,
`src/app/(site)/layout.tsx`, `src/app/(site)/[[...slug]]/page.tsx`, `src/app/(site)/preview/[id]/page.tsx`,
`src/components/site/{Sections,Header,Footer,Portfolio,InquiryForm}.tsx`, `src/lib/img.ts`, `src/lib/settings.ts`.
`Film.tsx`, `Design.tsx` and `Service.tsx` do not exist. `HeroVideo.tsx`, `ServiceStory.tsx` and `ScrollFX.tsx` were read
only to see which classes they toggle; another review covers their logic. No git history exists, so all of this was reviewed as new code.

What this code does: the public site is one catch-all route. It reads the page's CMS sections from SQLite on each request
and renders them through `Sections.tsx`, with a film hero, a services chapter driven by GSAP, a gallery with a lightbox, and an
enquiry form. `globals.css` holds every public style, including the scroll-driven animations and their fallbacks.

Next 16.4 checks, confirmed in `node_modules/next/dist/docs`: `<ViewTransition>` needs no config flag in 16.3 and later
(`upgrading/version-16.md:1272`), and the `key` + `name` + `share="auto"` crossfade is the documented same-route
pattern (`guides/view-transitions.md:408-421`). The root `app/not-found.js` renders inside the root layout only
(`file-conventions/not-found.md:45-47`). The App Router now "leaves focus unchanged" on navigation (`version-16.md:1273`).

Assumed load: a small brochure site (one business, a modest number of visitors). No scale findings.

---

## Critical

None found.

## High

### H1. Content is hidden from screen readers until the visitor scrolls to it
- **Where:** `globals.css:714` (`.hx-cap { visibility: hidden }`), `globals.css:789` (`.hx-coda … visibility: hidden`), with GSAP `autoAlpha: 0` on `.hx-cap`, `.hx-coda` (HeroVideo.tsx:109, 183) and `.sx-list li` (ServiceStory.tsx:66). This only happens when motion is allowed. The same text is also in the DOM twice (`Sections.tsx:126` and `:129`).
- **Failure:** `visibility: hidden` removes an element from the accessibility tree. A screen-reader user whose system still allows motion (most of them) never reaches the closing statement, the chapter captions, or any service description except the first one shown. Only the index links remain. WCAG 1.3.1 / 4.1.2: the content exists but is not exposed.
- **Fix:** keep the reading copy exposed and hide only the animated copy. Make the still `.hv-statement` band and a still list of services visually hidden with `.sr-only` instead of `display: none` when `.is-live` is set (`globals.css:779`). Then put `aria-hidden="true"` on `.hx-coda`, `.hx-cap` and the animated `.sx-list`. The text is read once, from the still copy.

### H2. The editor's hero "poster" image is ignored, and the guessed poster can 404
- **Where:** `Sections.tsx:99-100` uses `posterFor(d.video)`, while `d.image` is not used for the film hero. The CMS field says "the image is its poster" (`sections.ts:34`). `media.ts:62` writes `<id>.webp` only when a poster was uploaded with the video.
- **Failure:** an editor uploads a film without a poster and sets the Hero image. The page asks for `/media/<id>.webp`, gets a 404, and shows a black first screen until the MP4 decodes. On a slow phone that takes seconds. Choosing a different poster image does nothing.
- **Fix:** `poster: d.image || posterFor(d.video)` for the opening film. That is one line, and the chapters keep `posterFor`.

### H3. The home page's first paint waits on a 289 KB PNG, and the header is invisible but still focusable
- **Where:** `Sections.tsx:113-114` (`/brand/logo.png`, 289,466 bytes, loaded eagerly twice through the same URL) and `globals.css:754-772`. The doors cover the screen until 3.05 s, and `body:has(.hx-intro) .site-header .hdr` stays at opacity 0 until 2.7 s.
- **Failure:** the door logo is the LCP element on every home visit, including client-side returns to `/`, because the CSS animations restart when the elements remount. On 4G the PNG alone takes about 1 s. For 2.7 s the menu, phone and Enquire links can be tabbed to while invisible (WCAG 2.4.7). Reduced-motion visitors still download the PNG, because an `<img>` inside `display: none` still loads.
- **Fix:** export the logo as WebP or AVIF (about 20-40 KB) at 600 px wide. Show the header with `opacity` but no delay when it contains `:focus-within`. That is one rule: `body:has(.hx-intro) .site-header:focus-within .hdr { animation: none }`.

## Medium

### M1. The 404 page renders outside the site layout
- **Where:** `src/app/not-found.tsx:1-11`, called from `(site)/[[...slug]]/page.tsx:33`.
- **Failure:** every unknown URL lands in the catch-all, calls `notFound()`, and gets the root boundary. The docs confirm that boundary sits outside `(site)/layout.tsx`. The page has no header, footer, skip link or navigation, and `.eyebrow` has no CSS rule.
- **Fix:** move the file to `src/app/(site)/not-found.tsx` so it renders inside the site layout. Delete `className="eyebrow"` or style it.

### M2. The film pause control is hidden from mouse and touch users
- **Where:** `globals.css:733-735` (`.hx .video-toggle:not(:focus-visible) { clip-path: inset(50%) }`). It contradicts `HeroVideo.tsx:59`, which says "Visible Pause/Play control (WCAG 2.2.2)".
- **Failure:** looping films play next to the content for longer than 5 s, and only keyboard users can find the pause button. A pointer user with an attention or vestibular disorder has no way to stop them. That is a 2.2.2 risk and a client decision (see the comment).
- **Fix:** either show the button (recommended), or record the client's acceptance of the risk and correct the HeroVideo comment. `.hx .video-toggle:hover` (`globals.css:731`) can never show while the button is clipped, so it is dead.

### M3. Focus is lost after a menu link and after a successful enquiry
- **Where:** `Header.tsx:72` and `:77` (`onClick={close}`). `InquiryForm.tsx:52-63` replaces the `<form>` with `.form-done`.
- **Failure:** a keyboard user picks "Portfolio" in the drawer. The drawer gets `display: none`, so the focused link disappears and focus drops to `<body>`. Next 16.4 no longer moves focus on navigation, so the user starts again at the top of the document. After "Send enquiry", the focused submit button is unmounted and focus is lost in the same way. `role="status"` announces the result, but the focus position is gone (2.4.3).
- **Fix:** for the drawer, call `dismiss` (which already returns focus to the menu button) instead of `close` on link clicks, or focus `<main>` after the navigation. For the form, give the success `<h3>` `tabIndex={-1}` and focus it in an effect when `reference` is set.

### M4. The page's `<h1>` goes to the first section even when that section has no heading
- **Where:** `Sections.tsx:324` (`h1={n === 0}`), `:42-44` (`Head` returns null), `:117` (`<H className="hx-title">{d.heading}</H>` renders even when empty), `:209-211`, `:165` (Stats has no heading at all). The comment at `:318` says "the first visible heading is the page H1", which is not what the code does.
- **Failure:** a page that starts with a Stats band, a heading-less ServiceGrid or PortfolioGrid, or a film hero with an empty heading has no `<h1>`, or has an empty one. Screen-reader heading navigation and SEO both lose the page title.
- **Fix:** pick the h1 index as the first visible section whose `data.heading` is non-empty (`visible.findIndex(s => s.data.heading)`), and skip rendering `<H>` when the heading is empty.

### M5. The lightbox empties before its exit fade (Chromium)
- **Where:** `Portfolio.tsx:94` (`onClose={() => setActive(null)}`) together with the `allow-discrete` exit transition (`globals.css:366-385`).
- **Failure:** in Chromium `supportsTopLayerExit()` returns true, so `el.close()` runs at once. The `close` event fires on the next task, React removes `.lb`, and the visitor watches an empty `--surface` box fade out for about 0.3 s.
- **Fix:** clear `active` after the dialog's animations finish (`await Promise.allSettled(el.getAnimations().map(a => a.finished))` inside `closeTopLayer`, then `setActive(null)`). Do not simply keep `active`: a lightbox video would keep playing sound after close.

### M6. Panel captions are small white text over photographs with a thin shade
- **Where:** `globals.css:174-177`. The gradient goes from 0.6 to 0 over the lower 55% of the panel, and `.panel-copy p` is 14 px at opacity 0.92 with no text shadow. Every other caption on the site has the film text shadow.
- **Failure:** over a bright photo (white outfit, daylight), the background behind the description is about rgb(166 166 166), roughly 2.4:1 against white. That fails 1.4.3 for 14 px text. This was estimated, not measured.
- **Fix:** add the site's caption `text-shadow` to `.panel-copy`, and deepen the floor (`rgb(20 14 10 / 0.75)` to 0 at 60%).

### M7. Headings are split into a span per word without an accessible name
- **Where:** `Sections.tsx:68-70` (`Words`), used for nearly every h1/h2 and for quotes.
- **Failure:** each word is an `inline-block` with `overflow: clip`. VoiceOver on iOS often treats inline-block runs as separate swipe stops, so a heading can be read one word per swipe. GSAP's SplitText (used elsewhere) avoids this with `aria-label` and `aria-hidden` children. Not verified on a device.
- **Fix:** in `Words`, wrap the spans in `<span aria-hidden="true">` and add a sibling `<span className="sr-only">{text}</span>`.

### M8. The `Prose` mini-format garbles mixed blocks
- **Where:** `Sections.tsx:23-31`.
- **Failure:** a block that starts with `## Heading` followed by `- a` / `- b` renders an `<h3>` and then a `<p>` reading "- a - b". A block with an intro line followed by bullets ("We collect:\n- name\n- phone") becomes one paragraph with literal dashes. This is common in the legal pages that RichText is meant for.
- **Fix:** inside a block, emit consecutive `- ` lines as one `<ul>` and the other lines as `<p>`, whatever line comes first. The parser stays about 10 lines.

### M9. Gallery `sizes` under-requests between 700 and 1300 px
- **Where:** `Portfolio.tsx:82` (`"(max-width: 700px) 100vw, 25vw"`) against `.sheet` `repeat(auto-fill, minmax(min(100%, 300px), 1fr))` (`globals.css:361`).
- **Failure:** at a 900 px window the grid has 2 columns of about 400 px, but the browser plans for 225 px. On a DPR-2 tablet it picks the 640w file for an 800 px slot, so the tiles look soft.
- **Fix:** `"(max-width: 700px) 100vw, (max-width: 1040px) 50vw, (max-width: 1380px) 33vw, 25vw"`.

### M10. GSAP loads on every public page
- **Where:** `(site)/layout.tsx:3` and `:16` mount `ScrollFX` (gsap + ScrollTrigger + SplitText, about 50 KB gzipped) everywhere.
- **Failure:** the heading split in ScrollFX skips every heading that contains `.wr`. `Sections` wraps every h1/h2 in `Words`, so the split now reaches only the `## ` sub-headings of RichText pages. Every page pays for the library for magnetic buttons and a gallery cursor, including reduced-motion visitors.
- **Fix:** load it with `next/dynamic` / `import()` only when hover is available and motion is allowed, or delete the heading-split half (see the stale-comment list).

### M11. Service and category lists are copied in three places
- **Where:** `InquiryForm.tsx:5` and `:72` re-declare `INQUIRY_SERVICES` and the needs-date rule from `inquiries.ts:9`/`:44`. `Portfolio.tsx:8-13` maps categories to services by hand, and `CATEGORIES` (`sections.ts:6`) includes "Traditional", which has no mapping.
- **Failure:** rename a service in `sections.ts` and the form offers a value the server rejects with 422. "Enquire about this design" on a Traditional design pre-selects nothing.
- **Fix:** move `INQUIRY_SERVICES`, the needs-date check and the category-to-service map into one module with no server imports, and import it on both sides.

### M12. The contact form's two-column grid is cramped just above the tablet breakpoint
- **Where:** `globals.css:452` (`.contact` 1fr / 1.15fr above 960 px) and `:461` / `:486` (`.form-grid` 2 columns until a 560 px viewport).
- **Failure:** at a 1000 px window the form card is about 380 px inside, so each field is about 180 px wide. The date input and "Approx. number of guests" label wrap badly.
- **Fix:** use a container query, which the skill recommends: `.form-card { container-type: inline-size }` and `@container (width < 520px) { .form-grid { grid-template-columns: 1fr } }`. Then delete the 560 px media rule.

## Low

1. **Reduced-motion press rules never apply:** `globals.css:86` puts `!important` on `scale: 0.97`, which beats `scale: none` at `:106`. `.menu-btn:active, .hdr-icon:active, .filters button:active` at `:109` has the same specificity and comes later, so it also wins. The whole block at `:105-107` is dead. Fix: drop the `!important` (its reason is stale, see below) and move `:105-107` after `:109`, or wrap the press rules in `(prefers-reduced-motion: no-preference)`.
2. **Dead ternaries:** `Sections.tsx:225-227`. After the `if (!full) return` at `:205`, `full` is always true here, so `full ? designs : designs.slice(0, 3)`, `full ? "sheet" : "trio"` and `!full && …` are dead. Fix: `items={designs} variant="sheet"` and `{d.ctaLabel && …}`. That removes 3 expressions.
3. **Hard-coded business facts:** `page.tsx:44-45` hard-codes `openingHours: "Mo-Su 09:00-20:00"` and `addressLocality: "Delhi"` while `settings.hours` and `settings.location` can be edited, so the structured data drifts. `page.tsx:23` (`siteName`) and `layout.tsx:12-13` hard-code the name and have no `title.template`, so page titles read "Portfolio" with no brand. `Header.tsx:55` / `Footer.tsx:17` hard-code "by Aman Gupta". Fix: read these from settings, and add `title: { default, template: "%s | Mehendi Lagwao" }`.
4. **Reveal stagger is not per row:** `Sections.tsx:253` passes `--i: n` for every step (up to 7), so `globals.css:584` sets the range to `entry 84% … entry 154%`. On a phone, steps 5 to 8 stay partly transparent while fully on screen. Fix: `--i: n % 4`, or `min()` in the CSS as the heading reveal does.
5. **Testimonial semantics:** `Sections.tsx:240-243` uses `<figure><p/><footer/>`. Fix: `<figure><blockquote><p/></blockquote><figcaption/></figure>`.
6. **Accessible names repeat or drop alt text:** in `Sections.tsx:183` / `:191` the panel image `alt` sits inside the link, so the link name becomes "alt + title + text". Use `alt=""`, because the title names the link. In `Portfolio.tsx:58` / `:60` the tile `aria-label` replaces the image alt entirely, and the visible category is missing from the name (2.5.3).
7. **`list-style: none` on `<ol class="steps">`** (`globals.css:396`): Safari VoiceOver drops list semantics. Add `role="list"` to the numbered steps.
8. **Heading levels:** `InquiryForm.tsx:55` uses `<h3>` under the contact page's `<h1>`. `Prose sub="h2"` (`Sections.tsx:311`) puts sub-headings at the same level as the section's `<h2>` when RichText is not the first section.
9. **Footer:** `Footer.tsx:20` keys links by `href` only and always appends `/contact` (`:21`). An editor nav entry for `/contact` duplicates both the key and the link. `:22` opens links in a new tab with no warning text.
10. **Date minimum uses UTC:** `InquiryForm.tsx:18` uses `toISOString()`. From 00:00 to 05:30 IST the minimum date is yesterday, and around UTC midnight the server and client values can differ (a hydration warning).
11. **`decodeURIComponent` can throw:** `page.tsx:11` throws `URIError` on a stray `%` (for example `/50%-off`), which returns a 500 instead of a 404. Not verified whether Next already rejects or decodes such paths. Fix: `try { … } catch { notFound() }`.
12. **Inline scroll script:** `Sections.tsx:106` runs only on a hard load. React does not execute it on client navigation (dev warning). It sets `history.scrollRestoration = 'manual'` for the session, which later entries may inherit. Not verified against Next's own scroll handling.
13. **Preview page:** `preview/[id]/page.tsx:32`. `.preview-bar` and `.site-header` are both `sticky; top: 0`, so the bar (z 60) covers the header. `role="status"` on static text is a misused live region.
14. **Small performance items:** `.sx-shot img { will-change: transform }` (`globals.css:201`) is permanent on four full-screen layers, even in still mode. `closeTopLayer` re-probes support with a forced style flush on every close (`Portfolio.tsx:21-31`); memoize it in a module constant. `public/brand/lockup.png` and `lockup-h.png` (290 KB) are not referenced anywhere.
15. **Specificity traps:** `globals.css:654` (`body:has(.hv.is-first) .hv.is-first`, 0-4-1) beats `.hv.hx.is-live` (0-3-0). That forced the copy at `:777` with an even longer selector. `:671-673` uses three `!important`s to beat its own scroll animation. Fix: put the hero height in one custom property (`--hv-h`) that `.is-live` changes, and use `@layer` (base, components, motion) so overrides do not need specificity races.
16. **Cascade structure:** `.nav` is split across `:122-127` and `:530-541`, `.filters button` across `:108`, `:357` and `:358`, `.faq summary` across `:422` and `:426`, and `.field input…` across `:466` and `:469`. Each component should have one block.
17. **Magic values that should be tokens:** the shading black `rgb(10 6 4 / …)` appears on 9 lines next to `--night` (13 8 6), a near-duplicate. The caption text shadow `0 1px 2px rgb(0 0 0 / .35), 0 2px 18px rgb(0 0 0 / .55)` is copied 5 times (plus the variants at `:441` and `:790`). Ivory with alpha (`rgb(247 239 228 / x)`) appears on 8 lines and could be `rgb(from var(--ivory) r g b / x)`. The henna paste `#b98f6c` appears twice. Hero minimum heights are 520 px at `:133` and 560 px elsewhere. There are 7 breakpoints (960, 900, 860, 760, 701/700, 600, 560): `.hv-title` changes at 760 and the equivalent `.hx-title` at 700. `#f6f4f1` (`:54`) copies an admin token. `--ivory` and `--night` are declared after they are used (`:43-44`).
18. **Duplicate keyframes:** `wr-rise` and `wr-in` are identical, `ink-in` and `stain` are identical, `sheet-in` and `hx-fade` are identical, and `rise-in`, `hx-rise`, `page-in` and `soft-rise` differ only by distance. The timeline name `--ink` (`:571`) shadows the colour token's name, which is legal but confusing.
19. **Modern CSS opportunities:** `.sr-only` (`:64`) uses the deprecated `clip`; use `clip-path: inset(50%)`. Physical `left`, `right` and `padding-left` are used throughout (`.skip`, `.brand`, `.nav`, `.prose ul`, `.hdr-cta`); the site is English-only, so this is optional. Hover fills on `.btn` (`:85`) are not gated by `(hover: hover)`, so they stick after a tap. Nested `@media` and `@starting-style` inside rules (`:45-46`, `:373-381`) need CSS-nesting support (Safari 17.2 or later); not verified whether Next's CSS pipeline lowers them.

Verdict: fix H1-H3 and M1-M4 first. Lean: about 60 CSS lines and 4 TSX expressions can go (see the dead-CSS list below).

---

## Dead CSS

Method: every class selector in `globals.css` was extracted and compared with every string token in the site TSX. All
class names are referenced somewhere except `.adm` and `.login`, which are admin-only and used by `html:has(…)`. These rules
still match nothing, or always lose to a later rule:

| globals.css | Rule | Why it is dead |
| --- | --- | --- |
| 135 | `.hv-media video` | `.hv-media` only ever holds an `<img>`; film heroes render `.hx-film` (Sections.tsx:94-131) |
| 146 | `.video-toggle { right, bottom, z-index, width, height, border, background, color }` | The toggle only exists inside `.hx`; `.hx .video-toggle` (730) overrides each of these |
| 154 | `@media (max-width:760px) .video-toggle { bottom; top }` | Overridden at every width by `.hx .video-toggle` (730, 746) |
| 731 | `.hx .video-toggle:hover` | The button is clipped to nothing unless it is focus-visible (735) |
| 296 | `.trio { grid-template-columns: repeat(3,1fr); gap }` | `.trio` renders only inside `.wk` (Sections.tsx:215); `.wk .trio` sets columns and gap at all widths (310, 323, 329) |
| 355 | `@media (max-width:760px) .trio { 1fr }` | Same reason |
| 297 | `text-align: center` for `.trio button` | `.wk .trio button { text-align: start }` (314) |
| 297-299, 610-611 | The `.trio button`, `.trio img`, `.trio button:hover img` halves of each selector list | Every trio `<li>` is also `.sheet-item` (Portfolio.tsx:81), so the `.sheet-item …` halves already match |
| 338 | `.wk .trio .ph` | Already matched by `.sheet-item .ph` in the same list |
| 105-107 | Reduced-motion `scale: none` on `:active` | Always loses (Low #1) |
| 108 | `.filters button` part of the transition | Overridden by 358 |
| 357 | `.filters button { background: none; text-underline-offset: .8em }` | The background is overridden by 358; no underline is ever drawn |
| 120 | `.hdr-cta { text-underline-offset: .6em }` | `text-decoration: none`; the line is a background (91-96) |
| 125 | `.nav a { text-underline-offset; text-decoration-thickness }` | Repeats the base `a` rule (58) |
| 144-145 vs 727-728 | `.hx-cta .btn-line { --fg; border-color }`, `.hx-cta .link-more { color }` | `.hx` is also `.hv`, so `.hv .btn-line` / `.hv .link-more` already set the same values |
| 730 | `z-index: 3` in `.hx .video-toggle` | Same as the base rule |
| 25, 21 | `--display`, `--ok` | Never read |
| (markup) | `.eyebrow` (not-found.tsx:6) | Has no CSS rule |
| (assets) | `public/brand/lockup.png`, `lockup-h.png` | Not referenced |

## Stale comments

| Where | Says | Actually |
| --- | --- | --- |
| globals.css:86 | "!important: the magnetic hover (ScrollFX) writes scale inline" | ScrollFX tweens `x`/`y` (translate), never `scale` (ScrollFX.tsx:42-43). The `!important` also defeats the reduced-motion rule |
| HeroVideo.tsx:59 | "Visible Pause/Play control (WCAG 2.2.2)" | Clipped unless keyboard-focused (globals.css:733-735) |
| Sections.tsx:318 | "The first visible heading is the page H1" | The first visible section gets h1 whether or not it renders a heading (M4) |
| globals.css:615 | "one grade for every photograph … (the services chapter uses the same)" | `.sx-shot img` uses `saturate(.82) contrast(1.04)` (201), a different grade; lightbox images get no grade |
| globals.css:579 | "Gallery, quotes, steps and headings: a soft rise" | `.reveal` is never put on a heading |
| globals.css:546-547 | "The film eases slightly larger … no filter on the video" | `.hv-media` now holds only the photo hero, and 615 puts a filter on it |
| globals.css:565 | "Hero: the one page-load moment … rise in over the film" | `.hv-actions` exists only on the photo hero; the film hero uses `.hx-copy .hx-cta` (771) |
| globals.css:349 | "Headings already on the first screen (a page's own title) rise in on arrival" | The list misses `.ti h1`, `.band h1`, `.wk-title` (h1 when first), so those still use the scroll range |
| globals.css:210; ServiceStory.tsx:38, 133 | "an index of all four" | The CMS allows up to 8 services (sections.ts:47) |
| globals.css:495-496 | "the closing credits …" | The same comment appears twice, before and after the rule |
| ScrollFX.tsx:2, 18 | "masked line reveals on headings" | They now reach only RichText `## ` sub-headings, because all other h1/h2 contain `.wr` (M10) |

## Skill receipts

| Skill | Loaded | Applied to |
| --- | --- | --- |
| `ponytail:ponytail-review` | yes | Ordering (correct > safe > fast > lean), the concrete-case rule for every finding, smallest fixes, the dead code and duplication lists, the Lean line |
| `react-best-practices` | yes | `bundle-dynamic-imports` (M10), `rendering-hydration-*` (Low #10), `rerender-derived-state-no-effect` (the Header render-phase reset is correct), `js-cache-function-results` (Low #14), `rendering-conditional-render` (checked; no `&&`-with-0 bugs) |
| `modern-css-html` | yes | Container queries (M12), `@supports` guards (all scroll-timeline motion is correctly guarded and rests visible), `@starting-style` / `allow-discrete` (M5), logical properties, relative colour tokens, `clip-path` sr-only (Low #17-19) |
| `semantic-html-first` | yes | `<dialog>` + `showModal`, `<details>` FAQ and native form controls are all good. Findings: `figure`/`blockquote` (Low #5), `ol` semantics (Low #7) |
| `ecc:frontend-a11y` | yes | Label/`htmlFor` pairs (all correct), `aria-invalid` + `aria-describedby` (correct), live regions (gallery count correct; preview-bar misuse), focus restoration (M3), icon-button names (correct) |
| `better-accessibility` | yes | WCAG-cited findings H1 (1.3.1/4.1.2), H3 (2.4.7), M2 (2.2.2), M3 (2.4.3), M6 (1.4.3), Low #6 (2.5.3); reduced-motion paths; 24 px targets (footer links 25 px, filters about 33 px: pass) |
| ecc:react-reviewer (mindset) | n/a (lens, not spawned) | Effects and cleanup (Header inert/keydown cleanup correct), keys (Footer duplicate key), server/client boundaries (Sections stays server-only; `films` array rebuilt per RSC render), the dialog's close race (M5) |
| ecc:typescript-reviewer (mindset) | n/a (lens, not spawned) | `as unknown as Service[]` / `Design[]` (Sections.tsx:174, 203) and `s.data as Record<string,string>` hide array fields from the checker; the shared constants (M11); `URIError` path (Low #11) |

Not verified: no browser, device or screen-reader run. Contrast in M6, VoiceOver behaviour in M7, and Low #11, #12 and #19
come from reading the code. Every finding comes from reading, not from runtime traces.
