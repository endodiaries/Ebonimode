import "server-only";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/**
 * Admin reads. Each one checks for an admin first (pages render alongside the admin layout, so
 * the layout's check alone cannot stop a page from fetching), then runs as the signed-in admin
 * under row-level security. Never cached: the admin always sees the live numbers.
 */

export type OrderStatus = "pending" | "paid" | "processing" | "shipped" | "delivered" | "cancelled" | "refunded";

export type AdminOrderRow = {
  id: string;
  orderNumber: number;
  status: OrderStatus;
  email: string;
  name: string;
  totalNgn: number;
  createdAt: string;
  paidAt: string | null;
  needsAttention: boolean;
  itemCount: number;
};

type OrderRow = {
  id: string;
  order_number: number;
  status: OrderStatus;
  email: string;
  total_ngn: number;
  created_at: string;
  paid_at: string | null;
  needs_attention: boolean;
  shipping_address: { full_name?: string } | null;
  order_items: { quantity: number }[];
};

const toRow = (o: OrderRow): AdminOrderRow => ({
  id: o.id,
  orderNumber: o.order_number,
  status: o.status,
  email: o.email,
  name: o.shipping_address?.full_name ?? "",
  totalNgn: Number(o.total_ngn),
  createdAt: o.created_at,
  paidAt: o.paid_at,
  needsAttention: o.needs_attention,
  itemCount: o.order_items.reduce((n, i) => n + i.quantity, 0),
});

const ORDER_LIST = "id,order_number,status,email,total_ngn,created_at,paid_at,needs_attention,shipping_address,order_items(quantity)";

export type OrderTab = "to-pack" | "shipped" | "attention" | "unpaid" | "all";

export async function getOrders(tab: OrderTab, q = ""): Promise<AdminOrderRow[]> {
  await requireAdmin();
  const db = await createClient();
  let query = db.from("orders").select(ORDER_LIST).order("created_at", { ascending: false }).limit(100);
  if (tab === "to-pack") query = query.in("status", ["paid", "processing"]);
  else if (tab === "shipped") query = query.in("status", ["shipped", "delivered"]);
  else if (tab === "attention") query = query.eq("needs_attention", true);
  else if (tab === "unpaid") query = query.eq("status", "pending");
  else query = query.neq("status", "pending");
  // Only characters that can appear in an email or order number, so the search cannot break the filter.
  const term = q.trim().replace(/[^\w@.+-]/g, "").slice(0, 80);
  if (term) {
    const n = Number(term.replace(/\D/g, ""));
    query = n ? query.or(`order_number.eq.${n},email.ilike.%${term}%`) : query.ilike("email", `%${term}%`);
  }
  const { data } = await query;
  return ((data ?? []) as unknown as OrderRow[]).map(toRow);
}

export type AdminOrder = AdminOrderRow & {
  phone: string;
  address: { line1?: string; line2?: string | null; city?: string; state?: string; country?: string };
  deliveryName: string | null;
  subtotalNgn: number;
  shippingNgn: number;
  discountNgn: number;
  paymentProvider: string | null;
  paymentReference: string | null;
  attentionReason: string | null;
  trackingNumber: string | null;
  notes: string | null;
  items: { id: string; name: string; size: string | null; colour: string | null; quantity: number; unitNgn: number; image: string | null; variantId: string | null }[];
};

export async function getOrder(id: string): Promise<AdminOrder | null> {
  await requireAdmin();
  const db = await createClient();
  const { data } = await db
    .from("orders")
    .select(
      "id,order_number,status,email,total_ngn,subtotal_ngn,shipping_ngn,discount_ngn,created_at,paid_at,needs_attention,attention_reason,shipping_address,shipping_rate_name,payment_provider,payment_reference,tracking_number,notes,order_items(id,product_name,size,colour,quantity,unit_price_ngn,image_public_id,variant_id)",
    )
    .eq("id", id)
    .maybeSingle();
  if (!data) return null;
  type Full = Omit<OrderRow, "order_items" | "shipping_address"> & {
    subtotal_ngn: number;
    shipping_ngn: number;
    discount_ngn: number;
    attention_reason: string | null;
    shipping_address: { full_name?: string; phone?: string; line1?: string; line2?: string | null; city?: string; state?: string; country?: string } | null;
    shipping_rate_name: string | null;
    payment_provider: string | null;
    payment_reference: string | null;
    tracking_number: string | null;
    notes: string | null;
    order_items: { id: string; product_name: string; size: string | null; colour: string | null; quantity: number; unit_price_ngn: number; image_public_id: string | null; variant_id: string | null }[];
  };
  const o = data as unknown as Full;
  return {
    ...toRow(o),
    phone: o.shipping_address?.phone ?? "",
    address: o.shipping_address ?? {},
    deliveryName: o.shipping_rate_name,
    subtotalNgn: Number(o.subtotal_ngn),
    shippingNgn: Number(o.shipping_ngn),
    discountNgn: Number(o.discount_ngn),
    paymentProvider: o.payment_provider,
    paymentReference: o.payment_reference,
    attentionReason: o.attention_reason,
    trackingNumber: o.tracking_number,
    notes: o.notes,
    items: o.order_items.map((i) => ({
      id: i.id,
      name: i.product_name,
      size: i.size,
      colour: i.colour,
      quantity: i.quantity,
      unitNgn: Number(i.unit_price_ngn),
      image: i.image_public_id,
      variantId: i.variant_id,
    })),
  };
}

export type Overview = {
  salesTodayNgn: number;
  ordersToday: number;
  toPack: number;
  attention: number;
  soldOutSizes: number;
  lowSizes: number;
  waitingAlerts: number;
  reviewsWaiting: number;
  recent: AdminOrderRow[];
};

/** Default reorder level for sizes without their own (same as the low_stock_variants view). */
export const LOW_STOCK = 3;

/** Midnight today in Lagos, as an ISO timestamp. */
function startOfTodayLagos(): string {
  const now = new Date();
  const lagos = new Date(now.toLocaleString("en-US", { timeZone: "Africa/Lagos" }));
  const offset = now.getTime() - lagos.getTime();
  lagos.setHours(0, 0, 0, 0);
  return new Date(lagos.getTime() + offset).toISOString();
}

export async function getOverview(): Promise<Overview> {
  await requireAdmin();
  const db = await createClient();
  const today = startOfTodayLagos();
  const [paidToday, toPack, attention, variants, alerts, recent, levels, reviews] = await Promise.all([
    db.from("orders").select("total_ngn,status").gte("paid_at", today).not("status", "in", "(cancelled,refunded)"),
    db.from("orders").select("id", { count: "exact", head: true }).in("status", ["paid", "processing"]),
    db.from("orders").select("id", { count: "exact", head: true }).eq("needs_attention", true),
    db.from("product_variants").select("id,stock,size,products!inner(status)").not("size", "is", null).eq("products.status", "published"),
    db.from("stock_notifications").select("id", { count: "exact", head: true }).is("notified_at", null),
    db.from("orders").select(ORDER_LIST).neq("status", "pending").order("created_at", { ascending: false }).limit(8),
    db.from("variant_inventory").select("variant_id,reorder_level"),
    db.from("reviews").select("id", { count: "exact", head: true }).eq("status", "pending"),
  ]);
  // Each size's own reorder level, or the default (as on the Stock pages).
  const levelOf = new Map(((levels.data ?? []) as { variant_id: string; reorder_level: number }[]).map((l) => [l.variant_id, l.reorder_level]));
  const sales = (paidToday.data ?? []) as { total_ngn: number }[];
  const vs = (variants.data ?? []) as { id: string; stock: number }[];
  return {
    salesTodayNgn: sales.reduce((s, o) => s + Number(o.total_ngn), 0),
    ordersToday: sales.length,
    toPack: toPack.count ?? 0,
    attention: attention.count ?? 0,
    soldOutSizes: vs.filter((v) => v.stock < 1).length,
    lowSizes: vs.filter((v) => v.stock > 0 && v.stock <= (levelOf.get(v.id) ?? LOW_STOCK)).length,
    waitingAlerts: alerts.count ?? 0,
    reviewsWaiting: reviews.count ?? 0,
    recent: ((recent.data ?? []) as unknown as OrderRow[]).map(toRow),
  };
}

export type StockProduct = {
  id: string;
  name: string;
  slug: string;
  status: string;
  image: string | null;
  sizes: { variantId: string; size: string; stock: number; waiting: number }[];
};

const SIZE_ORDER = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "XXXL", "3XL"];
const sizeRank = (s: string) => {
  const i = SIZE_ORDER.indexOf(s);
  return i >= 0 ? i : 100 + (Number(s) || 0);
};

export async function getStock(): Promise<StockProduct[]> {
  await requireAdmin();
  const db = await createClient();
  const [{ data: products }, { data: alerts }] = await Promise.all([
    db
      .from("products")
      .select("id,name,slug,status,product_images(cloudinary_public_id,sort_order),product_variants(id,size,stock)")
      .neq("status", "archived")
      .order("name"),
    db.from("stock_notifications").select("variant_id").is("notified_at", null),
  ]);
  const waiting = new Map<string, number>();
  for (const a of (alerts ?? []) as { variant_id: string }[]) waiting.set(a.variant_id, (waiting.get(a.variant_id) ?? 0) + 1);
  type Row = {
    id: string;
    name: string;
    slug: string;
    status: string;
    product_images: { cloudinary_public_id: string; sort_order: number }[];
    product_variants: { id: string; size: string | null; stock: number }[];
  };
  return ((products ?? []) as unknown as Row[])
    .map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      status: p.status,
      image: [...p.product_images].sort((a, b) => a.sort_order - b.sort_order)[0]?.cloudinary_public_id ?? null,
      sizes: p.product_variants
        .filter((v): v is { id: string; size: string; stock: number } => Boolean(v.size))
        .map((v) => ({ variantId: v.id, size: v.size, stock: v.stock, waiting: waiting.get(v.id) ?? 0 }))
        .sort((a, b) => sizeRank(a.size) - sizeRank(b.size)),
    }))
    .filter((p) => p.sizes.length > 0);
}

export type AdminProduct = { id: string; name: string; slug: string; status: string; priceNgn: number; featured: boolean; image: string | null };

export async function getAdminProducts(): Promise<AdminProduct[]> {
  await requireAdmin();
  const db = await createClient();
  const { data } = await db
    .from("products")
    .select("id,name,slug,status,price_ngn,is_featured,product_images(cloudinary_public_id,sort_order)")
    .neq("status", "archived")
    .order("name");
  type Row = { id: string; name: string; slug: string; status: string; price_ngn: number; is_featured: boolean; product_images: { cloudinary_public_id: string; sort_order: number }[] };
  return ((data ?? []) as unknown as Row[]).map((p) => ({
    id: p.id,
    name: p.name,
    slug: p.slug,
    status: p.status,
    priceNgn: Number(p.price_ngn),
    featured: p.is_featured,
    image: [...p.product_images].sort((a, b) => a.sort_order - b.sort_order)[0]?.cloudinary_public_id ?? null,
  }));
}

export type AdminCurrency = { code: string; name: string; symbol: string; nairaPerUnit: number; display: boolean; charge: boolean; ageDays: number };

export async function getAdminCurrencies(): Promise<AdminCurrency[]> {
  await requireAdmin();
  const db = await createClient();
  const { data } = await db.from("currencies").select("code,name,symbol,rate_per_ngn,display_enabled,charge_enabled,rate_updated_at").order("sort_order");
  type Row = { code: string; name: string; symbol: string; rate_per_ngn: number; display_enabled: boolean; charge_enabled: boolean; rate_updated_at: string };
  return ((data ?? []) as Row[]).map((c) => ({
    code: c.code,
    name: c.name,
    symbol: c.symbol,
    nairaPerUnit: Math.round(1 / Number(c.rate_per_ngn)),
    display: c.display_enabled,
    charge: c.charge_enabled,
    ageDays: Math.floor((Date.now() - new Date(c.rate_updated_at).getTime()) / 86_400_000),
  }));
}

export type EditableProduct = {
  id: string;
  name: string;
  slug: string;
  department: "women" | "men" | "unisex";
  status: string;
  priceNgn: number;
  featured: boolean;
  categoryId: string | null;
  colourFamily: string | null;
  sleeve: string | null;
  description: string;
  details: string[];
  occasions: string[];
  care: string[];
  fabric: string;
  colour: string;
  colourHex: string;
  groupId: string | null;
  collectionIds: string[];
  images: { id: string; publicId: string }[];
  sizes: { size: string; stock: number }[];
};

export type ProductFormOptions = {
  categories: { id: string; name: string; department: string | null }[];
  collections: { id: string; name: string; published: boolean }[];
  products: { id: string; name: string; groupId: string | null }[];
};

export async function getProductForEdit(id: string): Promise<{ product: EditableProduct; options: ProductFormOptions } | null> {
  await requireAdmin();
  const db = await createClient();
  const [{ data: p }, { data: cats }, { data: cols }, { data: all }] = await Promise.all([
    db
      .from("products")
      .select(
        "id,name,slug,department,status,price_ngn,is_featured,category_id,colour_family,sleeve_length,description,details,occasions,care,fabric,colourway_group_id,product_collections(collection_id),product_images(id,cloudinary_public_id,sort_order),product_variants(size,stock,colour,colour_hex)",
      )
      .eq("id", id)
      .maybeSingle(),
    db.from("categories").select("id,name,department").order("sort_order"),
    db.from("collections").select("id,name,is_published").order("sort_order"),
    db.from("products").select("id,name,colourway_group_id").neq("status", "archived").order("name"),
  ]);
  if (!p) return null;
  type Row = {
    id: string; name: string; slug: string; department: EditableProduct["department"]; status: string; price_ngn: number; is_featured: boolean;
    category_id: string | null; colour_family: string | null; sleeve_length: string | null; description: string | null;
    details: string[] | null; occasions: string[] | null; care: string[] | null; fabric: string | null; colourway_group_id: string | null;
    product_collections: { collection_id: string }[];
    product_images: { id: string; cloudinary_public_id: string; sort_order: number }[];
    product_variants: { size: string | null; stock: number; colour: string | null; colour_hex: string | null }[];
  };
  const r = p as unknown as Row;
  const firstVariant = r.product_variants[0];
  return {
    product: {
      id: r.id,
      name: r.name,
      slug: r.slug,
      department: r.department,
      status: r.status,
      priceNgn: Number(r.price_ngn),
      featured: r.is_featured,
      categoryId: r.category_id,
      colourFamily: r.colour_family,
      sleeve: r.sleeve_length,
      description: r.description ?? "",
      details: r.details ?? [],
      occasions: r.occasions ?? [],
      care: r.care ?? [],
      fabric: r.fabric ?? "",
      colour: firstVariant?.colour ?? "",
      colourHex: firstVariant?.colour_hex ?? "",
      groupId: r.colourway_group_id,
      collectionIds: r.product_collections.map((c) => c.collection_id),
      images: [...r.product_images].sort((a, b) => a.sort_order - b.sort_order).map((i) => ({ id: i.id, publicId: i.cloudinary_public_id })),
      sizes: r.product_variants
        .filter((v): v is { size: string; stock: number; colour: string | null; colour_hex: string | null } => Boolean(v.size))
        .map((v) => ({ size: v.size, stock: v.stock }))
        .sort((a, b) => sizeRank(a.size) - sizeRank(b.size)),
    },
    options: {
      categories: (cats ?? []) as ProductFormOptions["categories"],
      collections: ((cols ?? []) as { id: string; name: string; is_published: boolean }[]).map((c) => ({ id: c.id, name: c.name, published: c.is_published })),
      products: ((all ?? []) as { id: string; name: string; colourway_group_id: string | null }[]).filter((x) => x.id !== id).map((x) => ({ id: x.id, name: x.name, groupId: x.colourway_group_id })),
    },
  };
}
