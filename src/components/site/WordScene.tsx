"use client";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { srcSet } from "@/lib/img";
import { EASE_LEAVE, EASE_REVEAL } from "@/lib/motion";
import Clip from "./Clip";

export type SceneWord = { word: string; image?: string; imageAlt?: string; video?: string };

/** "Mehendi for …": the lead holds the screen while the word under it changes as you scroll, each word with its
 *  photograph in a round window. The scroll chooses the word; the change itself plays on a clock (never half-drawn).
 *  Still (no script / reduced motion): every word, under the first photograph. */
export default function WordScene({ id, lead, items, eager = false }: { id?: string; lead?: string; items: SceneWord[]; eager?: boolean }) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || items.length < 2) return;
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const words = gsap.utils.toArray<HTMLElement>(".ws-word", el);
      const photo = (k: number) => el.querySelector<HTMLElement>(`.ws-disc [data-i="${k}"]`); // a photograph or a film
      el.classList.add("is-live");
      gsap.set(words, { yPercent: 110, opacity: 0 });
      gsap.set(words[0], { yPercent: 0, opacity: 1 });
      let current = 0;
      const show = (k: number) => {
        if (k === current) return;
        const down = k > current;
        gsap.to(words[current], { yPercent: down ? -110 : 110, opacity: 0, duration: 0.45, ease: EASE_LEAVE, overwrite: true });
        gsap.fromTo(words[k], { yPercent: down ? 110 : -110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.9, ease: EASE_REVEAL, overwrite: true });
        const from = photo(current), to = photo(k);
        if (from && to) {
          gsap.to(from, { opacity: 0, duration: 0.6, ease: "sine.inOut", overwrite: true });
          gsap.fromTo(to, { opacity: 0, scale: 1.08 }, { opacity: 1, scale: 1, duration: 1, ease: EASE_REVEAL, overwrite: true });
        }
        current = k;
      };
      const st = ScrollTrigger.create({
        trigger: el, start: "top top", end: "bottom bottom",
        onUpdate: (self) => show(Math.min(words.length - 1, Math.floor(self.progress * words.length))),
      });
      return () => {
        st.kill();
        el.classList.remove("is-live");
      };
    });
    return () => mm.revert();
  }, [items.length]);

  return (
    <section id={id} ref={ref} className="ws" data-ground="maroon" style={{ "--ws-n": items.length } as React.CSSProperties}>
      <div className="ws-stage">
        {lead && <h2 className="ws-lead">{lead}</h2>}
        <div className="ws-disc" aria-hidden="true">
          {items.map((it, i) => it.video
            ? <Clip key={i} data-i={i} src={it.video} poster={it.image} eager={eager && i === items.findIndex((x) => x.video)} width={640} height={640} />
            : it.image && <img key={i} data-i={i} src={it.image} {...srcSet(it.image, "(max-width: 600px) 52vw, 30vh")} alt="" width={640} height={640} loading="lazy" decoding="async" />)}
        </div>
        <ul className="ws-words">
          {items.map((it, i) => <li key={i} className="ws-word">{it.word}</li>)}
        </ul>
      </div>
    </section>
  );
}
