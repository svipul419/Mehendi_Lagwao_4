import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { listPages } from "@/lib/cms";
import { can } from "@/lib/perms";
import { fmt } from "@/lib/format";
import { createPageAction } from "../../actions";
import { ActionForm } from "../../ui";

export default async function Pages() {
  const user = await requireUser();
  const pages = listPages();
  return (
    <>
      <h1>Pages</h1>
      <p className="muted">Edits are saved as drafts. Visitors only see a page after it is published.</p>
      <table className="atable">
        <thead><tr><th>Page</th><th>Path</th><th>Status</th><th>Last edited</th><th><span className="sr-only">Actions</span></th></tr></thead>
        <tbody>
          {pages.map((p) => (
            <tr key={p.id}>
              <td><Link href={`/admin/pages/${p.id}`}><strong>{p.title}</strong></Link>{p.protected ? <span className="badge">Protected</span> : null}</td>
              <td><code>{p.path}</code></td>
              <td>
                {!p.published_revision_id ? <span className="badge warn">Never published</span>
                  : p.draft_status === "in_review" ? <span className="badge info">In review</span>
                  : p.published_from_version !== p.draft_version ? <span className="badge warn">Unpublished changes</span>
                  : <span className="badge ok">Live</span>}
              </td>
              <td>{fmt(p.updated_at)}</td>
              <td className="right">
                <Link className="abtn sm" href={`/admin/pages/${p.id}`}>Edit</Link>{" "}
                {p.published_revision_id && <a className="abtn ghost sm" href={p.path} target="_blank" rel="noopener">View ↗</a>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {can(user, "page.create") && (
        <section className="panel">
          <h2>Create a page</h2>
          <ActionForm action={createPageAction} className="row-form">
            <div className="fld"><label htmlFor="np-title">Title</label><input id="np-title" name="title" required maxLength={80} placeholder="Arabic Mehndi" /></div>
            <div className="fld"><label htmlFor="np-path">Path</label><input id="np-path" name="path" required placeholder="/services/arabic-mehndi" /></div>
            <button className="abtn primary" type="submit">Create draft</button>
          </ActionForm>
        </section>
      )}
    </>
  );
}
