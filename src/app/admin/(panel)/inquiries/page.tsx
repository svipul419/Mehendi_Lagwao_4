import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { listInquiries, STATUSES } from "@/lib/inquiries";
import { can } from "@/lib/perms";
import { fmt } from "@/lib/format";
import { tel } from "@/components/site/Footer";
import { inquiryStatusAction } from "../../actions";

export default async function Inquiries({ searchParams }: PageProps<"/admin/inquiries">) {
  const user = await requireUser();
  if (!can(user, "inquiry.manage")) return <p className="adm-alert err">You do not have access to customer enquiries.</p>;
  const sp = await searchParams;
  const status = typeof sp.status === "string" ? sp.status : undefined;
  const rows = listInquiries(user, status);
  return (
    <>
      <h1>Enquiries</h1>
      <p className="muted">Every enquiry is a request for a quote — confirm availability with the customer before marking it booked.</p>
      <nav className="chips" aria-label="Filter by status">
        <Link href="/admin/inquiries" aria-current={!status ? "page" : undefined}>All open</Link>
        {STATUSES.map((s) => <Link key={s} href={`/admin/inquiries?status=${s}`} aria-current={status === s ? "page" : undefined}>{s}</Link>)}
      </nav>
      {rows.length === 0 ? <p className="muted">No enquiries here yet.</p> : (
        <ul className="leads">
          {rows.map((r) => (
            <li key={r.id} className="panel">
              <div className="lead-top">
                <div>
                  <strong>{r.name}</strong> <span className="badge">{r.ref}</span> <span className={`badge ${r.status === "new" ? "warn" : ""}`}>{r.status}</span>
                  <br /><span className="muted">{fmt(r.created_at)} · from {r.source_path || "unknown page"}</span>
                </div>
                <form action={inquiryStatusAction} className="inline-form">
                  <input type="hidden" name="id" value={r.id} />
                  <label className="sr-only" htmlFor={`st-${r.id}`}>Status for {r.ref}</label>
                  <select id={`st-${r.id}`} name="status" defaultValue={r.status}>
                    {STATUSES.map((s) => <option key={s}>{s}</option>)}
                  </select>
                  <button className="abtn sm" type="submit">Update</button>
                </form>
              </div>
              <dl className="lead-dl">
                <dt>Service</dt><dd>{r.service}</dd>
                <dt>Phone</dt><dd><a href={tel(r.phone)}>{r.phone}</a></dd>
                {r.email && <><dt>Email</dt><dd><a href={`mailto:${r.email}`}>{r.email}</a></dd></>}
                {r.event_date && <><dt>Event date</dt><dd>{r.event_date}</dd></>}
                {r.venue && <><dt>Venue / area</dt><dd>{r.venue}</dd></>}
                {r.guests && <><dt>Guests</dt><dd>{r.guests}</dd></>}
                {r.message && <><dt>Message</dt><dd>{r.message}</dd></>}
              </dl>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
