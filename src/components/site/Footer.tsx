import Link from "next/link";
import { LEGAL_LINKS, type Settings } from "@/lib/settings";

export const tel = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;

/** The maison close: the monogram, the name in spaced capitals, one closing line, how to reach the studio, then the
 *  links in two small rows. */
export default function Footer({ s }: { s: Settings }) {
  const socials = [
    ["Instagram", s.instagram],
    ["Facebook", s.facebook],
    ["YouTube", s.youtube],
  ].filter(([, url]) => url);
  return (
    <footer className="site-footer">
      <div className="ft-close">
        <img className="ft-logo" src="/brand/monogram.png" alt="" width={167} height={160} loading="lazy" />
        <p className="ft-name">{s.businessName}</p>
        <p className="ft-line">Transforming tradition into elegance</p>
        <p className="ft-reach"><a href={tel(s.phone)}>{s.phone}</a><a href={`mailto:${s.email}`}>{s.email}</a></p>
        <p className="ft-where">{s.location}, {s.hours}</p>
      </div>
      <div className="ft-bar">
        <nav aria-label="Footer">
          <ul>
            {s.nav.filter((l) => l.href !== "/").map((l) => <li key={l.href}><Link href={l.href}>{l.label}</Link></li>)}
            <li><Link href="/contact">Contact</Link></li>
            {socials.map(([label, url]) => <li key={label}><a href={url} rel="noopener noreferrer" target="_blank">{label}</a></li>)}
          </ul>
        </nav>
        <ul className="ft-legal" aria-label="Legal">
          {LEGAL_LINKS.map((l) => <li key={l.href}><Link href={l.href}>{l.label}</Link></li>)}
          <li><small>© {new Date().getFullYear()} {s.businessName}</small></li>
        </ul>
      </div>
    </footer>
  );
}
