"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { NavLink } from "@/lib/settings";
import { tel } from "./Footer";

const icon = { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.25, "aria-hidden": true } as const;

/** One row like a maison header: menu at left, the logo centred, location/phone/enquire at right. The links live in a
 *  drawer the menu button opens. Transparent over a page-opening film (see globals.css). */
export default function Header({ name, nav, cta, phone }: { name: string; nav: NavLink[]; cta: NavLink; phone: string }) {
  const path = usePathname();
  // the drawer belongs to the page it was opened on: any navigation (a link, back/forward) closes it
  const [openAt, setOpenAt] = useState<string | null>(null);
  if (openAt !== null && openAt !== path) setOpenAt(null); // forget it once the page changes, so Forward never reopens it
  const open = openAt === path;
  const close = () => setOpenAt(null);
  const menuBtn = useRef<HTMLButtonElement>(null);
  const dismiss = () => { close(); menuBtn.current?.focus(); }; // keyboard focus returns to the button that opened it

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpenAt(null);
      menuBtn.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    // the page behind the open drawer leaves the tab order and the accessibility tree
    const behind = document.querySelectorAll("main, .site-footer");
    behind.forEach((el) => el.setAttribute("inert", ""));
    dispatchEvent(new CustomEvent("ml:lock", { detail: true })); // the smooth scroller (ScrollFX) holds the page still
    return () => {
      window.removeEventListener("keydown", onKey);
      behind.forEach((el) => el.removeAttribute("inert"));
      dispatchEvent(new CustomEvent("ml:lock", { detail: false }));
    };
  }, [open]);

  return (
    // Named so page crossfades leave the header in place (see ::view-transition-group(site-header) in globals.css).
    <header className={open ? "site-header menu-open" : "site-header"} style={{ viewTransitionName: "site-header" }}>
      <div className="wrap hdr">
        <button ref={menuBtn} className="menu-btn" aria-expanded={open} aria-controls="site-nav" onClick={() => setOpenAt(open ? null : path)}>
          {open ? (
            <svg {...icon}><path d="M5 5l14 14M19 5L5 19" /></svg>
          ) : (
            <svg {...icon}><path d="M3 7h18M3 12h18M3 17h18" /></svg>
          )}
          <span className="menu-label">{open ? "Close" : "Menu"}</span>
        </button>
        <Link href="/" className="brand" onClick={close}>
          <img src="/brand/monogram.png" alt="" width={167} height={160} />
          <span className="brand-text">
            <span className="brand-name">{name}</span>
            <span className="brand-by">by Aman Gupta</span>
          </span>
        </Link>
        <div className="hdr-tools">
          <Link href="/contact" className="hdr-icon hdr-loc" aria-label="Studio location" onClick={close}>
            <svg {...icon}><path d="M12 21s-6.5-6.2-6.5-11.2a6.5 6.5 0 0 1 13 0C18.5 14.8 12 21 12 21z" /><circle cx="12" cy="9.8" r="2.3" /></svg>
          </Link>
          <a href={tel(phone)} className="hdr-icon" aria-label={`Call ${phone}`}>
            <svg {...icon}><path d="M6.6 3.5h2.8l1.4 4.2-2 1.4a11 11 0 0 0 6.1 6.1l1.4-2 4.2 1.4v2.8a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.6 5.7a2 2 0 0 1 2-2.2z" /></svg>
          </a>
          <Link href={cta.href} className="hdr-cta" onClick={close}>{cta.label}</Link>
        </div>
      </div>
      <nav id="site-nav" className={open ? "nav open" : "nav"} aria-label="Main" data-lenis-prevent>
        <ul>
          {nav.filter((l) => l.href !== "/").map((l, i) => (
            <li key={l.href + l.label} style={{ "--i": i } as React.CSSProperties}>
              <Link href={l.href} aria-current={path === l.href ? "page" : undefined} onClick={close}>
                {l.label}
              </Link>
            </li>
          ))}
          <li className="nav-enquire" style={{ "--i": nav.length } as React.CSSProperties}><Link href={cta.href} onClick={close}>{cta.label}</Link></li>
        </ul>
      </nav>
      {/* the page dims behind the open drawer; a click on it closes the drawer (Escape and the menu button do too) */}
      <div className="nav-scrim" aria-hidden="true" onClick={dismiss} /> {/* always mounted so it can fade out as well as in */}
    </header>
  );
}
