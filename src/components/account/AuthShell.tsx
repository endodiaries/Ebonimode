import { Suspense, type ReactNode } from "react";

/** Shared frame for the sign-in, create-account and password pages. */
export function AuthShell({ title, deck, children }: { title: string; deck: string; children: ReactNode }) {
  return (
    <section className="gutter mx-auto w-full max-w-md pt-12 pb-20 md:pt-20 md:pb-28">
      <h1 className="text-center font-display text-3xl text-balance md:text-5xl">{title}</h1>
      <p className="mt-5 mb-10 text-center text-pretty text-ink-soft">{deck}</p>
      {/* The forms read the URL (?next=, ?error=), which is request-time data. */}
      <Suspense fallback={<div className="h-80 animate-pulse rounded-card bg-sand" aria-hidden="true" />}>{children}</Suspense>
    </section>
  );
}
