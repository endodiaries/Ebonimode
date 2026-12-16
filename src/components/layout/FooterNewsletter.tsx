"use client";

import Link from "next/link";
import { useActionState, useId } from "react";
import { subscribeToNewsletter, type NewsletterState } from "@/app/actions";

const initial: NewsletterState = {};

/** The footer's newsletter sign-up: one outlined box with the email and Subscribe inside it, on white. */
export function FooterNewsletter() {
  const [state, action, pending] = useActionState(
    subscribeToNewsletter,
    initial,
  );
  const id = useId();

  if (state.ok) {
    return (
      <p role="status" className="mt-6 text-ink">
        Thank you. You are on the list.
      </p>
    );
  }
  return (
    <form action={action} noValidate className="mx-auto mt-6 max-w-md text-left">
      <input type="hidden" name="source" value="footer" />
      <div className="flex min-h-12 items-center rounded-card border border-ink/25 bg-white text-ink focus-within:border-ink focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-emerald">
        <label htmlFor={`${id}-email`} className="sr-only">
          Email address
        </label>
        <input
          id={`${id}-email`}
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="Email address"
          aria-describedby={`${id}-error ${id}-consent`}
          className="h-12 min-w-0 flex-1 bg-transparent px-4 text-base placeholder:text-ink-soft focus:outline-none"
        />
        {/* Honeypot for bots: hidden from people and assistive tech. */}
        <input
          type="text"
          name="company"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="hidden"
        />
        <button
          type="submit"
          disabled={pending}
          className="h-12 shrink-0 cursor-pointer px-4 text-xs tracking-[0.1em] uppercase hover:text-emerald disabled:opacity-60"
        >
          {pending ? "Joining…" : "Subscribe"}
        </button>
      </div>
      <p
        id={`${id}-error`}
        role="alert"
        className="mt-2 min-h-5 text-sm text-crimson"
      >
        {state.error}
      </p>
      <p id={`${id}-consent`} className="text-center text-sm text-pretty text-ink-soft">
        Unsubscribe at any time. See our{" "}
        <Link
          href="/privacy"
          className="underline underline-offset-2 hover:text-ink"
        >
          privacy policy
        </Link>
        .
      </p>
    </form>
  );
}
