export type Role = "admin" | "publisher" | "editor";
export type User = { id: number; email: string; name: string; role: Role };

const EDITOR = ["page.edit", "page.submit", "media.upload"] as const;
const PUBLISHER = [
  ...EDITOR,
  "page.publish",
  "page.restore",
  "page.protected", // legal pages: only publishers/admins may change them
  "page.create",
  "settings.edit",
  "inquiry.manage",
] as const;
const ADMIN = [...PUBLISHER, "user.manage"] as const;

export type Perm = (typeof ADMIN)[number];

const MATRIX: Record<Role, readonly Perm[]> = { editor: EDITOR, publisher: PUBLISHER, admin: ADMIN };

export const can = (u: User | null | undefined, p: Perm) => !!u && MATRIX[u.role].includes(p);

export class AppError extends Error {
  code: "forbidden" | "conflict" | "invalid" | "not_found";
  constructor(code: AppError["code"], message: string) {
    super(message);
    this.code = code;
  }
}

export function assertCan(u: User | null | undefined, p: Perm) {
  if (!can(u, p)) throw new AppError("forbidden", "You do not have permission to do that.");
}
