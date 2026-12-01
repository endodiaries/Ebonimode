import "server-only";
import { randomUUID } from "node:crypto";

/**
 * Error reporting. Every error is logged; when SENTRY_DSN is set it is also sent to Sentry
 * (their standard envelope format, no SDK needed). The DSN stays on the server.
 */

type Report = { error: unknown; where: string; url?: string; method?: string; digest?: string; extra?: Record<string, unknown> };

function parseDsn(dsn: string) {
  const m = /^https:\/\/([^@]+)@([^/]+)\/(\d+)$/.exec(dsn.trim());
  return m ? { key: m[1], host: m[2], project: m[3] } : null;
}

export async function reportError({ error, where, url, method, digest, extra }: Report): Promise<void> {
  const err = error instanceof Error ? error : new Error(String(error));
  console.error(`[${where}]`, digest ? `(digest ${digest})` : "", err);
  const dsn = parseDsn(process.env.SENTRY_DSN ?? "");
  if (!dsn) return;
  const eventId = randomUUID().replace(/-/g, "");
  const event = {
    event_id: eventId,
    timestamp: Date.now() / 1000,
    platform: "javascript",
    level: "error",
    environment: process.env.NODE_ENV,
    server_name: "ebonimode",
    tags: { where, ...(digest ? { digest } : {}) },
    request: url ? { url, method } : undefined,
    exception: { values: [{ type: err.name, value: err.message.slice(0, 2000), stacktrace: err.stack ? { frames: [{ filename: where, function: err.stack.slice(0, 4000) }] } : undefined }] },
    extra,
  };
  const body = `${JSON.stringify({ event_id: eventId, sent_at: new Date().toISOString() })}\n${JSON.stringify({ type: "event" })}\n${JSON.stringify(event)}`;
  try {
    await fetch(`https://${dsn.host}/api/${dsn.project}/envelope/`, {
      method: "POST",
      headers: { "Content-Type": "application/x-sentry-envelope", "X-Sentry-Auth": `Sentry sentry_version=7, sentry_key=${dsn.key}, sentry_client=ebonimode/1.0` },
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });
  } catch {
    /* reporting must never break the page */
  }
}
