"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { adminDb, isUuid, text, type FormResult } from "@/lib/admin/server";

/** Lagos is UTC+1 all year. */
const lagos = (v: string, endOfDay: boolean) => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? `${v}T${endOfDay ? "23:59:59" : "00:00:00"}+01:00` : null);
const money = (v: string) => v.replace(/[₦,\s]/g, "");

/**
 * Creates or updates a promo code. Checkout checks codes on the server (create-order): active,
 * within its dates, under its usage limit, above its minimum spend, and for the right pieces.
 */
export async function savePromo(_prev: FormResult, form: FormData): Promise<FormResult> {
  const id = text(form, "promoId");
  const code = text(form, "code", 30).toUpperCase().replace(/\s+/g, "");
  const type = text(form, "type");
  const value = Number(money(text(form, "value", 20)));
  const minRaw = money(text(form, "minSpend", 20));
  const limitRaw = text(form, "usageLimit", 7);
  const startsAt = lagos(text(form, "startsAt", 10), false);
  const endsAt = lagos(text(form, "endsAt", 10), true);
  const collections = form.getAll("collections").map(String).filter(isUuid);
  const products = form.getAll("products").map(String).filter(isUuid);

  if (!/^[A-Z0-9][A-Z0-9_-]{2,29}$/.test(code)) return { error: "Codes are 3 to 30 letters or numbers (dashes allowed), e.g. EID20." };
  if (type !== "percentage" && type !== "fixed") return { error: "Choose a percentage off or an amount off." };
  if (!(value > 0)) return { error: "Enter how much the code takes off." };
  if (type === "percentage" && value > 90) return { error: "A percentage code can take off at most 90%." };
  if (minRaw && !/^\d+(\.\d{1,2})?$/.test(minRaw)) return { error: "The minimum spend must be an amount in naira." };
  if (limitRaw && !/^\d{1,7}$/.test(limitRaw)) return { error: "The usage limit must be a whole number." };
  if (limitRaw === "0") return { error: "The usage limit must be at least 1, or empty for no limit." };
  if (startsAt && endsAt && startsAt > endsAt) return { error: "The end date is before the start date." };

  const db = await adminDb();
  const { data: clash } = await db.from("promo_codes").select("id").ilike("code", code).maybeSingle();
  if (clash && clash.id !== id) return { error: `There is already a code called ${code}.` };
  const fields = {
    code,
    discount_type: type,
    value: type === "percentage" ? Math.round(value * 100) / 100 : Math.round(value),
    min_spend_ngn: minRaw ? Number(minRaw) : null,
    usage_limit: limitRaw ? Number(limitRaw) : null,
    starts_at: startsAt,
    ends_at: endsAt,
    applies_to_collection_ids: collections,
    applies_to_product_ids: products,
    is_active: text(form, "active") !== "no",
  };
  if (isUuid(id)) {
    const { error } = await db.from("promo_codes").update(fields).eq("id", id);
    if (error) return { error: "Could not save. Please try again." };
    revalidatePath("/admin", "layout");
    return { ok: true, message: "Saved." };
  }
  const { error } = await db.from("promo_codes").insert(fields);
  if (error) return { error: "Could not create the code. Please try again." };
  revalidatePath("/admin", "layout");
  redirect("/admin/promos?added=" + encodeURIComponent(code));
}

export async function setPromoActive(id: string, active: boolean): Promise<void> {
  if (!isUuid(id)) return;
  const db = await adminDb();
  await db.from("promo_codes").update({ is_active: active }).eq("id", id);
  revalidatePath("/admin", "layout");
}

/** Only unused codes can be deleted; used ones are switched off so past orders keep their record. */
export async function deletePromo(id: string): Promise<FormResult> {
  if (!isUuid(id)) return { error: "Code not found." };
  const db = await adminDb();
  const { data } = await db.from("promo_codes").select("times_used").eq("id", id).maybeSingle();
  if (!data) return { error: "Code not found." };
  if (data.times_used > 0) return { error: "This code has been used, so it is kept for your records. Switch it off instead." };
  await db.from("promo_codes").delete().eq("id", id);
  revalidatePath("/admin", "layout");
  redirect("/admin/promos?deleted=1");
}
