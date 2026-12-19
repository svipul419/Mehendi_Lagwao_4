"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { srcSet, webmFor } from "@/lib/img";
import Clip from "./Clip";

export type Design = { title: string; category: string; image: string; alt: string; video?: string; description: string };

const SERVICE_FOR: Record<string, string> = {
  Bridal: "Bridal Mehendi",
  Events: "Party & Events",
  Arabic: "Arabic Designs",
  Contemporary: "Contemporary Art",
};

const PlayIcon = () => (
  <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M4 2.5v11l9.5-5.5z" /></svg>
);

// Exit animations for top-layer elements need `overlay` + discrete `display` transitions (Chromium only today).
// Elsewhere, mark the dialog as closing, let the CSS transition finish, then close it.
function supportsTopLayerExit() {
  if (!CSS.supports("overlay", "auto") || !CSS.supports("transition-behavior", "allow-discrete")) return false;
  const probe = document.createElement("div");
  probe.style.cssText = "transition: display 1s allow-discrete !important; display: block;";
  document.body.appendChild(probe);
  const before = getComputedStyle(probe).display; // reading style flushes it before the change below
  probe.style.display = "none";
  const ok = before === "block" && getComputedStyle(probe).display === "block";
  probe.remove();
  return ok;
}

async function closeTopLayer(el: HTMLDialogElement) {
  if (!supportsTopLayerExit()) {
    el.setAttribute("data-closing", "");
    const anims = el.getAnimations({ subtree: true });
    if (anims.length) await Promise.race([Promise.allSettled(anims.map((a) => a.finished)), new Promise((r) => setTimeout(r, 600))]);
    el.removeAttribute("data-closing");
  }
  el.close();
}

/** "sheet": the full filterable gallery. "trio": a short row of featured designs. */
export default function Portfolio({ items, variant, eager = false }: { items: Design[]; variant: "sheet" | "trio"; eager?: boolean }) {
  const cats = ["All", ...new Set(items.map((i) => i.category))];
  const [cat, setCat] = useState("All");
  const [active, setActive] = useState<Design | null>(null);
  const dlg = useRef<HTMLDialogElement>(null);
  const shown = variant === "sheet" && cat !== "All" ? items.filter((i) => i.category === cat) : items;

  const open = (d: Design) => {
    setActive(d);
    dlg.current?.showModal();
  };
  const close = () => dlg.current && closeTopLayer(dlg.current);

  const firstClip = shown.findIndex((d) => d.video);

  const tile = (d: Design, sizes: string, n: number) => (
    <button type="button" onClick={() => open(d)} aria-label={`View ${d.title}${d.video ? " (video)" : ""}`}>
      {/* the photograph's own frame clips its hover lean, so it never spills into the caption */}
      {d.video
        ? <span className="ph"><Clip src={d.video} poster={d.image} label={d.alt} eager={eager && n === firstClip} width={640} height={800} /></span>
        : d.image && <span className="ph"><img src={d.image} {...srcSet(d.image, sizes)} alt={d.alt} loading="lazy" width={640} height={800} /></span>}
      {d.video && <span className="play"><PlayIcon /></span>}
      <span className="cap">{d.title}<small>{d.category}{d.video ? ", film" : ""}</small></span>
    </button>
  );

  return (
    <>
      {variant === "sheet" && cats.length > 2 && (
        <div className="filters" role="group" aria-label="Filter designs by style">
          {cats.map((c) => (
            <button key={c} type="button" aria-pressed={cat === c} onClick={() => setCat(c)}>
              {c}
            </button>
          ))}
        </div>
      )}
      {variant === "sheet" && <p className="sr-only" aria-live="polite">{`${shown.length} designs shown`}</p>}
      {/* keyed by the filter, so a new selection fades in instead of snapping */}
      <ul key={cat} className={variant === "sheet" ? "sheet" : "trio"}>
        {shown.map((d, n) => (
          <li key={d.title + d.image} className="sheet-item reveal" style={{ "--i": n % 3 } as React.CSSProperties}>
            {tile(d, variant === "sheet" ? "(max-width: 700px) 100vw, 25vw" : n === 0 ? "(max-width: 600px) 100vw, (max-width: 900px) 55vw, 38vw" : "(max-width: 600px) 100vw, (max-width: 900px) 42vw, 29vw", n)}
          </li>
        ))}
      </ul>
      <dialog
        ref={dlg}
        className="lightbox"
        data-lenis-prevent
        aria-label={active?.title ?? "Design"}
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
        onClose={() => setActive(null)}
      >
        {active && (
          <div className="lb">
            {active.video ? (
              <video poster={active.image || undefined} controls autoPlay muted loop playsInline aria-label={active.alt} preload="metadata">
                {/* WebM where the browser supports it, MP4 otherwise (only the new clips and the photo-slot films ship a WebM) */}
                {webmFor(active.video) && <source src={webmFor(active.video)} type="video/webm" />}
                <source src={active.video} type="video/mp4" />
              </video>
            ) : (
              active.image && <img src={active.image} alt={active.alt} />
            )}
            <div className="lb-body">
              <button type="button" className="lb-close" onClick={close}>
                Close
              </button>
              <h2>{active.title}</h2>
              <p className="lb-cat">{active.category}</p>
              <p>{active.description}</p>
              <p style={{ marginTop: "auto" }}>
                <Link
                  className="btn"
                  href={`/contact?service=${encodeURIComponent(SERVICE_FOR[active.category] ?? "")}&design=${encodeURIComponent(active.title)}`}
                >
                  Enquire about this design
                </Link>
              </p>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
