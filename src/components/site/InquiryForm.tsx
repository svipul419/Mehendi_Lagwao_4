"use client";
import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";

const SERVICES = ["Bridal Mehendi", "Party & Events", "Arabic Designs", "Contemporary Art", "Not sure yet"];
const newKey = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;

type Props = { defaultService: string; design: string; sourcePath: string; phone: string; hours: string };

export default function InquiryForm({ defaultService, design, sourcePath, phone, hours }: Props) {
  const [key, setKey] = useState(newKey);
  const [service, setService] = useState(SERVICES.includes(defaultService) ? defaultService : "");
  const [sending, setSending] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [alert, setAlert] = useState("");
  const [reference, setReference] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const today = new Date().toISOString().slice(0, 10);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSending(true);
    setErrors({});
    setAlert("");
    const body = { ...Object.fromEntries(new FormData(e.currentTarget)), idempotencyKey: key, sourcePath };
    try {
      const res = await fetch("/api/public/v1/inquiries", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        setReference(json.reference);
        return;
      }
      if (res.status === 422 && json.fields) {
        setErrors(json.fields);
        setAlert(json.error);
        requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
        return;
      }
      setAlert(json.error ?? `Something went wrong. Please call us on ${phone}.`);
      setKey(newKey());
    } catch {
      setAlert(`We could not reach the server. Please try again or call us on ${phone}.`);
    } finally {
      setSending(false);
    }
  }

  if (reference)
    return (
      <div className="form-card form-done" role="status">
        <h3>Thank you, we have your details</h3>
        <p>Your reference</p>
        <p className="ref">{reference}</p>
        <p>
          This is <strong>not yet a confirmed booking</strong>. We will call or message you during working hours ({hours}) to discuss your
          design, availability and quote.
        </p>
      </div>
    );

  const f = (name: string) => ({
    id: `f-${name}`,
    name,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `e-${name}` : undefined,
  });
  const err = (name: string) => errors[name] && <span id={`e-${name}`} className="field-err">{errors[name]}</span>;
  const needsDate = service === "Bridal Mehendi" || service === "Party & Events";

  return (
    <form ref={formRef} className="form-card" onSubmit={onSubmit} noValidate>
      {alert && <p className="form-alert" role="alert">{alert}</p>}
      <div className="form-grid">
        <div className="field">
          <label htmlFor="f-name">Your name</label>
          <input {...f("name")} autoComplete="name" required maxLength={80} />
          {err("name")}
        </div>
        <div className="field">
          <label htmlFor="f-phone">Phone / WhatsApp</label>
          <input {...f("phone")} type="tel" inputMode="tel" autoComplete="tel" required placeholder="+91" maxLength={20} />
          {err("phone")}
        </div>
        <div className="field">
          <label htmlFor="f-email">Email <small>(optional)</small></label>
          <input {...f("email")} type="email" autoComplete="email" maxLength={120} />
          {err("email")}
        </div>
        <div className="field">
          <label htmlFor="f-service">Service</label>
          <select {...f("service")} required value={service} onChange={(e) => setService(e.target.value)}>
            <option value="" disabled>Select a service</option>
            {SERVICES.map((s) => <option key={s}>{s}</option>)}
          </select>
          {err("service")}
        </div>
        <div className="field">
          <label htmlFor="f-eventDate">Event date {!needsDate && <small>(optional)</small>}</label>
          <input {...f("eventDate")} type="date" min={today} required={needsDate} />
          {err("eventDate")}
        </div>
        <div className="field">
          <label htmlFor="f-venue">Venue or area <small>(optional)</small></label>
          <input {...f("venue")} autoComplete="address-level2" maxLength={120} placeholder="e.g. South Delhi" />
          {err("venue")}
        </div>
        {service === "Party & Events" && (
          <div className="field">
            <label htmlFor="f-guests">Approx. number of guests</label>
            <input {...f("guests")} type="number" inputMode="numeric" min={1} max={2000} required />
            {err("guests")}
          </div>
        )}
        <div className="field full">
          <label htmlFor="f-message">Tell us about your design <small>(optional)</small></label>
          <textarea {...f("message")} maxLength={1500} defaultValue={design ? `I'd like a design similar to "${design}".` : ""} />
          {err("message")}
        </div>
        <div className="hp" aria-hidden="true">
          <label htmlFor="f-website">Leave this empty</label>
          <input id="f-website" name="website" tabIndex={-1} autoComplete="off" />
        </div>
      </div>
      <p className="actions">
        <button className="btn" type="submit" disabled={sending}>{sending ? "Sending…" : "Send enquiry"}</button>
      </p>
      <p className="form-note">
        We use these details only to respond to your enquiry — see our <Link href="/privacy-policy">privacy policy</Link>. Sending this form is a
        request for a quote, not a confirmed booking.
      </p>
    </form>
  );
}
