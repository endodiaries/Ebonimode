import { connection } from "next/server";
import { createPublicClient } from "@/lib/supabase/public";

/** For uptime monitoring: 200 when the site and the database answer, 503 otherwise. */
export async function GET() {
  await connection(); // always checked live, never served from a cache
  const started = Date.now();
  let db = false;
  try {
    const { error } = await createPublicClient().from("currencies").select("code", { head: true, count: "exact" }).limit(1);
    db = !error;
  } catch {
    db = false;
  }
  return Response.json({ ok: db, db, ms: Date.now() - started }, { status: db ? 200 : 503, headers: { "Cache-Control": "no-store" } });
}
