// Staff notifications via an outbox (plan LEAD-03): the enquiry is stored first, then the alert is delivered by a
// background worker with exponential backoff, so a mail-provider outage never loses a lead or blocks the visitor.
import { db } from "./db.ts";
import { audit, getSettings } from "./cms.ts";

export type LeadAlert = { reference: string; name: string; phone: string; email: string; service: string; eventDate: string; venue: string; guests: number | null; message: string };

const MAX_ATTEMPTS = 6;

export function enqueueLeadAlert(a: LeadAlert) {
  db().prepare("INSERT INTO notifications (kind, payload, next_at) VALUES ('lead', ?, ?)").run(JSON.stringify(a), Date.now());
}

function render(a: LeadAlert) {
  const lines = [
    `New enquiry ${a.reference}`,
    ``,
    `Service:  ${a.service}`,
    `Name:     ${a.name}`,
    `Phone:    ${a.phone}`,
    a.email && `Email:    ${a.email}`,
    a.eventDate && `Date:     ${a.eventDate}`,
    a.venue && `Venue:    ${a.venue}`,
    a.guests && `Guests:   ${a.guests}`,
    a.message && `\nMessage:\n${a.message}`,
    ``,
    `This is a request for a quote, not a confirmed booking. Open the enquiries inbox to update its status.`,
  ];
  return { subject: `New ${a.service} enquiry — ${a.name} (${a.reference})`, text: lines.filter((l) => typeof l === "string").join("\n") };
}

/** SMTP delivery when SMTP_HOST is configured; otherwise the alert is logged (local development). */
async function deliver(a: LeadAlert) {
  const { subject, text } = render(a);
  if (!process.env.SMTP_HOST) {
    console.info(`[lead] (no SMTP configured) ${subject}`);
    return;
  }
  const nodemailer = await import("nodemailer");
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_PORT === "465",
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
  });
  await transport.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: process.env.LEAD_NOTIFY_TO || getSettings().email,
    replyTo: a.email || undefined,
    subject,
    text,
  });
}

let running = false;
export async function runDueNotifications(now = Date.now()) {
  if (running) return;
  running = true;
  try {
    const due = db().prepare("SELECT id, payload, attempts FROM notifications WHERE status = 'pending' AND next_at <= ? ORDER BY id LIMIT 20").all(now) as
      { id: number; payload: string; attempts: number }[];
    for (const n of due) {
      try {
        await deliver(JSON.parse(n.payload));
        db().prepare("UPDATE notifications SET status = 'sent', attempts = attempts + 1, sent_at = datetime('now'), last_error = NULL WHERE id = ?").run(n.id);
      } catch (e) {
        const attempts = n.attempts + 1;
        const failed = attempts >= MAX_ATTEMPTS;
        const msg = e instanceof Error ? e.message.slice(0, 300) : "delivery error";
        // backoff: 1, 2, 4, 8, 16 minutes
        db().prepare("UPDATE notifications SET attempts = ?, status = ?, next_at = ?, last_error = ? WHERE id = ?")
          .run(attempts, failed ? "failed" : "pending", now + 60_000 * 2 ** (attempts - 1), msg, n.id);
        console.error(`[lead] notification ${n.id} attempt ${attempts} failed: ${msg}`);
        if (failed) audit(null, "notification.failed", "notification", n.id, msg);
      }
    }
  } finally {
    running = false;
  }
}

export const notificationHealth = () =>
  db().prepare(`SELECT
    SUM(status = 'pending') AS pending, SUM(status = 'failed') AS failed, SUM(status = 'sent') AS sent FROM notifications`).get() as
    { pending: number | null; failed: number | null; sent: number | null };
