import { Suspense, type ReactNode } from "react";
import { AuthSwitch } from "./AuthForms";

/**
 * Shared frame for the sign-in, create-account and password pages (owner, 16 Dec 2026: centred
 * on white). Sign in and Create account share a switch at the top, so either is one tap from the
 * other; the password pages keep a plain centred title.
 */
export function AuthShell({
  title,
  deck,
  tab,
  children,
}: {
  title: string;
  deck: string;
  /** Sign in and Create account show the switch between them in place of a plain title. */
  tab?: "sign-in" | "create";
  children: ReactNode;
}) {
  return (
    <section className="gutter mx-auto w-full max-w-md pt-12 pb-20 md:pt-20 md:pb-28">
      {tab ? (
        <>
          <h1 className="sr-only">{title}</h1>
          {/* The switch keeps ?next= so signing in still returns the visitor where they were. */}
          <Suspense fallback={<div className="h-12" aria-hidden="true" />}>
            <AuthSwitch current={tab} />
          </Suspense>
        </>
      ) : (
        <h1 className="text-center font-display text-3xl text-balance md:text-5xl">{title}</h1>
      )}
      <p className="mt-6 mb-10 text-center text-pretty text-ink-soft">{deck}</p>
      {/* The forms read the URL (?next=, ?error=), which is request-time data. */}
      <Suspense fallback={<div className="h-80 animate-pulse rounded-card bg-sand" aria-hidden="true" />}>{children}</Suspense>
    </section>
  );
}
