"use client";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { EASE_LEAVE, EASE_REVEAL, SCRUB, WORDS_IN, WORDS_OUT } from "@/lib/motion";

const PauseIcon = () => <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M4 2h3v12H4zM9 2h3v12H9z" /></svg>;
const PlayIcon = () => <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M4 2.5v11l9.5-5.5z" /></svg>;

export type Film = { src: string; poster?: string; label: string };

// Scroll choreography in timeline units (1 unit = UNIT svh of scroll). After the opening film, each chapter film
// arrives by a nested zoom: the camera pushes into the current film while a window in the shape of the next film
// opens at that point and widens to the full screen as the new film settles inside it. The camera follows the scroll;
// the words do not: each caption plays on its own clock when its film has arrived, and leaves when the next dive starts.
const UNIT = 58;
const T0 = 0.25; // first dive starts after the opening words lift away
const ACT = 1.6; // spacing between dives: leaves each caption a full rest between its entrance and its exit
const DIVE = 1.15; // length of one dive: longer = gentler per scroll tick
const CODA = 2.4; // the closing shot: the title card over the last film, then the dip to black
const FOCUS = { x: 0.5, y: 0.56 }; // where each dive aims (fraction of the screen)
const MAX_MAG = 1.15; // never show a film more than 15% past its own pixels: the blur the client saw came from zooming 1080 clips

/** A film's resting lean-in from the CSS framing (--fz). GSAP replaces the CSS scale once it animates a film, so
 *  every tween starts and ends at this value rather than at 1. */
const restOf = (v: HTMLVideoElement | null) => (v && parseFloat(getComputedStyle(v).getPropertyValue("--fz"))) || 1;
/** The largest scale a film may reach before passing MAX_MAG of its native pixels (never below its resting scale). */
function maxScale(v: HTMLVideoElement | null, w: number, h: number) {
  const vw = v?.videoWidth || 1080, vh = v?.videoHeight || 1920; // unknown yet: assume a 1080 phone clip (cautious)
  const cover = Math.max(w / vw, h / vh) * (window.devicePixelRatio || 1); // device pixels per film pixel at scale 1
  return Math.max(restOf(v), MAX_MAG / cover);
}

/** The dive window at progress p: 0–0.22 a portrait frame grows from a point (easing out); then it widens to fill. */
function windowClip(p: number, w: number, h: number) {
  const cx = w * FOCUS.x, cy = h * FOCUS.y;
  const fh = Math.min(h * 0.44, w * 0.6), fw = fh * 0.5625; // the next film's own 9:16 shape
  const g = Math.min(1, p / 0.22), k = 1 - (1 - g) ** 3, q = Math.max(0, (p - 0.22) / 0.78);
  const e = q * q * (3 - 2 * q); // smoothstep: the frame leaves its shape gently, then fills
  const L = cx - (fw / 2) * k, R = cx + (fw / 2) * k, T = cy - (fh / 2) * k, B = cy + (fh / 2) * k;
  const top = T * (1 - e), right = (w - R) * (1 - e), bottom = (h - B) * (1 - e), left = L * (1 - e);
  return `inset(${top.toFixed(1)}px ${right.toFixed(1)}px ${bottom.toFixed(1)}px ${left.toFixed(1)}px)`;
}

/** Plays a block of split words in or out on its own clock (never scrubbed), so it is never caught half-drawn. */
export function playWords(words: Element[], show: boolean, extra?: Element | null) {
  if (show) {
    gsap.fromTo(words, { yPercent: 60, opacity: 0 }, { ...WORDS_IN, overwrite: true });
    if (extra) gsap.fromTo(extra, { y: 24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.8, ease: EASE_REVEAL, delay: 0.35, overwrite: true });
  } else {
    gsap.to(words, { ...WORDS_OUT, overwrite: true });
    if (extra) gsap.to(extra, { y: -16, autoAlpha: 0, duration: 0.3, ease: EASE_LEAVE, overwrite: true });
  }
}

/** The hero films and their choreography: the headline's reveal (after the CSS doors open) and the scroll run.
 *  The pause control is reachable by keyboard (WCAG 2.2.2); only the film on screen decodes. Reduced motion: the
 *  opening film, still. */
export default function HeroVideo({ films }: { films: Film[] }) {
  const refs = useRef<(HTMLVideoElement | null)[]>([]);
  const userPaused = useRef(false);
  const syncRef = useRef(() => {});
  const [playing, setPlaying] = useState(false);
  const filmKey = films.map((f) => f.src).join("|");

  useEffect(() => {
    const vids = refs.current;
    const hx = vids[0]?.closest<HTMLElement>(".hx");
    if (!hx) return;
    gsap.registerPlugin(ScrollTrigger, SplitText);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) userPaused.current = true;

    let onScreen = true;
    let active = [0]; // the film that should be decoding right now
    const sync = () => vids.forEach((v, i) => {
      if (!v) return;
      if (onScreen && !userPaused.current && active.includes(i)) v.play().catch(() => {});
      else v.pause();
    });
    syncRef.current = sync;
    const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; sync(); });
    io.observe(hx);

    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const q = gsap.utils.selector(hx);
      const layers = q(".hx-film");
      const n = vids.length - 1;
      const end = T0 + n * ACT;
      const total = end + CODA;
      document.documentElement.style.setProperty("--hx-run", `${(total * UNIT).toFixed(1)}svh`);
      hx.classList.add("is-live");

      // The headline rises word by word as the doors part (the loader plays on every visit to the film).
      SplitText.create(q(".hx-title"), {
        type: "words", autoSplit: true, // no masks over the films: they would cut the shadow that keeps words legible
        onSplit: (self) => gsap.fromTo(self.words, { yPercent: 60, opacity: 0 }, { ...WORDS_IN, duration: 1.3, delay: 2.1 }),
      });

      // Captions: split once, held below and transparent until their film has arrived.
      const caps = vids.map((_, i) => {
        const cap = hx.querySelector<HTMLElement>(`.hx-cap[data-i="${i}"]`);
        const text = cap?.querySelector(".hx-cap-text");
        const words = text ? SplitText.create(text, { type: "words" }).words : [];
        return { cap, words, cta: cap?.querySelector(".hx-cta") ?? null, shown: false };
      });
      caps.forEach((c) => { if (c.cap) { gsap.set(c.cap, { autoAlpha: 1 }); gsap.set(c.words, { yPercent: 60, opacity: 0 }); if (c.cta) gsap.set(c.cta, { autoAlpha: 0 }); } });
      const capWindow = (k: number): [number, number] => [T0 + (k - 1) * ACT + DIVE - 0.25, k < n ? T0 + k * ACT : end];

      // The closing title card: rises like the captions, then develops like henna (pale paste, fresh orange, ivory).
      const coda = hx.querySelector<HTMLElement>(".hx-coda");
      const codaWords = coda?.querySelector(".hx-coda-text") ? SplitText.create(coda.querySelector(".hx-coda-text")!, { type: "words" }).words : [];
      let codaShown = false;
      if (coda) { gsap.set(coda, { autoAlpha: 1 }); gsap.set(codaWords, { yPercent: 60, opacity: 0, color: "#b98f6c" }); }
      const playCoda = (show: boolean) => {
        playWords(codaWords, show);
        if (show) gsap.timeline({ delay: 0.5 })
          .to(codaWords, { color: "#d0803c", duration: 0.7, stagger: 0.08, ease: "sine.out" })
          .to(codaWords, { color: "#f7efe4", duration: 1, stagger: 0.08, ease: "sine.inOut" }, 0.55);
        else gsap.set(codaWords, { color: "#b98f6c", delay: 0.4 });
      };

      // Sizes are read on refresh, never per frame (a layout read every frame was the hero's jank).
      const stage = hx.querySelector<HTMLElement>(".hx-stage")!;
      let W = stage.clientWidth, H = stage.clientHeight;
      const measure = () => {
        W = stage.clientWidth; H = stage.clientHeight;
        layers.forEach((layer, k) => { if (k > 0 && windows[k].p === 0) layer.style.clipPath = windowClip(0, W, H); }); // closed windows follow the new size
      };
      ScrollTrigger.addEventListener("refreshInit", measure); // before the timeline re-renders, so zoom caps use the new size
      const windows = vids.map(() => ({ p: 0 }));
      layers.slice(1).forEach((layer) => gsap.set(layer, { visibility: "visible", clipPath: windowClip(0, W, H) }));
      const origin = `${FOCUS.x * 100}% ${FOCUS.y * 100}%`;
      vids.forEach((v) => v && gsap.set(v, { transformOrigin: origin })); // set once: moving the origin mid-zoom drifts the framing
      // once a film's real size is known, re-measure so its zoom cap is exact
      let pending = 0;
      const refresh = () => { cancelAnimationFrame(pending); pending = requestAnimationFrame(() => ScrollTrigger.refresh()); };
      vids.forEach((v) => v?.addEventListener("loadedmetadata", refresh));

      const toggleEl = hx.querySelector(".video-toggle");
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: { trigger: hx, start: "top top", end: "bottom bottom", scrub: SCRUB, invalidateOnRefresh: true },
        onUpdate: () => {
          const t = tl.time();
          toggleEl?.classList.toggle("is-gone", t >= end); // a class, not a tween: its CSS fade-in confuses GSAP's start state
          // one decoder at a time: during a dive the incoming film plays and the outgoing one holds its frame
          let next = [0];
          for (let k = 1; k <= n; k++) if (t >= T0 + (k - 1) * ACT) next = [k];
          if (next.join() !== active.join()) {
            active = next;
            const ahead = vids[next[0] + 1];
            if (ahead && ahead.preload !== "auto") ahead.preload = "auto"; // only the film after this one loads ahead
            sync();
          }
          // words on their own clock: show while the playhead is inside the caption's window
          for (let k = 1; k <= n; k++) {
            const c = caps[k];
            if (!c.cap) continue;
            const [from, to] = capWindow(k);
            const show = t >= from && t < to;
            if (show !== c.shown) { c.shown = show; playWords(c.words, show, c.cta); }
          }
          const codaShow = t >= end + 0.3 && t < end + CODA - 0.35;
          if (coda && codaShow !== codaShown) { codaShown = codaShow; playCoda(codaShow); }
        },
      });

      // the opening block drifts up and fades as the first dive begins (a camera move: scrubbed)
      tl.to(q(".hx-copy"), { y: -60, autoAlpha: 0, duration: 0.3, ease: EASE_LEAVE }, 0);
      for (let k = 1; k <= n; k++) {
        const at = T0 + (k - 1) * ACT;
        // the camera pushes into the current film, only as far as its pixels allow, and the film dims behind the window
        if (k > 1) tl.set(layers[k - 2], { autoAlpha: 0 }, at); // fully covered by now: hidden, or it ghosts through as the film above dims
        tl.fromTo(vids[k - 1], { scale: () => restOf(vids[k - 1]) },
          { scale: () => Math.min(restOf(vids[k - 1]) * 1.5, maxScale(vids[k - 1], W, H)), duration: DIVE, ease: "sine.in", immediateRender: false }, at)
          .to(layers[k - 1], { opacity: 0.45, duration: DIVE, ease: "sine.in" }, at)
          // the window opens in the next film's own shape and widens to the whole screen (eased inside windowClip)
          .to(windows[k], { p: 1, duration: DIVE, onUpdate: () => {
            const p = windows[k].p;
            layers[k].style.clipPath = p >= 0.999 ? "none" : windowClip(p, W, H); // dropped once open: no clip on a playing film
          } }, at)
          // inside the window the new film settles from a lean-in, again only as far as its pixels allow
          .fromTo(vids[k], { scale: () => Math.min(restOf(vids[k]) * 1.3, maxScale(vids[k], W, H)) },
            { scale: () => restOf(vids[k]), duration: DIVE, ease: "power2.out", immediateRender: false }, at);
      }
      // Coda: the bride film stays full screen and dims under the title card; last, the film dips to black under the
      // settled line, so the hand-off into the dark services chapter has no seam.
      if (n > 1) tl.to(layers[n - 1], { opacity: 0, duration: 0.4 }, end); // nothing ghosts behind the last film
      const shade = q(".hx-shade")[0];
      if (shade) tl.to(shade, { opacity: 0.62, duration: 0.5, ease: "sine.inOut" }, end + 0.1)
        .to(shade, { opacity: 1, duration: 0.6, ease: "sine.in" }, end + CODA - 0.65); // pure black: the services open out of the same black
      // under the title card the film keeps moving: a slow push-in (dimmed, so a little past its pixels does not show)
      tl.to(vids[n], { scale: () => restOf(vids[n]) * 1.06, duration: CODA - 0.2 }, end + 0.1);
      tl.set({}, {}, total);

      return () => {
        cancelAnimationFrame(pending);
        ScrollTrigger.removeEventListener("refreshInit", measure);
        vids.forEach((v) => v?.removeEventListener("loadedmetadata", refresh));
        hx.classList.remove("is-live");
        document.documentElement.style.removeProperty("--hx-run");
      };
    });

    return () => {
      io.disconnect();
      mm.revert();
    };
  }, [filmKey]);

  const toggle = () => {
    userPaused.current = !userPaused.current;
    syncRef.current();
    setPlaying(!userPaused.current);
  };

  return (
    <>
      {films.map((film, i) => (
        <div className="hx-film" data-i={i} key={film.src}>
          <video ref={(el) => { refs.current[i] = el; }} src={film.src} poster={film.poster} muted loop playsInline
            preload={i < 2 ? "auto" : "metadata"} disablePictureInPicture aria-label={film.label}
            onPlay={() => setPlaying(true)} onPause={() => setPlaying(refs.current.some((v) => v && !v.paused))} />
        </div>
      ))}
      <button type="button" className="video-toggle" onClick={toggle} aria-label={playing ? "Pause film" : "Play film"}>
        {playing ? <PauseIcon /> : <PlayIcon />}
      </button>
    </>
  );
}
