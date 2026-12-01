import { reportError } from "@/lib/monitoring";
import { allow } from "@/lib/rate-limit";

/** Errors from visitors' browsers (the error pages post here), rate-limited and size-capped. */
export async function POST(request: Request) {
  if (!(await allow("client-error", 20, 60_000))) return new Response(null, { status: 429 });
  const raw = await request.text();
  if (raw.length > 8000) return new Response(null, { status: 413 });
  let body: { message?: unknown; digest?: unknown; url?: unknown; stack?: unknown } = {};
  try {
    body = JSON.parse(raw);
  } catch {
    return new Response(null, { status: 400 });
  }
  const error = new Error(String(body.message ?? "Client error").slice(0, 500));
  if (typeof body.stack === "string") error.stack = body.stack.slice(0, 4000);
  await reportError({ error, where: "browser", url: typeof body.url === "string" ? body.url.slice(0, 300) : undefined, digest: typeof body.digest === "string" ? body.digest.slice(0, 100) : undefined });
  return new Response(null, { status: 204 });
}
