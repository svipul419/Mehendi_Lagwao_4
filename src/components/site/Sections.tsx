import Link from "next/link";
import type { Section } from "@/lib/sections";
import type { Settings } from "@/lib/settings";
import Portfolio, { type Design } from "./Portfolio";
import InquiryForm from "./InquiryForm";
import HeroVideo from "./HeroVideo";
import ServiceStory, { type Service } from "./ServiceStory";
import WordScene, { type SceneWord } from "./WordScene";
import Clip from "./Clip";
import { tel } from "./Footer";
import { posterFor, srcSet } from "@/lib/img";

type D = Record<string, string>;
const items = (s: Section) => (s.data.items as D[] | undefined) ?? [];

const Plus = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true"><path d="M8 2v12M2 8h12" /></svg>
);

/** Plain-text mini format: blank line = paragraph, "- " lines = bullets, "## " = sub-heading. React escapes all text. */
function Prose({ text, sub = "h3" }: { text: string; sub?: "h2" | "h3" }) {
  const Sub = sub;
  return (
    <div className="prose">
      {text.split(/\n\s*\n/).map((block, i) => {
        const lines = block.split("\n").filter(Boolean);
        if (lines[0]?.startsWith("## ")) {
          return [<Sub key={`${i}h`}>{lines[0].slice(3)}</Sub>, lines.length > 1 && <p key={`${i}p`}>{lines.slice(1).join(" ")}</p>];
        }
        if (lines.length && lines.every((l) => l.startsWith("- "))) {
          return <ul key={i}>{lines.map((l, j) => <li key={j}>{l.slice(2)}</li>)}</ul>;
        }
        return <p key={i}>{lines.join(" ")}</p>;
      })}
    </div>
  );
}

function Btn({ label, href, quiet }: { label?: string; href?: string; quiet?: boolean }) {
  if (!label || !href) return null;
  return <Link href={href} className={quiet ? "link-more" : "btn"}>{label}</Link>;
}

function Head({ heading, intro, h1 }: { heading?: string; intro?: string; h1: boolean }) {
  const H = h1 ? "h1" : "h2";
  if (!heading && !intro) return null;
  return (
    <div className="sec-head">
      {heading && <H><Words text={heading} /></H>}
      {intro && <p>{intro}</p>}
    </div>
  );
}

/** The hero sentence, split into words so each can ink in as it scrolls into view (CSS does the motion). On the film
 *  hero this is the still fallback; with motion the same line closes the film inside the stage (.hx-coda). */
function InkText({ text }: { text: string }) {
  const words = text.split(/\s+/);
  return (
    <div className="hv-statement">
      <p style={{ "--n": words.length } as React.CSSProperties}>
        {words.map((w, i) => <span key={i} className="w" style={{ "--i": i } as React.CSSProperties}>{w} </span>)}
      </p>
    </div>
  );
}

/** A heading's words, each in its own mask, so CSS can raise them into place as the heading scrolls in: the film
 *  captions' word reveal, without script. Reads as plain words without motion. */
function Words({ text }: { text?: string }) {
  return <>{(text ?? "").split(/\s+/).filter(Boolean).map((w, i) => <span key={i}>{i > 0 && " "}<span className="wr"><span style={{ "--i": i } as React.CSSProperties}>{w}</span></span></span>)}</>;
}

const FEATURED = 6; // photographs that float past the "Selected work" title on the home page

type Ctx = { settings: Settings; query: { service?: string; design?: string }; path: string };

function Block({ s, h1, ctx, afterFilm, eager }: { s: Section; h1: boolean; ctx: Ctx; afterFilm: boolean; eager: boolean }) {
  const d = s.data as D;
  const H = h1 ? "h1" : "h2";
  switch (s.type) {
    case "Hero": {
      if (!d.image && !d.video) {
        return (
          <section id={s.id} className="wrap hp-hero">
            <H><Words text={d.heading} /></H>
            {d.text && <p className="lead">{d.text}</p>}
            <div className="actions"><Btn label={d.ctaLabel} href={d.ctaHref} /><Btn label={d.secondaryLabel} href={d.secondaryHref} quiet /></div>
          </section>
        );
      }
      const actions = (
        <>
          {d.ctaLabel && d.ctaHref && <Link href={d.ctaHref} className="btn-line">{d.ctaLabel}</Link>}
          <Btn label={d.secondaryLabel} href={d.secondaryHref} quiet />
        </>
      );
      if (d.video) {
        // Cinema hero: full-screen films; the logo-split doors open onto the first, and scrolling dives into each
        // chapter film in turn (nested zoom), each with its caption; the last chapter carries the actions again.
        const chapters = ((s.data.chapters as { video?: string; caption?: string }[] | undefined) ?? []).filter((c) => c.video);
        const films = [
          // the editor's poster first; the derived one only exists if it was uploaded with the film
          { src: d.video, poster: d.image || posterFor(d.video), label: d.imageAlt || d.heading },
          ...chapters.map((c) => ({ src: c.video!, poster: posterFor(c.video!), label: c.caption || d.heading })),
        ];
        return (
          <>
            {/* A page that opens on the film always starts at the top: the loader, then the hero. Runs while the HTML
                parses, before the browser would restore an old scroll position (a #section link is left alone). */}
            {h1 && <script dangerouslySetInnerHTML={{ __html: "if(!location.hash){history.scrollRestoration='manual';scrollTo(0,0);addEventListener('load',function(){setTimeout(function(){history.scrollRestoration='auto'})})}" }} />}
            <section id={s.id} className={`hv hx${h1 ? " is-first" : ""}`}>
              <div className="hx-stage">
                <HeroVideo films={films} />
                <div className="hx-shade" />
                {/* opening: ivory doors carrying the logo part down the middle onto the film (CSS; motion users only) */}
                <div className="hx-intro" aria-hidden="true">
                  <div className="hx-door hx-door-l"><img src="/brand/logo-door.webp" alt="" width={600} height={567} /></div>
                  <div className="hx-door hx-door-r"><img src="/brand/logo-door.webp" alt="" width={600} height={567} /></div>
                </div>
                <div className="hx-copy">
                  <H className="hx-title">{d.heading}</H>
                  <div className="hx-cta">{actions}</div>
                </div>
                {chapters.map((c, i) => (
                  <div key={c.video} className="hx-cap" data-i={i + 1}>
                    {c.caption && <p className="hx-cap-text" aria-hidden="true">{c.caption}</p>}
                    {i === chapters.length - 1 && <div className="hx-cta">{actions}</div>}
                  </div>
                ))}
                {d.text && <div className="hx-coda" aria-hidden="true"><p className="hx-coda-text">{d.text}</p></div>}
              </div>
            </section>
            {d.text && <InkText text={d.text} />}
          </>
        );
      }
      return (
        <>
          <section id={s.id} className={`hv${h1 ? " is-first" : ""}`}>
            <div className="hv-media">
              <img src={d.image} {...srcSet(d.image, "100vw")} alt={d.imageAlt} width={1600} height={2000} fetchPriority="high" />
            </div>
            <div className="hv-shade" />
            <div className="hv-copy">
              <H className="hv-title"><Words text={d.heading} /></H>
              <div className="hv-actions">{actions}</div>
            </div>
          </section>
          {d.text && <InkText text={d.text} />}
        </>
      );
    }
    case "TextImage":
      return (
        <section id={s.id} className="sec wrap">
          <div className={`ti${d.imageSide === "left" ? " left" : ""}`}>
            <div className="ti-copy">
              <H><Words text={d.heading} /></H>
              {d.body && <Prose text={d.body} />}
              {d.quote && <p className="statement ink"><Words text={d.quote} /></p>}
              {d.ctaLabel && <div className="actions"><Btn label={d.ctaLabel} href={d.ctaHref} /></div>}
            </div>
            {(d.video || d.image) && <div className="ti-media">{d.video
              ? <Clip src={d.video} poster={d.image} label={d.imageAlt} eager={eager} width={1280} height={1600} />
              : <img src={d.image} {...srcSet(d.image, "(max-width: 860px) 100vw, 50vw")} alt={d.imageAlt} loading="lazy" width={1280} height={1600} />}</div>}
          </div>
        </section>
      );
    case "Stats":
      return (
        <section id={s.id} className="facts" aria-label="Key facts">
          {items(s).map((it, n) => <p key={n}><strong>{it.value}</strong><span>{it.label}</span></p>)}
        </section>
      );
    case "ServiceGrid": {
      const list = items(s);
      const pictured = list.some((it) => it.image);
      // straight after the film, the services continue it as its next chapter
      // the chapter pairs each service with its own photograph, so it needs one for every service
      if (afterFilm && list.every((it) => it.image)) return <ServiceStory id={s.id} heading={d.heading} intro={d.intro} items={list as unknown as Service[]} eager={eager} />;
      const firstClip = list.findIndex((it) => it.video);
      return (
        <section id={s.id} className="sec">
          <div className="wrap"><Head heading={d.heading} intro={d.intro} h1={h1} /></div>
          {pictured ? (
            <ul className="panels">
              {list.map((it, n) => {
                const inner = (
                  <>
                    {it.video
                      ? <Clip src={it.video} poster={it.image} label={it.imageAlt} eager={eager && n === firstClip} width={1280} height={1600} />
                      : it.image && <img src={it.image} {...srcSet(it.image, "(max-width: 760px) 100vw, 50vw")} alt={it.imageAlt} loading="lazy" width={1280} height={1600} />}
                    <span className="panel-copy">
                      <h3>{it.title}</h3>
                      {it.text && <p>{it.text}</p>}
                      {it.href && <span className="more" aria-hidden="true">Explore</span>}
                    </span>
                  </>
                );
                return <li key={n} className="panel">{it.href ? <Link href={it.href}>{inner}</Link> : <div>{inner}</div>}</li>;
              })}
            </ul>
          ) : (
            <ul className="notes wrap">
              {list.map((it, n) => <li key={n}><h3>{it.title}</h3><p>{it.text}</p></li>)}
            </ul>
          )}
        </section>
      );
    }
    case "PortfolioGrid": {
      const designs = items(s) as unknown as Design[];
      const full = d.showFilters === "yes";
      if (!full) {
        // the featured work passes the camera: a huge title holds the centre while up to six photographs float past it
        return (
          <section id={s.id} className="wk">
            <div className="wk-stage">
              {d.heading && <H className="wk-title"><Words text={d.heading} /></H>}
            </div>
            <Portfolio items={designs.slice(0, FEATURED)} variant="trio" eager={eager} />
            {/* the line and the action follow the work (under the title they would sit beneath the passing photographs) */}
            <div className="more-row">
              {d.intro && <p>{d.intro}</p>}
              {(d.ctaLabel || designs.length > FEATURED) && <Btn label={d.ctaLabel || "View the gallery"} href={d.ctaHref || "/portfolio"} />}
            </div>
          </section>
        );
      }
      return (
        <section id={s.id} className="sec wrap">
          <Head heading={d.heading} intro={d.intro} h1={h1} />
          <Portfolio items={designs} variant="sheet" eager={eager} />
          {d.ctaLabel && (
            <p className="more-row"><Btn label={d.ctaLabel || "View the gallery"} href={d.ctaHref || "/portfolio"} /></p>
          )}
        </section>
      );
    }
    case "Testimonials":
      return (
        // a giant pinned title (the photograph under it) while the reviews pass beside it; the page ground deepens to maroon
        <section id={s.id} className="sec wrap kw" data-ground="maroon">
          <div className="kw-side">
            {d.heading && <H className="kw-title"><Words text={d.heading} /></H>}
            {(d.video || d.image) && <div className="kw-photo">{d.video
              ? <Clip src={d.video} poster={d.image} label={d.imageAlt} eager={eager} width={1280} height={1600} />
              : <img src={d.image} {...srcSet(d.image, "(max-width: 860px) 60vw, 340px")} alt={d.imageAlt ?? ""} width={1280} height={1600} loading="lazy" />}</div>}
          </div>
          <div className="quotes">
            {items(s).map((it, n) => (
              <figure key={n} className="quote reveal" style={{ "--i": n % 2 } as React.CSSProperties}>
                <p className="ink"><Words text={it.quote} /></p>
                <footer>{it.author}</footer>
              </figure>
            ))}
          </div>
        </section>
      );
    case "Steps":
      return (
        <section id={s.id} className="sec wrap">
          <Head heading={d.heading} h1={h1} />
          <ol className="steps">
            {items(s).map((it, n) => <li key={n} className="reveal" style={{ "--i": n } as React.CSSProperties}><h3>{it.title}</h3><p>{it.text}</p></li>)}
          </ol>
        </section>
      );
    case "FAQ":
      return (
        <section id={s.id} className="sec wrap">
          <Head heading={d.heading} h1={h1} />
          <div className="faq">
            {items(s).map((it, n) => (
              <details key={n}>
                <summary>{it.q}<Plus /></summary>
                <div>{it.a}</div>
              </details>
            ))}
          </div>
        </section>
      );
    case "WordScene":
      return <WordScene id={s.id} lead={d.heading} items={items(s) as unknown as SceneWord[]} eager={eager} />;
    case "CTA":
      return (
        <section id={s.id} className={`band${d.image ? " has-photo" : ""}`}>
          {/* the closing shot: a full-screen photograph under the films' shading */}
          {d.image && <div className="band-photo">{d.video
            ? <Clip src={d.video} poster={d.image} label={d.imageAlt} eager={eager} width={1600} height={1000} />
            : <img src={d.image} {...srcSet(d.image, "100vw")} alt={d.imageAlt ?? ""} width={1600} height={1000} loading="lazy" />}</div>}
          <H><Words text={d.heading} /></H>
          {d.text && <p>{d.text}</p>}
          <Btn label={d.ctaLabel || "Enquire"} href={d.ctaHref || "/contact"} />
        </section>
      );
    case "ContactForm": {
      const st = ctx.settings;
      const preset = ctx.query.service || d.defaultService;
      return (
        <section id={s.id} className="sec wrap">
          <div className="contact">
            <div className="contact-copy">
              <H><Words text={d.heading} /></H>
              {d.text && <p className="lead">{d.text}</p>}
              {d.showContactDetails === "yes" && (
                <ul className="contact-list">
                  <li><span>Phone and WhatsApp</span><a href={tel(st.phone)}>{st.phone}</a></li>
                  <li><span>Email</span><a href={`mailto:${st.email}`}>{st.email}</a></li>
                  <li><span>Studio</span><strong>{st.location}</strong></li>
                  <li><span>Hours</span><strong>{st.hours}</strong></li>
                </ul>
              )}
              {(d.video || d.image) && <div className="contact-photo">{d.video
                ? <Clip src={d.video} poster={d.image} label={d.imageAlt} eager={eager} width={1280} height={1600} />
                : <img src={d.image} {...srcSet(d.image, "(max-width: 960px) 100vw, 40vw")} alt={d.imageAlt} width={1280} height={1600} loading="lazy" />}</div>}
            </div>
            {/* Static deployment: no enquiry backend, so the form is replaced by direct contact (never a fake submit). */}
            {process.env.NEXT_PUBLIC_STATIC_SITE === "1" ? (
              <div className="enquire-direct">
                <p>Send your date, service and venue on WhatsApp, or call the studio.</p>
                <div className="enquire-actions">
                  <a className="btn-line" href={`https://wa.me/${(process.env.NEXT_PUBLIC_WHATSAPP || st.whatsapp || st.phone).replace(/\D/g, "")}`}>WhatsApp the studio</a>
                  <a className="btn-line" href={tel(st.phone)}>Call {st.phone}</a>
                </div>
              </div>
            ) : (
              <InquiryForm defaultService={preset} design={ctx.query.design ?? ""} sourcePath={ctx.path} phone={st.phone} hours={st.hours} />
            )}
          </div>
        </section>
      );
    }
    case "RichText":
      return (
        <section id={s.id} className="sec wrap">
          <div className="legal">
            <H><Words text={d.heading} /></H>
            {d.updated && <p className="updated">{d.updated}</p>}
            <Prose text={d.body} sub="h2" />
          </div>
        </section>
      );
  }
}

/** Hidden sections are not rendered at all — no empty wrapper, no gap. The first visible heading is the page H1. */
export default function Sections({ sections, ...ctx }: { sections: Section[] } & Ctx) {
  const visible = sections.filter((s) => !s.hidden);
  // the first section (after the hero) holding a film loads its first film at once; every other film loads metadata
  const firstClip = visible.findIndex((s) => s.type !== "Hero" && (Boolean(s.data.video) || items(s).some((it) => it.video)));
  return (
    <>
      {visible.map((s, n) => (
        <Block key={s.id} s={s} h1={n === 0} ctx={ctx} eager={n === firstClip}
          afterFilm={n > 0 && visible[n - 1].type === "Hero" && Boolean(visible[n - 1].data.video)} />
      ))}
    </>
  );
}
