import QRCode from "qrcode";
import { mfaRequired, requireUser } from "@/lib/auth";
import { otpauthUrl } from "@/lib/totp";
import { pendingMfaSecret } from "@/lib/users";
import { changePasswordAction, confirmMfaAction } from "../../actions";
import { ActionForm } from "../../ui";

export default async function Account() {
  const user = await requireUser({ allowWithoutMfa: true });
  const secret = user.mfa ? null : pendingMfaSecret(user);
  const qr = secret ? await QRCode.toDataURL(otpauthUrl(secret, user.email), { margin: 1, width: 220 }) : null;
  return (
    <>
      <h1>My account</h1>
      <p className="muted">{user.name} · {user.email} · <span style={{ textTransform: "capitalize" }}>{user.role}</span></p>
      {mfaRequired(user) && <p className="adm-alert info">Your role can publish to the live site, so two-step login is required before you continue.</p>}

      <section className="panel" aria-labelledby="mfa-h">
        <h2 id="mfa-h">Two-step login</h2>
        {user.mfa ? (
          <p><span className="badge ok">On</span> You&apos;ll be asked for a code from your authenticator app at each sign-in. If you lose your phone, ask an admin to reset it.</p>
        ) : (
          <div className="mfa-setup">
            {qr && <img src={qr} alt="QR code to add Mehendi Lagwao to your authenticator app" width={220} height={220} />}
            <div>
              <ol>
                <li>Install an authenticator app (Google Authenticator, Microsoft Authenticator or similar).</li>
                <li>Scan the QR code, or enter this key manually: <code className="secret">{secret}</code></li>
                <li>Enter the 6-digit code it shows.</li>
              </ol>
              <ActionForm action={confirmMfaAction} className="row-form">
                <div className="fld"><label htmlFor="mfa-code">6-digit code</label><input id="mfa-code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required /></div>
                <button className="abtn primary" type="submit">Turn on</button>
              </ActionForm>
            </div>
          </div>
        )}
      </section>

      <section className="panel" aria-labelledby="pw-h">
        <h2 id="pw-h">Change password</h2>
        <ActionForm action={changePasswordAction} className="settings-form">
          <div className="grid2">
            <div className="fld"><label htmlFor="pw-cur">Current password</label><input id="pw-cur" name="current" type="password" autoComplete="current-password" required /></div>
            <div />
            <div className="fld"><label htmlFor="pw-new">New password (12+ characters)</label><input id="pw-new" name="next" type="password" autoComplete="new-password" minLength={12} required /></div>
            <div className="fld"><label htmlFor="pw-conf">Repeat new password</label><input id="pw-conf" name="confirm" type="password" autoComplete="new-password" minLength={12} required /></div>
          </div>
          <button className="abtn primary" type="submit">Change password</button>
        </ActionForm>
      </section>
    </>
  );
}
