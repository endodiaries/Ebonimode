"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState, useId, useState } from "react";
import {
  requestPasswordReset,
  signIn,
  signInWithGoogle,
  signUp,
  updatePassword,
  type AuthState,
} from "@/app/account/actions";

const initial: AuthState = {};

const linkErrors: Record<string, string> = {
  link: "That link has expired or was already used. Please try again.",
  google: "We could not reach Google just now. Please try again.",
};

/** Only same-site paths are passed along; the server checks again. */
function useNext(): string {
  const next = useSearchParams().get("next") ?? "";
  return next.startsWith("/") && !next.startsWith("//") ? next : "";
}

function Field({
  label,
  hint,
  type,
  ...input
}: { label: string; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  const [shown, setShown] = useState(false);
  const password = type === "password";
  return (
    <div>
      <label htmlFor={id} className="label mb-2 block">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={password && shown ? "text" : type}
          aria-describedby={hint ? `${id}-hint` : undefined}
          className={`field ${password ? "pr-12" : ""}`}
          {...input}
        />
        {password && (
          <button
            type="button"
            onClick={() => setShown((v) => !v)}
            aria-pressed={shown}
            aria-controls={id}
            aria-label={shown ? "Hide password" : "Show password"}
            className="absolute inset-y-0 right-0 flex w-12 cursor-pointer items-center justify-center text-ink-soft transition-colors duration-150 hover:text-ink"
          >
            <EyeIcon open={!shown} />
          </button>
        )}
      </div>
      {hint && (
        <p id={`${id}-hint`} className="mt-2 text-sm text-ink-soft">
          {hint}
        </p>
      )}
    </div>
  );
}

/** An eye (show the password) or a struck-through eye (hide it). */
function EyeIcon({ open }: { open: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
      {!open && <path d="M4 20 20 4" />}
    </svg>
  );
}

/** Sign in | Create account: two links styled as a switch; the current one is underlined. */
export function AuthSwitch({ current }: { current: "sign-in" | "create" }) {
  const next = useNext();
  const query = next ? `?next=${encodeURIComponent(next)}` : "";
  const tabs = [
    { key: "sign-in", label: "Sign in", href: `/account/sign-in${query}` },
    { key: "create", label: "Create account", href: `/account/create${query}` },
  ] as const;
  return (
    <nav
      aria-label="Sign in or create an account"
      className="flex justify-center gap-8 border-b border-ink/15"
      style={{ viewTransitionName: "auth-switch" }}
    >
      {tabs.map((t) => {
        const active = t.key === current;
        return (
          <Link
            key={t.key}
            href={t.href}
            // Create account sits to the right: going there slides forward, coming back slides back.
            transitionTypes={[t.key === "create" ? "auth-forward" : "auth-back"]}
            aria-current={active ? "page" : undefined}
            className={`relative pb-3 font-display text-2xl whitespace-nowrap transition-colors duration-150 ${
              active ? "text-ink" : "text-ink-soft hover:text-ink"
            }`}
          >
            {t.label}
            {/* One underline shared by both pages, so it glides from one tab to the other. */}
            {active && <span className="absolute inset-x-0 -bottom-px h-0.5 bg-ink" style={{ viewTransitionName: "auth-underline" }} aria-hidden="true" />}
          </Link>
        );
      })}
    </nav>  );
}

function Notice({ state, extraError }: { state: AuthState; extraError?: string }) {
  const error = state.error ?? extraError;
  return (
    <div aria-live="polite">
      {error && (
        <p role="alert" className="rounded-card border border-crimson/30 bg-crimson/5 px-4 py-3 text-crimson">
          {error}
        </p>
      )}
      {state.message && <p className="rounded-card bg-sand/60 px-4 py-3">{state.message}</p>}
    </div>
  );
}

function GoogleButton({ next }: { next: string }) {
  return (
    <form action={signInWithGoogle}>
      <input type="hidden" name="next" value={next} />
      <button type="submit" className="btn btn-outline w-full gap-3">
        <GoogleMark />
        Continue with Google
      </button>
    </form>
  );
}

/** Google's own "G" in its brand colours, as Google asks sign-in buttons to show it. */
function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true" className="shrink-0">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.9 6.1C12.4 13.7 17.7 9.5 24 9.5Z" />
      <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 2.9-2.2 5.4-4.7 7.1l7.6 5.9c4.4-4.1 6.9-10.1 6.9-17.5Z" />
      <path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.6 10.7l7.9-6.1Z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.6-4.2-13.5-10l-7.9 6.1C6.6 42.6 14.6 48 24 48Z" />
    </svg>
  );
}

function Divider() {
  return (
    <div className="flex items-center gap-4" role="separator">
      <span className="h-px flex-1 bg-ink/15" />
      <span className="label text-ink-soft">or</span>
      <span className="h-px flex-1 bg-ink/15" />
    </div>
  );
}

export function SignInForm() {
  const [state, action, pending] = useActionState(signIn, initial);
  const params = useSearchParams();
  const next = useNext();

  return (
    <div className="space-y-6">
      <Notice state={state} extraError={linkErrors[params.get("error") ?? ""]} />
      <form action={action} className="space-y-5" noValidate>
        <input type="hidden" name="next" value={next} />
        <Field label="Email" name="email" type="email" autoComplete="email" required defaultValue={state.email} />
        <Field label="Password" name="password" type="password" autoComplete="current-password" required />
        <button type="submit" className="btn w-full" disabled={pending}>
          {pending ? "Signing in…" : "Sign in"}
        </button>
      </form>
      <p className="text-center">
        <Link href="/account/forgot-password" className="text-link">
          Forgot your password?
        </Link>
      </p>
      <Divider />
      <GoogleButton next={next} />
    </div>
  );
}

export function SignUpForm() {
  const [state, action, pending] = useActionState(signUp, initial);
  const next = useNext();

  return (
    <div className="space-y-6">
      <Notice state={state} />
      {!state.message && (
        <>
          <ul className="space-y-2 rounded-card bg-sand/50 px-5 py-4 text-ink-soft">
            {["Save pieces to your wishlist and see them on any device", "Follow your orders from making to delivery", "Keep your delivery addresses for next time"].map((b) => (
              <li key={b} className="flex gap-3">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true" className="mt-0.5 shrink-0 text-ink">
                  <path d="m5 12.5 4.5 4.5L19 7.5" />
                </svg>
                {b}
              </li>
            ))}
          </ul>
          <form action={action} className="space-y-5" noValidate>
            <input type="hidden" name="next" value={next} />
            <Field label="Full name" name="fullName" autoComplete="name" required defaultValue={state.fullName} />
            <Field label="Email" name="email" type="email" autoComplete="email" required defaultValue={state.email} />
            <Field
              label="Password"
              name="password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              hint="At least 8 characters."
            />
            <button type="submit" className="btn w-full" disabled={pending}>
              {pending ? "Creating your account…" : "Create account"}
            </button>
          </form>
          <Divider />
          <GoogleButton next={next} />
        </>
      )}
    </div>
  );
}

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(requestPasswordReset, initial);
  return (
    <div className="space-y-6">
      <Notice state={state} />
      {!state.message && (
        <form action={action} className="space-y-5" noValidate>
          <Field label="Email" name="email" type="email" autoComplete="email" required defaultValue={state.email} />
          <button type="submit" className="btn w-full" disabled={pending}>
            {pending ? "Sending…" : "Send reset link"}
          </button>
        </form>
      )}
      <p className="text-center">
        <Link href="/account/sign-in" className="text-link">
          Back to sign in
        </Link>
      </p>
    </div>
  );
}

export function UpdatePasswordForm() {
  const [state, action, pending] = useActionState(updatePassword, initial);
  return (
    <div className="space-y-6">
      <Notice state={state} />
      <form action={action} className="space-y-5" noValidate>
        <Field
          label="New password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          hint="At least 8 characters."
        />
        <button type="submit" className="btn w-full" disabled={pending}>
          {pending ? "Saving…" : "Save new password"}
        </button>
      </form>
    </div>
  );
}
