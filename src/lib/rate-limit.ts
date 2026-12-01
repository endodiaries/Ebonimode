import "server-only";
import { headers } from "next/headers";

/**
 * A simple per-visitor rate limit for public forms (newsletter, reviews, restock alerts,
 * checkout, sign-in). Counts are kept in memory per server instance: enough to stop a bot
 * hammering a form, without adding a service. Behind a CDN, x-forwarded-for carries the IP.
 */
const hits = new Map<string, number[]>();

export async function clientIp(): Promise<string> {
  const h = await headers();
  return (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "unknown").trim();
}

/** True if this visitor may go ahead: at most `max` times per `windowMs` for this `action`. */
export async function allow(action: string, max: number, windowMs: number): Promise<boolean> {
  const key = `${action}:${await clientIp()}`;
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  // Keep memory bounded.
  if (hits.size > 10_000) for (const [k, v] of hits) if (!v.some((t) => now - t < windowMs)) hits.delete(k);
  return true;
}

export const TOO_MANY = "Too many tries in a short time. Please wait a few minutes and try again.";
