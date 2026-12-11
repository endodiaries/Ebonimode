// The emails that go out when an order is paid: the customer's confirmation and receipt, a
// "new order" note to the shop (flagged if it needs attention), and a low-stock alert when the
// sale took sizes to their reorder level. Safe to call more than once: each email is sent once.
import type { SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { adminLowStock, adminNewOrder, brandFor, orderConfirmation, type OrderSummary } from "./templates.ts";
import { emailConfig, sendOnce } from "./send.ts";

const DEFAULT_REORDER_LEVEL = 3;

type Address = { full_name?: string; line1?: string; line2?: string; city?: string; state?: string; country?: string; phone?: string } | null;

export async function sendPaidOrderEmails(db: SupabaseClient, reference: string): Promise<void> {
  const cfg = emailConfig();
  if (!cfg.apiKey || !cfg.from) return; // email not set up yet: payments still work
  const { data: o } = await db
    .from("orders")
    .select("id,order_number,email,status,subtotal_ngn,discount_ngn,gift_card_ngn,shipping_ngn,total_ngn,shipping_rate_name,shipping_address,payment_provider,payment_reference,needs_attention,attention_reason,order_items(variant_id,product_name,colour,size,quantity,unit_price_ngn)")
    .eq("payment_reference", reference)
    .maybeSingle();
  if (!o || !["paid", "processing", "shipped", "delivered"].includes(o.status)) return;

  const { data: saved } = await db.from("site_settings").select("value").eq("key", "contact").maybeSingle();
  const brand = brandFor(cfg.siteUrl, saved?.value);
  const a = o.shipping_address as Address;
  let country = a?.country ?? "";
  try {
    if (country) country = new Intl.DisplayNames(["en"], { type: "region" }).of(country) ?? country;
  } catch { /* keep the code */ }
  const items = (o.order_items ?? []) as { variant_id: string | null; product_name: string; colour: string | null; size: string | null; quantity: number; unit_price_ngn: number }[];
  const summary: OrderSummary = {
    number: o.order_number,
    customerName: a?.full_name ?? "",
    items: items.map((i) => ({ name: i.product_name, colour: i.colour, size: i.size, quantity: i.quantity, unitNgn: Number(i.unit_price_ngn) })),
    subtotalNgn: Number(o.subtotal_ngn),
    discountNgn: Number(o.discount_ngn ?? 0),
    giftCardNgn: Number(o.gift_card_ngn ?? 0),
    shippingNgn: Number(o.shipping_ngn ?? 0),
    totalNgn: Number(o.total_ngn),
    deliveryName: o.shipping_rate_name,
    address: [a?.full_name, a?.line1, a?.line2, [a?.city, a?.state].filter(Boolean).join(", "), country, a?.phone].filter((x): x is string => Boolean(x && x.trim())),
    viewUrl: `${brand.siteUrl}/order/confirmation?provider=${encodeURIComponent(o.payment_provider ?? "paystack")}&reference=${encodeURIComponent(o.payment_reference ?? reference)}`,
  };

  await sendOnce(db, "order_confirmation", o.id, o.email, orderConfirmation(brand, summary));
  for (const to of cfg.adminTo) {
    await sendOnce(db, "admin_new_order", o.id, to, adminNewOrder(brand, { ...summary, adminUrl: `${brand.siteUrl}/admin/orders/${o.id}`, needsAttention: o.needs_attention, attentionReason: o.attention_reason }));
  }

  // Low stock: sizes in this order now at or below their reorder level.
  const ids = items.map((i) => i.variant_id).filter((x): x is string => Boolean(x));
  if (ids.length && cfg.adminTo.length) {
    const [{ data: vs }, { data: inv }] = await Promise.all([
      db.from("product_variants").select("id,size,stock,products(name,status)").in("id", ids),
      db.from("variant_inventory").select("variant_id,reorder_level").in("variant_id", ids),
    ]);
    const level = new Map(((inv ?? []) as { variant_id: string; reorder_level: number }[]).map((r) => [r.variant_id, r.reorder_level]));
    const low = ((vs ?? []) as unknown as { id: string; size: string | null; stock: number; products: { name: string; status: string } | null }[])
      .filter((v) => v.products?.status === "published" && v.stock <= (level.get(v.id) ?? DEFAULT_REORDER_LEVEL))
      .map((v) => ({ name: v.products!.name, size: v.size ?? "", stock: v.stock }));
    if (low.length) {
      for (const to of cfg.adminTo) {
        await sendOnce(db, "admin_low_stock", o.id, to, adminLowStock(brand, { orderNumber: o.order_number, sizes: low, reorderUrl: `${brand.siteUrl}/admin/stock/reorder` }));
      }
    }
  }
}
