import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/cms";
import { can } from "@/lib/perms";
import { LEGAL_LINKS } from "@/lib/settings";
import { saveSettingsAction } from "../../actions";
import { ActionForm } from "../../ui";

const F = ({ name, label, value, type = "text" }: { name: string; label: string; value: string; type?: string }) => (
  <div className="fld"><label htmlFor={`s-${name}`}>{label}</label><input id={`s-${name}`} name={name} type={type} defaultValue={value} maxLength={400} /></div>
);

export default async function SettingsPage() {
  const user = await requireUser();
  if (!can(user, "settings.edit")) return <p className="adm-alert err">Only publishers and admins can change site settings.</p>;
  const s = getSettings();
  return (
    <>
      <h1>Site settings</h1>
      <p className="muted">Header, footer and contact details shown on every page. Changes go live as soon as you save.</p>
      <ActionForm action={saveSettingsAction} className="panel settings-form">
        <h2>Business</h2>
        <div className="grid2">
          <F name="businessName" label="Business name" value={s.businessName} />
          <F name="tagline" label="Tagline" value={s.tagline} />
          <F name="phone" label="Phone" value={s.phone} type="tel" />
          <F name="whatsapp" label="WhatsApp number (optional)" value={s.whatsapp} type="tel" />
          <F name="email" label="Email" value={s.email} type="email" />
          <F name="location" label="Location" value={s.location} />
          <F name="hours" label="Opening hours" value={s.hours} />
        </div>
        <div className="fld"><label htmlFor="s-footer">Footer text</label><textarea id="s-footer" name="footerText" rows={3} defaultValue={s.footerText} maxLength={400} /></div>
        <h2>Social links</h2>
        <div className="grid2">
          <F name="instagram" label="Instagram URL" value={s.instagram} type="url" />
          <F name="facebook" label="Facebook URL" value={s.facebook} type="url" />
          <F name="youtube" label="YouTube URL" value={s.youtube} type="url" />
        </div>
        <h2>Main menu</h2>
        <div className="fld">
          <label htmlFor="s-nav">One link per line as <code>Label | /path</code> (max 8)</label>
          <textarea id="s-nav" name="nav" rows={7} defaultValue={s.nav.map((l) => `${l.label} | ${l.href}`).join("\n")} />
        </div>
        <div className="grid2">
          <F name="ctaLabel" label="Header button label" value={s.navCta.label} />
          <F name="ctaHref" label="Header button link" value={s.navCta.href} />
        </div>
        <p className="muted">Footer legal links ({LEGAL_LINKS.map((l) => l.label).join(", ")}) are always shown and cannot be removed here.</p>
        <button className="abtn primary" type="submit">Save settings</button>
      </ActionForm>
    </>
  );
}
