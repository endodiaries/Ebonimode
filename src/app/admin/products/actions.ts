"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import { cloudinaryServerReady, makeCutout, uploadTicket, type UploadTicket } from "@/lib/cloudinary-server";
import { createClient } from "@/lib/supabase/server";

export type FormResult = { ok?: boolean; error?: string; message?: string };

const isUuid = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v);
const text = (form: FormData, key: string, max = 4000) => String(form.get(key) ?? "").trim().slice(0, max);
const lines = (form: FormData, key: string) =>
  text(form, key)
    .split("\n")
    .map((l) => l.replace(/^[-•*]\s*/, "").trim())
    .filter(Boolean)
    .slice(0, 30);

const WOMEN_SIZES = ["8", "10", "12", "14", "16", "18"];
const MEN_SIZES = ["S", "M", "L", "XL", "XXL"];

async function adminDb() {
  if (!(await isAdmin())) throw new Error("admin only");
  return createClient();
}

function refresh(productId?: string) {
  updateTag("products");
  updateTag("collections");
  updateTag("hero-slides");
  revalidatePath("/admin", "layout");
  if (productId) revalidatePath(`/admin/products/${productId}`);
}

/** "Lore Pant Set in BLUE" → "lore-pant-set-in-blue", made unique if needed. */
async function uniqueSlug(db: Awaited<ReturnType<typeof createClient>>, name: string, ignoreId?: string): Promise<string> {
  const base =
    name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/&/g, " and ")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 70) || "piece";
  for (let n = 1; n < 50; n++) {
    const slug = n === 1 ? base : `${base}-${n}`;
    const { data } = await db.from("products").select("id").eq("slug", slug).maybeSingle();
    if (!data || data.id === ignoreId) return slug;
  }
  return `${base}-${randomUUID().slice(0, 6)}`;
}

/** Step 1: a name, a department and a price. The piece starts hidden, with the usual sizes at 0. */
export async function createProduct(_prev: FormResult, form: FormData): Promise<FormResult> {
  const name = text(form, "name", 120);
  const department = text(form, "department");
  const price = Number(text(form, "price").replace(/[^\d.]/g, ""));
  if (name.length < 2) return { error: "Give the piece a name." };
  if (!["women", "men", "unisex"].includes(department)) return { error: "Choose women, men or unisex." };
  if (!(price > 0)) return { error: "Enter the price in naira." };
  const db = await adminDb();
  const slug = await uniqueSlug(db, name);
  const { data: product, error } = await db
    .from("products")
    .insert({ name, slug, department, price_ngn: Math.round(price), status: "draft", tags: [] })
    .select("id")
    .single();
  if (error || !product) return { error: "Could not create the piece. Please try again." };
  const sizes = department === "men" ? MEN_SIZES : WOMEN_SIZES;
  await db.from("product_variants").insert(sizes.map((size) => ({ product_id: product.id, size, stock: 0 })));
  refresh(product.id);
  redirect(`/admin/products/${product.id}?new=1`);
}

/** The piece's details, collections, colour and colourway link, saved together. */
export async function saveProductDetails(_prev: FormResult, form: FormData): Promise<FormResult> {
  const id = form.get("productId");
  if (!isUuid(id)) return { error: "Piece not found." };
  const name = text(form, "name", 120);
  const price = Number(text(form, "price").replace(/[^\d.]/g, ""));
  const status = text(form, "status");
  const categoryId = text(form, "categoryId");
  const family = text(form, "colourFamily", 20);
  const sleeve = text(form, "sleeve", 20);
  const colour = text(form, "colour", 40).toUpperCase();
  const hex = text(form, "colourHex", 7);
  const sameStyleAs = text(form, "sameStyleAs");
  const collections = form.getAll("collections").map(String).filter(isUuid);
  if (name.length < 2) return { error: "Give the piece a name." };
  if (!(price > 0)) return { error: "Enter the price in naira." };
  if (!["draft", "published"].includes(status)) return { error: "Choose shown or hidden." };
  if (hex && !/^#[0-9a-f]{6}$/i.test(hex)) return { error: "The colour swatch is not valid." };

  const db = await adminDb();
  const { data: current } = await db.from("products").select("slug,name,colourway_group_id,tags").eq("id", id).maybeSingle();
  if (!current) return { error: "Piece not found." };

  // Showing a piece needs at least one photo, so nothing appears in the shop as a blank card.
  if (status === "published") {
    const { count } = await db.from("product_images").select("id", { count: "exact", head: true }).eq("product_id", id);
    if (!count) return { error: "Add at least one photo before showing the piece in the shop." };
  }

  // Colourways: join the chosen piece's group, or start a new group with it.
  let groupId: string | null = current.colourway_group_id;
  if (sameStyleAs === "none") groupId = null;
  else if (isUuid(sameStyleAs) && sameStyleAs !== id) {
    const { data: other } = await db.from("products").select("id,colourway_group_id").eq("id", sameStyleAs).maybeSingle();
    if (other) {
      groupId = other.colourway_group_id ?? randomUUID();
      if (!other.colourway_group_id) await db.from("products").update({ colourway_group_id: groupId }).eq("id", other.id);
    }
  }

  const slug = name === current.name ? current.slug : await uniqueSlug(db, name, id);
  const { error } = await db
    .from("products")
    .update({
      name,
      slug,
      price_ngn: Math.round(price),
      status,
      is_featured: form.get("featured") === "on",
      category_id: isUuid(categoryId) ? categoryId : null,
      colour_family: family || null,
      sleeve_length: sleeve || null,
      colourway_group_id: groupId,
      description: text(form, "description", 4000) || null,
      details: lines(form, "details"),
      occasions: lines(form, "occasions"),
      care: lines(form, "care"),
      fabric: text(form, "fabric", 200) || null,
      tags: ((current.tags ?? []) as string[]).filter((t) => t !== "price-pending"),
    })
    .eq("id", id);
  if (error) return { error: "Could not save. Please try again." };

  // The colour lives on every size of the piece (it drives the swatches).
  if (colour || hex) await db.from("product_variants").update({ colour: colour || null, colour_hex: hex || null }).eq("product_id", id);

  // Collections: replace the links with the ticked ones.
  const { data: links } = await db.from("product_collections").select("collection_id").eq("product_id", id);
  const had = new Set((links ?? []).map((l) => l.collection_id as string));
  const want = new Set(collections);
  const toAdd = [...want].filter((c) => !had.has(c));
  const toRemove = [...had].filter((c) => !want.has(c));
  if (toAdd.length) await db.from("product_collections").insert(toAdd.map((collection_id) => ({ product_id: id, collection_id })));
  for (const c of toRemove) await db.from("product_collections").delete().eq("product_id", id).eq("collection_id", c);

  refresh(id);
  return { ok: true, message: status === "published" ? "Saved. The piece is in the shop." : "Saved. The piece is hidden until you choose Shown." };
}

/** Adds sizes the piece does not have yet, with their starting stock. */
export async function addSizes(_prev: FormResult, form: FormData): Promise<FormResult> {
  const id = form.get("productId");
  if (!isUuid(id)) return { error: "Piece not found." };
  const size = text(form, "size", 12).toUpperCase().replace(/\s+/g, "");
  const stock = Number(text(form, "stock") || "0");
  if (!size) return { error: "Type the size, for example 20 or XXXL." };
  if (!Number.isInteger(stock) || stock < 0) return { error: "Stock must be a whole number." };
  const db = await adminDb();
  const { data: existing } = await db.from("product_variants").select("size,colour,colour_hex").eq("product_id", id);
  if ((existing ?? []).some((v) => (v.size ?? "").toUpperCase() === size)) return { error: `Size ${size} is already there.` };
  const first = existing?.[0];
  const { error } = await db.from("product_variants").insert({ product_id: id, size, stock, colour: first?.colour ?? null, colour_hex: first?.colour_hex ?? null });
  if (error) return { error: "Could not add the size." };
  refresh(id);
  return { ok: true, message: `Size ${size} added.` };
}

/** A signed, one-off permission for the browser to upload one photo for this piece. */
export async function getUploadTicket(productId: string): Promise<UploadTicket | { error: string }> {
  if (!isUuid(productId)) return { error: "Piece not found." };
  if (!cloudinaryServerReady) return { error: "Photo uploads are not set up (Cloudinary keys missing)." };
  const db = await adminDb();
  const { data: p } = await db.from("products").select("slug").eq("id", productId).maybeSingle();
  if (!p) return { error: "Piece not found." };
  return uploadTicket("site/products/originals", `${p.slug}-${randomUUID().slice(0, 8)}`);
}

/** After an upload: makes the background-free copy and adds it to the piece's photos. */
export async function attachImage(productId: string, uploadedPublicId: string): Promise<FormResult> {
  if (!isUuid(productId) || !/^site\/products\/originals\/[\w-]+$/.test(uploadedPublicId)) return { error: "Upload not recognised." };
  const db = await adminDb();
  const { data: p } = await db.from("products").select("slug,name").eq("id", productId).maybeSingle();
  if (!p) return { error: "Piece not found." };
  const cutout = await makeCutout(uploadedPublicId, uploadedPublicId.split("/").pop() as string);
  const { data: last } = await db.from("product_images").select("sort_order").eq("product_id", productId).order("sort_order", { ascending: false }).limit(1).maybeSingle();
  const { error } = await db.from("product_images").insert({
    product_id: productId,
    cloudinary_public_id: cutout ?? uploadedPublicId,
    alt: p.name,
    sort_order: (last?.sort_order ?? -1) + 1,
  });
  if (error) return { error: "The photo uploaded but could not be saved. Please try again." };
  refresh(productId);
  return cutout ? { ok: true, message: "Photo added, background removed." } : { ok: true, message: "Photo added. The background could not be removed this time; it is shown as it is." };
}

/** Moves a photo one place earlier or later (the first photo is the main one). */
export async function moveImage(productId: string, imageId: string, dir: -1 | 1): Promise<void> {
  if (!isUuid(productId) || !isUuid(imageId)) return;
  const db = await adminDb();
  const { data: imgs } = await db.from("product_images").select("id,sort_order").eq("product_id", productId).order("sort_order");
  const list = imgs ?? [];
  const i = list.findIndex((x) => x.id === imageId);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j], list[i]];
  await Promise.all(list.map((img, n) => db.from("product_images").update({ sort_order: n }).eq("id", img.id)));
  refresh(productId);
}

/** Removes a photo from the piece (the file stays safely in Cloudinary). */
export async function removeImage(productId: string, imageId: string): Promise<void> {
  if (!isUuid(productId) || !isUuid(imageId)) return;
  const db = await adminDb();
  await db.from("product_images").delete().eq("id", imageId).eq("product_id", productId);
  refresh(productId);
}
