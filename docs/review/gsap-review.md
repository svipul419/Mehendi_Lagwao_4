# GSAP motion review: HeroVideo, ServiceStory, ScrollFX

Date: 2026-11-23. Review only: no project code was changed.

## Scope and environment

- Files read in full: `src/components/site/HeroVideo.tsx` (228 lines), `src/components/site/ServiceStory.tsx` (151), `src/components/site/ScrollFX.tsx` (98). Also read: the `globals.css` rules they depend on (`.hx*`, `.sx*`, `.split-line`, `.cursor-view`, `--hx-run`, `--sx-h`, `--lift`, `--fz`), `src/app/(site)/layout.tsx` (where ScrollFX mounts) and `Sections.tsx` lines 90-180 (how the hero and services are rendered).
- Installed: **gsap 3.15.1** (`node_modules/gsap/package.json`), next 16.4.6, react 19.3.0. **`@gsap/react` is not installed** (`node_modules/@gsap` does not exist). No Lenis or ScrollSmoother, so this is native scroll.
- APIs checked against 3.15.1: `SplitText.create` with `mask`/`autoSplit`/`onSplit` (3.13+), `gsap.matchMedia` (3.11+), and `gsap.quickTo` are all available. CSSPlugin folds the CSS individual `scale` property into `transform`, so the comment at HeroVideo:23-24 is correct. In `dist/ScrollTrigger.js`, `ignoreMobileResize` defaults to `true` on touch devices, so showing or hiding the address bar does **not** trigger `ScrollTrigger.refresh()`. That matters for H2.
- Pinning uses CSS `position: sticky` (`.hx.is-live .hx-stage`, `.sx.is-live .sx-stage`), not ScrollTrigger `pin`. There are no pin-spacers, so refresh order and `refreshPriority` are low risk here (see L5).

## Summary of ranked findings

| # | Sev | File:line | Finding |
|---|-----|-----------|---------|
| H1 | High | ServiceStory:76-77, HeroVideo:122 | `is-on` turns on at the real scroll position, but both timelines lag behind it (scrub 1.5 / 1.2). The hand-off from the film to the services shows a hard cut |
| H2 | High | HeroVideo:34-42,111 / ServiceStory:59-65 | The window and frame are measured with `innerHeight`, but the clipped layer is `max(560px,100svh)` tall. On mobile the 9:16 frame is squashed and off-centre, and it shifts mid-dive when the address bar collapses |
| H3 | High | HeroVideo:104,181 / ServiceStory:52 | Line-masked SplitText without `autoSplit`, created before fonts are ready and never re-split. After a font swap or resize the line masks clip words, and the `spread()` offsets go stale |
| H4 | High (a11y) | ServiceStory:54,128 | SplitText `aria:"auto"` on an `h3` that wraps a `<Link>` hides the link's text, so the link has no accessible name |
| M1 | Med | HeroVideo:98 | The title reveal delay (2.85 s) is counted from hydration, but the doors are counted from first paint. On slow devices the hero is empty after the doors open |
| M2 | Med | HeroVideo:151-154,111 | A `gsap.set()` runs on every frame, and `size()` reads layout on every frame after `--lift` style writes. This forces style recalc and creates GC churn |
| M3 | Med | HeroVideo:151 + 38 | Double easing: the `sine.inOut` tween drives a `p` that is already smoothstepped, which pinches the middle of the window opening |
| M4 | Med | HeroVideo:123,219 | `preload="auto"` on film 1 (the 4K clip) at load, then on **all** films after 1% scroll. This hurts LCP and mobile data |
| M5 | Med | ScrollFX:20 | The `h2` branch does not exclude `.hx-title`. If the hero is not the first section, its `h2` is split twice (once by HeroVideo, once by ScrollFX) |
| M6 | Med | HeroVideo:147-148 | The dive tweens `transformOrigin` from the film's CSS `--fo` to FOCUS while scaled (film 1, `--fz:1.2`), so the framing drifts at the start of the dive |
| L1 | Low | HeroVideo:115-116 | A full `ScrollTrigger.refresh()` runs on each `loadedmetadata`, with no debounce |
| L2 | Low | ScrollFX:45 | The magnetic button reads a rect that already includes its own transform (a feedback loop) |
| L3 | Low | ScrollFX:78 | The cursor scale tweens have no `overwrite`, and `back.out(1.7)` is too bouncy for the brand |
| L4 | Low | ScrollFX:37 | `(hover: hover)` is checked once and is not reactive. Use the matchMedia conditions syntax |
| L5 | Low | all | Refresh order is fine: effects run in tree order (Hero, then Services, then ScrollFX), and there are no pins |
| L6 | Low | CSS 715,716,790 | `text-wrap: balance` on elements that SplitText splits (a documented caveat) |
| L7 | Low | HeroVideo:206 | The `[films]` object dependency. Prefer a primitive key |
| L8 | Low | HeroVideo:107 | `lift` closes over `tl` before `tl` is declared. It works only because of call order |

There are no Critical findings. Cleanup on unmount and on route change is correct in all three files: `gsap.matchMedia()` inside `useEffect` with `mm.revert()` in cleanup, the IntersectionObserver is disconnected, the `loadedmetadata` and refresh listeners are removed, and root CSS variables and classes are reset. In 3.15, SplitText instances created inside the matchMedia context are reverted with it.

---

## HeroVideo.tsx

### H1 (shared with ServiceStory). Scrub lag vs the instant `is-on` toggle causes a seam at the hand-off
- HeroVideo:122 `scrub: 1.5`; ServiceStory:75 `scrub: 1.2`; ServiceStory:76-77 `onEnter/onLeaveBack` toggles `is-on`. In CSS (216), `.sx.is-live:not(.is-on) .sx-stage { opacity: 0 }` has no transition.
- The `.sx` section overlaps the film's last screen (`margin-top:-100svh`), so the services' start equals the hero's end. `onEnter` fires at the *real* scroll position. At that moment the hero timeline can still be up to 1.5 s behind: the coda line is still lifting and the dip to black (HeroVideo:175) has not finished. The opaque black stage then appears in one frame, so the most important seam in the film becomes a hard cut. Scrolling back has the mirror problem.
- Fix: drive the class from the lagged timeline instead of the scroll position, and use the same scrub on both:
```ts
// ServiceStory: replace onEnter/onLeaveBack/onRefresh with the timeline's own (smoothed) time
const tl = gsap.timeline({ defaults: { ease: "none" },
  onUpdate: () => el.classList.toggle("is-on", tl.time() > 0),
  scrollTrigger: { trigger: el, start: "top top", end: "bottom bottom", scrub: 1, invalidateOnRefresh: true } });
// HeroVideo:122  scrub: 1
```

### H2. Window and frame geometry use `innerHeight`, not the clipped box
- HeroVideo:111 `size = () => [hx.clientWidth, innerHeight]`; `windowClip` (34-42) centres the frame at `h*0.56` and computes the bottom inset as `h - B`. The element being clipped is `.hx-film` (`inset:0` inside `.hx-stage`, height `max(560px,100svh)`).
- On iOS and Android, `innerHeight` equals the large viewport once the URL bar collapses (about 80-100 px taller than `svh`). ScrollTrigger does not refresh then, because `ignoreMobileResize` is on, and `size()` is read live on every frame. Two things follow. The bottom inset is too large by `lvh - svh`, so the "9:16" frame comes out roughly 20% short. The frame is also off-centre, and it jumps in the middle of a dive when the bar collapses. The same happens below 560 px of height (landscape phones, short laptop windows), where the stage is taller than the viewport.
- ServiceStory:59-65 `shut()`/`point()` use `innerHeight` for the same `.sx-stage` box, with the same squash.
- Fix: measure the box that is actually clipped, and cache the result on refresh (this also fixes M2):
```ts
// HeroVideo
let W = 0, H = 0;
const measure = () => { W = layers[0].clientWidth; H = layers[0].clientHeight; };
measure(); ScrollTrigger.addEventListener("refresh", measure);   // remove in the mm cleanup
const size = () => [W, H] as const;
// ServiceStory shut()/point(): const stage = q(".sx-stage")[0]; const w = stage.clientWidth, h = stage.clientHeight;
```
Because the box is `svh`-based, it does not change when the bar moves, so nothing jumps.

### H3. Line masks are frozen at split time (captions and coda)
- HeroVideo:104 (captions), HeroVideo:181 (coda) and ServiceStory:52 (all headings, names and descriptions) use `type:"lines,words", mask:"lines"` with **no `autoSplit`**. They run in `useEffect`, before `document.fonts.ready`. `next/font` Bodoni uses `display: swap`, and the metric-adjusted fallback reduces this risk but does not remove it.
- If the font swaps or the width changes (window resize, phone rotation, the desktop scrollbar appearing), the words reflow but the `.hx-ln` line wrappers keep their old contents. A wrapped word ends up inside a mask that is one line tall and gets clipped. `spread()` (47-56) also measures positions once, so the "tracking settles" offsets point the wrong way after a reflow. Function values such as `x:(i)=>c.x[i]` are re-run on `invalidateOnRefresh`, but the `c.x` arrays are never recomputed.
- Least-code fix: the timelines animate **words**, so mask by word. Word masks cannot be broken by reflow:
```ts
SplitText.create(text, { type: "words", mask: "words", wordsClass: "hx-w" })   // .hx-w { padding-block:.18em; margin-block:-.18em }
```
  Make `spread()` immune to transforms and to stale data by reading layout boxes instead of rects: replace `getBoundingClientRect()` with `{left: e.offsetLeft, width: e.offsetWidth, top: e.offsetTop}`. Then call it lazily inside the function value, so every refresh re-measures:
```ts
.from(c.words, { yPercent: 115, x: (i, _t, all) => spread(all, 0.1)[i], ... })  // memoise per refresh if many words
```
  Also wrap the build in `document.fonts.ready.then(() => { ... })` (guarded against unmount), or call `ScrollTrigger.refresh()` after it. If you keep line masks, the only robust option is `autoSplit:true` with the scrubbed timeline rebuilt in `onSplit`, which is more code.

### M1. The title reveal is not synced to the doors
- HeroVideo:98 `delay: 2.85` starts counting when the effect runs, which is after hydration. The doors are CSS animations (CSS 757-758: they start at 1.5 s and finish at 3.05 s), timed from the document timeline at first paint. On a slow phone where hydration takes 1.5 s, the words arrive about 1.5 s after the doors have parted, so the viewer sees an empty film.
- Fix: count the delay on the same clock as the doors:
```ts
delay: Math.max(0.15, 2.85 - (document.timeline.currentTime as number) / 1000),
```

### M2. Per-frame cost in the dive window
- HeroVideo:151-154: `onUpdate` calls `gsap.set(layers[k], { clipPath })` on every frame. That allocates a tween, parses a string and renders it. `size()` reads `hx.clientWidth` in the same tick, after `--lift` custom-property writes to the title and captions (108). A change to a custom property dirties style, so the read forces a synchronous style recalc on each frame of a dive.
- Fix: cache the size (see H2) and write the style directly. Clip-path changes cause paint only, which is unavoidable here, but you avoid the extra tween object and the forced recalc:
```ts
onUpdate: () => { const p = windows[k].p; layers[k].style.clipPath = p >= 0.999 ? "none" : windowClip(p, W, H); }
```
  Because a raw style write is not recorded by the context, add `layers.forEach(l => l.style.removeProperty("clip-path"))` to the mm cleanup (199).

### M3. Double easing on the window
- HeroVideo:151 `ease:"sine.inOut"` drives `p`, and `windowClip` then smoothsteps phase 2 (line 38). The two compound into a curve close to an inOut-cubed shape: a long dead start, a fast snap in the middle, and a long tail. Phase 1, the grow-from-a-point (`k = p/0.22`), is linear and lands abruptly into phase 2.
- Fix: let `windowClip` own the shape. Use `ease:"none"` on the tween and give phase 1 an out-curve:
```ts
const k = 1 - Math.pow(1 - Math.min(1, p / 0.22), 3); // frame blooms from the point, then rests in its 9:16 shape
```

### M4. Video preload and decode load
- HeroVideo:219: films 0 **and 1** get `preload="auto"` at load. Film 1 is the 4K clip, and it competes with the LCP poster and the fonts. HeroVideo:123 then sets `preload="auto"` on **every** film once progress is above 1%.
- Decode is handled well: only the active film plays, the outgoing film holds its frame (128-131), and the IntersectionObserver pauses everything off-screen. The real cost is the bytes downloaded and a 4K decode on mid-range phones.
- Fix: in SSR, give only film 0 `auto`. In the timeline `onUpdate`, promote just the *next* film shortly before its dive, and drop the blanket `scrollTrigger.onUpdate`:
```ts
const pre = vids[Math.min(n, active[0] + 1)]; if (pre && pre.preload !== "auto") pre.preload = "auto";
```
  Serve a 1440p rendition of the 4K chapter to small screens (`<source media="(max-width:900px)">`, supported again in current Chrome, Firefox and Safari). `maxScale()` already reads `videoWidth`, so the zoom cap adapts on its own.

### M6. The dive changes `transformOrigin` on a film that is already scaled
- HeroVideo:147-148: the `to` vars set `transformOrigin: "50% 56%"`, but the film's resting origin is the CSS `--fo` (`40% 36%` / `40% 34%` for film 1, which rests at `--fz` 1.2/1.25). GSAP tweens the origin while the scale is above 1, so the frame drifts by about `(s-1)·Δorigin`, roughly 2% of width and 4% of height, during the first part of the push-in.
- Fix: keep the origin fixed for the whole life of a film. Either set the FOCUS origin in both the `from` and the earlier settle tween (156), or aim each dive at the film's own `--fo`. In both cases, include `transformOrigin` in both ends of the `fromTo`.

### L1. Refresh on metadata
- HeroVideo:115-116: every `loadedmetadata` triggers a full `ScrollTrigger.refresh()`, which reverts, re-measures and invalidates all triggers. The scale values are already function-based and are only read at first render or on invalidate. Debounce it so that several clips cause one refresh: `const refresh = () => gsap.delayedCall(0.2, ScrollTrigger.refresh)` (keep a handle so you can kill it in cleanup), or skip it when `tl.progress() === 0`.

### L7 / L8
- L7, line 206: `[films]` is an array prop from an RSC parent. Its identity is stable today, but depend on a primitive instead (`films.map(f => f.src).join()`). This follows react-best-practices `rerender-dependencies`.
- L8, line 107: `lift` closes over `tl`, which is declared at line 119. That is safe only because it is first called at line 136. Move the `lift` definition below `tl`.

### Checked and correct
- clip-path is never tweened between mismatched strings in this file; the inset string is built by hand.
- Every second tween on the same property uses `fromTo` with `immediateRender:false` (147, 156). Timeline `.from()` calls on hidden captions and coda rely on the default `immediateRender:true` on purpose, which is fine because those elements are hidden by `autoAlpha` and CSS.
- ScrollTrigger is attached to the top-level timeline only. `invalidateOnRefresh` is present, and the timeline is padded with `tl.set({}, {}, total)`.
- `--hx-run` is set before the trigger is created, so `end:"bottom bottom"` measures the correct height.
- The CSS `scale: var(--fz)` is folded into the transform by 3.15 CSSPlugin, and `restOf()` reads `--fz`, so no jump occurs when GSAP takes over.

---

## ServiceStory.tsx

### H1, H2, H3 apply here as well (lines 74-78, 59-65, 52).

### H4. Service links lose their accessible name
- Line 54 `names.map(split)`: `.sx-name` is an `h3` that contains `<Link>` (line 128). SplitText's default `aria:"auto"` puts `aria-label` on the `h3` and `aria-hidden` on every word span, and those spans are now inside the `<a>`. Screen readers therefore announce a focusable link with no name. The `.sx-index` links at the foot still work, but these are the primary links.
- Fix: split the anchor when there is one, so the label lands on the link itself:
```ts
const nameWords = names.map((h) => split(h.querySelector("a") ?? h));
```
  The same pattern applies in ScrollFX:20 if a CMS heading ever contains a link.

### Checked and correct
- clip-path pairing: `point`, `shut` and `open` are all written as 4 px values plus `round` (lines 61-65), and every clip tween is a `fromTo` with explicit ends and `immediateRender:false`. This is exactly the right fix for read-back insets that would otherwise pair wrongly. Because the ends are function values (`point`, `shut`), `invalidateOnRefresh` recomputes them. The one exception is line 67, where `shut()` is called once, but that value is only seen while `autoAlpha` is 0.
- Overlapping tweens on `shots[k-1] img` (82, then 97) are ordered correctly. A timeline renders its children in order, so a `.to()` started from a jump (for example a reload mid-page) records the settled value.
- Cleanup is correct: the refresh listener is removed, and the variables and classes are reset.
- `.sx-ix` items are flex children (blockified), so `y` on `marks` (84) does apply.
- `measure` (48) also uses `innerHeight`. It is only used for the header's CSS animation-range, so this is low impact, but switch it to `stage.clientHeight` for consistency with H2.

---

## ScrollFX.tsx

### M5. The hero title can be split twice
- Line 20: the `h1` branch excludes `.hx-title`, but the `h2` branch only excludes `.sx h2`. In Sections.tsx:76, the hero heading is rendered as `H`, which is an `h2` when the hero is not the first section. ScrollFX's effect runs after HeroVideo's (it is a later sibling in the layout), so it re-splits the already split title with `autoSplit`. The result is nested masks, and the timeline points at orphaned word nodes.
- Fix: `"main :is(h1, h2):not(.hv-title, .hx-title, .sx h2)"`.

### L2. The magnetic pull reads its own transform
- Line 45: `getBoundingClientRect()` inside `pointermove` includes the `x`/`y` that `quickTo` has just applied, so the measured centre chases the pointer. The pull comes out weaker than 0.22/0.32 and wobbles slightly.
- Fix: cache the rect on `pointerenter`, for example `let r: DOMRect; el.addEventListener("pointerenter", () => (r = el.getBoundingClientRect()))`, and read `r` in `move`. Remove that listener in cleanup as well.

### L3. Cursor scale tweens
- Line 78: a new `gsap.to(cursor, {scale})` is created on every tile change, with no `overwrite`, so tweens fight when the pointer moves quickly across gaps. `back.out(1.7)` gives a cartoon pop.
- Fix: `gsap.to(cursor, tile ? { scale: 1, duration: 0.4, ease: "back.out(1.2)", overwrite: true } : { scale: 0, duration: 0.2, ease: "power2.in", overwrite: true })`.
- These tweens are created in an event handler, outside the matchMedia context, so they are not reverted. That is harmless here because the cursor is persistent, but it is the case `contextSafe` exists for.

### L4. Hover is checked once
- Line 37: `matchMedia("(hover: hover)").matches` is read once, so a hybrid device that attaches a mouse never gets the effects. Use the conditions syntax so that GSAP reverts and re-runs on change:
```ts
mm.add({ motion: "(prefers-reduced-motion: no-preference)", hover: "(hover: hover)" }, (ctx) => {
  if (!ctx.conditions!.motion) return; /* splits */ if (!ctx.conditions!.hover) return () => ...;
});
```

### Checked and correct
- Heading reveals use `autoSplit:true` with the animation returned from `onSplit`, which is exactly the documented pattern, and `once:true`. They are re-created on route change through `[path]`, and the old ones are reverted.
- The `quickTo` mouse followers (42-43, 64-65) follow the gsap-performance rule.
- Listeners are removed, and both the context and the splits are reverted. The double revert of the splits (by `mm` and explicitly) is harmless.

---

## Cross-cutting

### L5. Refresh ordering and `refreshPriority`
React runs effects in tree order: HeroVideo (top of `<main>`), then ServiceStory, then ScrollFX (a later sibling of `<main>` in `(site)/layout.tsx`). Triggers are therefore created in page order. The hero sets `--hx-run`/`is-live` and the services set `--sx-run`/`is-live` before their triggers exist, so the later triggers measure the final heights. Nothing uses `pin`, so there are no spacer-order bugs, and `refreshPriority` is not needed. If content is ever streamed in after ScrollFX's effect (Suspense), those headings will be missed. Call `ScrollTrigger.refresh()` and re-run the splits when that content resolves.

### L6. `text-wrap: balance`
`.hx-title`, `.hx-cap-text` and `.hx-coda-text` use it (CSS 715, 716, 790). GSAP documents that it can interfere with SplitText's line detection. The H3 fix (word masks) removes the risk. If you keep line masks, drop `balance` on these elements once they are split.

### Performance notes (what animates)
| Property | Where | Layer cost |
|---|---|---|
| `scale` on `<video>` / `<img>` | dives, settles, coda push | compositor (good) |
| `opacity`/`autoAlpha` on film layers, shade, captions | throughout | compositor (good) |
| `clip-path: inset()` | hero window (JS string), services shots | paint per frame on a full-screen layer; acceptable for one element at a time |
| `--lift` → `mask-image` gradient | title and caption exits | style recalc + mask repaint over text-shadowed type; short (0.22-0.3 u) so acceptable |
| `color` on coda words | henna develop | paint only, small text |
| `scaleX` on `.sx-bar span` | progress line | compositor |
| Layout properties (`width`/`top`/`left`) | none | none |

- `will-change`: only `.sx-shot img` has it (CSS 201), which keeps 4 full-screen image layers promoted for the whole page lifetime. Prefer setting it from the timeline only while the services run. The videos are already composited, so they do not need it.
- Tween count: about 8 per dive plus about 2 per caption in the hero, and about 10 per service. That is fine. The per-frame `gsap.set` in M2 is the only hot-path allocation.

### useGSAP vs the current `useEffect` + `gsap.matchMedia`
`@gsap/react` is **not installed**. The current pattern is correct by the gsap-react and gsap-core skills: `gsap.matchMedia()` creates its own context, and `mm.revert()` in the effect cleanup kills every tween, ScrollTrigger and SplitText created in it. Do not nest `gsap.context()` inside it. `useGSAP` would add three things:
1. Layout-effect timing (before paint). This matters little here, because the CSS already hides captions and coda (`.hx-cap{visibility:hidden}`, `.hx-coda{visibility:hidden}`) and the hero title has its own fallback.
2. `contextSafe` for event-handler tweens. Only ScrollFX:78 creates one, and it is harmless.
3. A `scope` option. `mm.add(query, fn, hx)` already provides that without the package.

**Verdict:** not worth a new dependency for correctness. If the team prefers the idiom, `useGSAP(() => { const mm = gsap.matchMedia(); mm.add(...); }, { scope: ref, dependencies: [key] })` is a drop-in, and useGSAP reverts the matchMedia with its context. Either way, pass the scope to `mm.add` instead of using `gsap.utils.selector`, and hoist `gsap.registerPlugin(ScrollTrigger, SplitText)` to module scope (it currently runs on every effect).

---

## Feel recommendations (exact values)

| Moment | Now | Recommend | Why |
|---|---|---|---|
| Hero scrub | `scrub: 1.5` (HV:122) | `scrub: 1` | 1.5 makes captions trail the thumb, and on a trackpad the dive keeps going after you stop. Premium pinned-film sites sit at 0.6-1 |
| Services scrub | `1.2` (SS:75) | `1` (same as hero) | One film should have one inertia. A mismatch is felt at the hand-off (H1) |
| Outgoing camera push | `sine.in`, DIVE 1.15 | keep | Sine is correct for camera moves, and `.in` accelerates into the cut |
| Window open | `sine.inOut` + smoothstep | `ease:"none"`, phase-1 `1-(1-k)^3` (M3) | Removes the double ease. The frame blooms, rests, then widens |
| Incoming film settle | `sine.out` 1.3 → rest | `power2.out`, same values | Slightly more weight at the landing, which reads as the camera arriving |
| Film dim behind window | `opacity .55`, `sine.inOut` | `opacity .45`, `sine.in` | Dims late and deeper, so the window reads as the light source |
| Caption words in | `power3.out`, d .38, stagger .025, yPercent 115, spread .1 | keep d/ease; stagger `.03` | At 70 svh per unit, .025 is about 17 px of scroll per word, which reads as a block on fast scroll. .03 reads as a phrase |
| Caption out | `power2.in`, y -40, d .25 | keep | Correct use of `.in` for exits |
| Hero title intro | `power3.out` 1.1 s, stagger .08, delay 2.85 | `expo.out` 1.2 s, stagger .07, delay synced to doors (M1) | Matches ScrollFX heading reveals (`expo.out`), so the site has one reveal voice |
| Coda henna | `.22`/`.32`, stagger .075 | keep | Reads well |
| Dip to black | `sine.in` .6 | keep | |
| Services shot open | `sine.inOut` .7 + img `sine.out` 1.25 → 1 | keep | Mirrors the hero dive |
| Service caption | `power3.out` .4 / .35, stagger .03 / .02 | keep | |
| Index bar | linear | keep | A progress bar must be linear |
| ScrollFX headings | `expo.out` 1.15, stagger .09, yPercent 110, start `top 88%` | keep | Already premium |
| Magnetic buttons | `power3.out` .5, pull .22/.32 | `power3.out` .6, pull .25/.25, cached rect (L2) | An even pull feels more deliberate, and .6 adds weight |
| Cursor follow | `power3.out` .35 | `power3.out` .45 | Slightly floatier, fits the editorial tone |
| Cursor show/hide | `back.out(1.7)` .35 / `power2.in` .25 | `back.out(1.2)` .4 / `power2.in` .2, `overwrite:true` | Less bounce, cleaner exit |

---

## Skill receipts

All 11 requested skills were loaded through the Skill tool. None failed.

- **gsap**: loaded. Applied the pitfalls list (layout properties, cleanup in SPA, measuring before fonts load) to H3 and the performance table.
- **gsap-core**: loaded. Checked `immediateRender` behaviour for stacked `from()` and `fromTo()` (all correct), `autoAlpha` use, transform aliases, `matchMedia` conditions syntax (L4), and the "do not nest context inside matchMedia" rule (useGSAP verdict).
- **gsap-react**: loaded. Ran the useGSAP vs useEffect + context/matchMedia comparison, the scope and `contextSafe` check (ScrollFX:78), and the SSR/client-only check (all effects are client-only).
- **gsap-scrolltrigger**: loaded. Checked that ScrollTrigger sits on top-level timelines only, `invalidateOnRefresh`, refresh order and `refreshPriority` (L5), scrub semantics (H1), and refresh cost (L1).
- **gsap-timeline**: loaded. Checked position parameters, timeline `defaults: {ease:"none"}` for scrubbed timelines, and padding with `tl.set({}, {}, total)`.
- **gsap-plugins**: loaded. Checked SplitText `mask`, `autoSplit`, `onSplit` and `aria` (H3, H4, M5, L6), and the `text-wrap: balance` caveat.
- **gsap-utils**: loaded. Checked `gsap.utils.selector` scoping (suggested passing the scope to `mm.add` instead) and function-based values re-run on invalidate (H3).
- **gsap-performance**: loaded. Checked compositor vs paint properties (table), `will-change` only on animating elements, `quickTo` for pointer followers, and avoiding per-frame tween creation (M2).
- **gsap-frameworks**: loaded. Checked create-on-mount and revert-on-unmount, plus selector scoping (ScrollFX's global `document.querySelectorAll` is acceptable for a layout-level component).
- **gsap-web**: loaded. Checked `ease:"none"` for scrubbed timelines, the SplitText gotchas (split after fonts, revert), and the Lenis section (not applicable: native scroll).
- **react-best-practices**: loaded. Applied `rerender-dependencies` (L7), `rerender-use-ref-transient-values` (correct: `userPaused` and `syncRef` are refs), and `rendering-hoist-jsx` (the icons are hoisted). `client-passive-event-listeners` does not apply, because pointer listeners do not block scroll.

Not checked: nothing was run in a browser. The findings come from reading the code and the GSAP 3.15.1 source and docs, so the mobile geometry in H2 and the seam in H1 should be confirmed on a real iPhone or Android device.
