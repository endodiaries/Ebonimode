"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { adminDb, isHex, isUuid, moveInList, text, uniqueSlug, type FormResult } from "@/lib/admin/server";
import { cloudinaryServerReady, makeCutout, uploadTicket, type UploadTicket } from "@/lib/cloudinary-server";

function refresh(id?: string) {
  updateTag("collections"); // homepage, collection pages, menu, Journal
  updateTag("hero-slides"); // slides show their collection's name
  revalidatePath("/admin", "layout");
  if (id) revalidatePath(`/admin/collections/${id}`);
}

/** Step 1: a name. The collection starts hidden, then opens in the editor. */
export async function createCollection(_prev: FormResult, form: FormData): Promise<FormResult> {
  const name = text(form, "name", 80);
  if (name.length < 2) return { error: "Give the collection a name." };
  const db = await adminDb();
  const slug = await uniqueSlug(db, "collections", name);
  const { data: last } = await db.from("collections").select("sort_order").order("sort_order", { ascending: false }).limit(1).maybeSingle();
  const { data, error } = await db
    .from("collections")
    .insert({ name, slug, is_published: false, sort_order: (last?.sort_order ?? -1) + 1 })
    .select("id")
    .single();
  if (error || !data) return { error: "Could not create the collection. Please try again." };
  refresh(data.id);
  redirect(`/admin/collections/${data.id}?new=1`);
}

/** Name, words, colour and shown/hidden, saved together. The web address never changes, so links keep working. */
export async function saveCollection(_prev: FormResult, form: FormData): Promise<FormResult> {
  const id = form.get("collectionId");
  if (!isUuid(id)) return { error: "Collection not found." };
  const name = text(form, "name", 80);
  const hex = text(form, "themeHex", 7);
  const shown = text(form, "shown") === "yes";
  if (name.length < 2) return { error: "Give the collection a name." };
  if (!isHex(hex)) return { error: "Choose a colour for the collection." };
  const db = await adminDb();
  if (shown) {
    const { data: links } = await db.from("product_collections").select("products(status)").eq("collection_id", id);
    const live = ((links ?? []) as unknown as { products: { status: string } | null }[]).filter((l) => l.products?.status === "published");
    if (live.length === 0) return { error: "Add at least one piece that is shown in the shop before showing the collection." };
  }
  const { error } = await db
    .from("collections")
    .update({
      name,
      theme_hex: hex.toUpperCase(),
      is_published: shown,
      description: text(form, "description", 400) || null,
      film_note: text(form, "filmNote", 300) || null,
      story: text(form, "story", 8000) || null,
    })
    .eq("id", id);
  if (error) return { error: "Could not save. Please try again." };
  refresh(id);
  return { ok: true, message: shown ? "Saved. The collection is on the site." : "Saved. The collection is hidden until you choose Shown." };
}

/** Moves a collection one place earlier or later (this is the order on the homepage and in the menu). */
export async function moveCollection(id: string, dir: -1 | 1): Promise<void> {
  if (!isUuid(id)) return;
  const db = await adminDb();
  await moveInList(db, "collections", id, dir);
  refresh();
}

/** Deletes a collection. Its pieces stay in the shop; only the grouping goes. */
export async function deleteCollection(id: string): Promise<FormResult> {
  if (!isUuid(id)) return { error: "Collection not found." };
  const db = await adminDb();
  const { error } = await db.from("collections").delete().eq("id", id);
  if (error) return { error: "Could not delete the collection." };
  refresh();
  redirect("/admin/collections?deleted=1");
}

/* ─────────────────────────── Pieces ─────────────────────────── */

export async function addPieces(collectionId: string, productIds: string[]): Promise<FormResult> {
  if (!isUuid(collectionId)) return { error: "Collection not found." };
  const ids = [...new Set(productIds.filter(isUuid))].slice(0, 100);
  if (ids.length === 0) return { error: "Tick the pieces to add." };
  const db = await adminDb();
  const { data: last } = await db.from("product_collections").select("sort_order").eq("collection_id", collectionId).order("sort_order", { ascending: false }).limit(1).maybeSingle();
  const start = (last?.sort_order ?? -1) + 1;
  const { error } = await db
    .from("product_collections")
    .upsert(ids.map((product_id, n) => ({ collection_id: collectionId, product_id, sort_order: start + n })), { onConflict: "product_id,collection_id", ignoreDuplicates: true });
  if (error) return { error: "Could not add the pieces." };
  updateTag("products"); // product cards list their collections
  refresh(collectionId);
  return { ok: true, message: ids.length === 1 ? "1 piece added." : `${ids.length} pieces added.` };
}

export async function removePiece(collectionId: string, productId: string): Promise<void> {
  if (!isUuid(collectionId) || !isUuid(productId)) return;
  const db = await adminDb();
  await db.from("product_collections").delete().eq("collection_id", collectionId).eq("product_id", productId);
  updateTag("products");
  refresh(collectionId);
}

/* ─────────────────────────── Banner photo and film ─────────────────────────── */

const ORIGINALS = "site/collections/originals";
const BANNERS = "site/collections/banners";
const FILMS = "site/collections/films";

/** A one-off signed permission for the browser to upload a banner photo or a film. */
export async function getCollectionUploadTicket(collectionId: string, kind: "photo" | "film"): Promise<UploadTicket | { error: string }> {
  if (!isUuid(collectionId)) return { error: "Collection not found." };
  if (!cloudinaryServerReady) return { error: "Uploads are not set up (Cloudinary keys missing)." };
  const db = await adminDb();
  const { data: c } = await db.from("collections").select("slug").eq("id", collectionId).maybeSingle();
  if (!c) return { error: "Collection not found." };
  const name = `${c.slug}-${randomUUID().slice(0, 8)}`;
  return kind === "film" ? uploadTicket(FILMS, name, "video") : uploadTicket(ORIGINALS, name);
}

/** After a photo upload: removes the background (optional) and makes it the banner. */
export async function setBannerFromUpload(collectionId: string, uploadedPublicId: string, removeBackground: boolean): Promise<FormResult> {
  if (!isUuid(collectionId) || !new RegExp(`^${ORIGINALS}/[\\w-]+$`).test(uploadedPublicId)) return { error: "Upload not recognised." };
  const db = await adminDb();
  const cutout = removeBackground ? await makeCutout(uploadedPublicId, uploadedPublicId.split("/").pop() as string, BANNERS) : null;
  const { error } = await db.from("collections").update({ banner_public_id: cutout ?? uploadedPublicId }).eq("id", collectionId);
  if (error) return { error: "The photo uploaded but could not be saved. Please try again." };
  refresh(collectionId);
  if (removeBackground && !cutout) return { ok: true, message: "Banner saved. The background could not be removed this time; it is shown as it is." };
  return { ok: true, message: "Banner photo saved." };
}

/** Uses one of the collection's own piece photos as the banner. */
export async function setBannerFromPiece(collectionId: string, publicId: string): Promise<FormResult> {
  if (!isUuid(collectionId) || !/^[\w/-]+$/.test(publicId)) return { error: "Photo not recognised." };
  const db = await adminDb();
  // Only photos that belong to a piece in this collection.
  const { data: links } = await db.from("product_collections").select("product_id").eq("collection_id", collectionId);
  const ids = (links ?? []).map((l) => l.product_id as string);
  const { count } = ids.length
    ? await db.from("product_images").select("id", { count: "exact", head: true }).eq("cloudinary_public_id", publicId).in("product_id", ids)
    : { count: 0 };
  if (!count) return { error: "That photo is not from a piece in this collection." };
  const { error } = await db.from("collections").update({ banner_public_id: publicId }).eq("id", collectionId);
  if (error) return { error: "Could not save the banner." };
  refresh(collectionId);
  return { ok: true, message: "Banner photo saved." };
}

/** After a film upload: the film replaces the banner photo on the homepage. */
export async function setFilm(collectionId: string, uploadedPublicId: string): Promise<FormResult> {
  if (!isUuid(collectionId) || !new RegExp(`^${FILMS}/[\\w-]+$`).test(uploadedPublicId)) return { error: "Upload not recognised." };
  const db = await adminDb();
  const { error } = await db.from("collections").update({ banner_video_public_id: uploadedPublicId }).eq("id", collectionId);
  if (error) return { error: "The film uploaded but could not be saved. Please try again." };
  refresh(collectionId);
  return { ok: true, message: "Film saved. It now plays on the homepage in place of the banner photo." };
}

/** Removes the banner photo or the film from the collection (the file stays in Cloudinary). */
export async function clearCollectionMedia(collectionId: string, kind: "photo" | "film"): Promise<void> {
  if (!isUuid(collectionId)) return;
  const db = await adminDb();
  await db.from("collections").update(kind === "film" ? { banner_video_public_id: null } : { banner_public_id: null }).eq("id", collectionId);
  refresh(collectionId);
}
