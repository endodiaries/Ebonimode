"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { adminDb, isUuid, moveInList, text, type FormResult } from "@/lib/admin/server";

function refresh() {
  updateTag("size-guides"); // the Size guide page
  updateTag("products"); // product pages show their department's guide and the size finder
  revalidatePath("/admin", "layout");
}

/** Starting tables, in the same shape as the owner's charts: measurements down the side for women, sizes down the side for men. */
const STARTERS = {
  women: { columns: ["Measurement", "8", "10", "12", "14", "16", "18"], rows: [["Bust", "", "", "", "", "", ""], ["Waist", "", "", "", "", "", ""], ["Hip", "", "", "", "", "", ""]] },
  men: { columns: ["Size", "Chest", "Waist", "Length", "Sleeve"], rows: ["S", "M", "L", "XL", "XXL"].map((s) => [s, "", "", "", ""]) },
};

export async function createGuide(department: "women" | "men"): Promise<void> {
  if (department !== "women" && department !== "men") return;
  const db = await adminDb();
  const { data: last } = await db.from("size_guides").select("sort_order").eq("department", department).order("sort_order", { ascending: false }).limit(1).maybeSingle();
  const { data } = await db
    .from("size_guides")
    .insert({ department, name: department === "women" ? "Women’s clothing" : "Men’s clothing", unit: "in", table_data: STARTERS[department], sort_order: (last?.sort_order ?? -1) + 1 })
    .select("id")
    .single();
  refresh();
  redirect(`/admin/size-guides?edit=${data?.id ?? ""}`);
}

/** Saves a whole guide. The table arrives as JSON and is checked cell by cell. */
export async function saveGuide(_prev: FormResult, form: FormData): Promise<FormResult> {
  const id = form.get("guideId");
  if (!isUuid(id)) return { error: "Size guide not found." };
  const name = text(form, "name", 80);
  const unit = text(form, "unit", 10);
  if (name.length < 2) return { error: "Give the guide a name, e.g. Women’s clothing." };
  if (unit !== "in" && unit !== "cm") return { error: "Choose inches or centimetres." };
  let table: { columns: string[]; rows: string[][] };
  try {
    const raw = JSON.parse(String(form.get("table") ?? "{}")) as { columns?: unknown; rows?: unknown };
    if (!Array.isArray(raw.columns) || !Array.isArray(raw.rows)) throw new Error();
    const columns = raw.columns.map((c) => String(c ?? "").trim().slice(0, 40));
    const rows = raw.rows.map((r) => (Array.isArray(r) ? r : []).map((c) => String(c ?? "").trim().slice(0, 40)));
    if (columns.length < 2 || columns.length > 20) return { error: "A guide needs between 2 and 20 columns." };
    if (rows.length < 1 || rows.length > 60) return { error: "A guide needs between 1 and 60 rows." };
    if (rows.some((r) => r.length !== columns.length)) return { error: "Every row must have a cell for each column." };
    // Drop rows left completely empty.
    table = { columns, rows: rows.filter((r) => r.some((c) => c !== "")) };
    if (table.rows.length === 0) return { error: "The table is empty." };
  } catch {
    return { error: "The table could not be read. Please try again." };
  }
  const db = await adminDb();
  const { error } = await db.from("size_guides").update({ name, unit, table_data: table, notes: text(form, "notes", 1000) || null }).eq("id", id);
  if (error) return { error: "Could not save. Please try again." };
  refresh();
  return { ok: true, message: "Saved. The Size guide page and product pages now show this table." };
}

export async function moveGuide(id: string, department: "women" | "men", dir: -1 | 1): Promise<void> {
  if (!isUuid(id)) return;
  const db = await adminDb();
  await moveInList(db, "size_guides", id, dir, { column: "department", value: department });
  refresh();
}

export async function deleteGuide(id: string): Promise<void> {
  if (!isUuid(id)) return;
  const db = await adminDb();
  await db.from("size_guides").delete().eq("id", id);
  refresh();
  redirect("/admin/size-guides?deleted=1");
}
