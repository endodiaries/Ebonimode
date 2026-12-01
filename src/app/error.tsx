"use client";

import Link from "next/link";
import { useEffect } from "react";

/** A calm message instead of a broken page; the error is reported. */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    fetch("/api/client-error", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: error.message, digest: error.digest, stack: error.stack, url: window.location.pathname }),
      keepalive: true,
    }).catch(() => {});
  }, [error]);
  return (
    <section className="gutter mx-auto flex min-h-[60vh] max-w-2xl flex-col items-center justify-center py-24 text-center">
      <p className="label text-ink-soft">Something went wrong</p>
      <h1 className="font-display mt-4 text-3xl md:text-4xl">Sorry, this page did not load</h1>
      <p className="font-editorial mt-6 text-xl">It is not you. Please try again; if it keeps happening, message us and we will help.</p>
      <p className="mt-10 flex flex-wrap justify-center gap-6">
        <button type="button" className="btn" onClick={reset}>
          Try again
        </button>
        <Link href="/" className="btn btn-outline">
          Go to the homepage
        </Link>
      </p>
    </section>
  );
}
