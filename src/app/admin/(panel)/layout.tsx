import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/perms";
import { logoutAction } from "../actions";

export default async function Panel({ children }: { children: React.ReactNode }) {
  const user = await requireUser({ allowWithoutMfa: true });
  const links: [string, string, boolean][] = [
    ["/admin", "Dashboard", true],
    ["/admin/pages", "Pages", true],
    ["/admin/media", "Media", true],
    ["/admin/inquiries", "Enquiries", can(user, "inquiry.manage")],
    ["/admin/settings", "Site settings", can(user, "settings.edit")],
    ["/admin/redirects", "Redirects", can(user, "page.publish")],
    ["/admin/users", "Users", can(user, "user.manage")],
    ["/admin/account", "My account", true],
  ];
  return (
    <div className="adm">
      <aside className="adm-side">
        <p className="adm-brand">Mehendi Lagwao <span>WMS</span></p>
        <nav aria-label="Admin">
          <ul>
            {links.filter(([, , show]) => show).map(([href, label]) => (
              <li key={href}><Link href={href}>{label}</Link></li>
            ))}
            <li><a href="/" target="_blank" rel="noopener">View live site ↗</a></li>
          </ul>
        </nav>
        <div className="adm-user">
          <strong>{user.name}</strong>
          <span>{user.role}</span>
          <form action={logoutAction}><button className="abtn ghost sm" type="submit">Sign out</button></form>
        </div>
      </aside>
      <main className="adm-main">{children}</main>
    </div>
  );
}
