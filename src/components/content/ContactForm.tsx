"use client";

import { useActionState, useState } from "react";
import { sendContactMessage, type ContactField, type ContactState } from "@/app/contact/actions";

const initial: ContactState = {};

const REPLY_OPTIONS = [
  { value: "email", label: "Email" },
  { value: "phone", label: "Phone call" },
  { value: "whatsapp", label: "WhatsApp" },
];

/** The Contact page form, after neimil.com (owner, 15 Dec 2026). Errors sit under their field. */
export function ContactForm() {
  const [state, action, pending] = useActionState(sendContactMessage, initial);
  const [cleared, setCleared] = useState<Set<ContactField>>(new Set());
  const [lastState, setLastState] = useState(state);
  if (state !== lastState) {
    setLastState(state);
    setCleared(new Set());
  }
  const errorOf = (f: ContactField) => (cleared.has(f) ? undefined : state.fields?.[f]);
  const clear = (f: ContactField) => () => setCleared((s) => (s.has(f) ? s : new Set(s).add(f)));

  if (state.ok) {
    return (
      <div role="status" className="rounded-card bg-sand px-6 py-10 text-center">
        <p className="font-display text-2xl">Thank you. Your message is with us.</p>
        <p className="mt-3 text-ink-soft">We will reply as soon as we can.</p>
      </div>
    );
  }

  const input = (name: ContactField | "lastName", label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}, required = false) => {
    const err = name === "lastName" ? undefined : errorOf(name);
    return (
      <div>
        <label htmlFor={`contact-${name}`} className="label mb-2 block">
          {label}
          {required && <span className="text-ink-soft"> (required)</span>}
        </label>
        <input
          id={`contact-${name}`}
          name={name}
          className="field aria-invalid:border-vermilion"
          aria-invalid={err ? true : undefined}
          aria-describedby={err ? `contact-${name}-error` : undefined}
          onChange={name === "lastName" ? undefined : clear(name)}
          defaultValue={v?.[name]}
          {...props}
        />
        {err && (
          <p id={`contact-${name}-error`} className="mt-2 text-vermilion">
            {err}
          </p>
        )}
      </div>
    );
  };

  const messageError = errorOf("message");
  const v = state.values;

  return (
    <form action={action} noValidate className="space-y-6">
      <div className="grid gap-6 sm:grid-cols-2 sm:gap-4">
        {input("firstName", "First name", { autoComplete: "given-name", required: true }, true)}
        {input("lastName", "Surname", { autoComplete: "family-name" })}
      </div>

      <fieldset>
        <legend className="label mb-2">How would you like us to reply?</legend>
        <div className="flex flex-wrap gap-x-6">
          {REPLY_OPTIONS.map((o) => (
            <label key={o.value} className="flex min-h-11 cursor-pointer items-center gap-3">
              <input type="checkbox" name="replyBy" value={o.value} defaultChecked={v ? v.replyBy.includes(o.value) : o.value === "email"} className="size-4 accent-ink" onChange={clear("phone")} />
              {o.label}
            </label>
          ))}
        </div>
      </fieldset>

      {input("email", "Email", { type: "email", autoComplete: "email", required: true, placeholder: "Your email address" }, true)}
      {input("phone", "Phone", { type: "tel", autoComplete: "tel", placeholder: "For a call or WhatsApp" })}

      <div>
        <label htmlFor="contact-message" className="label mb-2 block">
          Message<span className="text-ink-soft"> (required)</span>
        </label>
        <textarea
          id="contact-message"
          name="message"
          rows={6}
          maxLength={4000}
          required
          placeholder="Your message"
          className="field resize-y py-3 aria-invalid:border-vermilion"
          aria-invalid={messageError ? true : undefined}
          aria-describedby={messageError ? "contact-message-error" : undefined}
          onChange={clear("message")}
          defaultValue={v?.message}
        />
        {messageError && (
          <p id="contact-message-error" className="mt-2 text-vermilion">
            {messageError}
          </p>
        )}
      </div>

      {/* Honeypot for bots: hidden from people and assistive tech. */}
      <input type="text" name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />

      {state.error && (
        <p role="alert" className="text-vermilion">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending} className="btn disabled:opacity-60">
        {pending ? "Sending…" : "Send message"}
      </button>
    </form>
  );
}
