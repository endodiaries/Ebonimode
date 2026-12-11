import "server-only";
import { backInStock, brandFor, orderDelivered, orderShipped, testEmail, welcome } from "@email/templates";
import type { createClient } from "@/lib/supabase/server";
import { emailConfig, emailReady, postToResend, sendOnce, type SendResult } from "./send";
import { getSavedContact } from "@/lib/data/settings";

type Db = Awaited<ReturnType<typeof createClient>>;
/** The site address (for links) and the shop's saved contact details (for the email footer). */
const site = () => brandFor(emailConfig().siteUrl).siteUrl;
const brand = async () => brandFor(emailConfig().siteUrl, await getSavedContact());

type OrderRow = {
  id: string;
  order_number: number;
  email: string;
  tracking_number: string | null;
  shipping_rate_name: string | null;
  payment_provider: string | null;
  payment_reference: string | null;
  shipping_address: { full_name?: string } | null;
  order_items: { product_variants: { products: { slug: string } | null } | null }[];
};

async function loadOrder(db: Db, id: string) {
  const { data } = await db
    .from("orders")
    .select("id,order_number,email,tracking_number,shipping_rate_name,payment_provider,payment_reference,shipping_address,order_items(product_variants(products(slug)))")
    .eq("id", id)
    .maybeSingle();
  return data as unknown as OrderRow | null;
}

const viewUrl = (o: OrderRow) => `${site()}/order/confirmation?provider=${encodeURIComponent(o.payment_provider ?? "paystack")}&reference=${encodeURIComponent(o.payment_reference ?? "")}`;

/** "On its way", with the tracking number when there is one. Run as the admin who shipped it. */
export async function emailOrderShipped(db: Db, orderId: string): Promise<SendResult> {
  const o = await loadOrder(db, orderId);
  if (!o) return { status: "failed", error: "Order not found." };
  return sendOnce(db, "shipped", o.id, o.email, orderShipped(await brand(), { number: o.order_number, customerName: o.shipping_address?.full_name ?? "", tracking: o.tracking_number, deliveryName: o.shipping_rate_name, viewUrl: viewUrl(o) }));
}

/** "It has arrived", with a link to review the first piece. */
export async function emailOrderDelivered(db: Db, orderId: string): Promise<SendResult> {
  const o = await loadOrder(db, orderId);
  if (!o) return { status: "failed", error: "Order not found." };
  const slug = o.order_items.find((i) => i.product_variants?.products?.slug)?.product_variants?.products?.slug;
  const reviewUrl = slug ? `${site()}/product/${slug}#reviews` : site();
  return sendOnce(db, "delivered", o.id, o.email, orderDelivered(await brand(), { number: o.order_number, customerName: o.shipping_address?.full_name ?? "", reviewUrl }));
}

/**
 * Emails everyone waiting for a size that is back in stock (and in the shop), then marks their
 * request as done. Called after any admin action that can add stock. Returns how many were sent.
 */
export async function notifyBackInStock(db: Db): Promise<number> {
  if (!emailReady()) return 0;
  const { data } = await db
    .from("stock_notifications")
    .select("id,email,product_variants!inner(size,stock,products!inner(name,slug,status))")
    .is("notified_at", null)
    .gt("product_variants.stock", 0)
    .eq("product_variants.products.status", "published")
    .limit(200);
  type Row = { id: string; email: string; product_variants: { size: string | null; stock: number; products: { name: string; slug: string } } };
  let sent = 0;
  for (const r of (data ?? []) as unknown as Row[]) {
    const v = r.product_variants;
    const result = await sendOnce(db, "back_in_stock", r.id, r.email, backInStock(await brand(), { productName: v.products.name, size: v.size ?? "", url: `${site()}/product/${v.products.slug}` }));
    if (result.status === "sent" || result.status === "skipped") {
      await db.from("stock_notifications").update({ notified_at: new Date().toISOString() }).eq("id", r.id);
      if (result.status === "sent") sent++;
    }
  }
  return sent;
}

/** A test email to the shop's alert address (or the given address), not logged as a one-off. */
export async function emailTest(to: string): Promise<SendResult> {
  if (!emailReady()) return { status: "off" };
  try {
    await postToResend(to, testEmail(await brand()), `test:${to}:${Date.now()}`, "test");
    return { status: "sent" };
  } catch (e) {
    return { status: "failed", error: String((e as Error).message ?? e) };
  }
}

/**
 * The welcome email, sent once when a customer first arrives with a confirmed email (after the
 * confirmation link or Google sign-in). The database decides whether it is the first time.
 */
export async function emailWelcomeIfFirst(db: Db, name: string): Promise<void> {
  if (!emailReady()) return;
  const { data: claimId } = await db.rpc("claim_welcome_email");
  if (!claimId) return;
  const { data: user } = await db.auth.getUser();
  const to = user.user?.email;
  if (!to) return;
  try {
    const id = await postToResend(to, welcome(await brand(), { name }), `welcome:${user.user!.id}`, "welcome");
    await db.rpc("finish_welcome_email", { p_id: claimId, p_ok: true, p_provider_id: id });
  } catch (e) {
    await db.rpc("finish_welcome_email", { p_id: claimId, p_ok: false, p_error: String((e as Error).message ?? e) });
  }
}

export { emailConfig, emailReady };
