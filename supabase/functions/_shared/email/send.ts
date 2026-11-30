// Sends one email with Resend, at most once per (kind, ref, recipient), recorded in email_log.
// Used by the payment functions with the service-role client.
import type { SupabaseClient } from "jsr:@supabase/supabase-js@2";
import type { Email } from "./templates.ts";

export const emailConfig = () => ({
  apiKey: Deno.env.get("RESEND_API_KEY") ?? "",
  from: Deno.env.get("EMAIL_FROM") ?? "",
  replyTo: Deno.env.get("EMAIL_REPLY_TO") ?? "",
  adminTo: (Deno.env.get("ADMIN_ALERT_EMAIL") ?? "").split(",").map((s) => s.trim()).filter(Boolean),
  siteUrl: Deno.env.get("SITE_URL") ?? "",
});

export async function sendOnce(db: SupabaseClient, kind: string, ref: string, to: string, email: Email): Promise<"sent" | "skipped" | "failed" | "off"> {
  const cfg = emailConfig();
  if (!cfg.apiKey || !cfg.from || !to) return "off";
  const recipient = to.trim().toLowerCase();
  // Claim the send. If it was already sent (or is being sent), stop; if it failed before, try again.
  const { data: claimed, error } = await db.from("email_log").insert({ kind, ref, recipient, subject: email.subject }).select("id").single();
  let id = claimed?.id as string | undefined;
  if (error) {
    if (error.code !== "23505") return "failed";
    const { data: retry } = await db
      .from("email_log")
      .update({ status: "sending", error: null, updated_at: new Date().toISOString() })
      .match({ kind, ref, recipient, status: "failed" })
      .select("id")
      .maybeSingle();
    if (!retry) return "skipped";
    id = retry.id as string;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${cfg.apiKey}`, "Content-Type": "application/json", "Idempotency-Key": `${kind}:${ref}:${recipient}`.slice(0, 256) },
      body: JSON.stringify({ from: cfg.from, to: [recipient], subject: email.subject, html: email.html, text: email.text, ...(cfg.replyTo ? { reply_to: cfg.replyTo } : {}), tags: [{ name: "kind", value: kind }] }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body?.message ?? `Resend ${res.status}`);
    await db.from("email_log").update({ status: "sent", provider_id: body.id ?? null, updated_at: new Date().toISOString() }).eq("id", id);
    return "sent";
  } catch (e) {
    await db.from("email_log").update({ status: "failed", error: String((e as Error).message ?? e).slice(0, 500), updated_at: new Date().toISOString() }).eq("id", id);
    return "failed";
  }
}
