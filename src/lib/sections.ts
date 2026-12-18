// Typed block registry: the single source of truth for what editors can add, what the
// editor UI shows, and what the server accepts. No arbitrary HTML/JS is ever stored.
import { AppError } from "./perms.ts";

export const SERVICES = ["Bridal Mehandi", "Party & Events", "Arabic Designs", "Contemporary Art"] as const;
export const CATEGORIES = ["Bridal", "Arabic", "Events", "Traditional", "Contemporary"] as const;

type Base = { key: string; label: string };
export type Field =
  | (Base & { kind: "text" | "textarea" | "link" | "image" | "video"; max?: number })
  | (Base & { kind: "select"; options: readonly string[] })
  | (Base & { kind: "list"; item: Field[]; max?: number });

export type Data = Record<string, unknown>;
export type Section = { id: string; type: SectionType; hidden: boolean; data: Data };
export type Seo = { title: string; description: string; noindex: boolean };
export type PageContent = { seo: Seo; sections: Section[] };

const t = (key: string, label: string, max = 200): Field => ({ key, label, kind: "text", max });
const ta = (key: string, label: string, max = 4000): Field => ({ key, label, kind: "textarea", max });
const link = (key: string, label: string): Field => ({ key, label, kind: "link" });
const img = (key = "image", label = "Image"): Field => ({ key, label, kind: "image" });
const vid = (key: string, label: string): Field => ({ key, label, kind: "video" });
const sel = (key: string, label: string, options: readonly string[]): Field => ({ key, label, kind: "select", options });
const list = (key: string, label: string, item: Field[], max = 24): Field => ({ key, label, kind: "list", item, max });

const head = [t("heading", "Heading")];
const cta = [t("ctaLabel", "Button label", 40), link("ctaHref", "Button link")];

export const SECTION_TYPES = {
  Hero: {
    label: "Hero banner",
    fields: [...head, ta("text", "Intro text", 600), img(), t("imageAlt", "Image description (alt text)"),
      vid("video", "Background video (optional, muted loop; the image is its poster)"), ...cta,
      list("chapters", "Film chapters: scrolling dives from the opening film into each of these in turn", [vid("video", "Film"), t("caption", "Caption", 90)], 3),
      t("secondaryLabel", "Second button label", 40), link("secondaryHref", "Second button link")],
  },
  TextImage: {
    label: "Text with image",
    fields: [...head, ta("body", "Body text (blank line = new paragraph, '- ' = bullet)"), t("quote", "Highlighted quote", 240),
      img(), t("imageAlt", "Image description (alt text)"), sel("imageSide", "Image side", ["right", "left"]), ...cta],
  },
  Stats: { label: "Key facts", fields: [list("items", "Facts", [t("value", "Value", 20), t("label", "Label", 60)], 6)] },
  ServiceGrid: {
    label: "Service cards",
    fields: [...head, ta("intro", "Intro", 600),
      list("items", "Services", [t("title", "Title", 80), ta("text", "Description", 400), img(), t("imageAlt", "Image description"), link("href", "Link")], 8)],
  },
  PortfolioGrid: {
    label: "Portfolio gallery",
    fields: [...head, ta("intro", "Intro", 600), sel("showFilters", "Show category filters", ["yes", "no"]), ...cta,
      list("items", "Designs", [t("title", "Title", 80), sel("category", "Category", CATEGORIES), img("image", "Image (poster, if a video is set)"),
        t("alt", "Image description (alt text)"), vid("video", "Video (optional)"), ta("description", "Description", 400)], 60)],
  },
  Testimonials: { label: "Testimonials", fields: [...head, img("image", "Photo behind the reviews (optional)"), t("imageAlt", "Image description (alt text)"),
    list("items", "Reviews", [ta("quote", "Quote", 600), t("author", "Name / role", 80)], 12)] },
  Steps: { label: "Process steps", fields: [...head, list("items", "Steps", [t("title", "Title", 80), ta("text", "Text", 400)], 8)] },
  FAQ: { label: "FAQ group", fields: [...head, list("items", "Questions", [t("q", "Question", 200), ta("a", "Answer", 1500)], 30)] },
  WordScene: {
    label: "Pinned changing word",
    fields: [t("heading", "Lead words (stay on screen, e.g. 'Mehendi for')", 60),
      list("items", "Changing words, each with its photograph", [t("word", "Word", 40), img(), t("imageAlt", "Image description")], 8)],
  },
  CTA: { label: "Call to action band", fields: [t("heading", "Heading"), ta("text", "Text", 400), ...cta,
    img("image", "Full-screen photo behind the band (optional)"), t("imageAlt", "Image description (alt text)")] },
  ContactForm: {
    label: "Enquiry form",
    fields: [...head, ta("text", "Intro", 600), sel("defaultService", "Pre-selected service", ["", ...SERVICES]),
      sel("showContactDetails", "Show phone/email/hours", ["yes", "no"]), img("image", "Photo beside the form (optional)"),
      t("imageAlt", "Image description (alt text)")],
  },
  RichText: { label: "Long text (legal/policy)", fields: [t("heading", "Heading"), t("updated", "Last updated note", 80), ta("body", "Text ('## ' starts a sub-heading)", 30000)] },
} satisfies Record<string, { label: string; fields: Field[] }>;

export type SectionType = keyof typeof SECTION_TYPES;

export const LINK_RE = /^(\/[^\s]*|https:\/\/[^\s]+|tel:\+?[\d\s-]+|mailto:[^\s@]+@[^\s]+|#[\w-]*)$/;
const IMG_RE = /^\/(art\/[\w.-]+\.svg|media\/[0-9a-f-]{36}\.webp)$/;
const VIDEO_RE = /^\/media\/[0-9a-f-]{36}\.mp4$/;
const ID_RE = /^[a-z0-9-]{4,40}$/;

const invalid = (m: string) => new AppError("invalid", m);

function cleanFields(fields: Field[], raw: unknown, where: string): Data {
  const src = (raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {}) as Data;
  const out: Data = {};
  for (const f of fields) {
    const v = src[f.key];
    const at = `${where} › ${f.label}`;
    if (f.kind === "list") {
      const arr = Array.isArray(v) ? v : [];
      if (arr.length > (f.max ?? 24)) throw invalid(`${at}: at most ${f.max ?? 24} items`);
      out[f.key] = arr.map((item, i) => cleanFields(f.item, item, `${at} #${i + 1}`));
      continue;
    }
    const s = typeof v === "string" ? v.trim() : "";
    if (f.kind === "select") {
      out[f.key] = f.options.includes(s) ? s : f.options[0];
      continue;
    }
    const max = f.max ?? (f.kind === "textarea" ? 4000 : 500);
    if (s.length > max) throw invalid(`${at}: too long (max ${max} characters)`);
    if (s && f.kind === "link" && !LINK_RE.test(s)) throw invalid(`${at}: links must start with /, https://, tel:, mailto: or #`);
    if (s && f.kind === "image" && !IMG_RE.test(s)) throw invalid(`${at}: choose an image from the media library`);
    if (s && f.kind === "video" && !VIDEO_RE.test(s)) throw invalid(`${at}: choose a video from the media library`);
    out[f.key] = s;
  }
  return out;
}

/** Server-side validation of an entire page draft. Drops unknown keys; throws AppError('invalid'). */
export function cleanContent(raw: unknown): PageContent {
  const src = raw as { seo?: Partial<Seo>; sections?: unknown };
  if (!src || typeof src !== "object" || !Array.isArray(src.sections)) throw invalid("Page content is malformed.");
  if (src.sections.length > 40) throw invalid("A page can have at most 40 sections.");
  const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  const seo = { title: str(src.seo?.title), description: str(src.seo?.description), noindex: src.seo?.noindex === true };
  if (seo.title.length > 90) throw invalid("SEO title: max 90 characters.");
  if (seo.description.length > 320) throw invalid("SEO description: max 320 characters.");
  const seen = new Set<string>();
  const sections = src.sections.map((s: { id?: unknown; type?: unknown; hidden?: unknown; data?: unknown }, i): Section => {
    if (!s || typeof s.id !== "string" || !ID_RE.test(s.id) || seen.has(s.id)) throw invalid(`Section ${i + 1}: missing or duplicate id.`);
    seen.add(s.id);
    if (typeof s.type !== "string" || !Object.hasOwn(SECTION_TYPES, s.type)) throw invalid(`Section ${i + 1}: unknown block type.`);
    const type = s.type as SectionType;
    const def = SECTION_TYPES[type];
    return { id: s.id, type, hidden: s.hidden === true, data: cleanFields(def.fields, s.data, `${def.label} (section ${i + 1})`) };
  });
  return { seo, sections };
}

export function emptyData(fields: Field[]): Data {
  return Object.fromEntries(fields.map((f) => [f.key, f.kind === "list" ? [] : f.kind === "select" ? f.options[0] : ""]));
}

export const newSectionId = () => globalThis.crypto.randomUUID().slice(0, 8);

/** Every image/video path referenced anywhere in the content (for publish-time media checks). */
export function mediaIn(content: PageContent): string[] {
  const out: string[] = [];
  const walk = (fields: Field[], d: Data) => {
    for (const f of fields) {
      if ((f.kind === "image" || f.kind === "video") && d[f.key]) out.push(d[f.key] as string);
      if (f.kind === "list") for (const item of (d[f.key] as Data[]) ?? []) walk(f.item, item);
    }
  };
  for (const s of content.sections) walk(SECTION_TYPES[s.type].fields, s.data);
  return out;
}
