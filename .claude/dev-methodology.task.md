Task: Deep motion & animation redesign against premium references + word-by-word review of all code
Started: 2026-11-23
Stack: Next.js 16 (App Router, Turbopack) · React 19 · TypeScript · GSAP 3.15 (ScrollTrigger, SplitText) · plain CSS (src/app/globals.css) · node:sqlite CMS
Tier: large · Operation: change-feature (motion/UI) + system-audit (whole codebase, read in full) · Triggers: UI & client, Performance
Runs: Part A, Steps 1-7, plan challenge, Step 6b State Walk by inspector, 6c manual, santa pair, Step 6d full read · Gate 1 waived by the user (2026-11-23, repeated)
Reviewers: D1 (TS/React) · D2 · D3 · D8 · D9
Companions: ponytail-review, click-path-audit, silent-failure-hunter, code-reviewer, typescript-reviewer, react-reviewer, a11y-architect, react-performance, verification-loop, santa-method, frontend-design
UI skill set: design-suite routed mode, every category the task touches: core set + Direction, Refinement, Interaction, Motion, GSAP, Accessibility, Performance, Review (loaded by the resident and by category agents; receipts per agent)
Ledger: .claude/dev-methodology-mistakes.md read; top categories: UI (6), correctness (3), process/requirements
Notes: not a git repository, so "changes from today and the past few days" cannot be diffed; the whole codebase is read instead. Previous task file archived to the session scratchpad (task-dark-pass-2.md).
User (verbatim): "still I didn't like a final look there os lot things which needs polishing and redesiging ... now also you will not use all the skills you just call which I said in this. I want you to deep dive the motion and animation. So that's there is multiple better websites and premium also which has been taken as reference." / "I want you to read every code word by word changes happened today few days backs every single thing."

## Receipt: design-suite (resident)
Loaded by the resident this task: ui-ux-pro-max, impeccable, ecc:motion-patterns, core-web-vitals, gsap-scrolltrigger, emil-design-eng (plus earlier in the session: frontend-design, taste-skill, ecc:motion-foundations, accessibility-scan, accessible-animation, ecc:make-interfaces-feel-better, gsap-scrolltrigger-storytelling, better-colors, beautiful-shadows, anthropic-skills:dev-methodology in full).
- ui-ux-pro-max --design-system ("luxury bridal henna artist editorial", motion 8, variance 6, density 3): returned Liquid Glass / Cormorant + Montserrat / light #FAFAF9 / gold accent; page transition = Flip shared element, expo.inOut 500-800ms. Style and palette REJECTED (brief wins: the films' dark world and Bodoni are approved); kept: motion tier guidance (pin at most 1-2 sections; scrub 0.5-1.5; SplitText headline-only; parallax on background layers only, yPercent 5-15).
- ui-ux-pro-max --domain gsap: reveal presets (subtle y 8-16 power1.out; standard stagger 0.08 power2.out; complex pinned scrub), parallax limits.
- impeccable context: PRODUCT.md loaded (positioning portrait & story mehendi; WCAG 2.2 AA; mobile-first); no DESIGN.md. Mode: Persuade (home, services) / Experience (portfolio).
- emil-design-eng: press scale 0.97, exit faster than enter, custom curves (0.23,1,0.32,1 out; 0.77,0,0.175,1 in-out), UI motion under 300ms, hover gated by (hover:hover) and (pointer:fine), stagger 30-80ms.
- core-web-vitals: measure before optimizing (trace runs in the motion-audit agent).

## Delegated category passes (each agent loads its own skills and writes a receipt)
- docs/review/motion-references.md (premium sites, live): animation-vocabulary, gsap-scrolltrigger-storytelling, page-transition-animation, scroll-world, video-shotcraft
- docs/review/motion-audit.md (live site): motion foundations/advanced, animate, animation-systems, 60fps, animation-performance, fixing-motion-performance, accessible-animation, improve-animations, find-animation-opportunities, page-transition-animation, transitions-dev/polish, masked-reveal, animation-on-scroll, micro-interaction
- docs/review/gsap-review.md (HeroVideo/ServiceStory/ScrollFX word by word): gsap, gsap-core/react/scrolltrigger/timeline/plugins/utils/performance/frameworks/web, react-best-practices
- docs/review/design-critique.md (every page): frontend-design, taste-skill, redesign-skill, critique, design-review, polish, refactoring-ui, better-typography, better-layout, rad-spacing, subtractive-design, interaction-design, make-interfaces-feel-better-jakubkrehel, feel, delight, ecc:frontend-design-direction, regards-art-direction
- docs/review/frontend-code-review.md (all public front-end code word by word): ponytail-review, react-best-practices, modern-css-html, semantic-html-first, ecc:frontend-a11y, better-accessibility
- docs/review/backend-code-review.md (all server/CMS code word by word): security-review, ecc:security-review, ponytail-review, ecc:error-handling, ecc:api-design

## Inspector
- docs/review/gsap-review.md (11 GSAP skills): 4 High (hand-off cut, mobile window size, caption clipping, link names), 6 Medium. Fixed: is-on from the services timeline, SCRUB 1 both, stage-measured sizes (refreshInit), word splits without line masks, split inside links, transformOrigin once, preload next film only, double ease removed.
- docs/review/motion-audit.md (17 motion skills, live trace): H1 scrubbed text -> timed (done), H2 doors every visit / 4.4s -> once per session, 2.5s (done), H3 jank -> cached sizes, no per-frame layout reads, will-change kept to the services shots (done; film re-encode still needs ffmpeg approval), H4 services caption order -> captions after the photo opens (done), H5 window shape -> square (critique and references agreed; jharokha arch not adopted), H6 one motion language -> src/lib/motion.ts + CSS --ease-move/--dur-reveal (done). M1 removed magnetic buttons, bouncy cursor, heading split, --lift mask, sideways drift; M2 scrim fades out; M3 page change fade without slide; M5 scroll trimmed (UNIT 70->58, ACT 1.8->1.6, services 55->46); M7 coda start colour/shade. Not done: lightbox grow-from-tile (M4), interior hero settle (M6), film loop cut, video re-encode.
- docs/review/motion-references.md (7 premium sites live): rules adopted: one signature curve (0.77,0,0.175,1), timed headline rise from masks with ~80ms word stagger, blocks 28px/0.75s, reveals once, no hover zoom (10% warm veil), native scroll, header hides on scroll down, page change fade 0.25s/0.6s. Not adopted: stacked sticky chapters (approved nested zoom kept), mobile bottom bar (needs WhatsApp number).
- docs/review/design-critique.md (17 design skills): done in code: solid ivory primary button, one accent (gold->copper), film title above section display size, sentence-case labels, single gap between sections, footer links in serif, 44px filters, panel caption contrast, warm overlay on the cold craft film, shared photo grade on the services chapter, square windows, one-line services index on phones. Content items reported to the user (draft copy live, photo set, spelling, named reviews, service list, WhatsApp, signature positioning).
- docs/review/frontend-code-review.md (6 skills): High fixed: poster fallback; door logo 289KB -> 113KB webp; screen readers keep the closing line (still band visually hidden, title card aria-hidden; captions via the video labels). Medium items not yet done: 404 outside the site layout, focus after drawer link, Prose bullets, gallery sizes, structured data hard-coding.
- docs/review/backend-code-review.md (4 skills; built-in security-review failed: needs a git repo): High fixed: N1 login input cap + map pruning + fresh count after a served lockout; N2 blank env values (?? -> ||). Medium open (backlog): enquiry rate limit trusts X-Forwarded-For; enquiry body read in full on chunked requests; discard/restore drafts without version check; failed scheduled publish not retried.
- Santa pair on the motion rework: A 1 High (gallery blank after filter: already fixed and verified) + 4 Medium; B 6 Medium. All fixed: mo.disconnect, intro-seen after the doors, header never hides while it holds focus and does not slide under reduced motion, services intro paragraph not split, caption links out of the tab order + focused index visible, refreshInit + closed windows re-measured, dead .rise target, stale comment, duplicate caption announcement. No open Critical/High.

## Receipt: santa-method
See the last Inspector bullet (two independent inspectors, round 1 fixed; round 2 not run).

## State walk
Values walked by the santa inspectors and the GSAP reviewer: caption shown flags vs scrubbing both ways; coda colour timeline vs hide; html.motion / fx / intro-seen (set by the inline script, ScrollFX, HeroVideo); is-in (ScrollFX, MutationObserver); header data-hide (Header, drawer state, focus); is-live / is-on (HeroVideo, ServiceStory, onUpdate + refresh); --hx-run / --sx-h / --sx-run; capLinks tabindex (set live, removed on cleanup). Structural check: manual (grep): HeroVideo <- Sections; playWords <- ServiceStory; motion.ts <- HeroVideo, ServiceStory; ScrollFX/Header <- (site)/layout.

## Verification
- tsc --noEmit clean; eslint src/components/site 0 problems; npm test pass 15 fail 0.
- Browser 1440x900: first visit doors + title words fully shown by 3.5s, html "motion fx"; film caption at 1.6 units fully drawn (opacity 1, no transform) with header hidden while scrolling down; services: name hidden while its photo opens, then name + description fully shown; "Every curve" heading words settled (translate 0) with is-in; quote is-in, opacity 1, ivory after the develop; portfolio filter -> new tiles is-in and opacity 1; repeat visit intro-seen; caption links tabindex -1; header returns on scroll up; no console errors or warnings.
- Browser 390x844 touch: services window smaller and higher; no horizontal overflow (scrollWidth 390).
- Not run: real phone, CPU-throttled trace after the changes, reduced-motion screenshots (logic reviewed: html.motion is never set).

## Receipt: verification-loop
tsc, eslint, npm test and the browser checks above.

## Gate 2 (no git: diff summary)
New: src/lib/motion.ts, public/brand/logo-door.webp, docs/review/*.md (6 reports). Changed: src/components/site/{HeroVideo,ServiceStory,ScrollFX,Header,Sections}.tsx, src/app/globals.css, src/app/layout.tsx, src/app/(site)/layout.tsx, src/lib/{auth,db,notify,seed}.ts, src/app/{layout,robots,sitemap}.ts(x). Backups: scratchpad/globals.before-motion.css.

Done: 2026-11-23

## Follow-up (same day): duo-studio.co scroll language
User: "When I am scrolling nav bar hides and selected work is not re designed ... No designing in kind words and footer has not been touched ... https://duo-studio.co/ take this website as a reference this kind of scrolling effects I needed".
Studied duo-studio.co live (resident, Chrome DevTools): Lenis smooth scroll; html background colour changes per section (transition: all), dark brown ground turning brand red at the footer; work photos float past a sticky central emblem at different speeds; huge sticky "SERVICES" with cards passing; footer = giant wordmark + emblem + closing line + email marquee band + slim link row; nav always visible.
Built: nav hide removed; Lenis (lenis@1.3.27, driven by gsap.ticker, stopInertiaOnNavigate, stopped while the drawer is open, data-lenis-prevent on drawer and lightbox); html[data-ground] colour morph (night -> maroon at Kind words -> henna at the footer; header and band edges follow the ground; henna overrides for muted/gold/marks); Selected work = sticky giant Bodoni title with six photos floating past at three depths, caption tags on the photos; Kind words = sticky giant title with the bride photo, reviews passing beside it with hairlines; footer = giant night wordmark on henna, night monogram, closing line, phone/email band that moves with the scroll, link rows.
Skills: design-suite core (loaded this session), frontend-design, marquee-loop (loaded); ui-ux-pro-max design-system output reviewed earlier.
Inspectors (fresh, independent): A 1 High (drawer/lightbox not scrollable under stopped Lenis) + 6 Medium; B 3 Medium (same drawer issue, Next 16 data-scroll-behavior, henna contrast). All fixed: data-lenis-prevent, data-scroll-behavior="smooth" on html, stopInertiaOnNavigate, ResizeObserver -> ScrollTrigger.refresh for ground lines, scrollRestoration back to auto after load, henna --muted #ecdccb / --gold ivory, scroll-linked footer band (no auto motion), stale comments. No open Critical/High.
Verification: tsc clean; eslint 0; npm test 15/15; browser 1440: Selected work title pinned with photos passing and tags; Kind words ground rgb(43,15,10); footer ground henna, header henna with night mark and ivory byline, band edges dissolve into henna; drawer has data-lenis-prevent; footer band translate 0% -> -8% with scroll; no console errors. 390: staggered work photos, no horizontal overflow.

Done: 2026-11-23
