"use server";

import { TOO_MANY, allow } from "@/lib/rate-limit";
import { createPublicClient } from "@/lib/supabase/public";

export type ContactField = "firstName" | "email" | "phone" | "message";
export type ContactValues = { firstName: string; lastName: string; email: string; phone: string; message: string; replyBy: string[] };
/** `values` comes back with errors so the form keeps what the visitor typed. */
export type ContactState = { ok?: boolean; error?: string; fields?: Partial<Record<ContactField, string>>; values?: ContactValues };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const REPLY_BY = ["email", "phone", "whatsapp"] as const;

const str = (form: FormData, key: string, max: number) => String(form.get(key) ?? "").trim().slice(0, max);

/**
 * Saves a message from the Contact page. RLS lets anyone insert and only admins read, so a
 * visitor can never see anyone's message; the owner reads them in Admin → Messages.
 */
export async function sendContactMessage(_prev: ContactState, form: FormData): Promise<ContactState> {
  // Honeypot: real visitors never see or fill this field.
  if (form.get("company")) return { ok: true };

  const firstName = str(form, "firstName", 80);
  const lastName = str(form, "lastName", 80);
  const email = str(form, "email", 254).toLowerCase();
  const phone = str(form, "phone", 40);
  const message = str(form, "message", 4000);
  const replyBy = form.getAll("replyBy").filter((v): v is (typeof REPLY_BY)[number] => REPLY_BY.includes(v as never));

  const values: ContactValues = { firstName, lastName, email, phone, message, replyBy };
  const fields: ContactState["fields"] = {};
  if (!firstName) fields.firstName = "Enter your name.";
  if (!EMAIL_RE.test(email)) fields.email = "Enter a valid email address.";
  if ((replyBy.includes("phone") || replyBy.includes("whatsapp")) && phone.replace(/\D/g, "").length < 7) fields.phone = "Enter a phone number so we can call or message you.";
  if (!message) fields.message = "Write your message.";
  if (Object.keys(fields).length) return { fields, values };

  if (!(await allow("contact", 4, 10 * 60_000))) return { error: TOO_MANY, values };

  const { error } = await createPublicClient()
    .from("contact_messages")
    .insert({ first_name: firstName, last_name: lastName || null, email, phone: phone || null, reply_by: replyBy, message });
  if (error) return { error: "We could not send your message just now. Please try again, or message us on WhatsApp.", values };
  return { ok: true };
}
