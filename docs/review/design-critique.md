# Mehendi Lagwao: design critique (visual design and polish)

Reviewed 2026-11-23 on the dev server (http://localhost:3000). This is a design director's read of every page against a premium, Sabyasachi / Van Cleef & Arpels standard. No project code was changed.

**Method.** Chrome DevTools, a separate tab. Desktop is 1440x900 at DPR 1. On home I scrolled the pinned film in 50px steps, with a screenshot about every 600 to 700px, then did the same through the services chapter. Mobile is 390x844 with mobile and touch emulation, on /, /services/bridal-mehndi, /portfolio and /contact. Sizes, natural image resolutions, section positions, tap targets and loaded fonts were measured in the page. Code read: `src/app/globals.css`, `src/components/site/Sections.tsx` and the font setup in `src/app/layout.tsx`.

**Kept, as approved (polish only):** the ivory doors with the logo, the full-screen film hero with nested zoom and word-by-word captions, the closing title card over the bride film, and the pinned "Four ways to wear it" chapter. **Not proposed (rejected before):** plain dark grounds without photographs, glow or grain grounds, a light ivory collage, stacked big names, a small framed video, paisley or lotus ornaments, jali, and gold outline lines.

---

## 0. Diagnosis: why the client "didn't like the final look"

The film hero is the best thing on the site. The rooftop at night, the lamps and the Jama Masjid behind them look authored, and nothing else in the category looks like it. The trouble starts when the film ends. Six root causes, in order of how much they cost:

1. **The stills are not from the films' world.** The films are lamplit night. Most stills are daylight haldi shots with pink, teal and yellow décor, phone snapshots and upscaled thumbnails. One CSS filter (`.hv-media img, .ti-media img, … { filter: saturate(0.74) sepia(0.08) … }`, globals.css:615) can't reconcile them, so the page swings from cinema to wedding album every screen.
2. **Draft and internal copy is live,** and the CSS promotes some of it to the signature Bodoni lead. Examples: "[Draft copy — artist biography and team details to be supplied by the client]" and "Fixed package prices will be added here once approved by the business."
3. **The signature is hidden.** The positioning is portrait and story mehendi. Yet the hero says "Bridal and celebration mehendi", no service is called Portrait, and the only portrait photograph is labelled "Contemporary Art: minimal lines, geometric forms".
4. **The inner pages leave the world.** Portfolio, Contact, FAQ and Terms open on plain dark with no photograph, which is the look the client already rejected. Below that sit stock web components: grey FAQ cards, a four-column numbered row and a boxed form.
5. **Mid-scroll states look broken.** Words rise on staggered timelines, so for most of the scroll headings and descriptions sit on staircase baselines. Two captions overlap during dives, and photographs travel as small rounded cards.
6. **The system drifts.** There are three spellings (Mehendi, Mehandi, Mehndi), three service taxonomies, two accent colours (gold and copper), three caption styles and four left edges. Every action is a 1px ghost outline, including the form's Send button.

None of this calls for a new concept. It calls for curation (pictures and words), discipline (one spelling, one taxonomy, one accent, one edge, one primary button) and finishing the transitions.

---

## 1. Site-wide systems

### 1.1 Photography and grade (the biggest lever)

| What fails | Evidence | Fix |
|---|---|---|
| Daylight haldi palette (hot pink, teal, yellow pom-poms) beside the night films | Same image used as the /services hero, bridal hero, home "Selected work" #1, testimonials backdrop and portfolio #1 and #2 | Retire the haldi set from every hero, chapter and feature slot; keep it in the gallery only. Build a hero-grade set of 10 to 12 stills that read as night or lamplight. Grade them **offline** (warm shadows, lifted blacks to about #0d0806, saturation pulled from pink and teal only). Don't use a global CSS filter: it greys skin and leaves the décor loud. |
| Phone screenshot with iOS UI on /about | `.ti-media` on /about shows "12:40 AM" and "Edit" from the iPhone photo viewer at the top of the frame | Replace it. If it must stay, re-export the original, not a screenshot. |
| Watermark burnt into the closing photograph | `.band-photo` (home, about, pricing, FAQ bands): "Aman…" signature bottom-right | Use the unwatermarked master. |
| Upscaled, soft images | /home `.ti-media` 494x615 natural shown at 710x884; `.sx-shot` 1089 to 1155px wide shown at 1440 to 1650px (then zoomed); party trio 417x274 and 547x360 shown at 375 to 487px (half resolution on any 2x screen); gallery thumbnails 166 to 360px wide | Minimum source: 2x the displayed CSS width. That is 2880px for full-bleed and 1000px for gallery cells. Anything smaller leaves hero and chapter slots. |
| Subject cropped out | /services/party-event-mehndi "Celebration laughs" (landscape 547x360 forced into a 3:4 lead slot) shows a purple wall and a forearm, with both faces cut off. Mobile chapter: the Party photo shows only the blurred purple wall | Choose portrait-native images for portrait slots. Set `object-position` per image (the admin needs a focus point field; `.hx-film` already does this by hand). |
| Off-brand styling in feature slots | Sunglasses on the bride (CTA band, "Garden mehendi"); the artist in sunglasses in 3 of 5 key frames | Choose frames where hands and henna are the subject. The brand is the work, then the artist. |
| Rounded reveal windows on square photographs | `@keyframes wk-window { from { clip-path: inset(22% 30% 22% 30% round 14px) } }` (globals.css:337); `.sx-shot { border-radius: 3px }` (199) | Square the window: `inset(22% 30%)` with no `round`. Rounded corners read as UI cards, and everything else on the site is full-bleed and square. |

### 1.2 Typography

| What fails | Fix (selector) |
|---|---|
| **Inverted hierarchy.** The home `h1` `.hx-title` tops out at `4.25rem` (68px), but `.wk-title` "Selected work" is `--step-display` (80px), `.ti h2` reaches 72px and the FAQ `h1` is 80px. A section label outranks the brand's opening line. | Let the hero title own the top step: `.hx-title, .hv-title { font-size: clamp(3rem, 1.6rem + 3.6vw, 6rem) }`. Cap section heads at `--step-head` (`.wk-title`, `.ti h2`). Keep `--step-display` for inner page titles only. |
| **Tracked uppercase everywhere.** `letter-spacing: 0.2em; text-transform: uppercase` on `.btn`, `.menu-btn`, `.hdr-cta`, `.link-more`, `.cap small`, `.quote footer`, `.filters button`, `.site-footer ul a`, `.ft-brand span`, `.brand-by`, `.lb-cat`, `.panel-copy h3`: at least 12 roles. Spaced capitals lose value when everything wears them. | The globals.css header says spaced capitals are "only for navigation and actions": enforce that. Set captions, attributions, filters, footer links and the footer tagline in sentence case Jost at 15px, `letter-spacing: 0`. `.panel-copy h3` goes to Bodoni, matching the home chapter's `.sx-name`. |
| **Paragraph-length title card.** `.hx-coda-text`: "Transforming tradition into elegance: bridal, portrait and party mehendi, drawn freehand in Delhi." That is 4 lines at 68px over a busy frame, plus a cliché opening. | One line of 6 to 9 words, for example "Portrait and story mehendi, drawn freehand in Delhi." `max-width: 18ch`. |
| **Generic headings.** "Our services", "Our gallery", "Selected work", "Frequently asked questions", "Planning a celebration?", "Book your appointment" (repeated word for word in the lead under it). | Rewrite from the subject (sample directions to confirm with the client): "Four ways to wear it" (already good), "The work", "Before you book", "Tell us the story", "Your date, your story". |
| **Redundant voice stack in `.ti`.** Muted sans body, then Bodoni lead (`.ti .prose p:last-child`), then italic Bodoni `.statement`, then a button. On home the italic repeats the heading ("Every curve tells a story" / "Every curve tells a story, every detail holds meaning."). | Two voices only: heading and one paragraph. Drop `.statement` where it repeats the heading. |
| **Auto-promotion of the last paragraph.** `.ti .prose p:last-child:not(:first-child) { font: … var(--serif) }` (globals.css:284) styles whatever comes last as the signature, including the internal note on /pricing-and-booking. | Make the lead opt-in, from the CMS (`d.lead`) or a marker in the Prose format, not positional. |
| Muted grey for most running text | `.ti .prose p`, `.sec-head p`, `.steps p`, `.faq details > div`, `.lead` all use `--muted #b8ab9e`. On a dark luxury page this reads unfinished. Use full ivory for running text and keep muted for metadata. |
| Bodoni numerals in contact details | `.contact-list a` is Bodoni at 26px. The hairline "1" and "0" in "+91 98185 00471" read thin and the "1" looks like an "l". Set phone and email in Jost with `font-variant-numeric: tabular-nums`. |

### 1.3 Colour

- **Two accents fight.** `--gold #c9a15a` (focus ring, `.prose li::marker`, `.steps li::before` numerals, `.filters` underline, `.nav a[aria-current]`, caret) against `--copper #d0803c` (the by-line and the henna stain). Merge them into copper and delete `--gold`. Copper is the films' henna; gold makes it look like a template's "premium" accent.
- `--maroon` survives only as the photo-less `.band` fallback. Keep it for that fallback only and never show it beside a photo band.
- `.faq details`, `.form-card` and `.facts` use `--surface #1a120e` as grey slabs. On the night ground they read as SaaS cards. See 2.7 and 2.8.

### 1.4 Spacing and rhythm

- **Dead black voids.** `.sec { padding-block: var(--section) }` is 128px top and bottom, so two dark sections in a row leave 256px of nothing. `.ti-media::after` also dissolves the photo into the night, so the edge disappears. Home, between "Every curve…" and "Selected work", has about 300px of pure black; /about's full-page capture shows several screen-high voids. Fix: `.sec + .sec { padding-top: 0 }` or `--section: clamp(64px, 6vw, 112px)`. Let a section end on a hard photo edge, not a fade: remove the top and bottom fades in `.ti-media::after` and keep only the side fade.
- **Rhythm is flat.** Every section is "dark ground plus heading plus block". Alternate full-bleed photo sections (film, chapter, kind words, band) with contained text sections, and never put two text-only sections in a row (/services/bridal-mehndi stacks Steps, then work, then FAQ, then form).
- **Four left edges.** The header and most content sit at x=57. `.contact { max-width: 1280px; margin: 0 auto }` puts the contact column at x=73. `.faq { max-width: 820px; margin: 0 auto }` starts at x=303, `.legal` at x=328, and `.sec-head` is centred. Pick left-aligned headings on the page margin, then let narrower measures hang off that edge (`margin-left: var(--margin)` with `max-width`, not `margin: auto`).
- **Centred and left alignment flip** from section to section (centred Steps, then a left-aligned "Recent bridal work" heading, then a centred FAQ, then a left-aligned form). Left-align by default and keep centring for the coda and the closing band.

### 1.5 Calls to action

- Every action is a 1px outline: `.btn`, `.btn-line`, `.band .btn` and the form submit. The most important object on the site, "Send enquiry", is the faintest. Fix: `.btn { background: var(--ivory); color: var(--night); border-color: var(--ivory) }`, with hover moving to copper. Keep `.btn-line` (ghost) for secondary actions and `.link-more` for tertiary ones.
- **Duplicated actions.** The header shows ENQUIRE, then the hero shows ENQUIRE and SEE THE WORK, and the last film caption repeats both (`i === chapters.length - 1 && <div className="hx-cta">`). Keep one action pair on the first screen. In the last caption, a single "See the work" link is enough because the header carries Enquire.
- **No WhatsApp action**, in a market that books on WhatsApp. Add "Message on WhatsApp" (`https://wa.me/…`) as the secondary action beside Enquire on /contact, the service pages and the band.

### 1.6 Header

- The centred lockup (64px monogram plus a 30px spaced name plus a copper by-line) is handsome. Over the film it is a white bitmap (`filter: brightness(0) invert(1) drop-shadow(...)`, globals.css:666). Over busy frames (the bride's painted arch, the Jama Masjid minaret on mobile) it loses edge, and on the bridal hero it sits on the bride's head and flowers. Fixes: deepen the top scrim from `.hx-stage::before` 0.55 to 0.7 over 30%; use an SVG mark that takes `currentColor` (no filter); set `object-position` so heads clear the top 120px.
- An 88px bar with a 1px `border-bottom: 1px solid var(--line)` on every inner page. A step in tone separates it better than a rule: drop the border and use `background: #120b08`.

### 1.7 Footer

The footer is a centred sitemap: logo, name, copper tagline in spaced capitals, nine spaced-capital links mixing pages with social networks, the contact line and legal links. It repeats the header's lockup and ends without a close. Fix: make it a closing credit. Set the name at full measure in Bodoni (`.ft-brand` at about 6vw, no monogram), with two short columns under it (pages, then contact with WhatsApp first). Social links go in sentence case on their own line. Remove `border-top` on `.site-footer` so the band's photograph meets the night without a line.

### 1.8 Motion polish (the approved concepts)

- **Staggered word rise reads as broken type.** `:is(h1,h2) .wr > span { animation: wr-rise … animation-range: entry calc(10% + min(var(--i)*5%,30%)) … }` (globals.css:340) and the services chapter's description stagger mean almost every scroll frame shows words on different baselines ("Full bridal hands and feet with" climbing in a staircase). On a luxury page type should arrive by **line**, not by word, and finish within the first 15% of a section's entry. Use the line masks you already have (`.split-line`, `.hx-ln`) and a single range: `entry 0% entry 60%`.
- **Caption overlap during dives.** During the second dive "For the bride," rises while "the story / she wants told" is already set, so two half-lines overlap (screenshot at scroll 2000). Start the next caption only after the previous `--lift` reaches 1, so captions never share the screen.
- **The craft film opens as a pale slab.** The 4K white-henna clip has a cold grey studio ground, so its portrait window opens over the night rooftop as a light grey rounded rectangle. Warm and darken that film (re-grade the file, or put a warm multiply layer on `.hx-film[data-i="1"]::after`), and start its window on a darker frame.
- **The services chapter shows two headlines at once.** "Four ways to wear it" stays pinned at the top while each service name arrives at 84px. After the first service, shrink `.sx-head` to a 15px index label or fade it out, so each screen has one dominant line. Make the description wait for its name: today it appears first and the name rises into it ("Arabic D…" clipped above a finished paragraph).
- **Reveal windows** travel as small cards for most of the scroll: `animation-range: entry 0% cover 40%` on `.wk .trio .ph` and `.sheet-item .ph`. Finish by `entry 100%` so a photo is whole when it is fully on screen.

---

## 2. Page by page

### 2.1 Home (/)

**Opening doors and first film.** The concept works. Polish:
- The title appears about 4 to 7 seconds after load (doors at 1.5 plus 1.55s, letters, then the 4s fallback). The first screen shows only the film and two buttons for about 2s. Bring `.hx-title` in with the doors' parting (about 2.6s), not after.
- "Bridal and celebration mehendi" could be any studio. Lead with the signature (portrait and story). Set it larger (see 1.2); at 68px it floats like a caption, not a title.
- A faint hairline artefact shows at the left of y≈645 during load: the letter masks before SplitText runs. Hide `.hx-copy` until fonts and split are ready (`visibility: hidden` until `.is-split`).
- The actions repeat the header (see 1.5).

**Dives (craft, then bride).** See 1.8: the pale craft window, the caption overlap, and the bride film where the artist's bearded face fills the left half and the henna hands sit at the bottom under the actions. Move `object-position` for `[data-i="2"]` so the hennaed hands sit in the middle band on wide screens, and keep the caption over the darker left side.

**Coda.** It works as a device; the copy is too long (see 1.2). Raise `.hx-shade` toward 0.5 during the coda so ivory doesn't sit on the bride's jewellery and the artist's glasses.

**"Four ways to wear it" (pinned chapter).**
- The pictures don't match the names. "Bridal Mehandi" is shown with haldi décor hands, "Party & Events" with a purple-lit snapshot, and "Arabic Designs" with a woman's face lit by flash (the henna is secondary and upscaled). "Contemporary Art" is shown with a **portrait** drawing while the copy says "minimal lines, geometric forms".
- Rename and reorder. Lead with **Portrait & story mehendi** (the portrait frame is the strongest still on the site), then Bridal, Arabic and Party. Pair each with a night-graded close-up of that style.
- Spelling: "Mehandi" here against "Mehendi" in the brand. See 2.10.
- `.sx-index` is 15px Jost and the active state differs only by colour. Add the copper progress fill under the active item and set the index at 16px.
- The progress bar `.sx-bar` is a full-width 2px line; keep it, but run it in copper rather than ivory so it reads as progress, not a rule.

**"Every curve tells a story" (`.ti`).** The photo is a casual living-room snapshot (striped kurta, floral cushion, sofa), 494px wide shown at 710px. The heading is repeated by the italic statement, and the body copy is generic ("Rooted in tradition and elevated through artistry"). The lead ("Our signature is portrait and story mehendi…") is the best sentence on the site: promote it to the paragraph under the heading and delete the rest. Use a lamplit close-up of a portrait in progress.

**"Selected work" (`.wk`).** The editorial offset trio is a good idea. Two of the three images are haldi-décor, and two repeat images already used in the chapter (elbow-length arms and the portrait). Use three images not seen earlier on the page, all night-graded, with one portrait piece as the tall lead. The intro sits alone at the far right column (`.wk-head p { justify-self: end }`) with nothing under it; put it under the title. About 300px of pure black sits above the heading (see 1.4).

**Kind words (`.kw`).** Four short anonymous quotes ("BRIDE") take 2,594px of scroll over a dimmed haldi photo. Anonymous praise on a luxury site reads invented. Use two or three reviews with first name, occasion and month (from Google or Instagram reviews, with permission), behind a night close-up of hands, and set `.quote { min-height: 48svh }`.

**Closing band (`.band.has-photo`).** "Planning a celebration?" is generic. The photograph is daylight garden with a watermark, a sunglasses bride and a grey cast from `rgb(13 8 6 / .6)` over a bright frame, so it reads muddy, not night. Use a darker lamplit frame. The 18px support line under an 80px heading is too small a step: set it at `--step-lead`.

**Footer.** See 1.7.

### 2.2 /about

- **Hero:** "The artist", 68px, over the Jama Masjid dome at night with no artist visible. Either use a portrait of Aman Gupta at work in the same lamplit world, or retitle to the place. The title is smaller than the page's section heads (see 1.2).
- **Statement (`.hv-statement`):** the stain animation leaves most words copper or brown for much of the scroll; it should finish ivory within the first third of its view.
- **"Tradition, drawn by hand" (`.ti`):** the photograph is an **iPhone screenshot** (status bar time "12:40 AM" and "Edit" visible) and must go. The draft placeholder "[Draft copy — artist biography and team details to be supplied by the client]" is rendered as the Bodoni signature lead. Remove it before anyone sees this page. The four-bullet list with gold markers is a features list on an artist's biography page; replace it with two paragraphs of real biography.
- **"A few favourites":** this repeats the home trio and its images, so the about page has no work of its own. Show three portrait or story pieces with a line on each piece's story (whose wedding, what it shows).
- **Band:** same watermarked photo as home.

### 2.3 /services

- **Hero:** "Our services" over the haldi bride (the third time this image appears on the site). Use the portrait close-up or a night bridal-hands shot.
- **Statement:** "Choose a service to see what's included, or send us an enquiry…" is instructions, not a statement. Cut it, or replace it with the positioning line.
- **Panels (`.panels`, `.panel-copy`):** the panel titles are Jost in spaced capitals (`.panel-copy h3`), while the same services on home are Bodoni (`.sx-name`): same content, two type systems. The centred copy over hot pink and purple photos has a weak scrim (`linear-gradient(to top, rgb(20 14 10 / .6), … 55%)`), so the 14px description fails over bright décor. Switch to Bodoni names, left-aligned bottom copy, scrim at 0.8 over the bottom 45%, and night-graded photos.
- **"Not sure which style?"** The photograph (full hands, warm) is the right kind. The list names Bridal, Arabic, **Traditional** and Contemporary, a fourth taxonomy (see 2.10). Make the names links to the matching portfolio filter.
- **Form:** see 2.6.

### 2.4 /services/bridal-mehndi

- **Hero:** the bride covering one eye with hennaed hands (the name "Chirag" drawn in) is a strong picture, but its décor is haldi daylight, and the header logo sits on her head and flowers. Shift `object-position` down about 15% and deepen the top scrim.
- **"Your story, in henna":** contains "[Draft copy — confirm inclusions with client]". Remove it. "Hidden initials and portrait motifs" and "Doli, baraat and wedding-story scenes" are the signature; give them a picture, not a bullet.
- **"What to expect" (`.steps`):** four centred columns with gold Bodoni numerals on bare night: the most templated block on the site. It is a real sequence, so numbering is legitimate, but render it as a left-aligned horizontal row on the page margin with copper numerals, set beside a full-height photograph of a consultation or a drawing. On mobile it is a 908px centred stack. Make it a compact left-aligned list.
- **"Recent bridal work":** the same haldi shots again. Use bridal night work.
- **FAQ (2 items):** grey cards (see 2.7). Two questions don't need a section heading at 80px: fold them into the page above the form.
- **Form:** see 2.6.
- **Mobile:** the title and the two actions sit on top of the hennaed hands, the subject of the picture. Move `.hv-copy` up on phones or crop the hands higher.

### 2.5 /services/party-event-mehndi

- **Hero:** the `h1` "Party mehendi" was present but invisible at load in the text read (word animation); confirm it renders without motion.
- **"Perfect for":** a four-item text list with no picture.
- **"How we plan it":** the same steps template as bridal, but three steps.
- **"From recent celebrations":** the lead "Celebration laughs" crops both faces out (547x360 landscape in a 3:4 slot), and all three images are 417 to 547px wide. Replace them, or use these images only at their native ratio.
- Captions repeat "Events" under each image. A category that is the same for every item is noise: remove `.cap small` when it equals the page's own service.

### 2.6 /contact (and the form on every service page)

- **First screen:** plain dark with no photograph (rejected direction). The `h1` "Book your appointment" sits at `--step-head` (`.contact-copy h1`, 32 to 56px), smaller than other pages' titles, and the lead starts "Book your appointment today for beautiful Mehandi designs", repeating the title in sales voice.
- **Fix:** open with a photographic hero at about 60svh (hands mid-drawing at night), then the two columns. Lead with "Message on WhatsApp" and the phone number as Jost tabular figures.
- **Form (`.form-card`):** a grey box of 1px-outlined fields with a native select and a ghost submit reads as a SaaS form. Polish: no card (fields straight on the night ground), bottom-border-only fields (`border-width: 0 0 1px`; the 3:1 `--field-line` stays), Jost at 17px, and a **filled** ivory "Send enquiry". The select options use "Mehandi" and the home taxonomy, a fifth naming.
- **Alignment:** `.contact` is centred at max 1280px, so its left edge is x=73 against the page's 57 (see 1.4).
- **Mobile:** the form starts 1,145px down, after the lead, four contact rows and a portrait photograph (`.contact-photo`). On phones move the photo after the form and put the WhatsApp button above the fold.

### 2.7 /faq

- **First screen:** plain dark again. "Frequently asked questions" at 80px over two lines takes half the screen for six questions.
- **Fix:** a short photo hero (about 50svh, a night close-up of a stain developing, which suits "How do I get the darkest colour?") with the title "Before you book".
- **Accordion (`.faq details`):** grey `--surface` slabs with 8px gaps. Remove the background and separate questions with 24px of space and the `+` mark. Questions in Bodoni at `--step-lead` are good. Answers in muted grey at 62ch are too faint: use ivory.
- Two sections, "Frequently asked questions" and "Caring for your mehendi", each with a centred heading, then the band. That is fine structurally once the cards go.

### 2.8 /pricing-and-booking

- **Statement:** ends with "[Draft copy]".
- **"What shapes your quote":** the last paragraph, "Fixed package prices will be added here once approved by the business.", is an internal note styled as the Bodoni signature (see 1.2). A pricing page with no price reads evasive at luxury level. Either publish "from" prices per service or rename the page "Booking" and fold the quote factors into it.
- **Booking steps:** the third copy of the steps template.
- **"Booking policies":** two grey FAQ cards.
- **Image:** the white-henna sleeve with the cone is good, but it is cut by the `.ti-media::after` top and bottom fade into black, and its right edge stops short of the viewport on desktop (scrollbar gutter plus negative margin). Let it bleed (`margin-inline-end: calc(-1 * var(--margin))` should account for `scrollbar-gutter: stable`).

### 2.9 /terms

- "Pending client/legal approval" and "Content migration pending" are live. This must not ship.
- The text page is otherwise fine: a 68ch measure at 18.85px ivory. Its left edge (x=328) is centred while the header is at 57. Align the column to the page margin with `max-width: 68ch`, and give the title a short photographic band, or keep it plain since legal pages may stay quiet. The rest of the site must not be plain.

### 2.10 Consistency across pages

| Item | Current variants | Pick one |
|---|---|---|
| Spelling | Brand "Mehendi Lagwao"; headings and options "Bridal Mehandi"; FAQ "mehndi"; page titles "Mehandi FAQ", "Mehandi Services in Delhi"; URL slug "bridal-mehndi"; email domain "mehandilagwao" | "Mehendi" in every visible word. Slugs and domain can stay for SEO, but titles and copy match the brand. |
| Services | Home chapter: Bridal / Party & Events / Arabic / Contemporary Art. /services list: Bridal / Arabic / **Traditional** / Contemporary. Portfolio filters: Bridal / Arabic / Traditional / Contemporary / Events. Form select: the chapter's four plus "Not sure yet". **Portrait: none.** | One list everywhere: Portrait & story, Bridal, Arabic, Party & events (plus Traditional if the client wants it, then in all five places). |
| Captions | Home trio: Bodoni roman, left-aligned, sentence-case Jost category. Portfolio: Bodoni italic, centred, spaced-capital category. Panels: Jost spaced capitals. | Home trio style everywhere (`.wk .cap`). |
| Accent | Gold #c9a15a and copper #d0803c | Copper. |
| Page openings | Film (home), photo `.hv` (about, services, service pages, pricing), plain dark (portfolio, contact, FAQ, terms) | Photo opening on every public page. Legal may stay plain. |

---

## 3. Top 20: the changes that would most raise perceived quality

1. **Remove every draft and internal line from live pages** (About biography placeholder, Bridal inclusions note, Pricing "[Draft copy]" and "prices will be added…", Terms "migration pending"). Make the Bodoni lead opt-in instead of `.ti .prose p:last-child`.
2. **Re-curate and offline-grade the stills to the films' lamplit night.** Retire the haldi pink, teal and yellow set from hero, chapter and feature slots. Remove the iPhone screenshot (/about), the watermarked band photo and the sunglasses frames. Require 2x resolution (home `.ti-media` 494px, party trio 417px, chapter 1100px at 1650px).
3. **Put the signature on screen:** a portrait and story hero line, Portrait & story as the first chapter service (its photo is currently mislabelled "Contemporary Art: minimal lines"), and a one-line coda.
4. **One filled primary button** (ivory `.btn`, night text) for Enquire and Send. Keep ghosts for secondary actions, add WhatsApp, and stop repeating Enquire three times on the first screen.
5. **Every public page opens on a photograph.** Portfolio, Contact and FAQ open on plain dark today, the look the client already rejected.
6. **Finish the transitions:** line-level reveals instead of staggered words, no caption overlap in the dives, descriptions after names in the chapter, and reveal windows whole by `entry 100%`.
7. **Cut the coda to one line of 6 to 9 words** and deepen the dim beneath it.
8. **Warm and darken the craft film** so its window doesn't open as a pale grey slab in the night.
9. **One spelling, "Mehendi",** in every heading, service name, option and page title.
10. **One service taxonomy** across the chapter, /services, "Not sure", portfolio filters and the form select.
11. **Fix the inverted type scale:** the home `h1` (68px) is smaller than "Selected work" (80px) and the FAQ title. Hero titles own the top step and section heads are capped.
12. **Close the dead voids:** collapse `.sec + .sec` padding (256px of black today) and end sections on hard photo edges, not fades.
13. **Replace stock components:** grey FAQ cards, centred four-column gold numerals and the boxed form become open lists, a left-aligned photo-led sequence and fields on the night ground.
14. **Spaced capitals for nav and actions only.** Captions, attributions, filters, footer links, the tagline and panel titles go to sentence case or Bodoni.
15. **One accent:** fold `--gold` into copper (focus ring, bullets, numerals, nav current, filter underline).
16. **Named, dated testimonials,** fewer of them, in a shorter section; replace anonymous "BRIDE".
17. **Square the reveal windows** (`wk-window` `round 14px`, `.sx-shot` 3px radius) to match full-bleed square photography.
18. **One left edge:** `.contact` (x=73), `.faq` (303) and `.legal` (328) align to the page margin (57). Left-align by default and centre only the coda and the band.
19. **Header and footer polish:** the logo clears subjects' heads (bridal hero), with a stronger top scrim and an SVG mark. The footer becomes a closing credit, not a spaced-capital sitemap, with no border line above it.
20. **Mobile:** the contact form above the photo (it starts 1,145px down today), filter tap targets from 33 to 44px, the chapter index on one line, more scroll per service (Party flashes past), and the title off the lit minaret.

---

## 4. Heuristics (critique skill, abbreviated)

Method: ⚠️ DEGRADED: single-context. The critique skill asks for two isolated sub-agents and the `impeccable detect` CLI. I was asked to work alone in one browser tab, and no `impeccable` detector was run, so this is Assessment A only, with measured browser evidence standing in for B.

| # | Heuristic | Score | Key issue |
|---|---|---|---|
| 1 | Visibility of system status | 3 | The chapter progress bar is good; the hero title is invisible for about 4 to 7s |
| 2 | Match with real world | 2 | Three spellings and five service taxonomies; Portrait mislabelled |
| 3 | User control | 3 | Pause control exists for keyboard (focus only); long pinned scroll with no skip |
| 4 | Consistency and standards | 1 | Captions, panels, accents, edges and page openings all diverge |
| 5 | Error prevention | 3 | The form is clear that an enquiry is not a booking |
| 6 | Recognition over recall | 3 | Index and nav labelled |
| 7 | Flexibility | n/a | Marketing site |
| 8 | Aesthetic and minimalist | 2 | The film is excellent; stills, stock components and voids drag it down |
| 9 | Error recovery | n/a | Form errors not exercised |
| 10 | Help | 3 | FAQ present but thin |
| **Total** | | **20/32 (63%)** | Acceptable: significant work before it feels premium |

**Persona red flags.** *Bride planning at night on a phone (Casey):* the form is 1.35 screens down, there is no WhatsApp, and filter targets are 33px. *First-time visitor (Jordan):* sees "Bridal and celebration mehendi", never learns the studio's speciality is portraits until the fourth chapter service, which is mislabelled. *Luxury client comparing to Sabyasachi:* hits a phone screenshot, a watermark and "[Draft copy]" on /about and leaves.

---

## 5. Per-skill receipt

All 17 skills were loaded with the Skill tool; none failed. "Applied" lists which checklist items shaped findings.

| Skill | Loaded | Applied | Not run / limits |
|---|---|---|---|
| frontend-design | yes | Subject-grounded critique; avoid template typographic tells (spaced-capital labels, accent words); one bold moment (the film) and quiet surroundings; copy written from the user's side (generic headings, "Submit"-style vagueness). | No design plan or build: review only. |
| taste-skill | yes | House rules: no tiny tracked labels, no thin rules (header and footer borders), no shadows on things at rest (text-shadow only on photos, fine), no cards (FAQ, form); every section a poster; headlines two lines or fewer (coda fails); full ink for running text (muted grey fails); equal margins and one left edge; real pictures at quality. | `scripts/inspect.mjs`, `lint.mjs` and `scenes.mjs` not run; DevTools screenshots used instead. |
| redesign-skill | yes (it loads the same tasteskill v2 text) | "Review stops here" path: record the before, list findings with measurements, name the top changes. Order of work (type, colour, frame, states, stock components) mirrored in the Top 20. | Same scripts not run. |
| critique | yes | Heuristic table, design-specificity verdict (film specific; inner pages interchangeable), personas, P-severity via Top 20 ranking. | Degraded single context; `impeccable detect` and live-server overlay not run; no snapshot persisted; no questions asked (handed to the caller). |
| design-review | yes | Ten-dimension rubric with real numbers: tap targets 33px, image natural and display sizes, left edges 57/73/303/328, type sizes 68 and 80px. | Anonymous usage ping and Pro mode not used (external call, no licence). |
| polish | yes | Drift classified: missing token (accent, primary button), one-off implementation (panel titles, captions), conceptual mismatch (taxonomy, page openings), local defect (placeholders, crops). | No fixes applied (review only). |
| refactoring-ui | yes | Hierarchy by weight and colour, not only size; one primary action solid, secondary outline, tertiary link; more space around groups than within; never grey text on colour (muted copy on photos); emphasise by de-emphasising (chapter heading). | — |
| better-typography | yes | Heading sizes descend with level (home h1 inverted); spaced capitals only on small labels with purpose; measure caps OK (68ch legal, 44ch body); tabular numbers for the phone number; checked loaded faces (Bodoni Moda normal and italic declared in layout.tsx; italic loads on demand). | Not verified at 200% zoom or 320px. |
| better-layout | yes | Group with space, not lines or slabs; shared alignment edges; one primary action per view; content bleeds and controls float (pricing photo short of the edge); hold structure (chapter index wraps on mobile). | RTL not applicable; 320px not tested. |
| rad-spacing | yes | Nested spacing must step: section gap (256px dark-to-dark) exceeds any meaningful grouping and flattens hierarchy; recommend collapse to one `--section` between siblings. | Figma steps not applicable (code site). |
| subtractive-design | yes | Cut: repeated hero actions, italic statement repeating the heading, instruction statement on /services, "Events" captions, monogram repeated in footer, steps template ×3. | — |
| interaction-design | yes | Purposeful motion: reveals should finish early; transitions must not show broken intermediate states; reduced-motion paths exist (good). | Reduced-motion rendering not re-captured. |
| make-interfaces-feel-better-jakubkrehel | yes | Concentric and consistent radius (round 14px windows against square photos), scale on press (0.97 present, fine), `transition: all` absent (good), optical alignment (coda sits high), hit areas (33px filters). | 10%-speed animation replay not done. |
| feel | yes | Checked the hero dive for interruptibility and continuity (scrub tied to scroll, fine); no hand-picked-duration findings raised because the approved motions are scroll-scrubbed. | `scripts/audit.mjs` and rig not run; skill's physical model not applied to a review. |
| delight | yes | Delight thesis: the henna stain (pale paste, copper, ivory) is the right product-specific moment; recommend it on the form's success state instead of more scroll effects. | — |
| ecc:frontend-design-direction | yes | First viewport communicates the object (film yes; inner pages no); assets carry the subject (haldi shots don't); text fit on mobile checked. | Evidence JSON and `check-evidence.js` not produced. |
| regards-art-direction | yes | Material rules: colour as whole fields (photos, not slabs); every section a poster; reference test against Sabyasachi and VCA (night, restraint, one voice). | regards MCP tools not connected; no specimen searches run. |

**Not verified:** 200% zoom, 320px width, keyboard tab order through the pinned chapter, reduced-motion screenshots, form error states, DPR 2 and 3 sharpness (inferred from natural widths), the production build (`next build`).
