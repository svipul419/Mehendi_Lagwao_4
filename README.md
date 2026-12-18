# Mehendi Lagwao — website + WMS

Public site and the `/admin` website manager from the development execution plan.

## Run locally

```bash
npm install
npm run dev        # http://localhost:3000  ·  admin: http://localhost:3000/admin
npm test           # release-blocking scenarios (plan §9.1) + scheduling, redirects, 2-step login, alerts, users
npm run build      # production build check
```

The SQLite database and uploads live in `./data` (git-ignored). Deleting `./data` resets to the seed content.

### Local logins (dev only — set `SEED_PASSWORD` before any shared/staging start)

| Role | Email | Can |
|---|---|---|
| Admin | admin@mehandilagwao.local | everything, incl. users |
| Publisher | publisher@mehandilagwao.local | edit, publish, schedule, restore, legal pages, settings, enquiries, redirects |
| Editor | editor@mehandilagwao.local | edit drafts, submit for review, upload media |

Password for all three: `mehandi-dev-2026`. Two-step login (authenticator app) is set up under **My account**; it is
**required for admins and publishers in production** (`NODE_ENV=production`).

## Content model

Edits only change a **draft**. `Preview draft` (or a 48-hour **Share review link**) shows it privately (noindex). The public
site reads only the last **published revision**. Publishing creates a new immutable revision; "Restore to draft" copies an
old one back for republishing. Publishers can **schedule** a reviewed draft; if it is edited afterwards the schedule fails safe.

## Media

- Upload in **Media**: JPEG/PNG/WebP/AVIF/iPhone HEIC (≤15 MB) are converted to WebP at 1600px + 640px. MP4 video ≤60 MB.
- Bulk import of the client gallery: `npm run import:media -- "C:/path/to/Mehendi Lagwao Media Gallery"`
- Videos: `npm run import:videos -- "<folder>"` transcodes MOV/MP4 to web MP4 + poster. Needs ffmpeg:
  `npm install-scripts approve ffmpeg-static && npm rebuild ffmpeg-static` (or set `FFMPEG_PATH`).

## Operations

- Enquiry alerts: set `SMTP_*` (see `.env.example`). Alerts are queued and retried with backoff; failures show on the dashboard.
- Backups: `npm run backup` → `data/backups/<timestamp>/` (verified snapshot + uploads). Copy them off the machine.
  Restore: stop the site, copy `site.db` and `uploads/` back into `data/`, start.
- Redirects for old URLs: **Redirects** in the admin (loops/chains rejected; never overrides a live page).
- CI: `.github/workflows/ci.yml` runs lint, typecheck, tests, build and `npm audit`.

## Not yet done (needs a decision)

- Hosting + PostgreSQL migration (schema is plain SQL; SQLite is used locally).
- Background jobs run in-process (fine for one server; move to a cron/queue for several).
- WhatsApp Business API alerts (needs a Meta business account); the site shows a WhatsApp link once a number is set.
