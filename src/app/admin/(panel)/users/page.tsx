import { requireUser } from "@/lib/auth";
import { can } from "@/lib/perms";
import { fmt } from "@/lib/format";
import { listUsers, ROLES } from "@/lib/users";
import { createUserAction, resetMfaAction, resetPasswordAction, updateUserAction } from "../../actions";
import { ActionForm } from "../../ui";

const ROLE_HELP = {
  editor: "edit drafts, submit for review, upload media",
  publisher: "everything editors can, plus publish, schedule, restore, legal pages, settings, enquiries, redirects",
  admin: "everything, plus managing users",
};

export default async function Users() {
  const me = await requireUser();
  if (!can(me, "user.manage")) return <p className="adm-alert err">Only admins can manage users.</p>;
  const users = listUsers(me);
  return (
    <>
      <h1>Users</h1>
      <ul className="muted role-help">{ROLES.map((r) => <li key={r}><strong style={{ textTransform: "capitalize" }}>{r}</strong>: {ROLE_HELP[r]}</li>)}</ul>
      <ul className="leads">
        {users.map((u) => (
          <li key={u.id} className="panel">
            <div className="lead-top">
              <div>
                <strong>{u.name}</strong> {u.id === me.id && <span className="badge">You</span>}
                {u.disabled ? <span className="badge warn">Disabled</span> : null}
                {u.totp_enabled ? <span className="badge ok">Two-step on</span> : <span className="badge">Two-step off</span>}
                <br /><span className="muted">{u.email} · added {fmt(u.created_at)}</span>
              </div>
            </div>
            {u.id !== me.id && (
              <div className="user-actions">
                <ActionForm action={updateUserAction} className="inline-form">
                  <input type="hidden" name="id" value={u.id} />
                  <label className="sr-only" htmlFor={`role-${u.id}`}>Role for {u.name}</label>
                  <select id={`role-${u.id}`} name="role" defaultValue={u.role}>{ROLES.map((r) => <option key={r} value={r}>{r}</option>)}</select>
                  <label className="check"><input type="checkbox" name="disabled" defaultChecked={!!u.disabled} /> Disabled</label>
                  <button className="abtn sm" type="submit">Save</button>
                </ActionForm>
                <ActionForm action={resetPasswordAction} className="inline-form">
                  <input type="hidden" name="id" value={u.id} />
                  <label className="sr-only" htmlFor={`pw-${u.id}`}>New temporary password for {u.name}</label>
                  <input id={`pw-${u.id}`} name="password" type="text" minLength={12} required placeholder="New temporary password" autoComplete="off" />
                  <button className="abtn sm ghost" type="submit">Reset password</button>
                </ActionForm>
                {u.totp_enabled ? (
                  <ActionForm action={resetMfaAction} className="inline-form">
                    <input type="hidden" name="id" value={u.id} />
                    <button className="abtn sm ghost danger" type="submit">Reset two-step</button>
                  </ActionForm>
                ) : null}
              </div>
            )}
          </li>
        ))}
      </ul>
      <section className="panel">
        <h2>Add a user</h2>
        <ActionForm action={createUserAction} className="settings-form">
          <div className="grid2">
            <div className="fld"><label htmlFor="nu-name">Name</label><input id="nu-name" name="name" required maxLength={80} /></div>
            <div className="fld"><label htmlFor="nu-email">Email</label><input id="nu-email" name="email" type="email" required /></div>
            <div className="fld"><label htmlFor="nu-role">Role</label><select id="nu-role" name="role" defaultValue="editor">{ROLES.map((r) => <option key={r} value={r}>{r}</option>)}</select></div>
            <div className="fld"><label htmlFor="nu-pw">Temporary password (12+ characters)</label><input id="nu-pw" name="password" type="text" minLength={12} required autoComplete="off" /></div>
          </div>
          <button className="abtn primary" type="submit">Add user</button>
        </ActionForm>
      </section>
    </>
  );
}
