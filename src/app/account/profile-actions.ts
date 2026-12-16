"use server";

import { refresh } from "next/cache";
import { NIGERIAN_STATES } from "@/lib/data/checkout";
import { TOO_MANY, allow } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";

export type FormState = { error?: string; message?: string; field?: string };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PHONE_RE = /^\+?[0-9 ()-]{7,20}$/;
const MAX_ADDRESSES = 10;

function text(formData: FormData, key: string, max = 120): string {
  const v = formData.get(key);
  return typeof v === "string" ? v.trim().replace(/\s+/g, " ").slice(0, max) : "";
}

/** The signed-in user and a client bound to their session. Row-level security limits every query to their own rows. */
async function session() {
  const db = await createClient();
  const {
    data: { user },
  } = await db.auth.getUser();
  return { db, user };
}

const SIGNED_OUT: FormState = { error: "Please sign in again to save changes." };

/** Name and phone. The name is kept on the profile and on the sign-in account, so greetings match everywhere. */
export async function saveDetails(_prev: FormState, formData: FormData): Promise<FormState> {
  const fullName = text(formData, "fullName");
  const phone = text(formData, "phone", 20);
  if (!fullName) return { error: "Enter your name.", field: "fullName" };
  if (phone && !PHONE_RE.test(phone)) return { error: "Enter a phone number with digits only, for example +234 801 234 5678.", field: "phone" };

  const { db, user } = await session();
  if (!user) return SIGNED_OUT;
  if (!(await allow("account-details", 20, 10 * 60_000))) return { error: TOO_MANY };

  const { error } = await db.from("profiles").update({ full_name: fullName, phone: phone || null, updated_at: new Date().toISOString() }).eq("id", user.id);
  if (error) return { error: "We could not save your details. Please try again." };
  await db.auth.updateUser({ data: { full_name: fullName } });
  refresh();
  return { message: "Your details are saved." };
}

/** Adds an address, or updates one when an id is sent. The first address becomes the default. */
export async function saveAddress(_prev: FormState, formData: FormData): Promise<FormState> {
  const id = text(formData, "id", 40);
  const row = {
    label: text(formData, "label", 40) || null,
    full_name: text(formData, "fullName"),
    phone: text(formData, "phone", 20),
    line1: text(formData, "line1", 160),
    line2: text(formData, "line2", 160) || null,
    city: text(formData, "city", 80),
    state: text(formData, "state", 80),
    // Delivery is within Nigeria for now, the same as checkout.
    country: "Nigeria",
    postal_code: text(formData, "postalCode", 20) || null,
  };
  if (!row.full_name) return { error: "Enter the name of the person receiving the parcel.", field: "fullName" };
  if (!PHONE_RE.test(row.phone)) return { error: "Enter a phone number the courier can call.", field: "phone" };
  if (!row.line1) return { error: "Enter the street address.", field: "line1" };
  if (!row.city) return { error: "Enter the city or town.", field: "city" };
  if (!NIGERIAN_STATES.includes(row.state)) return { error: "Choose the state.", field: "state" };
  if (id && !UUID_RE.test(id)) return { error: "That address could not be found." };

  const { db, user } = await session();
  if (!user) return SIGNED_OUT;
  if (!(await allow("account-address", 30, 10 * 60_000))) return { error: TOO_MANY };

  if (id) {
    const { error } = await db.from("addresses").update(row).eq("id", id).eq("user_id", user.id);
    if (error) return { error: "We could not save this address. Please try again." };
  } else {
    const { count } = await db.from("addresses").select("id", { count: "exact", head: true }).eq("user_id", user.id);
    if ((count ?? 0) >= MAX_ADDRESSES) return { error: `You can keep up to ${MAX_ADDRESSES} addresses. Remove one to add another.` };
    const { error } = await db.from("addresses").insert({ ...row, user_id: user.id, is_default: (count ?? 0) === 0 });
    if (error) return { error: "We could not save this address. Please try again." };
  }
  refresh();
  return { message: id ? "Address updated." : "Address added." };
}

export async function deleteAddress(formData: FormData): Promise<void> {
  const id = text(formData, "id", 40);
  if (!UUID_RE.test(id)) return;
  const { db, user } = await session();
  if (!user) return;
  const { data: gone } = await db.from("addresses").delete().eq("id", id).eq("user_id", user.id).select("is_default").maybeSingle();
  // If the default went, the newest remaining address takes its place.
  if (gone?.is_default) {
    const { data: next } = await db.from("addresses").select("id").eq("user_id", user.id).order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (next) await db.from("addresses").update({ is_default: true }).eq("id", next.id).eq("user_id", user.id);
  }
  refresh();
}

export async function makeDefaultAddress(formData: FormData): Promise<void> {
  const id = text(formData, "id", 40);
  if (!UUID_RE.test(id)) return;
  const { db, user } = await session();
  if (!user) return;
  await db.from("addresses").update({ is_default: false }).eq("user_id", user.id).neq("id", id);
  await db.from("addresses").update({ is_default: true }).eq("id", id).eq("user_id", user.id);
  refresh();
}
