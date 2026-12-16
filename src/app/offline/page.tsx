import type { Metadata } from "next";
import { getSiteContact } from "@/lib/data/settings";

export const metadata: Metadata = {
  title: "You are offline",
  robots: { index: false, follow: false },
};

/** Shown by the service worker when a page cannot load because the connection is gone. */
export default async function OfflinePage() {
  const contact = await getSiteContact();
  return (
    <section className="gutter mx-auto flex min-h-[70svh] max-w-2xl flex-col items-center justify-center py-24 text-center">
      <h1 className="font-display text-4xl text-balance md:text-5xl">
        You are offline
      </h1>
      <p className="mt-6 max-w-[34rem] text-pretty text-ink-soft">
        Your bag is saved on this phone. When the connection comes back, tap
        below to carry on.
      </p>
      <p className="mt-10">
        {/* A full page load on purpose: an in-app navigation cannot recover from being offline. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/" className="btn btn-outline">
          Try again
        </a>
      </p>
      <p className="mt-8 text-pretty text-ink-soft">
        Need us now? WhatsApp{" "}
        <span className="whitespace-nowrap">{contact.phone}</span> or email{" "}
        {contact.email}.
      </p>
    </section>
  );
}
