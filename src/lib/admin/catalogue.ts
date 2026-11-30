import "server-only";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/** Admin reads for size guides, categories and Shop the Look. Each checks for an admin; never cached. */

/* ─────────────────────────── Size guides ─────────────────────────── */

export type GuideTable = { columns: string[]; rows: string[][] };
export type AdminGuide = { id: string; department: "women" | "men"; name: string; unit: string; table: GuideTable; notes: string; sortOrder: number };

export async function getAdminGuides(): Promise<AdminGuide[]> {
  await requireAdmin();
  const db = await createClient();
  const { data } = await db.from("size_guides").select("id,department,name,unit,table_data,notes,sort_order").order("department").order("sort_order");
  return (data ?? []).map((g) => {
    const t = (g.table_data ?? {}) as { columns?: unknown[]; rows?: unknown[][] };
    return {
      id: g.id as string,
      department: g.department as AdminGuide["department"],
      name: g.name as string,
      unit: g.unit as string,
      table: { columns: (t.columns ?? []).map((c) => String(c ?? "")), rows: (t.rows ?? []).map((r) => r.map((c) => (c == null ? "" : String(c)))) },
      notes: (g.notes as string | null) ?? "",
      sortOrder: g.sort_order as number,
    };
  });
}

/* ─────────────────────────── Categories ─────────────────────────── */

export type AdminCategory = { id: string; name: string; slug: string; department: "women" | "men" | "unisex" | null; inMenu: boolean; pieces: number; shownPieces: number };

export async function getAdminCategories(): Promise<AdminCategory[]> {
  await requireAdmin();
  const db = await createClient();
  const [{ data: cats }, { data: prods }] = await Promise.all([
    db.from("categories").select("id,name,slug,department,show_in_menu,sort_order").order("sort_order").order("name"),
    db.from("products").select("category_id,status").neq("status", "archived").not("category_id", "is", null),
  ]);
  const list = (prods ?? []) as { category_id: string; status: string }[];
  return (cats ?? []).map((c) => ({
    id: c.id as string,
    name: c.name as string,
    slug: c.slug as string,
    department: c.department as AdminCategory["department"],
    inMenu: c.show_in_menu as boolean,
    pieces: list.filter((p) => p.category_id === c.id).length,
    shownPieces: list.filter((p) => p.category_id === c.id && p.status === "published").length,
  }));
}

/* ─────────────────────────── Shop the Look ─────────────────────────── */

export type AdminLookRow = { id: string; title: string; image: string; shown: boolean; hotspots: number };

export async function getAdminLooks(): Promise<AdminLookRow[]> {
  await requireAdmin();
  const db = await createClient();
  const { data } = await db.from("looks").select("id,title,image_public_id,is_published,look_hotspots(id)").order("sort_order").order("created_at");
  type Row = { id: string; title: string; image_public_id: string; is_published: boolean; look_hotspots: { id: string }[] };
  return ((data ?? []) as unknown as Row[]).map((l) => ({ id: l.id, title: l.title, image: l.image_public_id, shown: l.is_published, hotspots: l.look_hotspots.length }));
}

export type LookHotspot = { id: string; productId: string; x: number; y: number };
export type EditableLook = {
  id: string;
  title: string;
  slug: string;
  description: string;
  image: string;
  collectionId: string | null;
  department: "women" | "men" | "unisex" | null;
  shown: boolean;
  hotspots: LookHotspot[];
};
export type LookPiece = { id: string; name: string; shown: boolean; image: string | null };

export async function getLookForEdit(id: string): Promise<{ look: EditableLook; pieces: LookPiece[]; collections: { id: string; name: string }[]; first: boolean } | null> {
  await requireAdmin();
  const db = await createClient();
  const [{ data: l }, { data: prods }, { data: cols }, { data: firstShown }] = await Promise.all([
    db.from("looks").select("id,title,slug,description,image_public_id,collection_id,department,is_published,look_hotspots(id,product_id,x_pct,y_pct,sort_order)").eq("id", id).maybeSingle(),
    db.from("products").select("id,name,status,product_images(cloudinary_public_id,sort_order)").neq("status", "archived").order("name"),
    db.from("collections").select("id,name").order("sort_order"),
    db.from("looks").select("id").eq("is_published", true).order("sort_order").order("created_at").limit(1).maybeSingle(),
  ]);
  if (!l) return null;
  type Row = {
    id: string; title: string; slug: string; description: string | null; image_public_id: string; collection_id: string | null;
    department: EditableLook["department"]; is_published: boolean;
    look_hotspots: { id: string; product_id: string; x_pct: number; y_pct: number; sort_order: number }[];
  };
  const r = l as unknown as Row;
  type P = { id: string; name: string; status: string; product_images: { cloudinary_public_id: string; sort_order: number }[] };
  return {
    look: {
      id: r.id,
      title: r.title,
      slug: r.slug,
      description: r.description ?? "",
      image: r.image_public_id,
      collectionId: r.collection_id,
      department: r.department,
      shown: r.is_published,
      hotspots: [...r.look_hotspots].sort((a, b) => a.sort_order - b.sort_order).map((h) => ({ id: h.id, productId: h.product_id, x: Number(h.x_pct), y: Number(h.y_pct) })),
    },
    pieces: ((prods ?? []) as unknown as P[]).map((p) => ({
      id: p.id,
      name: p.name,
      shown: p.status === "published",
      image: [...p.product_images].sort((a, b) => a.sort_order - b.sort_order)[0]?.cloudinary_public_id ?? null,
    })),
    collections: (cols ?? []).map((c) => ({ id: c.id as string, name: c.name as string })),
    first: firstShown?.id === r.id,
  };
}
