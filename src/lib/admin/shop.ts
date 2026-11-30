import "server-only";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/**
 * Admin reads for reviews, promo codes, delivery and customers. Each checks for an admin and
 * runs under row-level security. Never cached.
 */

type Db = Awaited<ReturnType<typeof createClient>>;

async function fetchAll<T>(page: (from: number, to: number) => PromiseLike<{ data: unknown[] | null; error: unknown }>): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; from < 50_000; from += 1000) {
    const { data, error } = await page(from, from + 999);
    if (error) throw error;
    out.push(...((data ?? []) as T[]));
    if (!data || data.length < 1000) break;
  }
  return out;
}

const mainImage = (imgs: { cloudinary_public_id: string; sort_order: number }[] | undefined) =>
  [...(imgs ?? [])].sort((a, b) => a.sort_order - b.sort_order)[0]?.cloudinary_public_id ?? null;

/* ─────────────────────────── Reviews ─────────────────────────── */

export type ReviewStatus = "pending" | "approved" | "rejected";

export type AdminReview = {
  id: string;
  status: ReviewStatus;
  rating: number;
  title: string;
  body: string;
  reply: string;
  photos: string[];
  verified: boolean;
  createdAt: string;
  customer: string;
  productId: string;
  productName: string;
  productSlug: string;
  productShown: boolean;
  image: string | null;
};

export async function getAdminReviews(status: ReviewStatus): Promise<AdminReview[]> {
  await requireAdmin();
  const db = await createClient();
  const { data } = await db
    .from("reviews")
    .select("id,status,rating,title,body,admin_reply,image_public_ids,is_verified_purchase,created_at,user_id,products(id,name,slug,status,product_images(cloudinary_public_id,sort_order))")
    .eq("status", status)
    .order("created_at", { ascending: status === "pending" }) // oldest first when moderating
    .limit(200);
  type Row = {
    id: string;
    status: ReviewStatus;
    rating: number;
    title: string | null;
    body: string | null;
    admin_reply: string | null;
    image_public_ids: string[];
    is_verified_purchase: boolean;
    created_at: string;
    user_id: string;
    products: { id: string; name: string; slug: string; status: string; product_images: { cloudinary_public_id: string; sort_order: number }[] } | null;
  };
  const rows = (data ?? []) as unknown as Row[];
  const ids = [...new Set(rows.map((r) => r.user_id))];
  const { data: people } = ids.length ? await db.from("profiles").select("id,full_name").in("id", ids) : { data: [] };
  const names = new Map((people ?? []).map((p) => [p.id as string, (p.full_name as string | null) ?? ""]));
  return rows.map((r) => ({
    id: r.id,
    status: r.status,
    rating: r.rating,
    title: r.title ?? "",
    body: r.body ?? "",
    reply: r.admin_reply ?? "",
    photos: r.image_public_ids ?? [],
    verified: r.is_verified_purchase,
    createdAt: r.created_at,
    customer: names.get(r.user_id) || "A customer",
    productId: r.products?.id ?? "",
    productName: r.products?.name ?? "Piece removed",
    productSlug: r.products?.slug ?? "",
    productShown: r.products?.status === "published",
    image: mainImage(r.products?.product_images),
  }));
}

export async function getReviewCounts(): Promise<Record<ReviewStatus, number>> {
  await requireAdmin();
  const db = await createClient();
  const count = async (s: ReviewStatus) => (await db.from("reviews").select("id", { count: "exact", head: true }).eq("status", s)).count ?? 0;
  const [pending, approved, rejected] = await Promise.all([count("pending"), count("approved"), count("rejected")]);
  return { pending, approved, rejected };
}

/* ─────────────────────────── Promo codes ─────────────────────────── */

export type PromoCode = {
  id: string;
  code: string;
  type: "percentage" | "fixed";
  value: number;
  minSpendNgn: number | null;
  usageLimit: number | null;
  timesUsed: number;
  productIds: string[];
  collectionIds: string[];
  startsAt: string | null;
  endsAt: string | null;
  active: boolean;
  createdAt: string;
};

const toPromo = (p: Record<string, unknown>): PromoCode => ({
  id: p.id as string,
  code: p.code as string,
  type: p.discount_type as PromoCode["type"],
  value: Number(p.value),
  minSpendNgn: p.min_spend_ngn == null ? null : Number(p.min_spend_ngn),
  usageLimit: p.usage_limit as number | null,
  timesUsed: p.times_used as number,
  productIds: (p.applies_to_product_ids as string[]) ?? [],
  collectionIds: (p.applies_to_collection_ids as string[]) ?? [],
  startsAt: p.starts_at as string | null,
  endsAt: p.ends_at as string | null,
  active: p.is_active as boolean,
  createdAt: p.created_at as string,
});

/** What a code is doing right now, in one word for the list. */
export function promoState(p: PromoCode, now = Date.now()): { label: string; cls: string } {
  if (!p.active) return { label: "Switched off", cls: "bg-ink/8 text-ink" };
  if (p.startsAt && Date.parse(p.startsAt) > now) return { label: "Scheduled", cls: "bg-gold/15 text-ink" };
  if (p.endsAt && Date.parse(p.endsAt) < now) return { label: "Ended", cls: "bg-ink/8 text-ink" };
  if (p.usageLimit != null && p.timesUsed >= p.usageLimit) return { label: "Used up", cls: "bg-ink/8 text-ink" };
  return { label: "Live", cls: "bg-emerald/12 text-emerald-deep" };
}

export async function getPromoCodes(): Promise<PromoCode[]> {
  await requireAdmin();
  const db = await createClient();
  const { data } = await db.from("promo_codes").select("*").order("created_at", { ascending: false });
  return (data ?? []).map((p) => toPromo(p as Record<string, unknown>));
}

export type PromoOptions = { collections: { id: string; name: string }[]; products: { id: string; name: string }[] };

export async function getPromoForEdit(id: string | null): Promise<{ promo: PromoCode | null; options: PromoOptions; revenueNgn: number } | null> {
  await requireAdmin();
  const db = await createClient();
  const [promo, { data: cols }, { data: prods }, orders] = await Promise.all([
    id ? db.from("promo_codes").select("*").eq("id", id).maybeSingle() : Promise.resolve({ data: null }),
    db.from("collections").select("id,name").order("sort_order"),
    db.from("products").select("id,name").neq("status", "archived").order("name"),
    id
      ? db.from("orders").select("total_ngn,discount_ngn").eq("promo_code_id", id).in("status", ["paid", "processing", "shipped", "delivered"])
      : Promise.resolve({ data: [] }),
  ]);
  if (id && !promo.data) return null;
  return {
    promo: promo.data ? toPromo(promo.data as Record<string, unknown>) : null,
    options: {
      collections: (cols ?? []).map((c) => ({ id: c.id as string, name: c.name as string })),
      products: (prods ?? []).map((p) => ({ id: p.id as string, name: p.name as string })),
    },
    revenueNgn: ((orders.data ?? []) as { total_ngn: number }[]).reduce((n, o) => n + Number(o.total_ngn), 0),
  };
}

/* ─────────────────────────── Delivery ─────────────────────────── */

export type DeliveryRate = { id: string; name: string; priceNgn: number; minDays: number | null; maxDays: number | null; active: boolean };
export type DeliveryZone = { id: string; name: string; countries: string[]; active: boolean; rates: DeliveryRate[] };

export async function getDelivery(): Promise<DeliveryZone[]> {
  await requireAdmin();
  const db = await createClient();
  const { data } = await db.from("shipping_zones").select("id,name,countries,is_active,shipping_rates(id,name,price_ngn,min_days,max_days,is_active)").order("name");
  type Row = { id: string; name: string; countries: string[]; is_active: boolean; shipping_rates: { id: string; name: string; price_ngn: number; min_days: number | null; max_days: number | null; is_active: boolean }[] };
  return ((data ?? []) as unknown as Row[]).map((z) => ({
    id: z.id,
    name: z.name,
    countries: z.countries ?? [],
    active: z.is_active,
    rates: [...z.shipping_rates]
      .sort((a, b) => Number(a.price_ngn) - Number(b.price_ngn) || a.name.localeCompare(b.name))
      .map((r) => ({ id: r.id, name: r.name, priceNgn: Number(r.price_ngn), minDays: r.min_days, maxDays: r.max_days, active: r.is_active })),
  }));
}

/* ─────────────────────────── Customers ─────────────────────────── */

const PAID = ["paid", "processing", "shipped", "delivered"];

export type CustomerRow = {
  key: string;
  email: string;
  name: string;
  hasAccount: boolean;
  orders: number;
  spentNgn: number;
  lastOrderAt: string | null;
  joinedAt: string | null;
  newsletter: boolean;
};

type OrderLite = {
  id: string;
  order_number: number;
  email: string;
  status: string;
  total_ngn: number;
  created_at: string;
  user_id: string | null;
  shipping_address: { full_name?: string; phone?: string; line1?: string; line2?: string; city?: string; state?: string; country?: string } | null;
};

async function loadCustomers(db: Db) {
  const [accounts, orders, subs] = await Promise.all([
    db.rpc("admin_customers"),
    fetchAll<OrderLite>((a, b) =>
      db.from("orders").select("id,order_number,email,status,total_ngn,created_at,user_id,shipping_address").order("created_at", { ascending: false }).range(a, b),
    ),
    fetchAll<{ email: string; created_at: string }>((a, b) => db.from("newsletter_subscribers").select("email,created_at").order("created_at").range(a, b)),
  ]);
  type Account = { user_id: string; email: string; full_name: string | null; phone: string | null; joined_at: string; last_sign_in_at: string | null };
  return { accounts: ((accounts.data ?? []) as Account[]), orders, subs };
}

export async function getCustomers(): Promise<{ customers: CustomerRow[]; subscribers: number }> {
  await requireAdmin();
  const db = await createClient();
  const { accounts, orders, subs } = await loadCustomers(db);
  const byEmail = new Map<string, CustomerRow>();
  const row = (email: string) => {
    const key = email.trim().toLowerCase();
    let r = byEmail.get(key);
    if (!r) {
      r = { key, email: email.trim(), name: "", hasAccount: false, orders: 0, spentNgn: 0, lastOrderAt: null, joinedAt: null, newsletter: false };
      byEmail.set(key, r);
    }
    return r;
  };
  for (const a of accounts) {
    if (!a.email) continue;
    const r = row(a.email);
    r.hasAccount = true;
    r.joinedAt = a.joined_at;
    if (a.full_name) r.name = a.full_name;
  }
  // Orders newest first: the first name seen is the latest one used.
  for (const o of orders) {
    if (!o.email) continue;
    const r = row(o.email);
    if (!r.name && o.shipping_address?.full_name) r.name = o.shipping_address.full_name;
    if (o.status === "pending") continue; // unpaid checkouts are not purchases
    if (PAID.includes(o.status)) {
      r.orders += 1;
      r.spentNgn += Number(o.total_ngn);
    }
    if (!r.lastOrderAt || o.created_at > r.lastOrderAt) r.lastOrderAt = o.created_at;
  }
  const subscribed = new Set(subs.map((s) => s.email.trim().toLowerCase()));
  for (const r of byEmail.values()) r.newsletter = subscribed.has(r.key);
  const customers = [...byEmail.values()].sort((a, b) => (b.lastOrderAt ?? b.joinedAt ?? "").localeCompare(a.lastOrderAt ?? a.joinedAt ?? ""));
  return { customers, subscribers: subscribed.size };
}

export type CustomerDetail = CustomerRow & {
  phone: string | null;
  lastSignInAt: string | null;
  addresses: string[];
  orderList: { id: string; number: number; status: string; totalNgn: number; createdAt: string }[];
  wishlist: number;
};

export async function getCustomer(key: string): Promise<CustomerDetail | null> {
  await requireAdmin();
  const db = await createClient();
  const { customers } = await getCustomers();
  const base = customers.find((c) => c.key === key.toLowerCase());
  if (!base) return null;
  const { accounts, orders } = await loadCustomers(db);
  const account = accounts.find((a) => a.email?.toLowerCase() === base.key);
  const mine = orders.filter((o) => o.email?.toLowerCase() === base.key);
  const addresses = [
    ...new Set(
      mine.flatMap((o) => {
        const a = o.shipping_address;
        if (!a) return [];
        return [[a.line1, a.line2, a.city, a.state, a.country].filter(Boolean).join(", ")].filter(Boolean);
      }),
    ),
  ];
  const { count: wishlist } = account ? await db.from("wishlists").select("product_id", { count: "exact", head: true }).eq("user_id", account.user_id) : { count: 0 };
  return {
    ...base,
    phone: account?.phone ?? mine.find((o) => o.shipping_address?.phone)?.shipping_address?.phone ?? null,
    lastSignInAt: account?.last_sign_in_at ?? null,
    addresses,
    orderList: mine.map((o) => ({ id: o.id, number: o.order_number, status: o.status, totalNgn: Number(o.total_ngn), createdAt: o.created_at })),
    wishlist: wishlist ?? 0,
  };
}
