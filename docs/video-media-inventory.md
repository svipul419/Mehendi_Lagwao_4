# Video media inventory (branch `video-media`)

One row per still-image slot on the public site, as served from `src/content/site.json` on `main` (dd59617).
"What it shows" was decided by looking at the files (frames pulled with ffmpeg), not from their names.

**Status key**

- **Replaced**: the slot now plays the clip. Autoplay, muted, loop and playsinline were checked in Chrome at 1440, 820 and 390 px.
- **Plays now**: the item already had a film, which opened in the lightbox. Its tile now plays that film instead of showing the poster.
- **Kept: hero**: the protected Hero section (`Hero` case in `Sections.tsx`). It stays as on `main`.
- **Kept: no fitting footage**: the caption names a specific design or scene that no source clip shows. Copy changes are out of scope, so the photo stays.
- **Kept: logo/icon**: a graphic, not a photograph.
- **Not rendered**: in the data but never shown. A featured row shows only its first 6 items.

All replacement videos fill their slot with CSS `object-fit: cover` and the same box, aspect ratio and object-position as the photo they replace (`src/components/site/clip.css`).
No clip was cropped or scaled in the encode. The photos' CSS colour filter is not applied to the films, because the clips carry their own grade.

## Clips used

Clip IDs: the encodes in `public/video/` come from `scripts/prepare-video-media.sh`. The `/media/new/` clips are the client encodes already on `main`, left unchanged.
"Footage" names the original recording, so cuts of the same recording can be traced.

| Clip | Source file (ML_Video) | Footage | What it shows | Size (px) | Length |
|---|---|---|---|---|---|
| bridal-ceremony-home | video/service-bridal-ceremony.mp4 | grabfy-DZ9_zJUBUis (wide shot) | Bride's hands and feet being decorated at home, family round her, flower arch | 720×1280 | 9.0 s |
| bride-hands-cushion | video/hero-bride-hands.mp4 | grabfy-DZ9_zJUBUis (close shot) | Bride's forearms and hands in full bridal mehendi on a quilted cushion | 720×1280 | 11.0 s |
| party-flower-arch | video/service-party-events.mp4 | grabfy-DYYoTayhkS- | Artist and guest in a red lehenga under a pink flower arch, evening | 720×1280 | 10.0 s |
| arabic-palms-candlelit | video/service-arabic-palms.mp4 | grabfy-DSVXBBIAcjI (palms shot) | Woman holding up hands with bold Arabic florals, photo wall behind | 720×1280 | 4.2 s |
| arabic-hand-lamp | video/signature-arabic-lamp.mp4 | grabfy-DSVXBBIAcjI (lamp shot) | Hand with bold florals turning under a glowing glass lamp | 720×1280 | 8.8 s |
| bride-hands-to-face | video/signature-bridal-hands.mp4 | (yellow-dress session, as grabfy-DQyTE35j86T) | Woman holding both finely hennaed hands in front of her face | 720×1280 | 8.9 s |
| peacock-palm-pair | video/work-traditional-palm.mp4 | grabfy-DYwWtchBPPn | Peacock being drawn on one palm beside a finished floral palm | 720×1280 | 11.0 s |
| portrait-back-hand | video/signature-portrait.mp4 | grabfy-DC0wKfLTxTX | A woman's portrait drawn in mehendi on the back of a hand | 720×1280 | 10.0 s |
| wedding-story-arm | video/signature-wedding-story.mp4 | grabfy-DCv4-XXz0bF | Forearm in bridal mehendi with bride and groom figures | 720×1280 | 5.9 s |
| wedding-moments | video/contact-wedding-moments.mp4 | (montage, no grabfy original) | Raised pink-lit palms, hands with rose petals, lamplit hand | 720×1280 | 13.0 s |
| arm-panorama | video/footer-name.mp4 | grabfy-DSPJIm8AQYN (finished, landscape) | Full elephant-and-palanquin arm, slow pan along it | 1280×560 | 7.6 s |
| hand-on-cushion | video/hero-hand-cushion.mp4 | (no grabfy original) | Hand with bold floral mehendi on a dark cushion, low-key light | 1080×1920 | 6.5 s |
| studio-stations | video/about-3-left.mp4 | grabfy-DITUE6tzQn9 (one shot) | Studio interior: mirrored stations, ML monogram on the wall | 576×720 | 9.0 s |
| bridal-feet | video/work-bridal-feet.mp4 | grabfy-DgKK2jfBD9s | Both feet in intricate bridal mehendi on a gold cushion | 720×1280 | 10.0 s |
| monument-session | video/about-monument.mp4 | grabfy-DTMru9UgeG2 (opening shot) | Artist and client on the grass before a red-stone Mughal tomb | 576×720 | 9.0 s |
| peacock-arm | video/work-peacock.mp4 | grabfy-DTMru9UgeG2 (arm shot) | Cone drawing a detailed peacock on a forearm | 720×1280 | 11.0 s |
| minimal-vine | video/work-minimal-vine.mp4 | grabfy-DYEVIwLhX1a | Fine minimal vine drawn across the back of a hand | 720×1280 | 11.0 s |
| home-session-palm | grabfy-DY_41WGBpUB-1.mp4 | grabfy-DY_41WGBpUB | Client at home talking and smiling as her palm design is finished | 720×1280 | 32.1 s |
| stage-ceremony | grabfy-DUh0R7dASYy-1.mp4 | grabfy-DUh0R7dASYy | Artist applying mehendi to a guest in pink on a flower-decked stage | 720×1280 | 20.2 s |
| black-canvas-mandala | (existing `/media/new/`) | grabfy-DG3IGzbuz8b | Artist painting a white mandala on black canvas, outdoors | 720×1280 | 11.9 s |
| bridal-arm-sleeve | (existing `/media/new/`) | grabfy-DCv4-XXz0bF | Full-sleeve wedding-story arm being drawn | 720×1280 | 28.6 s |
| palanquin-elephant-arm | (existing `/media/new/`) | grabfy-DSPJIm8AQYN | Elephant-and-palanquin arm from first line to last | 720×1280 | 25.5 s |
| chandelier-bride | (existing `/media/new/`) | grabfy-DHYWbIYTQ_F | White henna arms raised under a chandelier | 720×1280 | 12.4 s |
| candlelit-bridal-hands | (existing `/media/new/`) | grabfy-DSVXBBIAcjI (whole clip) | Candlelit hands, lamp, palms | 720×1280 | 6.7 s |
| hand-portrait-in-progress | (existing `/media/new/`) | grabfy-DC0wKfLTxTX (whole clip) | Portrait on the back of a hand, drawn line by line | 720×1280 | 90.1 s |

Not used anywhere: `video/bridal-film.mp4`. It is the same footage as hero film `f5b9c106` (the bride on the gold throne), and hero films stay in the hero.

## Slots

### `/` (home)

| Section | Component | Current file (main) | What it shows | Replacement video | Status |
|---|---|---|---|---|---|
| Hero (3 films, poster) | HeroVideo.tsx / Sections Hero case | 53b9d500 poster; films f058bf2a, 02b72707, f5b9c106 | Bride in red; rooftop night, white henna shoulder, bride on throne | none | Kept: hero |
| Hero loader doors | Sections Hero case | /brand/logo-door.webp | Logo artwork on the opening doors | none | Kept: hero / logo |
| Services chapter, Bridal Mehendi | ServiceStory.tsx `.sx-shot` | c13e398a | Both arms raised, dense bridal mehendi, colourful backdrop | bridal-ceremony-home | Replaced |
| Services chapter, Party & Events | ServiceStory.tsx | f673f0ff | Artist laughing with a guest at an evening event | party-flower-arch | Replaced |
| Services chapter, Arabic Designs | ServiceStory.tsx | 624ab17b | Woman holding up a palm with bold florals | arabic-palms-candlelit | Replaced |
| Services chapter, Contemporary Art | ServiceStory.tsx | /media/new/black-canvas-mandala.webp | Poster of the client's mandala clip | black-canvas-mandala (existing encode) | Replaced |
| Story: "Every curve tells a story" | Sections.tsx TextImage | 5bf15ad4 | Artist applying mehendi to a client on a sofa at home | home-session-palm | Replaced |
| "Mehendi for" disc: the bride | WordScene.tsx `.ws-disc` | f65fa483 | Bride in red holding hennaed hands to her face | bride-hands-to-face | Replaced |
| disc: the sangeet | WordScene.tsx | 7b1b8b69 | Artist with a guest at a marigold-decked ceremony | stage-ceremony | Replaced |
| disc: Karva Chauth | WordScene.tsx | 0d6664e6 | Two mandala palms before a photo wall | peacock-palm-pair | Replaced |
| disc: Eid | WordScene.tsx | d74aba36 | Hands held up with large Arabic flowers | arabic-hand-lamp | Replaced (same footage as the Arabic chapter shot, different shot) |
| disc: a portrait of you | WordScene.tsx | 789de465 | Portrait drawn on a palm, red cloth | portrait-back-hand | Replaced |
| Selected work #0 "Bride in red & gold" | Portfolio.tsx trio `.ph` | 53b9d500 | Smiling bride in red-and-gold saree | none | Kept: no fitting footage |
| Selected work #1 "Full-sleeve bridal arm" | Portfolio.tsx | /media/new/bridal-arm-sleeve.webp | Poster of the client clip | bridal-arm-sleeve (existing) | Plays now |
| Selected work #2 "Elephant palanquin, arm" | Portfolio.tsx | /media/new/palanquin-elephant-arm.webp | Poster of the client clip | palanquin-elephant-arm (existing) | Plays now |
| Selected work #3 "Chandelier, bridal hands" | Portfolio.tsx | /media/new/chandelier-bride.webp | Poster of the client clip | chandelier-bride (existing) | Plays now |
| Selected work #4 "Wedding-story motif" | Portfolio.tsx | 09063baf | Bride-and-groom forearm on pink cloth | none | Kept: the only wedding-story footage already plays in tile #1 on this page |
| Selected work #5 "Rooftop session, Old Delhi" | Portfolio.tsx | ecdd50e2 | Rooftop night session, Jama Masjid | none | Kept: the only footage is hero film f058bf2a |
| Kind words photo | Sections.tsx Testimonials `.kw-photo` | f65fa483 | Bride holding hennaed hands to her face | wedding-moments | Replaced |
| Closing band "Planning a celebration?" | Sections.tsx CTA `.band-photo` | 9860ca1d | Artist drawing on a woman in a flower crown, garden | monument-session | Replaced |

### `/about`

| Section | Component | Current file (main) | What it shows | Replacement video | Status |
|---|---|---|---|---|---|
| Hero | Sections Hero case (`hv`) | ecdd50e2 | Rooftop night session | none | Kept: hero |
| Story "Tradition, drawn by hand" | TextImage | 575374ea | Phone screenshot of the artist decorating a hand on a cushion | hand-on-cushion | Replaced |
| Favourites #0 "Bride in red & gold" | Portfolio.tsx trio | 53b9d500 | Smiling bride in red-and-gold saree | none | Kept: no fitting footage |
| Favourites #1 "Mandala on black canvas" | Portfolio.tsx | /media/new/black-canvas-mandala.webp | Poster | black-canvas-mandala (existing) | Plays now |
| Favourites #2 "Portrait mehendi, in progress" | Portfolio.tsx | /media/new/hand-portrait-in-progress.webp | Poster | hand-portrait-in-progress (existing) | Plays now |
| Closing band | CTA | 9860ca1d | Garden session | arm-panorama | Replaced |

### `/contact`

| Section | Component | Current file (main) | What it shows | Replacement video | Status |
|---|---|---|---|---|---|
| Photo under the contact details | ContactForm `.contact-photo` | 5bf15ad4 | Artist with a client on a sofa at home | studio-stations | Replaced |

### `/faq`

| Section | Component | Current file (main) | What it shows | Replacement video | Status |
|---|---|---|---|---|---|
| Closing band | CTA | 9860ca1d | Garden session | monument-session | Replaced |

### `/portfolio` (full gallery)

| Section | Component | Current file (main) | What it shows | Replacement video | Status |
|---|---|---|---|---|---|
| #0 Bride in red & gold | Portfolio.tsx sheet `.ph` | 53b9d500 | Smiling bride, red-and-gold saree | none | Kept: no fitting footage |
| #1 Full-sleeve bridal arm | Portfolio.tsx | /media/new/bridal-arm-sleeve.webp | Poster | bridal-arm-sleeve (existing) | Plays now |
| #2 Elbow-length bridal arms | Portfolio.tsx | c13e398a | Both arms raised, dense bridal mehendi | bride-hands-cushion | Replaced |
| #3 Bridal feet | Portfolio.tsx | 6ca109e8 | Instagram screenshot of bridal feet | bridal-feet | Replaced |
| #4 Wedding-story motif | Portfolio.tsx | 09063baf | Bride-and-groom forearm | none | Kept: wedding-story footage already in #1 |
| #5 Moon-motif bridal palms (photo credit) | Portfolio.tsx | d3c64b30 | Credited photo: bride with crescent-moon palms | none | Kept: no fitting footage (credited photo) |
| #6 Bridal back-hands | Portfolio.tsx | a6d1bd97 | Backs of both hands, lattice and florals | none | Kept: no fitting footage |
| #7 Bold floral palms | Portfolio.tsx | 624ab17b | Bold Arabic floral palm | none | Kept: the Arabic footage already plays in #21 |
| #8 Arabic floral showcase | Portfolio.tsx | d74aba36 | Large Arabic flowers on raised palms | none | Kept: as #7 |
| #9 Twin mandala palms | Portfolio.tsx | 0d6664e6 | Two mandala palms | peacock-palm-pair | Replaced |
| #10 Mandala in progress | Portfolio.tsx | ca42c06a | Cone drawing a mandala on a forearm | none | Kept: no fitting footage (the canvas mandala is in #22) |
| #11 Forearm mandala | Portfolio.tsx | e4dd3352 | Mandala on a forearm, green top | none | Kept: no fitting footage |
| #12 Butterflies & mandala | Portfolio.tsx | d710f4ea | Mandala palm, butterflies on the back | none | Kept: no fitting footage |
| #13 Portrait mehendi | Portfolio.tsx | 789de465 | Portrait on a palm | portrait-back-hand | Replaced |
| #14 Back mehendi | Portfolio.tsx | cd06f55e | B&W: design across a woman's back | none | Kept: no fitting footage |
| #15 Celebration laughs | Portfolio.tsx | f673f0ff | Artist laughing with a guest, evening | party-flower-arch | Replaced |
| #16 Mehendi ceremony | Portfolio.tsx | 7b1b8b69 | Guest at a decorated ceremony | stage-ceremony | Replaced |
| #17 Garden mehendi | Portfolio.tsx | 9860ca1d | Garden session, flower crown | monument-session | Replaced |
| #18 At-home session | Portfolio.tsx | 5bf15ad4 | Client on a sofa at home | home-session-palm | Replaced |
| #19 Rooftop session, Old Delhi | Portfolio.tsx | ecdd50e2 | Rooftop night session | none | Kept: only footage is the hero film |
| #20 Home service | Portfolio.tsx | 575374ea | Phone screenshot: hand on a cushion | hand-on-cushion | Replaced |
| #21 Bridal hands in candlelight | Portfolio.tsx | /media/new/candlelit-bridal-hands.webp | Poster | candlelit-bridal-hands (existing) | Plays now |
| #22 Mandala on black canvas | Portfolio.tsx | /media/new/black-canvas-mandala.webp | Poster | black-canvas-mandala (existing) | Plays now |
| Closing band | CTA | 9860ca1d | Garden session | arm-panorama | Replaced |

### `/pricing-and-booking`

| Section | Component | Current file (main) | What it shows | Replacement video | Status |
|---|---|---|---|---|---|
| Hero | Sections Hero case (`hv`) | 7b1b8b69 | Ceremony guest | none | Kept: hero |
| "What shapes your quote" | TextImage | e4dd3352 | Mandala on a forearm | peacock-arm | Replaced |
| Closing band | CTA | 9860ca1d | Garden session | bridal-feet | Replaced |

### `/services`

| Section | Component | Current file (main) | What it shows | Replacement video | Status |
|---|---|---|---|---|---|
| Hero | Sections Hero case (`hv`) | 53b9d500 | Bride in red and gold | none | Kept: hero |
| Panel: Bridal Mehendi | Sections.tsx ServiceGrid `.panel` | c13e398a | Arms raised, bridal | bridal-ceremony-home | Replaced |
| Panel: Party & Events | ServiceGrid | f673f0ff | Evening event | party-flower-arch | Replaced |
| Panel: Arabic Designs | ServiceGrid | 624ab17b | Bold floral palm | arabic-palms-candlelit | Replaced |
| Panel: Contemporary Art | ServiceGrid | 789de465 | Portrait on a palm | minimal-vine | Replaced |
| "Not sure which style?" | TextImage | a6d1bd97 | Backs of hands, lattice | peacock-palm-pair | Replaced |

### `/services/bridal-mehndi`

| Section | Component | Current file (main) | What it shows | Replacement video | Status |
|---|---|---|---|---|---|
| Hero | Sections Hero case (`hv`) | f65fa483 | Bride, hands to face | none | Kept: hero |
| "Your story, in henna" | TextImage | 09063baf | Bride-and-groom forearm | wedding-story-arm | Replaced |
| Recent work #0 Bride in red & gold | Portfolio.tsx trio | 53b9d500 | Bride, red and gold | none | Kept: no fitting footage |
| #1 Bridal hands, framed | Portfolio.tsx | f65fa483 | Bride holding hands beside her face | bride-hands-to-face | Replaced |
| #2 Elephant palanquin, arm | Portfolio.tsx | /media/new/palanquin-elephant-arm.webp | Poster | palanquin-elephant-arm (existing) | Plays now |
| #3 Bridal feet | Portfolio.tsx | 6ca109e8 | Instagram screenshot, bridal feet | bridal-feet | Replaced |
| #4 Wedding-story motif | Portfolio.tsx | 09063baf | Bride-and-groom forearm | none | Kept: wedding-story footage already in the story section above |
| #5 Moon-motif bridal palms | Portfolio.tsx | d3c64b30 | Credited photo | none | Kept: no fitting footage (credited photo) |
| #6 Bridal back-hands, #7 candlelight | Portfolio.tsx | a6d1bd97, candlelit poster | n/a | none | Not rendered (row shows 6) |

### `/services/party-event-mehndi`

| Section | Component | Current file (main) | What it shows | Replacement video | Status |
|---|---|---|---|---|---|
| Hero | Sections Hero case (`hv`) | cd06f55e | B&W back mehendi | none | Kept: hero |
| #0 Celebration laughs | Portfolio.tsx trio | f673f0ff | Evening event | party-flower-arch | Replaced |
| #1 Mehendi ceremony | Portfolio.tsx | 7b1b8b69 | Ceremony guest | stage-ceremony | Replaced |
| #2 Garden mehendi | Portfolio.tsx | 9860ca1d | Garden session | monument-session | Replaced |
| #3 At-home session | Portfolio.tsx | 5bf15ad4 | Sofa at home | home-session-palm | Replaced |
| #4 Rooftop session, Old Delhi | Portfolio.tsx | ecdd50e2 | Rooftop night session | none | Kept: only footage is the hero film |
| #5 Home service | Portfolio.tsx | 575374ea | Phone screenshot, hand on cushion | hand-on-cushion | Replaced |
| #6 Bridal hands in candlelight | Portfolio.tsx | candlelit poster | n/a | none | Not rendered (row shows 6) |

### `/privacy-policy`, `/terms`, `/data-protection`

No photographs (text only).

### Every page

| Section | Component | File | What it shows | Status |
|---|---|---|---|---|
| Header logo | Header.tsx | /brand/monogram.png | ML monogram | Kept: logo/icon |
| Footer logo | Footer.tsx | /brand/monogram.png | ML monogram | Kept: logo/icon |
| Favicon | app/icon.png | /icon.png | Monogram icon | Kept: logo/icon |
| Lightbox still | Portfolio.tsx dialog | the item's photo | Enlarged view of a kept gallery photo (opens on click) | Kept: follows the kept tile; film items open the film (now muted, looping, no controls) |

No CSS `background-image` photographs exist on public pages (checked in the browser, 0 on every page).

## Repeats

On the same page, no clip appears twice. One recording appears twice on one page as two different shots: on `/`, the Arabic Designs chapter (`arabic-palms-candlelit`) and the Eid disc (`arabic-hand-lamp`) are both cut from grabfy-DSVXBBIAcjI. That recording holds the only Arabic-style footage.

Across pages there are not enough fitting clips for every slot, so these repeat:

| Clip | Pages |
|---|---|
| party-flower-arch | `/`, `/services`, `/portfolio`, `/services/party-event-mehndi` |
| monument-session | `/` (band), `/faq` (band), `/portfolio`, `/services/party-event-mehndi` |
| bridal-ceremony-home | `/`, `/services` |
| arabic-palms-candlelit | `/`, `/services` |
| home-session-palm | `/`, `/portfolio`, `/services/party-event-mehndi` |
| stage-ceremony | `/`, `/portfolio`, `/services/party-event-mehndi` |
| peacock-palm-pair | `/`, `/portfolio`, `/services` |
| portrait-back-hand | `/`, `/portfolio` |
| bride-hands-to-face | `/`, `/services/bridal-mehndi` |
| hand-on-cushion | `/about`, `/portfolio`, `/services/party-event-mehndi` |
| arm-panorama | `/about` (band), `/portfolio` (band) |
| bridal-feet | `/portfolio`, `/services/bridal-mehndi`, `/pricing-and-booking` (band) |
| black-canvas-mandala, bridal-arm-sleeve, palanquin-elephant-arm, candlelit-bridal-hands | as on `main`, plus the home Contemporary Art chapter |

## Old images removed

Deleted, because no tracked file references them after the swap:

- `public/media/0d6664e6-…-1ff.webp` and its `-640.webp`
- `public/media/9860ca1d-…-b13.webp` and its `-640.webp`

Together they were 340 KB.

No longer shown on the site but kept, because tracked `.taste-skill/*/report.json` files still mention them: `c13e398a`, `f673f0ff`, `5bf15ad4`, `575374ea`, `6ca109e8`, `789de465` (and their `-640` copies).
