// Redesign copy migration: headlines that fit two lines, booking steps as single verbs, one-word CTA bands.
// Applied through the normal draft → publish workflow, so every page keeps its history and can be rolled back.
// Run: node scripts/redesign-copy.ts   (re-runnable: unchanged pages are skipped)
import { db } from "../src/lib/db.ts";
import { getPage, getSettings, publish, saveDraft, saveSettings } from "../src/lib/cms.ts";
import type { User } from "../src/lib/perms.ts";
import type { Data, PageContent } from "../src/lib/sections.ts";

const admin = db().prepare("SELECT id, email, name, role FROM users WHERE role = 'admin' AND disabled = 0 ORDER BY id LIMIT 1").get() as User;

const STEPS_BOOK = [
  { title: "Ask", text: "Send an enquiry with your date, area and the style you love. It takes a minute." },
  { title: "Plan", text: "We call or message to agree the design, number of people, timing and travel." },
  { title: "Confirm", text: "Your slot is booked only once we have agreed the details together." },
  { title: "Celebrate", text: "We arrive on time with fresh paste and leave you aftercare tips for deep colour." },
];

type Edit = (sec: (type: string, n?: number) => Data) => void;
const EDITS: Record<string, Edit> = {
  "/": (sec) => {
    const film = db().prepare("SELECT file FROM media WHERE original_name = 'IMG_6068 (hero 720p).mp4'").get() as { file: string } | undefined;
    Object.assign(sec("Hero"), { heading: "Bridal and celebration mehendi", video: film ? `/media/${film.file}` : "", text: "Transforming tradition into elegance: bridal, portrait and party mehendi, drawn freehand in Delhi.", ctaLabel: "Enquire", ctaHref: "/contact", secondaryLabel: "See the work", secondaryHref: "/portfolio" });
    Object.assign(sec("ServiceGrid"), { heading: "Four ways to wear it", intro: "From a full bridal look to quick, elegant designs for every guest." });
    Object.assign(sec("TextImage"), {
      heading: "Every curve tells a story",
      body: "Rooted in tradition and elevated through artistry, we craft Mehandi experiences that become timeless memories of your most cherished celebrations.\n\nOur signature is portrait and story mehendi: a face, a couple or your whole wedding day, drawn freehand on the palm.",
      ctaLabel: "Meet the artist", ctaHref: "/about",
    });
    Object.assign(sec("PortfolioGrid"), { heading: "Selected work", intro: "Bridal, portrait, Arabic and party designs from recent bookings.", ctaLabel: "See the full gallery", ctaHref: "/portfolio" });
    Object.assign(sec("Steps"), { heading: "How booking works", items: STEPS_BOOK });
    Object.assign(sec("Testimonials"), { heading: "Kind words" });
    Object.assign(sec("FAQ"), { heading: "Before you enquire" });
    Object.assign(sec("CTA"), { heading: "Planning a celebration?", text: "Tell us the date and the style you love.", ctaLabel: "Enquire", ctaHref: "/contact" });
  },
  "/about": (sec) => {
    Object.assign(sec("Hero"), { heading: "The artist", text: "Over ten years at the cone, known for portrait and wedding-story mehendi drawn freehand.", ctaLabel: "Enquire", ctaHref: "/contact", secondaryLabel: "See the work", secondaryHref: "/portfolio" });
    Object.assign(sec("TextImage"), { heading: "Tradition, drawn by hand" });
    Object.assign(sec("PortfolioGrid"), { heading: "A few favourites" });
    Object.assign(sec("CTA"), { heading: "Let's design yours", text: "Share your date and ideas; we reply within working hours.", ctaLabel: "Enquire" });
  },
  "/services": (sec) => {
    Object.assign(sec("Hero"), { heading: "Our services", ctaLabel: "Enquire" });
    Object.assign(sec("ServiceGrid"), { heading: "Choose your style", intro: "Each one is drawn freehand; tell us what you love and we will shape it to you." });
    Object.assign(sec("TextImage"), { heading: "Not sure which style?", ctaLabel: "See examples" });
    Object.assign(sec("Steps"), { heading: "How booking works", items: STEPS_BOOK });
    Object.assign(sec("ContactForm"), { heading: "Ask for a quote" });
  },
  "/services/bridal-mehndi": (sec) => {
    Object.assign(sec("Hero"), { heading: "Bridal mehendi" });
    Object.assign(sec("TextImage"), { heading: "Your story, in henna" });
    Object.assign(sec("Steps"), {
      heading: "What to expect",
      items: [
        { title: "Consult", text: "We talk through your outfit, rituals, coverage and favourite motifs." },
        { title: "Design", text: "You get a tailored quote for coverage, family members and travel." },
        { title: "Confirm", text: "We hold your date once the details are agreed." },
        { title: "Celebrate", text: "We arrive prepared and on time, with aftercare tips for deep colour." },
      ],
    });
    Object.assign(sec("PortfolioGrid"), { heading: "Recent bridal work" });
    Object.assign(sec("FAQ"), { heading: "Questions brides ask" });
    Object.assign(sec("ContactForm"), { heading: "Check your date" });
  },
  "/services/party-event-mehndi": (sec) => {
    Object.assign(sec("Hero"), { heading: "Party mehendi", ctaLabel: "Get a quote" });
    Object.assign(sec("ServiceGrid"), { heading: "Perfect for" });
    Object.assign(sec("Steps"), {
      heading: "How we plan it",
      items: [
        { title: "Count", text: "Tell us the number of guests, the date, venue and timing." },
        { title: "Plan", text: "We suggest how many artists and which styles fit your schedule." },
        { title: "Celebrate", text: "We confirm once details are agreed, then arrive on time." },
      ],
    });
    Object.assign(sec("PortfolioGrid"), { heading: "From recent celebrations" });
    Object.assign(sec("ContactForm"), { heading: "Get an event quote" });
  },
  "/portfolio": (sec) => {
    Object.assign(sec("PortfolioGrid"), { heading: "Our gallery" });
    Object.assign(sec("CTA"), { heading: "Love a design?", text: "Mention it in your enquiry and we will tailor it to you.", ctaLabel: "Enquire" });
  },
  "/contact": (sec) => {
    Object.assign(sec("FAQ"), { heading: "Quick answers" });
    const home = db().prepare("SELECT file, alt FROM media WHERE original_name = 'IMG_4704.JPG.jpeg'").get() as { file: string; alt: string } | undefined;
    if (home) Object.assign(sec("ContactForm"), { image: `/media/${home.file}`, imageAlt: home.alt });
  },
  "/pricing-and-booking": (sec) => {
    Object.assign(sec("Hero"), { heading: "Pricing & booking", ctaLabel: "Enquire" });
    Object.assign(sec("TextImage"), { heading: "What shapes your quote" });
    Object.assign(sec("Steps"), { heading: "How booking works", items: STEPS_BOOK });
    Object.assign(sec("FAQ"), { heading: "Booking policies" });
    Object.assign(sec("CTA"), { heading: "Ready for your quote?", text: "It takes a minute to send your details.", ctaLabel: "Enquire" });
  },
  "/faq": (sec) => {
    Object.assign(sec("FAQ", 1), { heading: "Caring for your mehendi" });
    Object.assign(sec("CTA"), { heading: "Still have a question?", text: "Call us or send an enquiry; we are happy to help.", ctaLabel: "Contact" });
  },
};

for (const [pagePath, edit] of Object.entries(EDITS)) {
  const row = db().prepare("SELECT id FROM pages WHERE path = ?").get(pagePath) as { id: number } | undefined;
  if (!row) continue;
  const page = getPage(row.id);
  const content = JSON.parse(page.draft_json) as PageContent;
  edit((type, n = 0) => {
    const s = content.sections.filter((x) => x.type === type)[n];
    if (!s) throw new Error(`${pagePath}: no ${type} #${n}`);
    return s.data;
  });
  if (JSON.stringify(content) === page.draft_json) continue;
  const v = saveDraft(admin, page.id, page.draft_version, content);
  console.log(`published ${pagePath} → revision ${publish(admin, page.id, v)}`);
}

saveSettings(admin, {
  ...getSettings(),
  nav: [
    { label: "About", href: "/about" },
    { label: "Services", href: "/services" },
    { label: "Portfolio", href: "/portfolio" },
    { label: "Pricing & booking", href: "/pricing-and-booking" },
    { label: "FAQ", href: "/faq" },
  ],
  navCta: { label: "Enquire", href: "/contact" },
});
console.log("menu updated");
