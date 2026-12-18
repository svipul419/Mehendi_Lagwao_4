# Motion references: how premium luxury sites move

Measured 2026-11-23 in Chrome DevTools at 1440x900 desktop, plus 390x844 mobile (DPR 2) on Sabyasachi and Loewe.

**Method.** An init script logged every `transitionstart` and `animationstart` with its computed duration, easing and delay, and wrapped `Element.animate`. That gives timestamps from navigation start. For GSAP that ships inside a bundle (Cuberto), inline transforms were sampled every 80 ms. Library detection used window globals plus html classes. Keyframes and `:hover` rules were read from `document.styleSheets`. Header behaviour was read from the header's `getBoundingClientRect` during stepped scrolls, then a gradual scroll back up.

**Skills applied:** animation-vocabulary, gsap-scrolltrigger-storytelling, page-transition-animation, scroll-world, video-shotcraft. All five loaded.

**Sites that failed or were partial**
- **hermes.com**: a bot wall ("Access is temporarily restricted") appeared after first paint. Only the first-load log was captured.
- **aesop.com**: desktop was captured. The mobile reload hit a Cloudflare "Just a moment" challenge, so Loewe was used as the second mobile site.
- **locomotive.ca**: blocked by a Cloudflare challenge. **cuberto.com** was used as the studio site instead (Awwwards-decorated; Lenis + GSAP + Astro view transitions).
- **cartier.com**: the cookie modal locks scrolling (`body.tc-modal-open`, height 900px). To measure scroll, the overlay was hidden and the lock removed in the test tab only. No consent was given.

---

## 1. Per-site table

| Site | Load sequence | Text reveal | Image / video reveal | Scroll feel | Header | Menu | Hover / cursor | Page transition | Notable restraint |
|---|---|---|---|---|---|---|---|---|---|
| **Sabyasachi** (Shopify, no GSAP or Lenis) | Full-bleed muted looping runway film (1425x900) plays straight away. At ~1.08 s the hero wrapper fades in: `opacity/transform/visibility 0.5s ease-out`. Then the h1 reveals with a 0.5 s delay. | **Line mask rise:** `@keyframes reveal { translateY(100%) + opacity 0 → 0 }`, **1.3 s, cubic-bezier(0.77,0,0.175,1)** (easeInOutQuart), **delay 0.5 s**. The subtitle uses the same animation. Section titles repeat it on scroll. A screenshot caught "HERITAGE" half-masked. | Images: `opacity 0.3s ease` once loaded. No scale, no parallax. | Native, `scroll-behavior:smooth` for anchors only. | Transparent over the film, 140 px tall. Scrolling down hides it (`scrolled-up`, `top 0.3s cubic-bezier(0.39,0.575,0.565,1)`). Scrolling up brings it back as `position:fixed`, and the inner bar turns white over **0.7s ease** (bg + color). | Desktop megamenu. The link underline appears instantly with no transition. | Product cards swap to a second image (`opacity 0.3s`). Default cursor. | **None**: a full MPA reload, then the same 1.3 s title reveal on the new page. | One easing for every title, and no image motion at all. **Mobile:** a separate portrait-cropped film (1162x872 source shown at 390x590, so the hero is only ~70% of the viewport and the next section peeks in). Visible mute and pause buttons. |
| **Van Cleef & Arpels** (GSAP 3.15 loaded, Barba loaded, jQuery, Swiper) | Full-bleed muted looping film, 1440x720 (2:1, **not** 100vh). **body `opacity 0.5s ease`** fade-in (~3.3 s, after the consent script). Lazy images play `imgload` (opacity → 1) at **0.5s ease** each. An SVG butterfly in the logo flutters once: `animateButterfly` **3 s ease-in-out** (scaleX 0.5 to 1 keyframes). | Hero copy has no split-text. Carousel info slides cross-fade in at 1 s ease and out at 0.5 s `cubic-bezier(0.42,0,0.58,1)`. | Lazy-load fade at 0.5 s. Slide images: `0.3s cubic-bezier(0.42,0,0.58,1)`. | Native (no Lenis). | Fixed, 120 px, transparent with white logo. **Hides on scroll down** (`top` 0.3 s). On a gradual scroll up it returns with `theme-color-black`/`background-white`. | Hamburger on the left, search label next to it. | `picture::before` veil goes to **opacity 0.1** on card hover (a subtle darken, no zoom). Carousel arrows: `opacity 300ms cubic-bezier(0.19,1,0.22,1)`. | Clicking an internal link did a **full reload** even though Barba is loaded. The new page fades its body in at 0.5 s. | The animated butterfly is the only ornament and it plays **once**. No scroll-linked motion anywhere. |
| **Cartier** (jQuery, video.js) | **Orchestrated cascade:** page wrapper `opacity 0.6s` at 2.21 s. Then the hero article `opacity + translate` at **+200 ms**, title at **+940 ms**, description at **+530 ms**, actions at **+100 ms**. Every step is **0.75 s, cubic-bezier(0.4,0.9,0.3,1)**. | Block-level fade + **translateY 2rem (32 px)**. Variants exist from top, left and right (2rem each), plus `scale-large` from **scale(3)**. No line or char split. | Image `opacity 0.2s ease-out`. Video asset `opacity 0.5s ease-out`. | Native. | **Not sticky**: the 194 px header scrolls away with the page and does not come back on scroll up. | n/a (blocked by consent) | Text links: underline drawn with **`background-size 0 → 100% 1px` over 0.5 s ease-out**. Slider arrows nudge **translateX ±10%**. | MPA. The new page fades its wrapper in at 0.6 s. | Scroll reveals stagger inside a tile (article → title +115 ms → description +100 ms → actions +170 ms). They play once, and translate is only 32 px. |
| **Bottega Veneta** (jQuery, video.js, no GSAP) | Hero is a full-viewport muted looping film (1440x900, autoplay through JS). A small festive-banner ticker (0.2 s ease-in) is the only load motion. | **None.** | **Stacked sticky sections:** six `position:sticky; top:0; height:100vh` panels. Each new panel slides up and covers the last one as a card stack. Pure CSS, no JS tweens. Two-up split panels are allowed. | Native. The stack gives a sense of weight. | Fixed, transparent, white serif logo + 4 small caps labels, **no bg change on scroll**. | **Clip-path wipe:** panel `clip-path: inset(0 100% 0 0) → inset(0)` **0.3 s ease-in-out**. Level-1 items `translateX(-0.75rem)→0` + fade, **0.3 s, stagger 20 ms**. Overlay `height 0.4s ease`. | n/a | MPA. | No text animation, no parallax, no cursor. The **photography and the section stack are the whole show**. |
| **Hermès** (Angular) *(partial: blocked)* | Two full-bleed muted looping films, 1425x900 each. Editorial CTA `opacity 0.2s`. Right-side drawer `right-in` **0.4 s cubic-bezier(0.2,0,0,1)**. | n/a | n/a | Native. | Static, 110 px. | Drawer slides in from the right. | n/a | n/a | n/a |
| **Aesop** | Hero is a video carousel: 10 s clips, **no loop**, auto-advance, pause and mute buttons in the corner, 1425x712 (2:1). Skeleton placeholders (`hPhAnimation`). | **None.** | Images `opacity 0.5s ease-out` on load only. | Native, `scroll-behavior:smooth`. | Relative at first. On scroll up it becomes `m-sticked`: bg/color **0.5 s ease-out**, inner `transform 0.15s ease-out`. | n/a | Underlines toggle with **no transition**. No image hover. | MPA. | **Zero scroll-triggered reveals across a 7,600 px page.** Calm comes from the type and the cream background. |
| **Loewe** (Emotion CSS, Flowplayer) | Skeleton pulse, then fade (0 s). Content is static on arrival. Hero film 1385x779 inside a 24 px page margin (not full-bleed). | **None.** | Carousel **progress bars** fill `width 0.3s cubic-bezier(0,0,0.58,1)`. Slide transforms `0.3s cubic-bezier(0.8,0,0.8,1)`. | Native. | Sticky 72 px. A **giant wordmark (474x110)** sits below the nav over the hero and scrolls away with the header (`top 0.5s ease-in-out`). The header returns on scroll up. | **Mobile:** nav moves to a **bottom tab bar** (menu, search, wishlist, bag). | n/a | MPA. | Mobile serves **3:4 crops** (`*_3x4.jpg`, 390x520) and a 3:4 hero video, not a squeezed 16:9. |
| **Cuberto** (Astro, **Lenis**, GSAP bundled) | Default cursor hidden until it hovers media. The h1 starts ~0.95 s after navigation. | **Word mask rise:** each word sits in `overflow:clip; margin:-0.2em` with an inner `padding:0.2em` (protects descenders), `translateY(100%)→0` (135 px at this size), **≈1.7 s, expo.out**, **≈0.1 s stagger**, no opacity change. The same treatment runs on every section heading at scroll entry. | **Rounded clip panel + inner parallax:** video card `clip-path: inset(0% round 2rem)`. The inner media is `scale(1.05)` and travels **translateY −10% → +10%** across its scroll range. Project cards: **opacity 0→1 + translateY 70 px→0**. | **Lenis, lerp ≈ 0.1:** a 400 px wheel moves 47% in 90 ms, 92% in 410 ms and settles in ~1.0 s. | Static nav plus a pill "Contacts" button. | Services dropdown `transform 0.3s ease-out`. | **Media cursor:** a custom cursor shows a video preview on project hover (`mix-blend-mode` switch 0.25 s). Testimonials `transform 1s cubic-bezier(0.25,1,0.5,1)`. | **Astro view transitions + overlay:** a full-screen Loader fades **0→1 in ~500 ms**, holds during fetch (~550 ms), swaps the URL with a `::view-transition` root crossfade (250 ms), then fades out over ~350 ms. **~1.5 s total.** Honors `prefers-reduced-motion`. | Even this motion-heavy studio keeps body copy, nav and footer still. |

### What they deliberately do NOT animate (cross-site)
- **Body copy, prices, nav labels, footers.** Every site leaves them alone. Motion is only for titles, hero blocks and media.
- **Hover zoom on images.** No luxury maison scales images on hover. The most they do is a 10% darkening veil (VCA) or a crossfade to a second image (Sabyasachi).
- **Parallax on photography.** Only the studio site (Cuberto) does it, and only inside a clipped frame at scale 1.05.
- **Custom cursors.** No luxury maison uses one.
- **Smooth-scroll hijacking.** No luxury maison uses Lenis or Locomotive. Native scroll everywhere except the studio.
- **SPA page transitions.** All seven brands do full reloads with at most a 0.5–0.6 s fade-in.
- **Looping ornament.** VCA's butterfly plays once.

---

## 2. The premium motion language (synthesis)

1. **The film is the hero, and nothing competes with it.** Use a muted, `playsinline`, looping or carousel film at full bleed. On desktop it is 100vh (Sabyasachi, Bottega, Hermès) or 2:1 (VCA, Aesop). Copy reveals only **0.5–1.0 s after** the film paints.
2. **One signature entrance curve per site, reused everywhere.** Sabyasachi uses `cubic-bezier(0.77,0,0.175,1)` for every title. Cartier uses `cubic-bezier(0.4,0.9,0.3,1)` for every block. Pick one expressive curve and one utility curve (`ease-out` for 0.2–0.5 s fades) and stop there.
3. **Headlines rise from a mask; they don't fade up.** Use `overflow:clip` per line or word, `translateY(100%) → 0`, **1.2–1.7 s**. Add `padding:0.2em` / `margin:-0.2em` on the mask so descenders survive. Skip opacity or keep it minor; the mask does the work.
4. **Word or line stagger ≈ 80–120 ms.** Never per character on serif display type.
5. **Block reveals are short-travel.** Use **24–32 px** (Cartier 2rem). Cards may go to 70 px (Cuberto). Duration is **0.6–0.75 s**. Inside a block, stagger **100–170 ms**: title, then description, then CTA.
6. **The load cascade is under 2 s from first paint to CTA.** Cartier: wrapper 0.6 s, hero +0.2 s, title +0.9 s, body +0.5 s, CTA +0.1 s.
7. **Images fade, never pop.** Lazy images use `opacity 0 → 1` over **0.3–0.5 s ease-out**. A media reveal may use clip-path with a rounded inset, but image hover stays at most a **10% veil** or a crossfade, with no zoom.
8. **Parallax only inside a frame.** Media at `scale(1.05)` translates **±10%** inside a clipped container. The frame itself never drifts.
9. **Scroll stays native, or Lenis at `lerp 0.1` at most.** Luxury brands use native scroll. Smooth scroll is a studio flourish; if used, the settle should take **≤ 1.0 s**.
10. **The header gets out of the way.** It starts transparent over the film. It hides on scroll down (`top`/`transform` **0.3 s**) and returns on scroll up with a solid fill (**0.5–0.7 s ease**).
11. **Menus wipe, items follow.** The panel opens with `clip-path inset(0 100% 0 0) → inset(0)` in **0.3 s**. Items go `translateX(-12px)` → 0 with a **20 ms** stagger.
12. **Page transitions are fades of 0.25–0.6 s.** A curtain is allowed if total time stays **≤ 1.5 s** and reduced motion falls back to a 250 ms crossfade.
13. **Every reveal plays once.** Nothing re-animates on scroll up, and no ornament loops.
14. **Film has controls and a mobile cut.** Ship visible pause and mute. Serve a separate portrait or 3:4 film and 3:4 image crops on phones. Let the hero be about **70% of the viewport height** on mobile so the next section peeks in.
15. **Restraint is the bulk of the budget.** Copy, nav, prices, forms and footer don't move.

---

## 3. Five signature moves to adapt for a dark, lamplit, Bodoni bridal-henna site

Use the studio's own film, photos and copy; do not reuse any brand's assets.

1. **The lamplit title rise** (from Sabyasachi and Cuberto). After the full-screen film has played for ~0.8 s, the Bodoni headline rises **word by word** from clipped masks: `translateY(100%)→0`, **1.4 s, cubic-bezier(0.77,0,0.175,1)**, **100 ms** stagger, with a padded mask so Bodoni's hairlines and descenders aren't cut off. The kicker and CTA follow as 24 px fades at **+300 ms / +150 ms**. It plays once, and the film is never covered.

2. **The stacked bridal chapters** (from Bottega Veneta). Each portfolio chapter is a `position:sticky; top:0; 100svh` panel showing one hand or one bride in warm light. The next chapter slides up over the previous one like a turning album page, in pure CSS with no scroll-jacking. On mobile, the panels become ordinary stacked sections.

3. **Henna-in-a-frame parallax** (from Cuberto, kept quiet). Gallery images sit in a rounded clipped frame. The photo inside is `scale(1.05)` and drifts **±8%** with scroll, so the mehndi detail feels lit and dimensional without the layout moving. Hover adds a **10% warm veil**, never a zoom.

4. **The ember underline** (from Cartier). Text links draw a 1 px saffron or brass underline with `background-size: 0 1px → 100% 1px` over **0.5 s ease-out**, and retract on mouse-out. It is the site's only hover flourish, used on nav, "Book a trial" and inline links.

5. **The candle-dim page change** (from VCA and Cartier, plus Cuberto's curtain idea held to the short end). On navigation the page dims to the site's near-black (`opacity 1→0`, 250 ms ease-in). The new page fades up at **0.6 s, cubic-bezier(0.4,0.9,0.3,1)** and then runs its own title rise. Use the View Transitions API root crossfade with a guarded fallback. Under `prefers-reduced-motion`, keep only a 200 ms crossfade and show the poster frame instead of the film.

**Header for this site:** transparent with a Bodoni wordmark over the film. It hides on scroll down in 0.3 s and returns on scroll up with a deep-umber fill at 92% opacity over 0.6 s ease. On mobile, put Book, WhatsApp and Menu in a bottom tab bar (Loewe pattern) so they sit in thumb reach.
