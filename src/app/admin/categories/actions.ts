"use server";

import { revalidatePath, updateTag } from "next/cache";
import { adminDb, isUuid, moveInList, text, uniqueSlug, type FormResult } from "@/lib/admin/server";

function refresh() {
  updateTag("menu"); // the header menu and Shop by category
  updateTag("products"); // product cards and category pages
  revalidatePath("/admin", "layout");
}

const department = (v: string) => (v === "women" || v === "men" || v === "unisex" ? v : null);

export async function createCategory(_prev: FormResult, form: FormData): Promise<FormResult> {
  const name = text(form, "name", 60);
  if (name.length < 2) return { error: "Give the category a name, e.g. Dresses." };
  const dept = department(text(form, "department"));
  const db = await adminDb();
  const slug = await uniqueSlug(db, "categories", dept && dept !== "unisex" ? `${dept} ${name}` : name);
  const { data: last } = await db.from("categories").select("sort_order").order("sort_order", { ascending: false }).limit(1).maybeSingle();
  const { error } = await db.from("categories").insert({ name, slug, department: dept, show_in_menu: true, sort_order: (last?.sort_order ?? -1) + 1 });
  if (error) return { error: "Could not add the category." };
  refresh();
  return { ok: true, message: `${name} added. Choose it on a product’s page to put pieces in it.` };
}

/** Name, department and menu visibility. The web address stays the same, so links keep working. */
export async function saveCategory(_prev: FormResult, form: FormData): Promise<FormResult> {
  const id = form.get("categoryId");
  if (!isUuid(id)) return { error: "Category not found." };
  const name = text(form, "name", 60);
  if (name.length < 2) return { error: "Give the category a name." };
  const db = await adminDb();
  const { error } = await db
    .from("categories")
    .update({ name, department: department(text(form, "department")), show_in_menu: text(form, "inMenu") === "yes" })
    .eq("id", id);
  if (error) return { error: "Could not save." };
  refresh();
  return { ok: true, message: "Saved." };
}

export async function moveCategory(id: string, dept: string | null, dir: -1 | 1): Promise<void> {
  if (!isUuid(id)) return;
  const db = await adminDb();
  await moveInList(db, "categories", id, dir, { column: "department", value: department(dept ?? "") });
  refresh();
}

/** Deletes a category. Its pieces stay in the shop without a category until you choose another. */
export async function deleteCategory(id: string): Promise<void> {
  if (!isUuid(id)) return;
  const db = await adminDb();
  await db.from("categories").delete().eq("id", id);
  refresh();
}
