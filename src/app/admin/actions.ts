"use server";
// Every action re-checks the session and permissions server-side (via lib/cms); hidden UI buttons are not security.
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { currentSessionHash, getUser, login, loginSecondStep, logout, mfaRequired } from "@/lib/auth";
import * as cms from "@/lib/cms";
import { setInquiryStatus } from "@/lib/inquiries";
import { addMedia } from "@/lib/media";
import { AppError, type User } from "@/lib/perms";
import { previewToken } from "@/lib/preview";
import { addRedirect, deleteRedirect } from "@/lib/redirects";
import { cancelSchedule, schedulePublish } from "@/lib/schedule";
import type { NavLink, Settings } from "@/lib/settings";
import * as users from "@/lib/users";

export type Result<T = null> = { ok: true; data: T } | { ok: false; error: string; conflict?: boolean };
export type FormState = { ok?: boolean; error?: string; message?: string; mfa?: boolean } | null;

async function run<T>(fn: (u: User) => T | Promise<T>, { allowWithoutMfa = false } = {}): Promise<Result<T>> {
  const user = await getUser();
  if (!user) return { ok: false, error: "Your session has expired. Please sign in again." };
  if (!allowWithoutMfa && mfaRequired(user)) return { ok: false, error: "Turn on two-step login in My account first." };
  try {
    return { ok: true, data: await fn(user) };
  } catch (e) {
    if (e instanceof AppError) return { ok: false, error: e.message, conflict: e.code === "conflict" };
    console.error(e);
    return { ok: false, error: "Unexpected error — nothing was changed." };
  }
}

const int = (v: unknown) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1) throw new AppError("invalid", "Bad request.");
  return n;
};
const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const toForm = (r: Result<unknown>, message: string): FormState => (r.ok ? { ok: true, message } : { error: r.error });

// ---------- auth ----------

export async function loginAction(_: FormState, fd: FormData): Promise<FormState> {
  if (fd.has("code")) {
    const r = await loginSecondStep(str(fd, "code"));
    if (r === "expired") return { error: "That sign-in attempt expired. Enter your password again." };
    if (r === "locked") return { mfa: true, error: "Too many wrong codes. Try again in 15 minutes." };
    if (!r) return { mfa: true, error: "That code is not right. Use the newest code from your authenticator app." };
    redirect("/admin");
  }
  const r = await login(str(fd, "email"), String(fd.get("password") ?? ""));
  if (r === "locked") return { error: "Too many failed attempts. Try again in 15 minutes." };
  if (!r) return { error: "Email or password is incorrect." };
  if (r === "mfa") return { mfa: true };
  redirect("/admin");
}

// ---------- my account ----------

export async function changePasswordAction(_: FormState, fd: FormData): Promise<FormState> {
  const keep = await currentSessionHash();
  if (str(fd, "next") !== str(fd, "confirm")) return { error: "The new passwords do not match." };
  const r = await run((u) => users.changeOwnPassword(u, String(fd.get("current") ?? ""), String(fd.get("next") ?? ""), keep), { allowWithoutMfa: true });
  return toForm(r, "Password changed. Other devices have been signed out.");
}

export async function confirmMfaAction(_: FormState, fd: FormData): Promise<FormState> {
  const r = await run((u) => users.confirmMfa(u, str(fd, "code")), { allowWithoutMfa: true });
  if (r.ok) revalidatePath("/admin", "layout");
  return toForm(r, "Two-step login is on. You'll be asked for a code each time you sign in.");
}

// ---------- users (admins) ----------

export async function createUserAction(_: FormState, fd: FormData): Promise<FormState> {
  const r = await run((u) => users.createUser(u, str(fd, "email"), str(fd, "name"), str(fd, "role"), String(fd.get("password") ?? "")));
  if (r.ok) revalidatePath("/admin/users");
  return toForm(r, "User created. Share the temporary password with them securely and ask them to change it.");
}

export async function updateUserAction(_: FormState, fd: FormData): Promise<FormState> {
  const r = await run((u) => users.updateUser(u, int(fd.get("id")), str(fd, "role"), fd.get("disabled") === "on"));
  if (r.ok) revalidatePath("/admin/users");
  return toForm(r, "Saved.");
}

export async function resetPasswordAction(_: FormState, fd: FormData): Promise<FormState> {
  const r = await run((u) => users.adminResetPassword(u, int(fd.get("id")), String(fd.get("password") ?? "")));
  return toForm(r, "Password reset; their sessions were signed out.");
}

export async function resetMfaAction(_: FormState, fd: FormData): Promise<FormState> {
  const r = await run((u) => users.adminResetMfa(u, int(fd.get("id"))));
  if (r.ok) revalidatePath("/admin/users");
  return toForm(r, "Two-step login reset. They must set it up again at next sign-in.");
}

// ---------- redirects ----------

export async function addRedirectAction(_: FormState, fd: FormData): Promise<FormState> {
  const r = await run((u) => addRedirect(u, str(fd, "from"), str(fd, "to")));
  if (r.ok) revalidatePath("/admin/redirects");
  return toForm(r, "Redirect saved.");
}

export async function deleteRedirectAction(fd: FormData) {
  const r = await run((u) => deleteRedirect(u, int(fd.get("id"))));
  if (!r.ok) throw new Error(r.error);
  revalidatePath("/admin/redirects");
}

export async function logoutAction() {
  await logout();
  redirect("/admin/login");
}

// ---------- page editor (called from the client editor) ----------

export async function saveDraftAction(id: number, version: number, content: unknown) {
  return run((u) => cms.saveDraft(u, int(id), int(version), content));
}
export async function submitAction(id: number, version: number) {
  return run((u) => cms.submitForReview(u, int(id), int(version)));
}
export async function publishAction(id: number, version: number) {
  return run((u) => cms.publish(u, int(id), int(version)));
}
export async function discardAction(id: number) {
  return run((u) => cms.discardDraft(u, int(id)));
}
export async function restoreAction(id: number, revisionId: number) {
  return run((u) => cms.restoreRevision(u, int(id), int(revisionId)));
}
export async function scheduleAction(id: number, version: number, runAtMs: number) {
  return run((u) => schedulePublish(u, int(id), int(version), Number(runAtMs)));
}
export async function cancelScheduleAction(id: number) {
  return run((u) => cancelSchedule(u, int(id)));
}
/** A 48-hour link to the saved draft for reviewers without an account. */
export async function shareLinkAction(id: number) {
  return run((u) => {
    if (!u) throw new AppError("forbidden", "Sign in first.");
    const page = cms.getPage(int(id));
    return `/preview/${page.id}?t=${previewToken(page.id).token}`;
  });
}

// ---------- forms ----------

export async function createPageAction(_: FormState, fd: FormData): Promise<FormState> {
  const r = await run((u) => cms.createPage(u, str(fd, "path"), str(fd, "title")));
  if (!r.ok) return { error: r.error };
  redirect(`/admin/pages/${r.data}`);
}

export async function uploadMediaAction(_: FormState, fd: FormData): Promise<FormState> {
  const file = fd.get("file");
  if (!(file instanceof File)) return { error: "Choose a file to upload." };
  const bytes = Buffer.from(await file.arrayBuffer());
  const r = await run((u) => addMedia(u, file.name, bytes, str(fd, "alt")));
  if (r.ok) revalidatePath("/admin/media");
  return toForm(r, `Uploaded. Path: ${r.ok ? r.data : ""}`);
}

const parseNav = (text: string): NavLink[] =>
  text.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => {
    const [label, href] = l.split("|").map((x) => x.trim());
    return { label: label ?? "", href: href ?? "" };
  });

export async function saveSettingsAction(_: FormState, fd: FormData): Promise<FormState> {
  const s: Settings = {
    businessName: str(fd, "businessName"),
    tagline: str(fd, "tagline"),
    phone: str(fd, "phone"),
    email: str(fd, "email"),
    whatsapp: str(fd, "whatsapp"),
    location: str(fd, "location"),
    hours: str(fd, "hours"),
    instagram: str(fd, "instagram"),
    facebook: str(fd, "facebook"),
    youtube: str(fd, "youtube"),
    footerText: str(fd, "footerText"),
    nav: parseNav(str(fd, "nav")),
    navCta: { label: str(fd, "ctaLabel"), href: str(fd, "ctaHref") },
  };
  const r = await run((u) => cms.saveSettings(u, s));
  if (r.ok) revalidatePath("/", "layout");
  return toForm(r, "Settings saved and live.");
}

export async function inquiryStatusAction(fd: FormData) {
  const r = await run((u) => setInquiryStatus(u, int(fd.get("id")), str(fd, "status")));
  if (!r.ok) throw new Error(r.error);
  revalidatePath("/admin/inquiries");
}
