# Deploying the public site to Vercel

The public site is static: it reads `src/content/site.json` and `public/media/`, not the database.
The database, admin and enquiry API stay in the repo for later and are switched off on the public deployment.

## Vercel project settings
- **Framework:** Next.js. **Node.js:** 22.x (set in `package.json` `engines`).
- **Install command:** `npm ci`  **Build command:** `npm run build`  **Output:** Next.js default.
- **Environment variables (Production and Preview):**
  - `NEXT_PUBLIC_STATIC_SITE=1` (required): hides the staff area, the enquiry API and the database-backed enquiry form.
  - `SITE_URL=https://<your-domain>` (required for canonical links and the sitemap).
  - `NEXT_PUBLIC_WHATSAPP=<country code + number, digits only>` (optional): the WhatsApp button; falls back to the studio phone.
  - `NOINDEX=1` on preview deployments only.
- Do **not** add `DATA_DIR`, `DB_PATH` or `SMTP_*` to the public project: they are for the backend phase.

## Updating content later
1. Edit the site in the admin locally (`npm run dev`, then `/admin`). Publish the pages you want live.
2. Run `npm run export:static`. This rewrites `src/content/site.json` and `public/media/` from the local database.
   Videos above 8 MB are re-encoded (needs ffmpeg: set `FFMPEG_PATH`, or install `ffmpeg-static`).
3. Page-level media choices live in `src/content/media-map.json` and are applied on every export. A missing target fails the export.
4. Check `npm run build` with `NEXT_PUBLIC_STATIC_SITE=1` locally, commit, and push. Vercel redeploys.

## Adding new client clips
- Keep the original footage outside the repo. Run `FFMPEG_PATH=… bash scripts/prepare-new-media.sh "<folder>"` after adding the source names to it.
  It writes MP4, WebM and a poster into `media/new/`, which the export copies to `public/media/new/`.

## Size and limits
- The deployable media is about 75 MB (`public/media/`). Check it against the current Vercel deployment limits for your plan before the first deploy.
- The three hero films are the largest files (H.264, CRF 22). Their loader, layout and timing are unchanged.

## Checks before deploying
`npx tsc --noEmit`, `npx eslint src scripts`, `npm test`, and `NEXT_PUBLIC_STATIC_SITE=1 npm run build`.
