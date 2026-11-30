import "server-only";
import { randomUUID } from "node:crypto";
import { isAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/** Shared helpers for admin server actions. Every action calls `adminDb()` first. */

export type FormResult = { ok?: boolean; error?: string; message?: string };
export type Db = Awaited<ReturnType<typeof createClient>>;

export const isUuid = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v);
export const isHex = (v: string) => /^#[0-9a-f]{6}$/i.test(v);

export const text = (form: FormData, key: string, max = 4000) => String(form.get(key) ?? "").trim().slice(0, max);

/** The signed-in admin's database client (row-level security still applies). Throws for anyone else. */
export async function adminDb(): Promise<Db> {
  if (!(await isAdmin())) throw new Error("admin only");
  return createClient();
}

/** "Eid Luxe" → "eid-luxe". */
export function slugify(name: string, fallback = "item"): string {
  return (
    name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/&/g, " and ")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 70) || fallback
  );
}

/** A slug that no other row in `table` uses yet. */
export async function uniqueSlug(db: Db, table: "collections" | "products" | "categories" | "looks" | "blog_posts" | "artisans", name: string, ignoreId?: string): Promise<string> {
  const base = slugify(name);
  for (let n = 1; n < 50; n++) {
    const slug = n === 1 ? base : `${base}-${n}`;
    const { data } = await db.from(table).select("id").eq("slug", slug).maybeSingle();
    if (!data || data.id === ignoreId) return slug;
  }
  return `${base}-${randomUUID().slice(0, 6)}`;
}

/**
 * Moves one row a place earlier or later in a sort_order list and renumbers the whole list
 * 0, 1, 2… so duplicate numbers from older data stop causing jumps.
 */
export async function moveInList(
  db: Db,
  table: "collections" | "hero_slides" | "categories" | "looks" | "size_guides" | "artisans",
  id: string,
  dir: -1 | 1,
  scope?: { column: "department"; value: string | null },
): Promise<void> {
  let query = db.from(table).select("id").order("sort_order");
  // size_guides and artisans have no created_at column; the others break ties by age.
  if (table !== "size_guides" && table !== "artisans") query = query.order("created_at");
  if (scope) query = scope.value === null ? query.is(scope.column, null) : query.eq(scope.column, scope.value);
  const { data } = await query;
  const list = (data ?? []).map((r) => r.id as string);
  const i = list.indexOf(id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j], list[i]];
  await Promise.all(list.map((rowId, n) => db.from(table).update({ sort_order: n }).eq("id", rowId)));
}
