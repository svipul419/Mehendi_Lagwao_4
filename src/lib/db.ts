// shortcut: embedded SQLite (node:sqlite) for local dev; schema is plain SQL so it ports to the planned PostgreSQL before staging.
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import { seed } from "./seed.ts";

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin','publisher','editor')),
  disabled INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS pages (
  id INTEGER PRIMARY KEY,
  path TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  protected INTEGER NOT NULL DEFAULT 0,
  draft_json TEXT NOT NULL,
  draft_version INTEGER NOT NULL DEFAULT 1,
  draft_status TEXT NOT NULL DEFAULT 'draft' CHECK (draft_status IN ('draft','in_review')),
  published_revision_id INTEGER,
  published_from_version INTEGER,
  updated_by INTEGER REFERENCES users(id),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS page_revisions (
  id INTEGER PRIMARY KEY,
  page_id INTEGER NOT NULL REFERENCES pages(id),
  number INTEGER NOT NULL,
  content_json TEXT NOT NULL,
  published_by INTEGER REFERENCES users(id),
  published_at TEXT NOT NULL DEFAULT (datetime('now')),
  note TEXT,
  UNIQUE (page_id, number)
);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS media (
  id INTEGER PRIMARY KEY,
  file TEXT NOT NULL UNIQUE,
  original_name TEXT NOT NULL,
  mime TEXT NOT NULL,
  size INTEGER NOT NULL,
  alt TEXT NOT NULL DEFAULT '',
  uploaded_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS inquiries (
  id INTEGER PRIMARY KEY,
  ref TEXT NOT NULL UNIQUE,
  idempotency_key TEXT UNIQUE,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  service TEXT NOT NULL,
  event_date TEXT,
  venue TEXT,
  guests INTEGER,
  message TEXT,
  source_path TEXT,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','contacted','quoted','booked','closed','spam')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS audit_logs (
  id INTEGER PRIMARY KEY,
  at TEXT NOT NULL DEFAULT (datetime('now')),
  user_id INTEGER REFERENCES users(id),
  action TEXT NOT NULL,
  entity TEXT NOT NULL,
  entity_id TEXT,
  detail TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_rev_page ON page_revisions(page_id, number);
CREATE INDEX IF NOT EXISTS idx_inq_status ON inquiries(status, created_at);
`;

// Append-only; each entry runs once, tracked by PRAGMA user_version.
const MIGRATIONS = [
  `ALTER TABLE media ADD COLUMN kind TEXT NOT NULL DEFAULT 'image';
   ALTER TABLE media ADD COLUMN width INTEGER;
   ALTER TABLE media ADD COLUMN height INTEGER;
   ALTER TABLE media ADD COLUMN poster TEXT;
   ALTER TABLE users ADD COLUMN totp_secret TEXT;
   ALTER TABLE users ADD COLUMN totp_enabled INTEGER NOT NULL DEFAULT 0;
   CREATE TABLE notifications (
     id INTEGER PRIMARY KEY,
     kind TEXT NOT NULL,
     payload TEXT NOT NULL,
     status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','sent','failed')),
     attempts INTEGER NOT NULL DEFAULT 0,
     next_at INTEGER NOT NULL,
     last_error TEXT,
     created_at TEXT NOT NULL DEFAULT (datetime('now')),
     sent_at TEXT
   );
   CREATE TABLE publish_jobs (
     id INTEGER PRIMARY KEY,
     page_id INTEGER NOT NULL REFERENCES pages(id),
     draft_version INTEGER NOT NULL,
     run_at INTEGER NOT NULL,
     status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','done','cancelled','failed')),
     result TEXT,
     created_by INTEGER NOT NULL REFERENCES users(id),
     created_at TEXT NOT NULL DEFAULT (datetime('now'))
   );
   CREATE TABLE redirects (
     id INTEGER PRIMARY KEY,
     from_path TEXT NOT NULL UNIQUE,
     to_path TEXT NOT NULL,
     created_by INTEGER REFERENCES users(id),
     created_at TEXT NOT NULL DEFAULT (datetime('now'))
   );`,
];

function migrate(d: DatabaseSync) {
  const { user_version: v } = d.prepare("PRAGMA user_version").get() as { user_version: number };
  for (let i = v; i < MIGRATIONS.length; i++) {
    d.exec("BEGIN");
    d.exec(MIGRATIONS[i]);
    d.exec(`PRAGMA user_version = ${i + 1}`);
    d.exec("COMMIT");
  }
}

export const dataDir = () => process.env.DATA_DIR || path.join(process.cwd(), "data");

const g = globalThis as typeof globalThis & { __mlDb?: DatabaseSync };

export function db(): DatabaseSync {
  if (!g.__mlDb) {
    const file = process.env.DB_PATH || path.join(dataDir(), "site.db");
    if (file !== ":memory:") fs.mkdirSync(path.dirname(file), { recursive: true });
    const d = new DatabaseSync(file);
    d.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;");
    d.exec(SCHEMA);
    migrate(d);
    g.__mlDb = d;
    seed(d);
  }
  return g.__mlDb;
}

export function tx<T>(fn: () => T): T {
  const d = db();
  d.exec("BEGIN IMMEDIATE");
  try {
    const r = fn();
    d.exec("COMMIT");
    return r;
  } catch (e) {
    d.exec("ROLLBACK");
    throw e;
  }
}
