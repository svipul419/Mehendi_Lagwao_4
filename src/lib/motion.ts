// The site's one motion language for GSAP, matching the CSS tokens in globals.css (--ease-out, --ease-move):
// the camera moves with the scroll; words and blocks play on a clock, once, when their moment arrives.
export const EASE_REVEAL = "expo.out"; // = cubic-bezier(0.16, 1, 0.3, 1), CSS --ease-out
export const EASE_LEAVE = "power2.in";
export const WORDS_IN = { yPercent: 0, opacity: 1, duration: 1.1, stagger: 0.07, ease: EASE_REVEAL } as const;
export const WORDS_OUT = { yPercent: -40, opacity: 0, duration: 0.4, stagger: 0.02, ease: EASE_LEAVE } as const;
export const SCRUB = 1; // seconds the camera trails the scrollbar: one value for every pinned chapter
