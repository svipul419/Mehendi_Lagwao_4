import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { listPages, pendingReviewCount, recentActivity } from "@/lib/cms";
import { newInquiryCount } from "@/lib/inquiries";
import { can } from "@/lib/perms";
import { fmt } from "@/lib/format";
import { notificationHealth } from "@/lib/notify";
import { failedJobCount } from "@/lib/schedule";

export default async function Dashboard() {
  const user = await requireUser();
  const pages = listPages();
  const unpublished = pages.filter((p) => p.published_from_version !== p.draft_version).length;
  const leads = can(user, "inquiry.manage") ? newInquiryCount() : null;
  const alerts = can(user, "inquiry.manage") ? notificationHealth() : null;
  const failedJobs = can(user, "page.publish") ? failedJobCount() : 0;
  return (
    <>
      <h1>Welcome, {user.name}</h1>
      {alerts && (alerts.failed ?? 0) > 0 && (
        <p className="adm-alert err">{alerts.failed} enquiry alert email(s) could not be delivered after several retries. The enquiries are safe in the inbox — please check them and the email settings.</p>
      )}
      {alerts && !process.env.SMTP_HOST && (
        <p className="adm-alert info">Email alerts for new enquiries are not configured yet (SMTP settings). New enquiries still appear under Enquiries.</p>
      )}
      {failedJobs > 0 && <p className="adm-alert err">{failedJobs} scheduled publish(es) did not run in the last 7 days — see Recent activity.</p>}
      <div className="tiles">
        <Link href="/admin/pages" className="tile-stat"><strong>{pages.length}</strong><span>Pages</span></Link>
        <Link href="/admin/pages" className="tile-stat"><strong>{unpublished}</strong><span>With unpublished changes</span></Link>
        <Link href="/admin/pages" className="tile-stat"><strong>{pendingReviewCount()}</strong><span>Waiting for review</span></Link>
        {leads !== null && <Link href="/admin/inquiries" className="tile-stat"><strong>{leads}</strong><span>New enquiries</span></Link>}
      </div>
      <h2>Recent activity</h2>
      <table className="atable">
        <thead><tr><th>When</th><th>Who</th><th>Action</th><th>Detail</th></tr></thead>
        <tbody>
          {recentActivity().map((a, i) => (
            <tr key={i}><td>{fmt(a.at)}</td><td>{a.user ?? "Website visitor"}</td><td>{a.action}</td><td>{a.detail}</td></tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
