"use server";

import { revalidatePath, updateTag } from "next/cache";
import { isAdmin } from "@/lib/auth";
import { emailOrderDelivered, emailOrderShipped, notifyBackInStock } from "@/lib/email/notify";
import { createClient } from "@/lib/supabase/server";

export type ActionResult = { ok?: boolean; error?: string; message?: string };

const isUuid = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v);

/** Every admin action starts here: no admin, no change (RLS enforces it again in the database). */
async function adminClient() {
  if (!(await isAdmin())) throw new Error("admin only");
  return createClient();
}

/* ───────────── Orders ───────────── */

const NEXT_STATUS: Record<string, string[]> = {
  paid: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  pending: ["cancelled"],
  cancelled: [],
  refunded: [],
};

/** Moves an order along: paid → packing → shipped → delivered, or cancels it (optionally restocking). */
export async function updateOrderStatus(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const id = form.get("orderId");
  const to = String(form.get("to") ?? "");
  if (!isUuid(id)) return { error: "Order not found." };
  const db = await adminClient();
  const { data: order } = await db.from("orders").select("id,order_number,status,order_items(variant_id,quantity)").eq("id", id).maybeSingle();
  if (!order) return { error: "Order not found." };
  if (!(NEXT_STATUS[order.status] ?? []).includes(to)) return { error: "That step is not available for this order any more. Refresh the page." };

  const patch: Record<string, unknown> = { status: to };
  if (to === "shipped") {
    const tracking = String(form.get("tracking") ?? "").trim().slice(0, 80);
    if (tracking) patch.tracking_number = tracking;
  }
  const { error } = await db.from("orders").update(patch).eq("id", id).eq("status", order.status);
  if (error) return { error: "Could not update the order. Please try again." };

  // Cancelling a paid order can put its pieces back on sale.
  if (to === "cancelled" && order.status !== "pending" && form.get("restock") === "on") {
    for (const item of order.order_items as { variant_id: string | null; quantity: number }[]) {
      if (!item.variant_id) continue;
      await db.rpc("admin_adjust_stock", {
        p_variant: item.variant_id,
        p_delta: item.quantity,
        p_reason: "return",
        p_note: `Order ${order.order_number} cancelled`,
      });
    }
    updateTag("products");
    await notifyBackInStock(db);
  }
  // Tell the customer. A failed email never undoes the status change; it shows in Admin → Emails.
  let note = "";
  if (to === "shipped" || to === "delivered") {
    const sent = to === "shipped" ? await emailOrderShipped(db, id) : await emailOrderDelivered(db, id);
    note = sent.status === "sent" ? " The customer has been emailed." : sent.status === "failed" ? " The email to the customer did not go through; see Emails." : "";
  }
  revalidatePath("/admin", "layout");
  const words: Record<string, string> = { processing: "Marked as packing.", shipped: "Marked as shipped.", delivered: "Marked as delivered.", cancelled: "Order cancelled." };
  return { ok: true, message: (words[to] ?? "Updated.") + note };
}

/** Clears the "needs attention" flag once the admin has checked the order. */
export async function resolveAttention(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const id = form.get("orderId");
  if (!isUuid(id)) return { error: "Order not found." };
  const db = await adminClient();
  const { error } = await db.from("orders").update({ needs_attention: false }).eq("id", id);
  if (error) return { error: "Could not update the order." };
  revalidatePath("/admin", "layout");
  return { ok: true, message: "Marked as checked." };
}

/* ───────────── Stock ───────────── */

const REASONS = ["restock", "stocktake", "return", "damage", "adjustment"];

/** Sets one size's stock to a new number, with a reason for the stock history. */
export async function setStock(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const variantId = form.get("variantId");
  const value = Number(form.get("stock"));
  const reason = String(form.get("reason") ?? "stocktake");
  if (!isUuid(variantId)) return { error: "Size not found." };
  if (!Number.isInteger(value) || value < 0 || value > 10000) return { error: "Enter a whole number, 0 or more." };
  if (!REASONS.includes(reason)) return { error: "Choose a reason." };
  const db = await adminClient();
  const { data, error } = await db.rpc("admin_set_stock", { p_variant: variantId, p_new: value, p_reason: reason, p_note: null });
  if (error) return { error: "Could not save the stock. Please try again." };
  updateTag("products");
  const told = await notifyBackInStock(db);
  revalidatePath("/admin", "layout");
  return { ok: true, message: `Saved: ${data} in stock.${told ? ` ${told} waiting ${told === 1 ? "customer was" : "customers were"} emailed.` : ""}` };
}

/* ───────────── Products ───────────── */

/** Price, visibility and "featured" for one piece. */
export async function updateProduct(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const id = form.get("productId");
  const price = Number(String(form.get("price") ?? "").replace(/[^\d.]/g, ""));
  const status = String(form.get("status") ?? "");
  if (!isUuid(id)) return { error: "Product not found." };
  if (!(price > 0) || price > 100_000_000) return { error: "Enter a price in naira." };
  if (!["draft", "published"].includes(status)) return { error: "Choose shown or hidden." };
  const db = await adminClient();
  const { data: before } = await db.from("products").select("tags").eq("id", id).maybeSingle();
  const tags = ((before?.tags ?? []) as string[]).filter((t) => t !== "price-pending");
  const { error } = await db
    .from("products")
    .update({ price_ngn: Math.round(price), status, is_featured: form.get("featured") === "on", tags })
    .eq("id", id);
  if (error) return { error: "Could not save. Please try again." };
  updateTag("products");
  updateTag("collections");
  updateTag("hero-slides");
  revalidatePath("/admin", "layout");
  return { ok: true, message: "Saved." };
}

/* ───────────── Currencies ───────────── */

/** "1 USD = ₦1,400": stored as how much of the currency one naira buys. */
export async function updateCurrency(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const code = String(form.get("code") ?? "").toUpperCase();
  const naira = Number(String(form.get("naira") ?? "").replace(/[^\d.]/g, ""));
  if (!/^[A-Z]{3}$/.test(code) || code === "NGN") return { error: "Currency not found." };
  if (!(naira > 0) || naira > 10_000_000) return { error: "Enter how many naira one unit is worth." };
  const db = await adminClient();
  const { error } = await db
    .from("currencies")
    .update({ rate_per_ngn: 1 / naira, display_enabled: form.get("display") === "on", rate_updated_at: new Date().toISOString() })
    .eq("code", code);
  if (error) return { error: "Could not save the rate." };
  updateTag("currencies");
  revalidatePath("/admin", "layout");
  return { ok: true, message: "Rate saved." };
}
