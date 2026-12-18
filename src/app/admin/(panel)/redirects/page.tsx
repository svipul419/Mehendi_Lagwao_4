import { requireUser } from "@/lib/auth";
import { can } from "@/lib/perms";
import { fmt } from "@/lib/format";
import { listRedirects } from "@/lib/redirects";
import { addRedirectAction, deleteRedirectAction } from "../../actions";
import { ActionForm } from "../../ui";

export default async function Redirects() {
  const user = await requireUser();
  if (!can(user, "page.publish")) return <p className="adm-alert err">Only publishers and admins can manage redirects.</p>;
  const rows = listRedirects();
  return (
    <>
      <h1>Redirects</h1>
      <p className="muted">Send visitors and search engines from an old URL to a new one (permanent redirect). Use this when a page moves or an old link is still shared.</p>
      <section className="panel">
        <ActionForm action={addRedirectAction} className="row-form">
          <div className="fld"><label htmlFor="r-from">From (old path)</label><input id="r-from" name="from" required placeholder="/old-bridal-page" /></div>
          <div className="fld"><label htmlFor="r-to">To (new path or https:// address)</label><input id="r-to" name="to" required placeholder="/services/bridal-mehndi" /></div>
          <button className="abtn primary" type="submit">Save redirect</button>
        </ActionForm>
      </section>
      {rows.length === 0 ? <p className="muted">No redirects yet.</p> : (
        <table className="atable">
          <thead><tr><th>From</th><th>To</th><th>Added</th><th><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td><code>{r.from_path}</code></td><td><code>{r.to_path}</code></td><td>{fmt(r.created_at)}{r.by && ` · ${r.by}`}</td>
                <td className="right">
                  <form action={deleteRedirectAction}><input type="hidden" name="id" value={r.id} /><button className="abtn sm ghost danger" type="submit">Delete</button></form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
