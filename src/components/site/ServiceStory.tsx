"use client";
import { useEffect, useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { playWords } from "./HeroVideo";
import { SCRUB } from "@/lib/motion";
import { srcSet } from "@/lib/img";
import Clip from "./Clip";

export type Service = { title: string; text?: string; image?: string; imageAlt?: string; video?: string; href?: string };

// Scroll choreography in units of UNIT svh. The section rises in (its own trigger), then holds while each service
// takes the stage in turn.
const UNIT = 46;
const STEP = 1; // one service handing over to the next
const HOLD = 0.7; // rest on the last one before the section leaves
const INTRO = 1; // the first photograph opening out of the film's black, and the chapter's words arriving

/** The services as the next films: each service's photograph fills the screen like the hero films, under the hero's
 *  shading, with the names as a Bodoni index over it. Scrolling hands the screen from one service to the next: its
 *  name lights, its photograph opens inside the last one through the hero's portrait window and grows to fill the
 *  screen, its words arrive like the captions. Reduced motion or no script: names, descriptions and the first
 *  photograph, still. */
export default function ServiceStory({ id, heading, intro, items, eager = false }: { id?: string; heading?: string; intro?: string; items: Service[]; eager?: boolean }) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    gsap.registerPlugin(ScrollTrigger, SplitText);
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const q = gsap.utils.selector(el);
      const cards = q(".sx-list li"); // one service each: its title and description, shown in turn like a film caption
      const shots = q(".sx-shot");
      const marks = q(".sx-ix"); // the index of all the services along the foot
      const bar = q(".sx-bar span")[0];
      const n = Math.min(cards.length, shots.length);
      if (n === 0) return;
      const total = INTRO + (n - 1) * STEP + HOLD;
      el.style.setProperty("--sx-run", `${(total * UNIT).toFixed(1)}svh`);
      el.classList.add("is-live");
      // the header stays clear over this dark chapter too: it reads how far the section runs past the film (it overlaps
      // the film's last screen, globals.css)
      const root = document.documentElement;
      const stage = q(".sx-stage")[0] as HTMLElement;
      let W = stage.clientWidth, H = stage.clientHeight;
      const measure = () => {
        W = stage.clientWidth; H = stage.clientHeight;
        root.style.setProperty("--sx-h", `${el.offsetHeight - innerHeight}px`);
      };
      measure();
      ScrollTrigger.addEventListener("refreshInit", measure); // before the timeline re-renders, so zoom caps use the new size

      // Words play on their own clock when their moment arrives (never scrubbed, so never caught half-drawn). A linked
      // name is split inside its link, so the link keeps its accessible name.
      const split = (t: Element) => SplitText.create(t, { type: "words" }).words;
      const head = q(".sx-head h2").flatMap(split);
      const introEl = q(".sx-head p")[0] ?? null; // a paragraph fades as a block: split, its text would be hidden from screen readers
      const names = cards.map((c) => split(c.querySelector(".sx-name a") ?? c.querySelector(".sx-name")!));
      const descs = cards.map((c) => c.querySelector(".sx-desc"));
      gsap.set([...head, ...names.flat()], { yPercent: 60, opacity: 0 });
      gsap.set([...descs, introEl], { autoAlpha: 0 });
      // the index along the foot links every service; the stacked caption links (mostly invisible) leave the tab order
      const capLinks = q(".sx-name a");
      capLinks.forEach((a) => a.setAttribute("tabindex", "-1"));
      gsap.set(marks, { opacity: 0 });
      let headShown = false;
      const shown = cards.map(() => false);
      // when each service's caption holds the screen: after its photograph has opened, until the next one starts
      const at = (k: number) => INTRO + (k - 1) * STEP + 0.15;
      const capWindow = (k: number): [number, number] => k === 0 ? [0.8, n > 1 ? at(1) : total + 1] : [at(k) + 0.72, k < n - 1 ? at(k + 1) : total + 1];

      // The hero's dive window: a portrait frame that grows to fill the screen, sized from the stage itself (never the
      // window, which changes as a phone's address bar moves); on phones smaller and higher, clear of the caption.
      const shut = () => {
        const phone = W < 700;
        const fh = phone ? H * 0.38 : Math.min(H * 0.5, W * 0.62), fw = fh * 0.5625;
        const cy = phone ? H * 0.4 : H / 2;
        const t = (cy - fh / 2).toFixed(1), b = (H - cy - fh / 2).toFixed(1), l = ((W - fw) / 2).toFixed(1);
        return `inset(${t}px ${l}px ${b}px ${l}px)`;
      };
      const open = "inset(0px 0px 0px 0px)";
      const point = () => { const y = (W < 700 ? H * 0.4 : H / 2).toFixed(1), x = (W / 2).toFixed(1); return `inset(${y}px ${x}px ${(H - +y).toFixed(1)}px ${x}px)`; };
      gsap.set(cards, { autoAlpha: 1 });
      gsap.set(shots, { clipPath: shut(), autoAlpha: 0 });

      // One film with the hero: this section lies over the film's last screen (globals.css) and shows nothing until its
      // own timeline starts (the same scrubbed clock as the film, so the two never disagree about where the seam is).
      const tl = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: {
        trigger: el, start: "top top", end: "bottom bottom", scrub: SCRUB, invalidateOnRefresh: true,
      }, onUpdate: () => {
        const t = tl.time();
        el.classList.toggle("is-on", t > 0.001);
        const h = t >= 0.35;
        if (h !== headShown) { headShown = h; playWords(head, h, introEl); gsap.to(marks, { opacity: (i) => (h ? (i === 0 ? 1 : 0.5) : 0), duration: 0.6, stagger: 0.05, overwrite: true }); }
        for (let k = 0; k < n; k++) {
          const [from, to] = capWindow(k);
          const s = t >= from && t < to;
          if (s !== shown[k]) {
            shown[k] = s;
            playWords(names[k], s, descs[k]);
            if (s && headShown) gsap.to(marks, { opacity: (i) => (i === k ? 1 : 0.5), duration: 0.4, overwrite: true });
          }
        }
      } });
      tl.set(shots[0], { autoAlpha: 1 }, 0)
        .fromTo(shots[0], { clipPath: point }, { clipPath: shut, duration: 0.18, ease: "sine.out", immediateRender: false }, 0)
        .fromTo(shots[0], { clipPath: shut }, { clipPath: open, duration: 0.6, ease: "sine.inOut", immediateRender: false }, 0.18) // explicit from: a read-back inset pairs wrongly
        .fromTo(shots[0].firstElementChild, { scale: 1.08 }, { scale: 1, duration: 0.78, ease: "sine.out", immediateRender: false }, 0);

      // Holding: each service takes the screen in turn; the line under the index shows how far through you are
      if (bar) tl.fromTo(bar, { scaleX: 1 / n }, { scaleX: 1, duration: (n - 1) * STEP + 0.3 }, INTRO);
      for (let k = 1; k < n; k++) {
        // the next photograph opens inside the current one, which pushes in and dims behind it: the hero's dive
        // the shot's photograph or film (its only child)
        tl.to(shots[k - 1].firstElementChild, { scale: 1.06, opacity: 0.45, duration: 0.7, ease: "sine.in" }, at(k))
          .set(shots[k], { autoAlpha: 1 }, at(k))
          .fromTo(shots[k], { clipPath: shut }, { clipPath: open, duration: 0.7, ease: "sine.inOut", immediateRender: false }, at(k))
          .fromTo(shots[k].firstElementChild, { scale: 1.08 }, { scale: 1, duration: 0.7, ease: "power2.out", immediateRender: false }, at(k));
      }
      tl.set({}, {}, total);
      const onRefresh = () => el.classList.toggle("is-on", tl.time() > 0.001); // e.g. a reload part-way down
      ScrollTrigger.addEventListener("refresh", onRefresh);

      return () => {
        ScrollTrigger.removeEventListener("refreshInit", measure);
        ScrollTrigger.removeEventListener("refresh", onRefresh);
        root.style.removeProperty("--sx-h");
        el.classList.remove("is-live", "is-on");
        capLinks.forEach((a) => a.removeAttribute("tabindex"));
        el.style.removeProperty("--sx-run");
      };
    });
    return () => mm.revert();
  }, [items.length]);

  return (
    <section id={id} className="sx" ref={ref}>
      <div className="sx-stage">
        <div className="sx-head">
          {heading && <h2>{heading}</h2>}
          {intro && <p>{intro}</p>}
        </div>
        <ul className="sx-list">
          {items.map((it, i) => (
            <li key={i}>
              <h3 className="sx-name">{it.href ? <Link href={it.href}>{it.title}</Link> : it.title}</h3>
              <div className="sx-desc"><p>{it.text}</p></div>
            </li>
          ))}
        </ul>
        {/* with motion, one service at a time takes the caption place; this index names all four and links to each */}
        <div className="sx-index">
          {items.map((it, i) => it.href
            ? <Link key={i} href={it.href} className="sx-ix">{it.title}</Link>
            : <span key={i} className="sx-ix">{it.title}</span>)}
          <span className="sx-bar" aria-hidden="true"><span /></span>
        </div>
        <div className="sx-frame">
          {items.map((it, i) => it.image && (
            <div key={i} className="sx-shot">
              {it.video
                ? <Clip src={it.video} poster={it.image} label={it.imageAlt} eager={eager && i === items.findIndex((x) => x.video)} width={1280} height={1600} />
                : <img src={it.image} {...srcSet(it.image, "100vw")} alt={it.imageAlt ?? ""} width={1280} height={1600} loading="lazy" decoding="async" />}
            </div>
          ))}
        </div>
        <div className="sx-shade" aria-hidden="true" />
      </div>
    </section>
  );
}
