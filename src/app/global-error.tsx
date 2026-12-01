"use client";

import { useEffect } from "react";

/** Last resort when even the layout fails: plain and self-contained (inline colours on purpose, because the site styles may not have loaded), still on-brand. */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    fetch("/api/client-error", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: error.message, digest: error.digest, stack: error.stack, url: window.location.pathname }),
      keepalive: true,
    }).catch(() => {});
  }, [error]);
  return (
    <html lang="en-NG">
      <body style={{ margin: 0, fontFamily: "Georgia, serif", background: "#ffffff", color: "#2b1f19", display: "grid", placeItems: "center", minHeight: "100dvh", textAlign: "center", padding: "2rem" }}>
        <main>
          <p style={{ letterSpacing: "0.3em", textTransform: "uppercase" }}>Ebonímode</p>
          <h1 style={{ fontWeight: 400, fontSize: "1.75rem" }}>Sorry, the shop did not load</h1>
          <p>Please try again in a moment.</p>
          <button type="button" onClick={reset} style={{ marginTop: "1.5rem", padding: "0.85rem 1.75rem", background: "#2b1f19", color: "#ffffff", border: 0, letterSpacing: "0.14em", textTransform: "uppercase", cursor: "pointer" }}>
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
