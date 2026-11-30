import "server-only";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/**
 * Admin inventory reads. Each checks for an admin itself and runs under row-level security
 * (cost prices, suppliers and the stock history are admin-only tables). Never cached.
 */

type Db = Awaited<ReturnType<typeof createClient>>;

/** Used when a size has no reorder level of its own (matches the low_stock_variants view). */
export const DEFAULT_REORDER_LEVEL = 3;
export const DEFAULT_REORDER_QTY = 10;

export const REASONS = {
  sale: "Sale",
  restock: "Restock",
  return: "Customer return",
  damage: "Damaged / removed",
  adjustment: "Adjustment",
  stocktake: "Stock count",
  initial: "Starting stock",
} as const;
export type Reason = keyof typeof REASONS;

const SIZE_ORDER = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "XXXL", "3XL"];
export const sizeRank = (s: string) => {
  const i = SIZE_ORDER.indexOf(s.toUpperCase());
  return i >= 0 ? i : 100 + (Number(s) || 0);
};

/** PostgREST returns at most 1,000 rows per request: page through bigger results. */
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

/* ─────────────────────────── Every size, with its settings ─────────────────────────── */

export type InventoryRow = {
  variantId: string;
  productId: string;
  productName: string;
  productSlug: string;
  productStatus: string;
  department: string;
  image: string | null;
  colour: string | null;
  size: string;
  sku: string | null;
  stock: number;
  priceNgn: number;
  costNgn: number | null;
  reorderLevel: number;
  reorderQty: number;
  /** True when the size has its own settings saved (not the defaults). */
  hasSettings: boolean;
  barcode: string | null;
  bin: string | null;
  supplierId: string | null;
  supplierName: string | null;
  waiting: number;
  status: "ok" | "low" | "out";
};

export async function getInventory(): Promise<InventoryRow[]> {
  await requireAdmin();
  const db = await createClient();
  return loadInventory(db);
}

async function loadInventory(db: Db): Promise<InventoryRow[]> {
  type V = {
    id: string;
    product_id: string;
    colour: string | null;
    size: string | null;
    sku: string | null;
    stock: number;
    price_override_ngn: number | null;
    products: { name: string; slug: string; status: string; department: string; price_ngn: number; product_images: { cloudinary_public_id: string; sort_order: number }[] } | null;
  };
  type I = { variant_id: string; cost_price_ngn: number | null; reorder_level: number; reorder_qty: number; barcode: string | null; bin_location: string | null; supplier_id: string | null };
  const [variants, inv, { data: suppliers }, { data: alerts }] = await Promise.all([
    fetchAll<V>((a, b) =>
      db
        .from("product_variants")
        .select("id,product_id,colour,size,sku,stock,price_override_ngn,products!inner(name,slug,status,department,price_ngn,product_images(cloudinary_public_id,sort_order))")
        .neq("products.status", "archived")
        .not("size", "is", null)
        .order("id")
        .range(a, b),
    ),
    fetchAll<I>((a, b) => db.from("variant_inventory").select("variant_id,cost_price_ngn,reorder_level,reorder_qty,barcode,bin_location,supplier_id").order("variant_id").range(a, b)),
    db.from("suppliers").select("id,name"),
    db.from("stock_notifications").select("variant_id").is("notified_at", null),
  ]);
  const invBy = new Map(inv.map((i) => [i.variant_id, i]));
  const supplierBy = new Map((suppliers ?? []).map((s) => [s.id as string, s.name as string]));
  const waiting = new Map<string, number>();
  for (const a of (alerts ?? []) as { variant_id: string }[]) waiting.set(a.variant_id, (waiting.get(a.variant_id) ?? 0) + 1);

  return variants
    .filter((v) => v.products && v.size)
    .map((v) => {
      const p = v.products!;
      const i = invBy.get(v.id);
      const reorderLevel = i?.reorder_level ?? DEFAULT_REORDER_LEVEL;
      return {
        variantId: v.id,
        productId: v.product_id,
        productName: p.name,
        productSlug: p.slug,
        productStatus: p.status,
        department: p.department,
        image: [...p.product_images].sort((a, b) => a.sort_order - b.sort_order)[0]?.cloudinary_public_id ?? null,
        colour: v.colour,
        size: v.size as string,
        sku: v.sku,
        stock: v.stock,
        priceNgn: Number(v.price_override_ngn ?? p.price_ngn),
        costNgn: i?.cost_price_ngn == null ? null : Number(i.cost_price_ngn),
        reorderLevel,
        reorderQty: i?.reorder_qty ?? DEFAULT_REORDER_QTY,
        hasSettings: Boolean(i),
        barcode: i?.barcode ?? null,
        bin: i?.bin_location ?? null,
        supplierId: i?.supplier_id ?? null,
        supplierName: i?.supplier_id ? supplierBy.get(i.supplier_id) ?? null : null,
        waiting: waiting.get(v.id) ?? 0,
        status: v.stock < 1 ? "out" : v.stock <= reorderLevel ? "low" : "ok",
      } satisfies InventoryRow;
    })
    .sort((a, b) => a.productName.localeCompare(b.productName) || sizeRank(a.size) - sizeRank(b.size));
}

/** Groups size rows by piece, keeping the order. */
export function byPiece(rows: InventoryRow[]) {
  const map = new Map<string, { productId: string; name: string; slug: string; status: string; image: string | null; sizes: InventoryRow[] }>();
  for (const r of rows) {
    const g = map.get(r.productId) ?? { productId: r.productId, name: r.productName, slug: r.productSlug, status: r.productStatus, image: r.image, sizes: [] };
    g.sizes.push(r);
    map.set(r.productId, g);
  }
  return [...map.values()];
}

/* ─────────────────────────── Stock history ─────────────────────────── */

export type Movement = {
  id: string;
  at: string;
  change: number;
  stockAfter: number;
  reason: Reason;
  note: string | null;
  who: string;
  productId: string;
  productName: string;
  size: string;
  colour: string | null;
  orderId: string | null;
  orderNumber: number | null;
  poId: string | null;
  poNumber: number | null;
};

type MovementRow = {
  id: string;
  created_at: string;
  change: number;
  stock_after: number;
  reason: Reason;
  note: string | null;
  user_id: string | null;
  order_id: string | null;
  purchase_order_id: string | null;
  orders: { order_number: number } | null;
  purchase_orders: { po_number: number } | null;
  product_variants: { size: string | null; colour: string | null; product_id: string; products: { name: string } | null } | null;
};

const MOVEMENT_SELECT =
  "id,created_at,change,stock_after,reason,note,user_id,order_id,purchase_order_id,orders(order_number),purchase_orders(po_number),product_variants!inner(size,colour,product_id,products!inner(name))";

async function toMovements(db: Db, rows: MovementRow[]): Promise<Movement[]> {
  const ids = [...new Set(rows.map((r) => r.user_id).filter((x): x is string => Boolean(x)))];
  const { data: people } = ids.length ? await db.from("profiles").select("id,full_name").in("id", ids) : { data: [] };
  const names = new Map((people ?? []).map((p) => [p.id as string, (p.full_name as string | null) ?? "Admin"]));
  return rows.map((r) => ({
    id: r.id,
    at: r.created_at,
    change: r.change,
    stockAfter: r.stock_after,
    reason: r.reason,
    note: r.note,
    // Sales are taken by checkout, not a person.
    who: r.user_id ? names.get(r.user_id) ?? "Admin" : r.reason === "sale" ? "Checkout" : "System",
    productId: r.product_variants?.product_id ?? "",
    productName: r.product_variants?.products?.name ?? "",
    size: r.product_variants?.size ?? "",
    colour: r.product_variants?.colour ?? null,
    orderId: r.order_id,
    orderNumber: r.orders?.order_number ?? null,
    poId: r.purchase_order_id,
    poNumber: r.purchase_orders?.po_number ?? null,
  }));
}

export const HISTORY_PAGE = 50;

export async function getMovements(opts: { reason?: string; q?: string; page?: number; productId?: string }): Promise<{ rows: Movement[]; more: boolean }> {
  await requireAdmin();
  const db = await createClient();
  const page = Math.max(0, opts.page ?? 0);
  let query = db.from("stock_movements").select(MOVEMENT_SELECT).order("created_at", { ascending: false });
  if (opts.reason && opts.reason in REASONS) query = query.eq("reason", opts.reason);
  if (opts.productId) query = query.eq("product_variants.product_id", opts.productId);
  if (opts.q) query = query.ilike("product_variants.products.name", `%${opts.q.replace(/[%_,()]/g, " ")}%`);
  const { data } = await query.range(page * HISTORY_PAGE, page * HISTORY_PAGE + HISTORY_PAGE); // one extra to know if there is more
  const rows = (data ?? []) as unknown as MovementRow[];
  return { rows: await toMovements(db, rows.slice(0, HISTORY_PAGE)), more: rows.length > HISTORY_PAGE };
}

/* ─────────────────────────── One piece ─────────────────────────── */

export type SupplierOption = { id: string; name: string };

export async function getPieceStock(productId: string): Promise<{ sizes: InventoryRow[]; suppliers: SupplierOption[]; history: Movement[] } | null> {
  await requireAdmin();
  const db = await createClient();
  const [all, { data: suppliers }, { data: moves }] = await Promise.all([
    loadInventory(db),
    db.from("suppliers").select("id,name").order("name"),
    db.from("stock_movements").select(MOVEMENT_SELECT).eq("product_variants.product_id", productId).order("created_at", { ascending: false }).limit(200),
  ]);
  const sizes = all.filter((r) => r.productId === productId);
  if (sizes.length === 0) return null;
  return {
    sizes,
    suppliers: (suppliers ?? []).map((s) => ({ id: s.id as string, name: s.name as string })),
    history: await toMovements(db, (moves ?? []) as unknown as MovementRow[]),
  };
}

/* ─────────────────────────── Suppliers ─────────────────────────── */

export type Supplier = {
  id: string;
  name: string;
  contactName: string;
  email: string;
  phone: string;
  leadTimeDays: number | null;
  notes: string;
  sizesSupplied: number;
  openOrders: number;
};

export async function getSuppliers(): Promise<Supplier[]> {
  await requireAdmin();
  const db = await createClient();
  const [{ data }, { data: inv }, { data: pos }] = await Promise.all([
    db.from("suppliers").select("id,name,contact_name,email,phone,lead_time_days,notes").order("name"),
    db.from("variant_inventory").select("supplier_id").not("supplier_id", "is", null),
    db.from("purchase_orders").select("supplier_id").in("status", ["draft", "ordered", "partially_received"]),
  ]);
  const count = (list: { supplier_id: string | null }[] | null, id: string) => (list ?? []).filter((r) => r.supplier_id === id).length;
  return (data ?? []).map((s) => ({
    id: s.id as string,
    name: s.name as string,
    contactName: (s.contact_name as string | null) ?? "",
    email: (s.email as string | null) ?? "",
    phone: (s.phone as string | null) ?? "",
    leadTimeDays: s.lead_time_days as number | null,
    notes: (s.notes as string | null) ?? "",
    sizesSupplied: count(inv as { supplier_id: string | null }[] | null, s.id as string),
    openOrders: count(pos as { supplier_id: string | null }[] | null, s.id as string),
  }));
}

export async function getSupplier(id: string): Promise<Supplier | null> {
  return (await getSuppliers()).find((s) => s.id === id) ?? null;
}

/* ─────────────────────────── Purchase orders ─────────────────────────── */

export type PoStatus = "draft" | "ordered" | "partially_received" | "received" | "cancelled";

export const PO_STATUS: Record<PoStatus, { label: string; cls: string }> = {
  draft: { label: "Draft", cls: "bg-ink/8 text-ink" },
  ordered: { label: "Ordered", cls: "bg-cobalt/12 text-indigo" },
  partially_received: { label: "Part received", cls: "bg-gold/20 text-ink" },
  received: { label: "Received", cls: "bg-emerald/12 text-emerald-deep" },
  cancelled: { label: "Cancelled", cls: "bg-crimson/10 text-crimson" },
};

export type PoSummary = {
  id: string;
  number: number;
  status: PoStatus;
  supplierName: string | null;
  expectedAt: string | null;
  createdAt: string;
  units: number;
  received: number;
  costNgn: number;
};

type PoRow = {
  id: string;
  po_number: number;
  status: PoStatus;
  supplier_id: string | null;
  expected_at: string | null;
  notes: string | null;
  created_at: string;
  suppliers: { name: string } | null;
  purchase_order_items: { id: string; variant_id: string; qty_ordered: number; qty_received: number; unit_cost_ngn: number | null }[];
};

const PO_SELECT = "id,po_number,status,supplier_id,expected_at,notes,created_at,suppliers(name),purchase_order_items(id,variant_id,qty_ordered,qty_received,unit_cost_ngn)";

const summarise = (p: PoRow): PoSummary => ({
  id: p.id,
  number: p.po_number,
  status: p.status,
  supplierName: p.suppliers?.name ?? null,
  expectedAt: p.expected_at,
  createdAt: p.created_at,
  units: p.purchase_order_items.reduce((n, i) => n + i.qty_ordered, 0),
  received: p.purchase_order_items.reduce((n, i) => n + i.qty_received, 0),
  costNgn: p.purchase_order_items.reduce((n, i) => n + i.qty_ordered * Number(i.unit_cost_ngn ?? 0), 0),
});

export async function getPurchaseOrders(): Promise<PoSummary[]> {
  await requireAdmin();
  const db = await createClient();
  const { data } = await db.from("purchase_orders").select(PO_SELECT).order("created_at", { ascending: false }).limit(200);
  return ((data ?? []) as unknown as PoRow[]).map(summarise);
}

export type PoLine = {
  id: string;
  variantId: string;
  productId: string;
  name: string;
  size: string;
  image: string | null;
  ordered: number;
  received: number;
  unitCostNgn: number | null;
  stock: number;
};

export type PurchaseOrder = PoSummary & { supplierId: string | null; notes: string; lines: PoLine[] };

export async function getPurchaseOrder(id: string): Promise<{ po: PurchaseOrder; suppliers: SupplierOption[]; sizes: InventoryRow[] } | null> {
  await requireAdmin();
  const db = await createClient();
  const [{ data }, { data: suppliers }, sizes] = await Promise.all([
    db.from("purchase_orders").select(PO_SELECT).eq("id", id).maybeSingle(),
    db.from("suppliers").select("id,name").order("name"),
    loadInventory(db),
  ]);
  if (!data) return null;
  const p = data as unknown as PoRow;
  const byVariant = new Map(sizes.map((s) => [s.variantId, s]));
  return {
    po: {
      ...summarise(p),
      supplierId: p.supplier_id,
      notes: p.notes ?? "",
      lines: p.purchase_order_items
        .map((i) => {
          const v = byVariant.get(i.variant_id);
          return {
            id: i.id,
            variantId: i.variant_id,
            productId: v?.productId ?? "",
            name: v?.productName ?? "Piece no longer listed",
            size: v?.size ?? "",
            image: v?.image ?? null,
            ordered: i.qty_ordered,
            received: i.qty_received,
            unitCostNgn: i.unit_cost_ngn == null ? null : Number(i.unit_cost_ngn),
            stock: v?.stock ?? 0,
          };
        })
        .sort((a, b) => a.name.localeCompare(b.name) || sizeRank(a.size) - sizeRank(b.size)),
    },
    suppliers: (suppliers ?? []).map((s) => ({ id: s.id as string, name: s.name as string })),
    sizes,
  };
}

/* ─────────────────────────── Reports ─────────────────────────── */

export type PieceReport = {
  productId: string;
  name: string;
  image: string | null;
  stock: number;
  sold: number;
  /** Sold ÷ (sold + still in stock), 0 to 1. */
  sellThrough: number;
  revenueNgn: number;
};

export type InventoryReport = {
  days: number;
  units: number;
  costValueNgn: number;
  /** Sizes in stock without a cost price, so the cost value is incomplete. */
  unitsWithoutCost: number;
  retailValueNgn: number;
  soldUnits: number;
  pieces: PieceReport[];
  bySize: { size: string; sold: number; stock: number }[];
  byColour: { colour: string; sold: number; stock: number }[];
  needsAttention: number;
};

export async function getInventoryReport(days: number): Promise<InventoryReport> {
  await requireAdmin();
  const db = await createClient();
  const since = new Date(Date.now() - days * 86_400_000).toISOString();
  const [rows, sales, { count: attention }] = await Promise.all([
    loadInventory(db),
    fetchAll<{ variant_id: string; change: number }>((a, b) =>
      db.from("stock_movements").select("variant_id,change").eq("reason", "sale").gte("created_at", since).order("created_at").range(a, b),
    ),
    db.from("orders").select("id", { count: "exact", head: true }).eq("needs_attention", true),
  ]);
  const soldBy = new Map<string, number>();
  for (const s of sales) soldBy.set(s.variant_id, (soldBy.get(s.variant_id) ?? 0) - s.change); // sales are negative changes

  const pieces = byPiece(rows).map((g) => {
    const stock = g.sizes.reduce((n, s) => n + s.stock, 0);
    const sold = g.sizes.reduce((n, s) => n + (soldBy.get(s.variantId) ?? 0), 0);
    const revenueNgn = g.sizes.reduce((n, s) => n + (soldBy.get(s.variantId) ?? 0) * s.priceNgn, 0);
    return { productId: g.productId, name: g.name, image: g.image, stock, sold, sellThrough: sold + stock > 0 ? sold / (sold + stock) : 0, revenueNgn };
  });

  const tally = <K extends string>(key: (r: InventoryRow) => K) => {
    const m = new Map<K, { sold: number; stock: number }>();
    for (const r of rows) {
      const k = key(r);
      const t = m.get(k) ?? { sold: 0, stock: 0 };
      t.sold += soldBy.get(r.variantId) ?? 0;
      t.stock += r.stock;
      m.set(k, t);
    }
    return m;
  };

  return {
    days,
    units: rows.reduce((n, r) => n + r.stock, 0),
    costValueNgn: rows.reduce((n, r) => n + r.stock * (r.costNgn ?? 0), 0),
    unitsWithoutCost: rows.filter((r) => r.stock > 0 && r.costNgn == null).reduce((n, r) => n + r.stock, 0),
    retailValueNgn: rows.reduce((n, r) => n + r.stock * r.priceNgn, 0),
    soldUnits: [...soldBy.values()].reduce((a, b) => a + b, 0),
    pieces,
    bySize: [...tally((r) => r.size.toUpperCase())].map(([size, t]) => ({ size, ...t })).sort((a, b) => sizeRank(a.size) - sizeRank(b.size)),
    byColour: [...tally((r) => (r.colour ?? "No colour set").toUpperCase())].map(([colour, t]) => ({ colour, ...t })).sort((a, b) => b.sold - a.sold || b.stock - a.stock),
    needsAttention: attention ?? 0,
  };
}
