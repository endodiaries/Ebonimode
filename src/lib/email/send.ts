import "server-only";
import type { Email } from "@email/templates";
import type { createClient } from "@/lib/supabase/server";

/**
 * Sends one email with Resend from the Next.js server, at most once per (kind, ref, recipient),
 * recorded in email_log. The Resend key is read here only and never reaches the browser.
 * Mirrors supabase/functions/_shared/email/send.ts (used by the payment functions).
 */

type Db = Awaited<ReturnType<typeof createClient>>;

export const emailConfig = () => ({
  apiKey: process.env.RESEND_API_KEY ?? "",
  from: process.env.EMAIL_FROM ?? "",
  replyTo: process.env.EMAIL_REPLY_TO ?? "",
  adminTo: (process.env.ADMIN_ALERT_EMAIL ?? "").split(",").map((s) => s.trim()).filter(Boolean),
  siteUrl: (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, ""),
});

export const emailReady = () => {
  const c = emailConfig();
  return Boolean(c.apiKey && c.from);
};

export type SendResult = { status: "sent" | "skipped" | "failed" | "off"; error?: string };

/** Posts to Resend. Returns Resend's id, or throws with Resend's own message. */
export async function postToResend(to: string, email: Email, idempotencyKey: string, kind: string): Promise<string | null> {
  const c = emailConfig();
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${c.apiKey}`, "Content-Type": "application/json", "Idempotency-Key": idempotencyKey.slice(0, 256) },
    body: JSON.stringify({ from: c.from, to: [to], subject: email.subject, html: email.html, text: email.text, ...(c.replyTo ? { reply_to: c.replyTo } : {}), tags: [{ name: "kind", value: kind }] }),
    cache: "no-store",
  });
  const body = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
  if (!res.ok) throw new Error(body.message ?? `Resend answered ${res.status}`);
  return body.id ?? null;
}

/** Claims the send in email_log (as the signed-in admin), sends, and records the result. */
export async function sendOnce(db: Db, kind: string, ref: string, to: string, email: Email): Promise<SendResult> {
  if (!emailReady() || !to) return { status: "off" };
  const recipient = to.trim().toLowerCase();
  const { data: claimed, error } = await db.from("email_log").insert({ kind, ref, recipient, subject: email.subject }).select("id").single();
  let id = claimed?.id as string | undefined;
  if (error) {
    if (error.code !== "23505") return { status: "failed", error: "Could not record the email." };
    const { data: retry } = await db
      .from("email_log")
      .update({ status: "sending", error: null, updated_at: new Date().toISOString() })
      .match({ kind, ref, recipient, status: "failed" })
      .select("id")
      .maybeSingle();
    if (!retry) return { status: "skipped" };
    id = retry.id as string;
  }
  try {
    const providerId = await postToResend(recipient, email, `${kind}:${ref}:${recipient}`, kind);
    await db.from("email_log").update({ status: "sent", provider_id: providerId, updated_at: new Date().toISOString() }).eq("id", id);
    return { status: "sent" };
  } catch (e) {
    const message = String((e as Error).message ?? e).slice(0, 500);
    await db.from("email_log").update({ status: "failed", error: message, updated_at: new Date().toISOString() }).eq("id", id);
    return { status: "failed", error: message };
  }
}
