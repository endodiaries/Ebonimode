"use server";

import { updateTag } from "next/cache";
import { adminDb, text, type FormResult } from "@/lib/admin/server";
import { validEmail, validUrl, type SavedContact } from "@/lib/contact";

/** Saves the shop's contact details. They show across the site and in emails at once. */
export async function saveShopDetails(_prev: FormResult, form: FormData): Promise<FormResult> {
  const email = text(form, "email", 254).toLowerCase();
  const phone = text(form, "phone", 40);
  const whatsapp = text(form, "whatsapp", 40).replace(/\D/g, "");
  const address = text(form, "address", 300);
  const instagram = text(form, "instagram", 300);
  const tiktok = text(form, "tiktok", 300);

  if (!validEmail(email)) return { error: "Enter the shop's email address." };
  if (phone.replace(/\D/g, "").length < 8) return { error: "Enter the phone number, with the country code, e.g. +234 809 945 4494." };
  if (whatsapp.length < 8 || whatsapp.length > 15) return { error: "Enter the WhatsApp number with the country code, e.g. 234 809 945 4494 (no leading 0)." };
  if (whatsapp.startsWith("0")) return { error: "Start the WhatsApp number with the country code (234 for Nigeria), not 0." };
  if (!address) return { error: "Enter the shop's address." };
  for (const [name, v] of [["Instagram", instagram], ["TikTok", tiktok]] as const) {
    if (v && !validUrl(v)) return { error: `The ${name} link must be a full web address starting with https://` };
  }

  const value: SavedContact = { email, phone, whatsapp, address, instagram, tiktok };
  const db = await adminDb();
  const { error } = await db.from("site_settings").upsert({ key: "contact", value }, { onConflict: "key" });
  if (error) return { error: "Could not save. Please try again." };
  updateTag("settings");
  return { ok: true, message: "Saved. The website and emails now use these details." };
}
