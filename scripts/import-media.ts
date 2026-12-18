// One-time content migration: imports the client's photo gallery into the media library and places it on the pages
// through the normal draft → publish workflow (so revisions and the audit log record it).
// Run (dev server may keep running):  node scripts/import-media.ts "C:/path/to/Mehendi Lagwao Media Gallery"
// Safe to re-run: files already imported (same original name) are reused, not duplicated.
import fs from "node:fs";
import path from "node:path";
import { db } from "../src/lib/db.ts";
import { addMedia, type Crop } from "../src/lib/media.ts";
import { getPage, publish, saveDraft } from "../src/lib/cms.ts";
import type { User } from "../src/lib/perms.ts";
import type { Data, PageContent } from "../src/lib/sections.ts";

const src = process.argv[2];
if (!src || !fs.existsSync(src)) throw new Error("Usage: node scripts/import-media.ts <media folder>");

type Photo = { file: string; title: string; category: string; alt: string; description: string; crop?: Crop };

// Curated after reviewing every photo. Screenshots are cropped to the photo itself.
const PHOTOS: Photo[] = [
  { file: "IMG_4698.JPG.jpeg", title: "Bride in red & gold", category: "Bridal", alt: "Smiling bride in a red and gold saree holding up hands covered in detailed bridal mehendi", description: "Elbow-length bridal mehendi with fine fill-work, styled with a red Banarasi look." },
  { file: "IMG_4699.JPG.jpeg", title: "Bridal hands, framed", category: "Bridal", alt: "Bride holding both mehendi-covered hands beside her face", description: "Front and back of the hands in matching traditional bridal patterns." },
  { file: "IMG_7605.PNG", title: "Elbow-length bridal arms", category: "Bridal", alt: "Both arms raised showing dense bridal mehendi from fingertips to elbows against a colourful backdrop", description: "Full-coverage bridal mehendi with checks, florals and mandala bands." },
  { file: "IMG_7609.JPG.jpeg", title: "Bridal feet", category: "Bridal", alt: "Bride's feet decorated with intricate mehendi and red nail polish", description: "Matching bridal feet with lattice work and floral borders." },
  { file: "IMG_8814.PNG", title: "Wedding-story motif", category: "Bridal", alt: "Forearm mehendi showing a bride and groom in a traditional wedding scene", description: "Figurative bridal mehendi that tells the couple's wedding story." },
  { file: "IMG_9083.JPG.jpeg", title: "Moon-motif bridal palms", category: "Bridal", alt: "Bride in a pink lehenga resting her head beside palms with crescent-moon mehendi", description: "Bridal palms with crescent-moon centres. Photo: @light_chamber.", crop: { left: 92, top: 472, width: 1010, height: 1414 } },
  { file: "IMG_8817.PNG", title: "Bridal back-hands", category: "Bridal", alt: "Backs of both hands with detailed bridal mehendi in lattice and floral patterns", description: "Back-hand bridal detail with lattice, florals and finger bands." },
  { file: "IMG_2613.HEIC", title: "Bold floral palms", category: "Arabic", alt: "Woman showing both palms with bold Arabic-style floral mehendi", description: "Big shaded Arabic florals with open space — striking and quick to apply." },
  { file: "IMG_2614.HEIC", title: "Arabic floral showcase", category: "Arabic", alt: "Palms with large shaded Arabic flowers held up to the camera", description: "Statement Arabic flowers across the palm and fingers." },
  { file: "IMG_2609.HEIC", title: "Twin mandala palms", category: "Traditional", alt: "Two palms with matching traditional mandala mehendi", description: "Classic centred mandalas with fingertip detailing." },
  { file: "IMG_8813.PNG", title: "Mandala in progress", category: "Traditional", alt: "Henna cone drawing a layered mandala on a forearm", description: "A layered mandala taking shape, line by line." },
  { file: "IMG_8816.PNG", title: "Forearm mandala", category: "Traditional", alt: "Artist's cone finishing a detailed mandala on a forearm", description: "Dense traditional mandala with jaal (net) borders." },
  { file: "IMG_2604.HEIC", title: "Butterflies & mandala", category: "Contemporary", alt: "Hands with a mandala palm and modern butterfly mehendi on the back of the hand", description: "A modern mix: traditional palm, playful butterflies on the back." },
  { file: "IMG_8815.PNG", title: "Portrait mehendi", category: "Contemporary", alt: "Artist drawing a woman's portrait in mehendi on a palm", description: "Portrait mehendi — a likeness drawn freehand in henna." },
  { file: "IMG_4705.JPG.jpeg", title: "Back mehendi", category: "Contemporary", alt: "Black-and-white photo of the artist applying a large mehendi design across a woman's back", description: "Statement back mehendi for parties and shoots." },
  { file: "IMG_4689.PNG", title: "Celebration laughs", category: "Events", alt: "Artist sharing a laugh with a guest while applying mehendi at an evening celebration", description: "Relaxed, joyful sessions that become part of the celebration." },
  { file: "IMG_4690.PNG", title: "Mehendi ceremony", category: "Events", alt: "Artist applying mehendi to a seated guest at a decorated mehendi ceremony", description: "Mehendi ceremony set-ups with guests seated comfortably." },
  { file: "IMG_4692.PNG", title: "Garden mehendi", category: "Events", alt: "Artist applying mehendi to a smiling woman wearing a flower crown", description: "Daytime garden mehendi for the bride's friends and family." },
  { file: "IMG_4704.JPG.jpeg", title: "At-home session", category: "Events", alt: "Artist applying mehendi to a client seated on a sofa at home", description: "We come to you — home sessions across Delhi." },
  { file: "IMG_4703.PNG", title: "Rooftop session, Old Delhi", category: "Events", alt: "Artist applying mehendi to a client at a rooftop table with Jama Masjid lit up behind them", description: "An evening session with a view of Jama Masjid." },
  { file: "IMG_4464.PNG", title: "Home service", category: "Events", alt: "Artist applying detailed mehendi to a client's hand resting on a cushion", description: "Careful, unhurried application in the comfort of home.", crop: { left: 0, top: 280, width: 1284, height: 2100 } },
];

const admin = db().prepare("SELECT id, email, name, role FROM users WHERE role = 'admin' AND disabled = 0 ORDER BY id LIMIT 1").get() as User;
if (!admin) throw new Error("No active admin user found.");

// 1) Import (or reuse) each photo.
const url = new Map<string, string>();
for (const p of PHOTOS) {
  const existing = db().prepare("SELECT file FROM media WHERE original_name = ? AND kind = 'image'").get(p.file) as { file: string } | undefined;
  if (existing) {
    url.set(p.file, `/media/${existing.file}`);
    continue;
  }
  const bytes = fs.readFileSync(path.join(src, p.file));
  url.set(p.file, await addMedia(admin, p.file, bytes, p.alt, { crop: p.crop }));
  console.log(`imported ${p.file}`);
}

const photo = (file: string) => PHOTOS.find((p) => p.file === file)!;
const design = (file: string) => {
  const p = photo(file);
  return { title: p.title, category: p.category, image: url.get(file)!, alt: p.alt, video: "", description: p.description };
};
const img = (file: string) => ({ image: url.get(file)!, imageAlt: photo(file).alt });
const ALL = PHOTOS.map((p) => design(p.file));
const FEATURED = ["IMG_4698.JPG.jpeg", "IMG_7605.PNG", "IMG_8815.PNG", "IMG_2613.HEIC", "IMG_8814.PNG", "IMG_4703.PNG"].map(design);
const CARD: Record<string, string> = {
  "Bridal Mehandi": "IMG_7605.PNG",
  "Party & Events": "IMG_4689.PNG",
  "Arabic Designs": "IMG_2613.HEIC",
  "Contemporary Art": "IMG_8815.PNG",
};

// 2) Placement rules per page: first section of a type → data patch.
type Rule = { type: string; patch: (d: Data) => Data };
const cards = (d: Data) => ({
  ...d,
  items: (d.items as Data[]).map((it) => {
    const f = CARD[it.title as string];
    return f ? { ...it, image: url.get(f)!, imageAlt: photo(f).alt } : it;
  }),
});
const PLAN: Record<string, Rule[]> = {
  "/": [
    { type: "Hero", patch: (d) => ({ ...d, ...img("IMG_4698.JPG.jpeg") }) },
    { type: "ServiceGrid", patch: cards },
    { type: "TextImage", patch: (d) => ({ ...d, ...img("IMG_4704.JPG.jpeg") }) },
    { type: "PortfolioGrid", patch: (d) => ({ ...d, items: FEATURED }) },
  ],
  "/about": [
    { type: "Hero", patch: (d) => ({ ...d, ...img("IMG_4703.PNG") }) },
    { type: "TextImage", patch: (d) => ({ ...d, ...img("IMG_4464.PNG") }) },
    { type: "PortfolioGrid", patch: (d) => ({ ...d, items: FEATURED.slice(0, 3) }) },
  ],
  "/services": [
    { type: "ServiceGrid", patch: cards },
    { type: "TextImage", patch: (d) => ({ ...d, ...img("IMG_8817.PNG") }) },
  ],
  "/services/bridal-mehndi": [
    { type: "Hero", patch: (d) => ({ ...d, ...img("IMG_4699.JPG.jpeg") }) },
    { type: "TextImage", patch: (d) => ({ ...d, ...img("IMG_8814.PNG") }) },
    { type: "PortfolioGrid", patch: (d) => ({ ...d, items: ALL.filter((x) => x.category === "Bridal") }) },
  ],
  "/services/party-event-mehndi": [
    { type: "Hero", patch: (d) => ({ ...d, ...img("IMG_4705.JPG.jpeg") }) },
    { type: "PortfolioGrid", patch: (d) => ({ ...d, items: ALL.filter((x) => x.category === "Events") }) },
  ],
  "/portfolio": [{ type: "PortfolioGrid", patch: (d) => ({ ...d, items: ALL }) }],
  "/pricing-and-booking": [{ type: "TextImage", patch: (d) => ({ ...d, ...img("IMG_8816.PNG") }) }],
};

// 3) Apply as a draft and publish it (one new revision per page).
for (const [pagePath, rules] of Object.entries(PLAN)) {
  const row = db().prepare("SELECT id FROM pages WHERE path = ?").get(pagePath) as { id: number } | undefined;
  if (!row) continue;
  const page = getPage(row.id);
  const content = JSON.parse(page.draft_json) as PageContent;
  for (const rule of rules) {
    const s = content.sections.find((x) => x.type === rule.type);
    if (s) s.data = rule.patch(s.data);
  }
  if (JSON.stringify(content) === page.draft_json) continue;
  const v = saveDraft(admin, page.id, page.draft_version, content);
  const n = publish(admin, page.id, v);
  console.log(`published ${pagePath} → revision ${n}`);
}

const leftover = (db().prepare("SELECT p.path, r.content_json FROM pages p JOIN page_revisions r ON r.id = p.published_revision_id").all() as { path: string; content_json: string }[])
  .filter((r) => r.content_json.includes("/art/")).map((r) => r.path);
console.log(leftover.length ? `pages still using placeholder art: ${leftover.join(", ")}` : "no placeholder art left on published pages");
