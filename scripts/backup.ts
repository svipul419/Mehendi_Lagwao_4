// Backup (plan OPS-03): consistent SQLite snapshot (VACUUM INTO works while the site is running) + uploaded media.
// Run: node scripts/backup.ts            → data/backups/<timestamp>/
// Restore: stop the site, copy site.db and uploads/ from a backup folder into data/, start the site.
// Keep backups off this machine too (object storage / another disk) — a local copy alone is not a backup.
import fs from "node:fs";
import path from "node:path";
import { dataDir, db } from "../src/lib/db.ts";
import { uploadDir } from "../src/lib/media.ts";

const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const out = path.join(dataDir(), "backups", stamp);
fs.mkdirSync(out, { recursive: true });
db().exec(`VACUUM INTO '${path.join(out, "site.db").replace(/'/g, "''")}'`);
if (fs.existsSync(uploadDir())) fs.cpSync(uploadDir(), path.join(out, "uploads"), { recursive: true });

// Verify the snapshot opens and has content before calling it done.
const { DatabaseSync } = await import("node:sqlite");
const check = new DatabaseSync(path.join(out, "site.db"), { readOnly: true });
const pages = (check.prepare("SELECT COUNT(*) AS c FROM pages").get() as { c: number }).c;
const media = (check.prepare("SELECT COUNT(*) AS c FROM media").get() as { c: number }).c;
check.close();
if (!pages) throw new Error("Backup verification failed: no pages in snapshot.");
console.log(`backup OK → ${out} (${pages} pages, ${media} media records)`);
