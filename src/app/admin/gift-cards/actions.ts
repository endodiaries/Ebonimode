"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { adminDb, isUuid, text, type FormResult } from "@/lib/admin/server";

const money = (v: string) => v.replace(/[₦,\s]/g, "");

/**
 * Issues a new card. The database makes the code (EBO-XXXX-XXXX-XXXX, 60 random bits), so it
 * cannot be guessed, and records the opening balance in the card's history.
 */
export async function issueGiftCard(_prev: FormResult, form: FormData): Promise<FormResult> {
  const raw = money(text(form, "amount", 20));
  if (!/^\d{1,8}$/.test(raw) || Number(raw) < 1) return { error: "Enter the card's value in naira, e.g. 50000." };
  const email = text(form, "recipientEmail", 254).toLowerCase();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "That email address does not look right." };

  const db = await adminDb();
  const { data, error } = await db.rpc("admin_issue_gift_card", {
    p_amount_ngn: Number(raw),
    p_recipient_name: text(form, "recipientName", 120) || null,
    p_recipient_email: email || null,
    p_message: text(form, "message", 500) || null,
  });
  const card = (data as { id: string; code: string }[] | null)?.[0];
  if (error || !card) return { error: error?.message?.includes("amount") ? "The value must be between ₦1 and ₦10,000,000." : "Could not issue the card. Please try again." };
  revalidatePath("/admin/gift-cards");
  redirect(`/admin/gift-cards/${card.id}?issued=1`);
}

/** Adds to or takes from a balance, with a reason that is kept in the card's history. */
export async function adjustGiftCard(_prev: FormResult, form: FormData): Promise<FormResult> {
  const id = text(form, "cardId");
  const direction = text(form, "direction");
  const raw = money(text(form, "amount", 20));
  const note = text(form, "note", 200);
  if (!isUuid(id)) return { error: "Card not found." };
  if (!/^\d{1,8}$/.test(raw) || Number(raw) < 1) return { error: "Enter an amount in naira." };
  if (!note) return { error: "Say why, e.g. \"Refund for order 1042\". It is kept in the card's history." };
  const delta = direction === "remove" ? -Number(raw) : Number(raw);

  const db = await adminDb();
  const { error } = await db.rpc("admin_adjust_gift_card", { p_id: id, p_delta_ngn: delta, p_note: note });
  if (error) return { error: error.message.includes("below zero") ? "That would take the balance below zero." : "Could not change the balance. Please try again." };
  revalidatePath(`/admin/gift-cards/${id}`);
  revalidatePath("/admin/gift-cards");
  return { ok: true, message: direction === "remove" ? "Taken off the balance." : "Added to the balance." };
}

/** Switches a card off (it stops working at checkout at once) or back on. */
export async function setGiftCardActive(id: string, active: boolean): Promise<void> {
  if (!isUuid(id)) return;
  const db = await adminDb();
  await db.from("gift_cards").update({ is_active: active }).eq("id", id);
  revalidatePath(`/admin/gift-cards/${id}`);
  revalidatePath("/admin/gift-cards");
}
