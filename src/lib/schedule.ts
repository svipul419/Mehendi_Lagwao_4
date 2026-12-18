// Scheduled publishing (plan WMS-10): a publisher schedules the *current* draft version; the worker publishes it once
// at run_at. If the draft is edited after scheduling, the job fails safe instead of publishing unreviewed changes.
import { db, tx } from "./db.ts";
import { AppError, assertCan, type User } from "./perms.ts";
import { audit, getPage, publish } from "./cms.ts";

export type Job = { id: number; page_id: number; draft_version: number; run_at: number; status: string; result: string | null; created_by: number };

export function schedulePublish(user: User, pageId: number, version: number, runAt: number) {
  assertCan(user, "page.publish");
  return tx(() => {
    const page = getPage(pageId);
    if (page.draft_version !== version) throw new AppError("conflict", "The draft changed. Reload, review it, then schedule again.");
    if (page.published_from_version === version) throw new AppError("invalid", "There are no unpublished changes to schedule.");
    if (!Number.isFinite(runAt) || runAt < Date.now() + 60_000 || runAt > Date.now() + 366 * 86_400_000) {
      throw new AppError("invalid", "Choose a time at least one minute from now and within a year.");
    }
    db().prepare("UPDATE publish_jobs SET status = 'cancelled', result = 'Replaced by a newer schedule' WHERE page_id = ? AND status = 'pending'").run(pageId);
    const { lastInsertRowid } = db().prepare("INSERT INTO publish_jobs (page_id, draft_version, run_at, created_by) VALUES (?, ?, ?, ?)")
      .run(pageId, version, runAt, user.id);
    audit(user.id, "page.schedule", "page", pageId, `${page.path} v${version} at ${new Date(runAt).toISOString()}`);
    return Number(lastInsertRowid);
  });
}

export function cancelSchedule(user: User, pageId: number) {
  assertCan(user, "page.publish");
  const r = db().prepare("UPDATE publish_jobs SET status = 'cancelled', result = 'Cancelled' WHERE page_id = ? AND status = 'pending'").run(pageId);
  if (r.changes) audit(user.id, "page.schedule_cancel", "page", pageId);
}

export const pendingJob = (pageId: number) =>
  db().prepare("SELECT * FROM publish_jobs WHERE page_id = ? AND status = 'pending' ORDER BY id DESC LIMIT 1").get(pageId) as Job | undefined;

/** Called by the background worker. Each due job runs once; its status leaves 'pending' immediately after. */
export function runDueJobs(now = Date.now()) {
  const due = db().prepare("SELECT * FROM publish_jobs WHERE status = 'pending' AND run_at <= ? ORDER BY run_at").all(now) as Job[];
  for (const job of due) {
    const user = db().prepare("SELECT id, email, name, role FROM users WHERE id = ? AND disabled = 0").get(job.created_by) as User | undefined;
    let status = "done";
    let result: string;
    try {
      if (!user) throw new AppError("forbidden", "The user who scheduled this no longer has access.");
      result = `Published revision ${publish(user, job.page_id, job.draft_version)}`;
    } catch (e) {
      status = "failed";
      result = e instanceof AppError && e.code === "conflict"
        ? "Not published: the draft was edited after it was scheduled. Review it and schedule again."
        : e instanceof AppError ? e.message : "Unexpected error";
      console.warn(`[schedule] job ${job.id} not published: ${result}`);
    }
    db().prepare("UPDATE publish_jobs SET status = ?, result = ? WHERE id = ? AND status = 'pending'").run(status, result, job.id);
    audit(job.created_by, `page.scheduled_${status}`, "page", job.page_id, result);
  }
  return due.length;
}

export const failedJobCount = () =>
  (db().prepare("SELECT COUNT(*) AS c FROM publish_jobs WHERE status = 'failed' AND created_at > datetime('now', '-7 days')").get() as { c: number }).c;
