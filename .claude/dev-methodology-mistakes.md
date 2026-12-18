# Mistake ledger (date · category · what was wrong · where · how found · fix)
2026-11-23 · requirements · faded the page back to white after the services chapter, against the recorded lesson "everything after the films stays in the hero's world" · globals.css `.sx.is-live + *` dawn · user: "after four ways nothing has been changed" · whole site moves to the films' palette
2026-11-23 · process · State walk written by the resident instead of a fresh inspector; most companion receipts (ponytail-review, click-path-audit, silent-failure-hunter, santa-method, verification-loop) missing · .claude/dev-methodology.task.md · re-reading the full skill · inspectors run this task
2026-11-23 · UI · hover fill hid the button label on the hero and maroon band (variant colour outranked the hover rule) · globals.css .btn/.btn-line · react-reviewer · colour through --fg
2026-11-23 · UI · henna start colour #e3cdb4 on white ~1.4:1 while readable · globals.css stain · a11y-architect · readable stops
2026-11-23 · correctness · gallery "View" cursor bound once per page; filter remount dropped it · ScrollFX.tsx · react-reviewer · delegated pointerover
2026-11-23 · UI · motion changes too subtle to register as a redesign (word rise and window open on white sections) · home after Four ways · user feedback · composition and ground changed, not only motion
2026-11-23 · UI · token swap (--ink became ivory) made hero button label = fill colour on hover/focus, and the film toggle's hover · globals.css .hv .btn-line, .hx .video-toggle:hover · state-walk inspector · --on-fill/color: var(--night)
2026-11-23 · UI · maroon used as hover text and selection colour became unreadable on the dark ground · globals.css .faq summary:hover, ::selection · code-reviewer + a11y-architect · copper
2026-11-23 · correctness · (pre-existing) services with photos on only some items went to the pinned chapter, which hides unmatched services and pairs photos with the wrong names · Sections.tsx ServiceGrid · state-walk inspector · require a photo for every item
2026-11-23 · correctness · menu stayed open (main inert) across back/forward; focus dropped to body on Escape · Header.tsx · state-walk inspector · open state keyed to the path; focus returns to the menu button
2026-11-23 · UI · text reveals tied to scroll position froze half-drawn whenever scrolling stopped (the "cheap" feel) · globals.css wr-rise/.reveal/.ink, HeroVideo/ServiceStory scrubbed word tweens · motion-audit + reference study · words on a clock, camera on the scroll
2026-11-23 · correctness · reveal-on-enter missed elements rendered later (gallery filter remount stayed at opacity 0) · ScrollFX.tsx · resident + santa A · MutationObserver on main
2026-11-23 · correctness · env reads used ?? so blank .env values (from .env.example) became empty paths: temporary DB, failed seed · db.ts, notify.ts, seed.ts, layout/robots/sitemap · backend review · ||
2026-11-23 · security · login stored unbounded emails in audit rows and an unpruned lockout map; a served lockout re-locked on one miss · auth.ts · backend review · 254-char cap, pruning, fresh count
2026-11-23 · process · resident's own edit broke syntax (a comment swallowed code on the same line) · Sections.tsx · tsc · comments on their own line
2026-11-23 · requirements · added hide-on-scroll header the user did not ask for and disliked · Header.tsx · user · removed; nav always visible
2026-11-23 · correctness · removing a block by string search cut at the wrong "return (" and left stray code · Header.tsx · tsc · remove by exact block, re-read after
2026-11-23 · UI · stopped Lenis swallowed wheel/touch on the open drawer and lightbox · ScrollFX/Header/Portfolio · inspectors A+B · data-lenis-prevent
