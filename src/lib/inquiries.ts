// Lead intake. An inquiry is a request for a quote, never a confirmed booking.
import { randomBytes } from "node:crypto";
import { db } from "./db.ts";
import { assertCan, AppError, type User } from "./perms.ts";
import { SERVICES } from "./sections.ts";
import { audit } from "./cms.ts";
import { enqueueLeadAlert } from "./notify.ts";

export const INQUIRY_SERVICES = [...SERVICES, "Not sure yet"] as const;
export const STATUSES = ["new", "contacted", "quoted", "booked", "closed", "spam"] as const;
export type InquiryStatus = (typeof STATUSES)[number];

export type InquiryInput = {
  name: string;
  phone: string;
  email: string;
  service: string;
  eventDate: string;
  venue: string;
  guests: number | null;
  message: string;
};

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

export function validateInquiry(raw: Record<string, unknown>, today = new Date()):
  { ok: true; value: InquiryInput } | { ok: false; errors: Record<string, string> } {
  const e: Record<string, string> = {};
  const v: InquiryInput = {
    name: str(raw.name),
    phone: str(raw.phone),
    email: str(raw.email),
    service: str(raw.service),
    eventDate: str(raw.eventDate),
    venue: str(raw.venue),
    guests: null,
    message: str(raw.message),
  };
  if (v.name.length < 2 || v.name.length > 80) e.name = "Please enter your name.";
  const digits = v.phone.replace(/\D/g, "");
  if (!/^\+?[\d\s()-]{7,20}$/.test(v.phone) || digits.length < 10 || digits.length > 13) e.phone = "Please enter a valid phone number, e.g. +91 98765 43210.";
  if (v.email && (v.email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email))) e.email = "Please enter a valid email address or leave it blank.";
  if (!(INQUIRY_SERVICES as readonly string[]).includes(v.service)) e.service = "Please choose a service.";
  const needsDate = v.service === "Bridal Mehandi" || v.service === "Party & Events";
  if (v.eventDate) {
    const d = new Date(`${v.eventDate}T00:00:00Z`);
    const min = new Date(today.getTime() - 86_400_000); // allow "today" across time zones
    const max = new Date(today.getTime() + 2 * 365 * 86_400_000);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v.eventDate) || isNaN(d.getTime()) || d < min || d > max) e.eventDate = "Please choose a date from today onwards.";
  } else if (needsDate) e.eventDate = "Please choose your event date so we can check availability.";
  if (v.venue.length > 120) e.venue = "Please keep this under 120 characters.";
  if (v.service === "Party & Events") {
    const g = Number(str(raw.guests) || raw.guests);
    if (!Number.isInteger(g) || g < 1 || g > 2000) e.guests = "Please enter the approximate number of guests (1–2000).";
    else v.guests = g;
  }
  if (v.message.length > 1500) e.message = "Please keep your message under 1500 characters.";
  return Object.keys(e).length ? { ok: false, errors: e } : { ok: true, value: v };
}

const newRef = () => "ML-" + randomBytes(4).toString("hex").toUpperCase().slice(0, 6);

/** Stores once per idempotency key (double-clicks and retries return the same reference). */
export function createInquiry(v: InquiryInput, idempotencyKey: string, sourcePath: string): { reference: string; created: boolean } {
  const key = idempotencyKey.slice(0, 80) || null;
  if (key) {
    const existing = db().prepare("SELECT ref FROM inquiries WHERE idempotency_key = ?").get(key) as { ref: string } | undefined;
    if (existing) return { reference: existing.ref, created: false };
  }
  const reference = newRef();
  const { lastInsertRowid } = db().prepare(`INSERT INTO inquiries (ref, idempotency_key, name, phone, email, service, event_date, venue, guests, message, source_path)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(reference, key, v.name, v.phone, v.email || null, v.service, v.eventDate || null, v.venue || null, v.guests, v.message || null, sourcePath.slice(0, 200));
  audit(null, "inquiry.received", "inquiry", Number(lastInsertRowid), `${reference} ${v.service}`);
  enqueueLeadAlert({ reference, ...v });
  return { reference, created: true };
}

export type InquiryRow = {
  id: number; ref: string; name: string; phone: string; email: string | null; service: string; event_date: string | null;
  venue: string | null; guests: number | null; message: string | null; source_path: string | null; status: InquiryStatus; created_at: string;
};

export function listInquiries(user: User, status?: string) {
  assertCan(user, "inquiry.manage");
  const rows = (status && (STATUSES as readonly string[]).includes(status)
    ? db().prepare("SELECT * FROM inquiries WHERE status = ? ORDER BY id DESC LIMIT 200").all(status)
    : db().prepare("SELECT * FROM inquiries WHERE status != 'spam' ORDER BY id DESC LIMIT 200").all()) as InquiryRow[];
  audit(user.id, "inquiry.list", "inquiry", null, status ?? "all");
  return rows;
}

export function setInquiryStatus(user: User, id: number, status: string) {
  assertCan(user, "inquiry.manage");
  if (!(STATUSES as readonly string[]).includes(status)) throw new AppError("invalid", "Unknown status.");
  const r = db().prepare("UPDATE inquiries SET status = ?, updated_at = datetime('now') WHERE id = ?").run(status, id);
  if (r.changes === 0) throw new AppError("not_found", "Enquiry not found.");
  audit(user.id, "inquiry.status", "inquiry", id, status);
}

export const newInquiryCount = () => (db().prepare("SELECT COUNT(*) AS c FROM inquiries WHERE status = 'new'").get() as { c: number }).c;
