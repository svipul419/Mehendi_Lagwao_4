"use client";
import { useActionState } from "react";
import type { FormState } from "./actions";

/** Form wrapper for Server Actions: shows the action's error/success message and disables inputs while pending. */
export function ActionForm({
  action,
  children,
  className,
  encType,
}: {
  action: (s: FormState, fd: FormData) => Promise<FormState>;
  children: React.ReactNode;
  className?: string;
  encType?: "multipart/form-data";
}) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form action={formAction} className={className} encType={encType}>
      {state?.error && <p role="alert" className="adm-alert err">{state.error}</p>}
      {state?.message && <p role="status" className="adm-alert ok">{state.message}</p>}
      <fieldset disabled={pending} className="adm-fs">{children}</fieldset>
    </form>
  );
}
