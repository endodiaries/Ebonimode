"use server";

import { revalidatePath, updateTag } from "next/cache";
import { adminDb, isUuid, text, type FormResult } from "@/lib/admin/server";

function refresh() {
  updateTag("reviews"); // product pages and the homepage reviews
  updateTag("products"); // star ratings on cards
  revalidatePath("/admin", "layout");
}

/**
 * Approves or rejects a review. Approving also checks whether the reviewer really bought the
 * piece (a paid order with one of its sizes), and marks it "Verified purchase" if so.
 */
export async function moderateReview(id: string, status: "approved" | "rejected" | "pending"): Promise<FormResult> {
  if (!isUuid(id) || !["approved", "rejected", "pending"].includes(status)) return { error: "Review not found." };
  const db = await adminDb();
  const { data: review } = await db.from("reviews").select("product_id,user_id").eq("id", id).maybeSingle();
  if (!review) return { error: "Review not found." };
  let verified = false;
  if (status === "approved") {
    const { data: variants } = await db.from("product_variants").select("id").eq("product_id", review.product_id);
    const ids = (variants ?? []).map((v) => v.id as string);
    if (ids.length) {
      const { count } = await db
        .from("order_items")
        .select("id, orders!inner(user_id,status)", { count: "exact", head: true })
        .in("variant_id", ids)
        .eq("orders.user_id", review.user_id)
        .in("orders.status", ["paid", "processing", "shipped", "delivered"]);
      verified = (count ?? 0) > 0;
    }
  }
  const { error } = await db.from("reviews").update({ status, ...(status === "approved" ? { is_verified_purchase: verified } : {}) }).eq("id", id);
  if (error) return { error: "Could not save. Please try again." };
  refresh();
  return { ok: true, message: status === "approved" ? "Approved. It is now on the piece’s page." : status === "rejected" ? "Rejected. It stays hidden." : "Moved back to waiting." };
}

/** Saves (or clears) the shop's public reply under a review. */
export async function saveReply(_prev: FormResult, form: FormData): Promise<FormResult> {
  const id = form.get("reviewId");
  if (!isUuid(id)) return { error: "Review not found." };
  const reply = text(form, "reply", 1000);
  const db = await adminDb();
  const { error } = await db.from("reviews").update({ admin_reply: reply || null }).eq("id", id);
  if (error) return { error: "Could not save the reply." };
  refresh();
  return { ok: true, message: reply ? "Reply saved. It shows under the review once approved." : "Reply removed." };
}

export async function deleteReview(id: string): Promise<void> {
  if (!isUuid(id)) return;
  const db = await adminDb();
  await db.from("reviews").delete().eq("id", id);
  refresh();
}
