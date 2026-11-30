"use server";

import { revalidatePath } from "next/cache";
import { adminDb, isUuid, text, type FormResult } from "@/lib/admin/server";
import { emailConfig, emailOrderDelivered, emailOrderShipped, emailTest, notifyBackInStock } from "@/lib/email/notify";

export async function sendTestEmail(_prev: FormResult, form: FormData): Promise<FormResult> {
  await adminDb();
  const to = text(form, "to", 200) || emailConfig().adminTo[0] || "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return { error: "Type the email address to send the test to." };
  const r = await emailTest(to);
  if (r.status === "off") return { error: "Email is not set up yet: add RESEND_API_KEY and EMAIL_FROM (see the checklist)." };
  if (r.status === "failed") return { error: `Resend said: ${r.error}` };
  return { ok: true, message: `Sent to ${to}. It can take a minute; check the spam folder the first time.` };
}

/** Tries a failed email again, for the kinds the admin app sends itself. */
export async function retryEmail(id: string): Promise<FormResult> {
  if (!isUuid(id)) return { error: "Email not found." };
  const db = await adminDb();
  const { data: row } = await db.from("email_log").select("kind,ref,status").eq("id", id).maybeSingle();
  if (!row || row.status !== "failed") return { error: "Only failed emails can be tried again." };
  const r =
    row.kind === "shipped" ? await emailOrderShipped(db, row.ref) : row.kind === "delivered" ? await emailOrderDelivered(db, row.ref) : row.kind === "back_in_stock" ? { status: (await notifyBackInStock(db)) ? "sent" : "failed" } : null;
  revalidatePath("/admin/emails");
  if (!r) return { error: "This email is sent by the payment system; it is tried again automatically when the payment provider resends its notice." };
  return r.status === "sent" ? { ok: true, message: "Sent." } : { error: "It did not go through again. Check the setup and the address." };
}
