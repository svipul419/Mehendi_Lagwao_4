"use client";
// The public site's reveal clock: headings, blocks and henna lines play once, on a timer, as they come into view
// (CSS holds them in their start state under html.motion; this adds .is-in). Photos and films stay tied to the scroll
// in CSS and GSAP; words never are, so nothing is ever caught half-drawn. Also the gallery's "View" cursor.
// Reduced motion: html.motion is never set, everything rests in place.
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

const TARGETS = "main :is(h1, h2):has(.wr), main .reveal, main .ink";
const GROUND_LINE = "55%"; // a section takes over the page colour when its top passes this line of the screen

export default function ScrollFX() {
  const path = usePathname(); // re-run after each client-side page change

  // Smooth, weighted scrolling (Lenis), driven by GSAP's clock so the films' scroll timelines stay in step. Native
  // scrolling stays for reduced motion; it pauses while the menu drawer is open (Header sends "ml:lock").
  useEffect(() => {
    if (!document.documentElement.classList.contains("motion")) return;
    gsap.registerPlugin(ScrollTrigger);
    const lenis = new Lenis({ lerp: 0.1, anchors: true, stopInertiaOnNavigate: true }); // a link mid-glide still lands at the top
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    const lock = (e: Event) => ((e as CustomEvent<boolean>).detail ? lenis.stop() : lenis.start());
    addEventListener("ml:lock", lock);
    return () => {
      removeEventListener("ml:lock", lock);
      gsap.ticker.remove(tick);
      lenis.destroy();
    };
  }, []);

  // The page colour follows the section you are in: night by default, a section's data-ground while it holds the
  // middle of the screen (html[data-ground] in globals.css; the colour glides between grounds).
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const root = document.documentElement;
    const live = new Set<Element>();
    const apply = () => {
      const last = [...live].pop();
      const g = (last as HTMLElement | undefined)?.dataset.ground;
      if (g) root.dataset.ground = g;
      else delete root.dataset.ground;
    };
    const triggers = [...document.querySelectorAll<HTMLElement>("[data-ground]")].map((el) =>
      ScrollTrigger.create({
        trigger: el, start: `top ${el.dataset.groundAt ?? GROUND_LINE}`, end: `bottom ${GROUND_LINE}`, // data-ground-at: an earlier line for a section that must arrive already coloured
        onToggle: (self) => { if (self.isActive) live.add(el); else live.delete(el); apply(); },
      }));
    // the page changes height (a gallery filter, images arriving): re-measure where each ground starts, once per frame
    let frame = 0;
    const ro = new ResizeObserver(() => { cancelAnimationFrame(frame); frame = requestAnimationFrame(() => ScrollTrigger.refresh()); });
    const main = document.querySelector("main");
    if (main) ro.observe(main);
    return () => {
      ro.disconnect();
      cancelAnimationFrame(frame);
      triggers.forEach((t) => t.kill());
      delete root.dataset.ground;
    };
  }, [path]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("fx");
    if (!root.classList.contains("motion")) return;

    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.classList.add("is-in");
        io.unobserve(e.target); // once: a reveal that replays on every pass is noise, not information
      }
    }, { rootMargin: "0px 0px -12% 0px" });
    const watch = (scope: ParentNode) => scope.querySelectorAll(TARGETS).forEach((el) => { if (!el.classList.contains("is-in")) io.observe(el); });
    watch(document);
    // content rendered later (a gallery filter change, a form's result) gets the same reveal instead of staying hidden
    const main = document.querySelector("main");
    const mo = new MutationObserver((records) => { for (const r of records) r.addedNodes.forEach((n) => n instanceof Element && (n.matches(TARGETS) ? io.observe(n) : watch(n))); });
    if (main) mo.observe(main, { childList: true, subtree: true });

    // A small ivory "View" disc follows the pointer over gallery photographs (pointer devices only).
    const cursor = document.querySelector<HTMLElement>(".cursor-view");
    let offCursor = () => {};
    if (cursor && matchMedia("(hover: hover) and (pointer: fine)").matches) {
      const cx = gsap.quickTo(cursor, "x", { duration: 0.45, ease: "power3.out" });
      const cy = gsap.quickTo(cursor, "y", { duration: 0.45, ease: "power3.out" });
      let over: Element | null = null;
      const move = (e: PointerEvent) => {
        cx(e.clientX);
        cy(e.clientY);
        // delegated, so gallery tiles re-rendered by a filter change still show it
        const tile = (e.target as Element).closest?.(".sheet-item button") ?? null;
        if (tile === over) return;
        over = tile;
        gsap.to(cursor, tile ? { opacity: 1, scale: 1, duration: 0.3, ease: "power3.out", overwrite: true } : { opacity: 0, scale: 0.85, duration: 0.2, ease: "power2.in", overwrite: true });
      };
      window.addEventListener("pointermove", move);
      offCursor = () => window.removeEventListener("pointermove", move);
    }

    return () => {
      io.disconnect();
      mo.disconnect();
      offCursor();
    };
  }, [path]);

  return (
    <div className="cursor-view" aria-hidden="true">
      View
    </div>
  );
}
