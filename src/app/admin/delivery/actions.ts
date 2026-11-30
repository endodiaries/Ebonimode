"use server";

import { revalidatePath, updateTag } from "next/cache";
import { adminDb, isUuid, text, type FormResult } from "@/lib/admin/server";

function refresh() {
  updateTag("shipping"); // checkout's delivery options
  revalidatePath("/admin", "layout");
}

/** "ng, Gh GB" → ["NG","GH","GB"], or an error naming the code that is not a country. */
function countries(raw: string): string[] | { bad: string } {
  const codes = [...new Set(raw.toUpperCase().split(/[\s,;]+/).filter(Boolean))];
  const names = new Intl.DisplayNames(["en"], { type: "region" });
  for (const c of codes) {
    // Unknown codes come back unchanged or as "Unknown Region"; EU, EZ, UN and QO are groups, not countries.
    const name = /^[A-Z]{2}$/.test(c) ? names.of(c) : undefined;
    if (!name || name === c || /unknown/i.test(name) || ["EU", "EZ", "UN", "QO"].includes(c)) return { bad: c };
  }
  return codes;
}

export async function saveZone(_prev: FormResult, form: FormData): Promise<FormResult> {
  const id = text(form, "zoneId");
  const name = text(form, "name", 80);
  const list = countries(text(form, "countries", 600));
  if (name.length < 2) return { error: "Give the zone a name, e.g. Nigeria or International." };
  if ("bad" in list) return { error: `“${list.bad}” is not a country code. Use two letters, e.g. NG, GH, GB, US.` };
  if (list.length === 0) return { error: "Add at least one country." };
  const db = await adminDb();
  const fields = { name, countries: list, is_active: text(form, "active") !== "no" };
  const { error } = isUuid(id) ? await db.from("shipping_zones").update(fields).eq("id", id) : await db.from("shipping_zones").insert(fields);
  if (error) return { error: "Could not save the zone." };
  refresh();
  return { ok: true, message: isUuid(id) ? "Zone saved." : "Zone added. Now add its delivery options." };
}

export async function deleteZone(id: string): Promise<void> {
  if (!isUuid(id)) return;
  const db = await adminDb();
  await db.from("shipping_zones").delete().eq("id", id); // its rates go with it; past orders keep the rate name
  refresh();
}

export async function saveRate(_prev: FormResult, form: FormData): Promise<FormResult> {
  const id = text(form, "rateId");
  const zoneId = text(form, "zoneId");
  const name = text(form, "name", 80);
  const price = text(form, "price", 20).replace(/[₦,\s]/g, "");
  const min = text(form, "minDays", 3);
  const max = text(form, "maxDays", 3);
  if (name.length < 2) return { error: "Name the option, e.g. Lagos Island or DHL Express." };
  if (!/^\d+(\.\d{1,2})?$/.test(price)) return { error: "Enter the delivery fee in naira." };
  if ((min && !/^\d{1,3}$/.test(min)) || (max && !/^\d{1,3}$/.test(max))) return { error: "Delivery days must be whole numbers." };
  if (min && max && Number(min) > Number(max)) return { error: "The shortest time is longer than the longest." };
  const db = await adminDb();
  const fields = { name, price_ngn: Number(price), min_days: min ? Number(min) : null, max_days: max ? Number(max) : null, is_active: text(form, "active") !== "no" };
  const { error } = isUuid(id)
    ? await db.from("shipping_rates").update(fields).eq("id", id)
    : isUuid(zoneId)
      ? await db.from("shipping_rates").insert({ ...fields, zone_id: zoneId })
      : { error: { message: "zone" } };
  if (error) return { error: "Could not save the delivery option." };
  refresh();
  return { ok: true, message: "Saved." };
}

export async function deleteRate(id: string): Promise<void> {
  if (!isUuid(id)) return;
  const db = await adminDb();
  await db.from("shipping_rates").delete().eq("id", id); // past orders keep the rate name and price
  refresh();
}
