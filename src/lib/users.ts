// Staff accounts (plan SEC-01/SEC-02): admins manage users; everyone manages their own password and two-step login.
import { db, tx } from "./db.ts";
import { AppError, assertCan, type Role, type User } from "./perms.ts";
import { hashPassword, verifyPassword } from "./password.ts";
import { newTotpSecret, verifyTotp } from "./totp.ts";
import { audit } from "./cms.ts";

export const ROLES: Role[] = ["editor", "publisher", "admin"];
export type UserRow = User & { disabled: number; totp_enabled: number; created_at: string };

const bad = (m: string) => new AppError("invalid", m);
function checkPassword(pw: string) {
  if (pw.length < 12) throw bad("Passwords must be at least 12 characters.");
  if (pw.length > 200) throw bad("Password is too long.");
}

export function listUsers(admin: User) {
  assertCan(admin, "user.manage");
  return db().prepare("SELECT id, email, name, role, disabled, totp_enabled, created_at FROM users ORDER BY role, name").all() as UserRow[];
}

export function createUser(admin: User, emailRaw: string, nameRaw: string, role: string, password: string) {
  assertCan(admin, "user.manage");
  const email = emailRaw.trim().toLowerCase();
  const name = nameRaw.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw bad("Enter a valid email address.");
  if (!name || name.length > 80) throw bad("Name is required (max 80 characters).");
  if (!ROLES.includes(role as Role)) throw bad("Choose a role.");
  checkPassword(password);
  if (db().prepare("SELECT 1 FROM users WHERE email = ?").get(email)) throw bad("A user with that email already exists.");
  const { lastInsertRowid } = db().prepare("INSERT INTO users (email, name, password_hash, role) VALUES (?, ?, ?, ?)").run(email, name, hashPassword(password), role);
  audit(admin.id, "user.create", "user", Number(lastInsertRowid), `${email} as ${role}`);
}

const activeAdmins = () => (db().prepare("SELECT COUNT(*) AS c FROM users WHERE role = 'admin' AND disabled = 0").get() as { c: number }).c;

export function updateUser(admin: User, id: number, role: string, disabled: boolean) {
  assertCan(admin, "user.manage");
  if (id === admin.id) throw bad("You cannot change your own role or disable yourself — ask another admin.");
  if (!ROLES.includes(role as Role)) throw bad("Choose a role.");
  tx(() => {
    const u = db().prepare("SELECT role, disabled FROM users WHERE id = ?").get(id) as { role: Role; disabled: number } | undefined;
    if (!u) throw new AppError("not_found", "User not found.");
    db().prepare("UPDATE users SET role = ?, disabled = ? WHERE id = ?").run(role, disabled ? 1 : 0, id);
    if (activeAdmins() < 1) throw bad("At least one active admin is required.");
    if (disabled || role !== u.role) db().prepare("DELETE FROM sessions WHERE user_id = ?").run(id); // force re-login with new rights
    audit(admin.id, "user.update", "user", id, `role=${role} disabled=${disabled}`);
  });
}

export function adminResetPassword(admin: User, id: number, password: string) {
  assertCan(admin, "user.manage");
  checkPassword(password);
  const r = db().prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(hashPassword(password), id);
  if (!r.changes) throw new AppError("not_found", "User not found.");
  db().prepare("DELETE FROM sessions WHERE user_id = ?").run(id);
  audit(admin.id, "user.reset_password", "user", id);
}

export function adminResetMfa(admin: User, id: number) {
  assertCan(admin, "user.manage");
  db().prepare("UPDATE users SET totp_enabled = 0, totp_secret = NULL WHERE id = ?").run(id);
  db().prepare("DELETE FROM sessions WHERE user_id = ?").run(id);
  audit(admin.id, "user.reset_mfa", "user", id);
}

export function changeOwnPassword(user: User, current: string, next: string, keepSessionHash: string) {
  const row = db().prepare("SELECT password_hash FROM users WHERE id = ?").get(user.id) as { password_hash: string };
  if (!verifyPassword(current, row.password_hash)) throw bad("Your current password is incorrect.");
  checkPassword(next);
  db().prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(hashPassword(next), user.id);
  db().prepare("DELETE FROM sessions WHERE user_id = ? AND token_hash != ?").run(user.id, keepSessionHash); // sign out other devices
  audit(user.id, "user.change_password", "user", user.id);
}

/** Pending two-step secret for setup (reused across page loads); it only becomes active after a correct code. */
export function pendingMfaSecret(user: User) {
  const row = db().prepare("SELECT totp_enabled, totp_secret FROM users WHERE id = ?").get(user.id) as { totp_enabled: number; totp_secret: string | null };
  if (row.totp_enabled) throw bad("Two-step login is already on.");
  if (row.totp_secret) return row.totp_secret;
  const secret = newTotpSecret();
  db().prepare("UPDATE users SET totp_secret = ? WHERE id = ?").run(secret, user.id);
  return secret;
}

export function confirmMfa(user: User, code: string) {
  const row = db().prepare("SELECT totp_secret, totp_enabled FROM users WHERE id = ?").get(user.id) as { totp_secret: string | null; totp_enabled: number };
  if (row.totp_enabled) return;
  if (!row.totp_secret || !verifyTotp(row.totp_secret, code.trim())) throw bad("That code didn't match. Check your phone's time and try the newest code.");
  db().prepare("UPDATE users SET totp_enabled = 1 WHERE id = ?").run(user.id);
  audit(user.id, "user.mfa_enabled", "user", user.id);
}
