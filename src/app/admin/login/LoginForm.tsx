"use client";
import { useActionState } from "react";
import { loginAction } from "../actions";

export default function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, null);
  return (
    <form action={action}>
      {state?.error && <p role="alert" className="adm-alert err">{state.error}</p>}
      <fieldset disabled={pending} className="adm-fs">
        {state?.mfa ? (
          <>
            <p className="muted">Open your authenticator app and enter the 6-digit code for Mehendi Lagwao.</p>
            <div className="fld">
              <label htmlFor="code">Verification code</label>
              <input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required autoFocus />
            </div>
            <button className="abtn primary wide" type="submit">Verify</button>
          </>
        ) : (
          <>
            <div className="fld">
              <label htmlFor="email">Email</label>
              <input id="email" name="email" type="email" autoComplete="username" required />
            </div>
            <div className="fld">
              <label htmlFor="password">Password</label>
              <input id="password" name="password" type="password" autoComplete="current-password" required />
            </div>
            <button className="abtn primary wide" type="submit">Sign in</button>
          </>
        )}
      </fieldset>
    </form>
  );
}
