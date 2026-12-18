// First-run seed: users, settings and the 12 launch routes, each published as revision 1.
// Copy marked "draft copy" needs client approval (plan §2 Content gate); facts come from the live site.
import type { DatabaseSync } from "node:sqlite";
import { hashPassword } from "./password.ts";
import { DEFAULT_SETTINGS } from "./settings.ts";
import type { Data, PageContent, SectionType } from "./sections.ts";

let n = 0;
const sec = (type: SectionType, data: Data, hidden = false) => ({ id: `s${(++n).toString(36).padStart(4, "0")}`, type, hidden, data });
const art = (i: number) => `/art/art-${String(i).padStart(2, "0")}.svg`;
const PLACEHOLDER = "Placeholder artwork — to be replaced with an original client photo";

const SERVICE_CARDS = [
  { title: "Bridal Mehandi", text: "Full bridal hands and feet with personal motifs — names, wedding stories and heirloom patterns woven into fine detail.", image: art(2), imageAlt: PLACEHOLDER, href: "/services/bridal-mehndi" },
  { title: "Party & Events", text: "Sangeet, mehndi nights, festivals and corporate celebrations — quick, elegant designs for every guest.", image: art(4), imageAlt: PLACEHOLDER, href: "/services/party-event-mehndi" },
  { title: "Arabic Designs", text: "Bold, flowing florals with graceful negative space. Striking on their own or paired with minimal jewellery.", image: art(3), imageAlt: PLACEHOLDER, href: "/contact?service=Arabic%20Designs" },
  { title: "Contemporary Art", text: "Minimal lines, geometric forms and modern placements for those who want something new.", image: art(6), imageAlt: PLACEHOLDER, href: "/contact?service=Contemporary%20Art" },
];

const PORTFOLIO = [
  { title: "Heirloom bridal hands", category: "Bridal", image: art(2), alt: PLACEHOLDER, description: "Full-length bridal design with mandala palms and fine fill-work." },
  { title: "Arabic floral trail", category: "Arabic", image: art(3), alt: PLACEHOLDER, description: "Flowing Arabic vines with shaded petals." },
  { title: "Sangeet guest designs", category: "Events", image: art(4), alt: PLACEHOLDER, description: "Quick, elegant designs for event guests." },
  { title: "Classic mandala palm", category: "Traditional", image: art(5), alt: PLACEHOLDER, description: "A traditional centred mandala with paisley borders." },
  { title: "Modern geometric cuff", category: "Contemporary", image: art(6), alt: PLACEHOLDER, description: "Minimal geometry for a modern look." },
  { title: "Bridal feet detail", category: "Bridal", image: art(7), alt: PLACEHOLDER, description: "Intricate bridal feet with anklet-style borders." },
  { title: "Arabic back-hand", category: "Arabic", image: art(8), alt: PLACEHOLDER, description: "Bold Arabic florals on the back of the hand." },
  { title: "Festival celebration", category: "Events", image: art(9), alt: PLACEHOLDER, description: "Festive designs for Teej and Karva Chauth." },
  { title: "Traditional jaal", category: "Traditional", image: art(10), alt: PLACEHOLDER, description: "Dense traditional net (jaal) patterning." },
  { title: "Contemporary finger art", category: "Contemporary", image: art(1), alt: PLACEHOLDER, description: "Delicate finger-only placements." },
];

const TESTIMONIALS = [
  { quote: "The bridal Mehandi was absolutely stunning! Every detail was perfect.", author: "Bride" },
  { quote: "Professional, creative, and always on time. Their Arabic designs are exceptional.", author: "Event Organizer" },
  { quote: "I get my Mehandi done for every festival and celebration.", author: "Festival Enthusiast" },
  { quote: "Beautiful designs and flawless execution. Our events feel incomplete without their Mehandi artistry.", author: "Event Organizer" },
];

const BOOKING_STEPS = [
  { title: "Send an enquiry", text: "Tell us the occasion, date, area and the style you love. It takes a minute." },
  { title: "Get a tailored quote", text: "We call or message you to discuss design, number of people, timing and travel." },
  { title: "Confirm your slot", text: "Your booking is confirmed only once we have agreed the details with you." },
  { title: "Celebrate", text: "We arrive on time, prepared, and leave you with colour that deepens beautifully." },
];

const GENERAL_FAQ = [
  { q: "How far in advance should I book?", a: "For weddings, enquire as early as you can — peak wedding dates fill quickly. For parties and festivals, a week or two ahead is usually enough. [Draft copy — confirm with client]" },
  { q: "Do you travel to venues and homes?", a: "Yes, we are based in Delhi and travel to homes and venues. Travel is discussed when we prepare your quote. [Draft copy — confirm service areas]" },
  { q: "Is submitting the form a confirmed booking?", a: "No. The form sends us an enquiry. We will contact you to discuss details and confirm availability before anything is booked." },
  { q: "How do I get the darkest colour?", a: "Keep the paste on for as long as you can, avoid water for the first several hours, and keep your hands warm. We share full aftercare tips on the day." },
];

const legal = (title: string): PageContent => ({
  seo: { title: `${title} | Mehendi Lagwao`, description: `${title} for Mehendi Lagwao.`, noindex: false },
  sections: [
    sec("RichText", {
      heading: title,
      updated: "Pending client/legal approval",
      body: `## Content migration pending\nThe approved ${title.toLowerCase()} text from the current mehandilagwao.com site will be migrated here and must be reviewed by the client or their legal advisor before launch.\n\n## Contact\nFor questions, email info@mehandilagwao.com or call +91 98185 00471.`,
    }),
  ],
});

const contactForm = (defaultService = "") =>
  sec("ContactForm", {
    eyebrow: "Enquire",
    heading: "Book your appointment",
    text: "Share a few details and we will get back to you within working hours to discuss your design and quote. This is an enquiry, not an instant booking.",
    defaultService,
    showContactDetails: "yes",
  });

type SeedPage = { path: string; title: string; protected?: boolean; content: PageContent };

const PAGES: SeedPage[] = [
  {
    path: "/",
    title: "Home",
    content: {
      seo: { title: "Mehendi Lagwao | Contemporary Henna Artistry in Delhi", description: "Bridal, Arabic, party and contemporary mehandi in Delhi. Tailored designs, on-time artists and a simple enquiry-first booking process.", noindex: false },
      sections: [
        sec("Hero", { eyebrow: "Contemporary Henna Artistry · Delhi", heading: "Transforming tradition into elegance", text: "Mehandi is more than a decorative art — it is emotion, culture, and celebration woven into intricate patterns. Tell us about your day and we will design something that is yours alone.", image: art(1), imageAlt: PLACEHOLDER, ctaLabel: "Request a quote", ctaHref: "/contact", secondaryLabel: "Explore portfolio", secondaryHref: "/portfolio" }),
        sec("Stats", { items: [{ value: "10+", label: "Years of artistry" }, { value: "4", label: "Signature services" }, { value: "Daily", label: "9 AM – 8 PM" }, { value: "Delhi", label: "Studio base" }] }),
        sec("ServiceGrid", { eyebrow: "What we do", heading: "Signature services", intro: "From the most detailed bridal work to quick, elegant designs for every guest.", items: SERVICE_CARDS }),
        sec("TextImage", { eyebrow: "Our story", heading: "Every curve tells a story", body: "Rooted in tradition and elevated through artistry, we craft Mehandi experiences that become timeless memories of your most cherished celebrations.\n\nEach design starts with a conversation — your outfit, your rituals, the details you want to keep forever.", quote: "Every curve tells a story, every detail holds meaning.", image: art(5), imageAlt: PLACEHOLDER, imageSide: "left", ctaLabel: "About us", ctaHref: "/about" }),
        sec("PortfolioGrid", { eyebrow: "Portfolio", heading: "Selected work", intro: "", showFilters: "no", ctaLabel: "See the full gallery", ctaHref: "/portfolio", items: PORTFOLIO.slice(0, 6) }),
        sec("Steps", { eyebrow: "How it works", heading: "From enquiry to celebration", items: BOOKING_STEPS }),
        sec("Testimonials", { eyebrow: "Real stories • Real experiences", heading: "What our clients say", items: TESTIMONIALS }),
        sec("FAQ", { eyebrow: "Good to know", heading: "Frequently asked questions", items: GENERAL_FAQ }),
        sec("CTA", { heading: "Planning a celebration?", text: "Tell us your date and the style you love — we will take it from there.", ctaLabel: "Start your enquiry", ctaHref: "/contact" }),
      ],
    },
  },
  {
    path: "/about",
    title: "About",
    content: {
      seo: { title: "About Us | Mehendi Lagwao", description: "Over ten years of henna artistry rooted in tradition and elevated through craft, based in Delhi.", noindex: false },
      sections: [
        sec("Hero", { eyebrow: "About us", heading: "The visionary behind every design", text: "Mehandi is more than a decorative art — it is emotion, culture, and celebration woven into intricate patterns.", image: art(5), imageAlt: PLACEHOLDER, ctaLabel: "Explore portfolio", ctaHref: "/portfolio", secondaryLabel: "", secondaryHref: "" }),
        sec("TextImage", { eyebrow: "Our approach", heading: "Transforming tradition into elegance", body: "We combine time-honoured motifs with a modern eye for placement and balance.\n\n- A design conversation before every booking\n- Fresh, carefully prepared paste\n- Punctual, prepared artists\n- Aftercare guidance for deep, lasting colour\n\n[Draft copy — artist biography and team details to be supplied by the client]", quote: "Every curve tells a story, every detail holds meaning.", image: art(2), imageAlt: PLACEHOLDER, imageSide: "right", ctaLabel: "", ctaHref: "" }),
        sec("Stats", { items: [{ value: "10+", label: "Years of artistry" }, { value: "4", label: "Signature services" }, { value: "Delhi", label: "Studio base" }] }),
        sec("PortfolioGrid", { eyebrow: "Our work", heading: "A few favourites", intro: "", showFilters: "no", ctaLabel: "View all work", ctaHref: "/portfolio", items: PORTFOLIO.slice(0, 3) }),
        sec("CTA", { heading: "Let's design yours", text: "Share your date and ideas — we will respond within working hours.", ctaLabel: "Enquire now", ctaHref: "/contact" }),
      ],
    },
  },
  {
    path: "/services",
    title: "Services",
    content: {
      seo: { title: "Mehandi Services in Delhi | Mehendi Lagwao", description: "Bridal mehandi, party and event mehandi, Arabic designs and contemporary henna art in Delhi.", noindex: false },
      sections: [
        sec("Hero", { eyebrow: "Services", heading: "Mehandi for every celebration", text: "Choose a service to see what's included, or send us an enquiry and we will help you decide.", image: "", imageAlt: "", ctaLabel: "Request a quote", ctaHref: "/contact", secondaryLabel: "", secondaryHref: "" }),
        sec("ServiceGrid", { eyebrow: "", heading: "Our four services", intro: "", items: SERVICE_CARDS }),
        sec("TextImage", { eyebrow: "Not sure which style?", heading: "A quick guide", body: "- Bridal: maximum detail, personal motifs, full hands and feet\n- Arabic: bold florals and open space, quicker to apply\n- Traditional: dense mandalas and paisleys\n- Contemporary: minimal, geometric and modern placements", quote: "", image: art(3), imageAlt: PLACEHOLDER, imageSide: "right", ctaLabel: "See examples", ctaHref: "/portfolio" }),
        sec("Steps", { eyebrow: "How booking works", heading: "Simple and personal", items: BOOKING_STEPS }),
        contactForm(),
      ],
    },
  },
  {
    path: "/services/bridal-mehndi",
    title: "Bridal Mehndi",
    content: {
      seo: { title: "Bridal Mehndi in Delhi | Mehendi Lagwao", description: "Detailed, personalised bridal mehndi for hands and feet in Delhi. Enquire with your wedding date and venue.", noindex: false },
      sections: [
        sec("Hero", { eyebrow: "Bridal Mehandi", heading: "Bridal mehndi, designed around your story", text: "Intricate, deeply personal designs for your hands and feet — with room for names, wedding motifs and the details you want to remember.", image: art(2), imageAlt: PLACEHOLDER, ctaLabel: "Check your date", ctaHref: "#enquire", secondaryLabel: "See bridal work", secondaryHref: "/portfolio" }),
        sec("TextImage", { eyebrow: "Personalisation", heading: "Styles and customisation", body: "Choose a traditional, Arabic-inspired or contemporary bridal look, or a blend.\n\n- Hidden initials and portrait motifs\n- Doli, baraat and wedding-story scenes\n- Matching designs for the bride's family\n\n[Draft copy — confirm inclusions with client]", quote: "", image: art(7), imageAlt: PLACEHOLDER, imageSide: "left", ctaLabel: "", ctaHref: "" }),
        sec("Steps", { eyebrow: "Bridal process", heading: "What to expect", items: [
          { title: "Consultation", text: "We discuss your outfit, rituals, coverage and favourite motifs." },
          { title: "Design & quote", text: "You receive a tailored quote based on coverage, family members and travel." },
          { title: "Confirmation", text: "We confirm your date once the details are agreed." },
          { title: "Your mehndi day", text: "We arrive prepared and on time, with aftercare tips for deep colour." },
        ] }),
        sec("PortfolioGrid", { eyebrow: "Bridal portfolio", heading: "Recent bridal work", intro: "", showFilters: "no", ctaLabel: "", ctaHref: "", items: PORTFOLIO.filter((p) => p.category === "Bridal") }),
        sec("FAQ", { eyebrow: "Bridal FAQ", heading: "Questions brides ask", items: [
          { q: "How long does bridal mehndi take?", a: "It depends on coverage and detail. We will give you a time estimate with your quote. [Draft copy]" },
          { q: "Can you do mehndi for the family too?", a: "Yes — include the number of family members in your enquiry so we can plan artists and time." },
        ] }),
        { ...contactForm("Bridal Mehandi"), id: "enquire" },
      ],
    },
  },
  {
    path: "/services/party-event-mehndi",
    title: "Party & Event Mehndi",
    content: {
      seo: { title: "Party & Event Mehndi in Delhi | Mehendi Lagwao", description: "Mehndi for sangeet, festivals, birthdays and corporate events in Delhi. Tell us your guest count for a quote.", noindex: false },
      sections: [
        sec("Hero", { eyebrow: "Party & Events", heading: "Mehndi that makes the celebration", text: "Elegant, quick designs for every guest — at sangeets, mehndi nights, festivals, birthdays and corporate events.", image: art(4), imageAlt: PLACEHOLDER, ctaLabel: "Get an event quote", ctaHref: "#enquire", secondaryLabel: "", secondaryHref: "" }),
        sec("ServiceGrid", { eyebrow: "Occasions", heading: "Perfect for", intro: "", items: [
          { title: "Sangeet & mehndi nights", text: "Guest designs that keep the queue moving and the photos beautiful.", image: "", imageAlt: "", href: "" },
          { title: "Festivals", text: "Teej, Karva Chauth, Eid and Diwali celebrations.", image: "", imageAlt: "", href: "" },
          { title: "Birthdays & get-togethers", text: "A memorable activity for friends and family.", image: "", imageAlt: "", href: "" },
          { title: "Corporate events", text: "A cultural touch for office celebrations and brand events.", image: "", imageAlt: "", href: "" },
        ] }),
        sec("Steps", { eyebrow: "Event quotes", heading: "How we plan your event", items: [
          { title: "Share guest count", text: "Tell us the number of guests, date, venue and timing." },
          { title: "We plan artists", text: "We suggest the number of artists and design styles to fit your schedule." },
          { title: "Confirm & celebrate", text: "We confirm once details are agreed, then arrive on time." },
        ] }),
        sec("PortfolioGrid", { eyebrow: "Event portfolio", heading: "From recent celebrations", intro: "", showFilters: "no", ctaLabel: "", ctaHref: "", items: PORTFOLIO.filter((p) => p.category === "Events") }),
        { ...contactForm("Party & Events"), id: "enquire" },
      ],
    },
  },
  {
    path: "/portfolio",
    title: "Portfolio",
    content: {
      seo: { title: "Mehandi Portfolio | Bridal, Arabic, Events | Mehendi Lagwao", description: "Browse bridal, Arabic, event, traditional and contemporary mehandi designs.", noindex: false },
      sections: [
        sec("PortfolioGrid", { eyebrow: "Portfolio", heading: "Our gallery", intro: "Browse by style. Found something you love? Enquire about a similar design.", showFilters: "yes", ctaLabel: "", ctaHref: "", items: PORTFOLIO }),
        sec("CTA", { heading: "Love a design?", text: "Send us an enquiry and mention the design — we will tailor it to you.", ctaLabel: "Enquire now", ctaHref: "/contact" }),
      ],
    },
  },
  {
    path: "/contact",
    title: "Contact",
    content: {
      seo: { title: "Contact & Book | Mehendi Lagwao", description: "Enquire about bridal, party, Arabic or contemporary mehandi in Delhi. Call +91 98185 00471 or send an enquiry.", noindex: false },
      sections: [
        sec("ContactForm", { eyebrow: "Get in touch", heading: "Book your appointment", text: "Book your appointment today for beautiful Mehandi designs. Send an enquiry and we will reply within working hours to discuss your design, availability and quote.", defaultService: "", showContactDetails: "yes" }),
        sec("FAQ", { eyebrow: "Before you enquire", heading: "Quick answers", items: GENERAL_FAQ.slice(0, 3) }),
      ],
    },
  },
  {
    path: "/pricing-and-booking",
    title: "Pricing & Booking",
    content: {
      seo: { title: "Pricing & Booking | Mehendi Lagwao", description: "How mehandi quotes work: what affects the price and how booking is confirmed.", noindex: false },
      sections: [
        sec("Hero", { eyebrow: "Pricing & booking", heading: "Clear quotes, tailored to you", text: "Every celebration is different, so we quote after understanding what you need. There are no hidden extras once your quote is agreed. [Draft copy]", image: "", imageAlt: "", ctaLabel: "Request a quote", ctaHref: "/contact", secondaryLabel: "", secondaryHref: "" }),
        sec("TextImage", { eyebrow: "What affects the price", heading: "Quote factors", body: "- Coverage: hands only, up to elbows, feet\n- Design complexity and personal motifs\n- Number of people and artists needed\n- Date, timing and travel to your venue\n\nFixed package prices will be added here once approved by the business.", quote: "", image: art(9), imageAlt: PLACEHOLDER, imageSide: "right", ctaLabel: "", ctaHref: "" }),
        sec("Steps", { eyebrow: "Booking", heading: "How booking works", items: BOOKING_STEPS }),
        sec("FAQ", { eyebrow: "Policies", heading: "Booking policies", items: [
          { q: "Is an advance required?", a: "[Pending client approval — advance and payment terms]" },
          { q: "What is the cancellation policy?", a: "[Pending client approval — cancellation and rescheduling terms]" },
        ] }),
        sec("CTA", { heading: "Ready for your quote?", text: "It takes a minute to send your details.", ctaLabel: "Start your enquiry", ctaHref: "/contact" }),
      ],
    },
  },
  {
    path: "/faq",
    title: "FAQ",
    content: {
      seo: { title: "Mehandi FAQ | Mehendi Lagwao", description: "Answers about booking, travel, colour, aftercare and our services.", noindex: false },
      sections: [
        sec("FAQ", { eyebrow: "FAQ", heading: "Frequently asked questions", items: GENERAL_FAQ }),
        sec("FAQ", { eyebrow: "Aftercare", heading: "Caring for your mehandi", items: [
          { q: "When should I remove the paste?", a: "Leave it on as long as comfortable, ideally several hours, then scrape off — do not wash it off." },
          { q: "Why is my colour light at first?", a: "Natural henna starts orange and deepens over the next 24–48 hours." },
        ] }),
        sec("CTA", { heading: "Still have a question?", text: "Call us or send an enquiry — we're happy to help.", ctaLabel: "Contact us", ctaHref: "/contact" }),
      ],
    },
  },
  { path: "/terms", title: "Terms & Conditions", protected: true, content: legal("Terms & Conditions") },
  { path: "/privacy-policy", title: "Privacy Policy", protected: true, content: legal("Privacy Policy") },
  { path: "/data-protection", title: "Data Protection", protected: true, content: legal("Data Protection") },
];

export function seed(d: DatabaseSync) {
  const users = d.prepare("SELECT COUNT(*) AS c FROM users").get() as { c: number };
  if (users.c === 0) {
    const pw = process.env.SEED_PASSWORD || (process.env.NODE_ENV === "production" ? "" : "mehandi-dev-2026");
    if (!pw) throw new Error("Set SEED_PASSWORD before the first production start.");
    const ins = d.prepare("INSERT INTO users (email, name, password_hash, role) VALUES (?, ?, ?, ?)");
    ins.run("admin@mehandilagwao.local", "Site Admin", hashPassword(pw), "admin");
    ins.run("publisher@mehandilagwao.local", "Content Publisher", hashPassword(pw), "publisher");
    ins.run("editor@mehandilagwao.local", "Content Editor", hashPassword(pw), "editor");
  }
  d.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES ('site', ?)").run(JSON.stringify(DEFAULT_SETTINGS));
  const pages = d.prepare("SELECT COUNT(*) AS c FROM pages").get() as { c: number };
  if (pages.c > 0) return;
  for (const p of PAGES) {
    const json = JSON.stringify(p.content);
    const { lastInsertRowid: pageId } = d
      .prepare("INSERT INTO pages (path, title, protected, draft_json, draft_version, published_from_version) VALUES (?, ?, ?, ?, 1, 1)")
      .run(p.path, p.title, p.protected ? 1 : 0, json);
    const { lastInsertRowid: revId } = d
      .prepare("INSERT INTO page_revisions (page_id, number, content_json, note) VALUES (?, 1, ?, 'Initial seed')")
      .run(pageId, json);
    d.prepare("UPDATE pages SET published_revision_id = ? WHERE id = ?").run(revId, pageId);
  }
}
