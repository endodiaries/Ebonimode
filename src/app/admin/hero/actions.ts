"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { adminDb, isHex, isUuid, moveInList, text, type Db, type FormResult } from "@/lib/admin/server";
import { cloudinaryServerReady, uploadTicket, type UploadTicket } from "@/lib/cloudinary-server";

const FOLDER = "site/hero";

function refresh(id?: string) {
  updateTag("hero-slides");
  revalidatePath("/admin", "layout");
  if (id) revalidatePath(`/admin/hero/${id}`);
}

/** "Lore Pant Set in BLUE" → "Lore Pant Set": the slide's name for screen readers. */
const styleName = (name: string) => name.replace(/\s+in\s+[A-Z][A-Z\s-]*$/, "").trim();

async function piece(db: Db, productId: string) {
  const { data } = await db
    .from("products")
    .select("id,name,product_images(cloudinary_public_id,sort_order)")
    .eq("id", productId)
    .maybeSingle();
  if (!data) return null;
  const imgs = [...((data.product_images ?? []) as { cloudinary_public_id: string; sort_order: number }[])].sort((a, b) => a.sort_order - b.sort_order);
  return { id: data.id as string, name: data.name as string, photos: imgs.map((i) => i.cloudinary_public_id) };
}

/** Step 1: choose the piece. The slide starts switched off at the end of the list, then opens in the editor. */
export async function createSlide(_prev: FormResult, form: FormData): Promise<FormResult> {
  const productId = text(form, "productId");
  const db = await adminDb();
  if (productId === "photos") {
    // A photo slide for the full-screen hero: photos are added in the editor.
    const { data: lastRow } = await db.from("hero_slides").select("sort_order").order("sort_order", { ascending: false }).limit(1).maybeSingle();
    const { data, error } = await db
      .from("hero_slides")
      .insert({ model_public_id: "placeholder/photo-slide", model_alt: "", bg_hex: "#2B1F19", is_active: false, sort_order: (lastRow?.sort_order ?? -1) + 1 })
      .select("id")
      .single();
    if (error || !data) return { error: "Could not create the slide. Please try again." };
    refresh(data.id);
    redirect(`/admin/hero/${data.id}?new=1`);
  }
  if (!isUuid(productId)) return { error: "Choose the piece for this slide." };
  const p = await piece(db, productId);
  if (!p) return { error: "Piece not found." };
  if (p.photos.length === 0) return { error: "That piece has no photo yet. Add one on its product page first." };
  const { data: last } = await db.from("hero_slides").select("sort_order").order("sort_order", { ascending: false }).limit(1).maybeSingle();
  const { data, error } = await db
    .from("hero_slides")
    .insert({
      product_id: p.id,
      model_public_id: p.photos[0],
      model_alt: p.name,
      story_name: styleName(p.name),
      bg_hex: "#EFE6D8",
      is_active: false,
      sort_order: (last?.sort_order ?? -1) + 1,
    })
    .select("id")
    .single();
  if (error || !data) return { error: "Could not create the slide. Please try again." };
  refresh(data.id);
  redirect(`/admin/hero/${data.id}?new=1`);
}

/** Lagos is UTC+1 all year: a date picked in the form starts at midnight Lagos time. */
const lagosDate = (v: string, endOfDay: boolean) =>
  /^\d{4}-\d{2}-\d{2}$/.test(v) ? `${v}T${endOfDay ? "23:59:59" : "00:00:00"}+01:00` : null;

export async function saveSlide(_prev: FormResult, form: FormData): Promise<FormResult> {
  const id = form.get("slideId");
  if (!isUuid(id)) return { error: "Slide not found." };
  const productId = text(form, "productId");
  const collectionId = text(form, "collectionId");
  const hex = text(form, "bgHex", 7);
  const photo = text(form, "photo", 300);
  const on = text(form, "on") === "yes";
  const startsAt = lagosDate(text(form, "startsAt", 10), false);
  const endsAt = lagosDate(text(form, "endsAt", 10), true);
  const blurb = text(form, "blurb", 320);
  const department = text(form, "department");
  if (!isHex(hex)) return { error: "Choose a colour for the slide." };
  if (startsAt && endsAt && startsAt > endsAt) return { error: "The end date is before the start date." };

  const db = await adminDb();
  const { data: current } = await db.from("hero_slides").select("photos").eq("id", id).maybeSingle();
  const photos = (current?.photos ?? []) as string[];
  const shared = {
    collection_id: isUuid(collectionId) ? collectionId : null,
    tagline: text(form, "headline", 80) || null,
    blurb: blurb || null,
    department: department === "women" || department === "men" ? department : null,
    is_active: on,
    starts_at: startsAt,
    ends_at: endsAt,
  };
  if (photos.length > 0 && !isUuid(productId)) {
    // A photo slide needs no piece.
    const { error } = await db.from("hero_slides").update({ ...shared, product_id: null, bg_hex: hex.toUpperCase() }).eq("id", id);
    if (error) return { error: "Could not save. Please try again." };
    refresh(id);
    return { ok: true, message: on ? "Saved. The slide is on." : "Saved. The slide is off and not shown on the homepage." };
  }
  if (!isUuid(productId)) return { error: photos.length ? "Choose a piece, or leave it as no piece." : "Add a photo below, or choose the piece for this slide." };
  const p = await piece(db, productId);
  if (!p) return { error: "Piece not found." };
  if (p.photos.length === 0) return { error: "That piece has no photo yet. Add one on its product page first." };
  // The chosen photo must belong to the piece; if the piece changed, use its main photo.
  const image = p.photos.includes(photo) ? photo : p.photos[0];

  const { error } = await db
    .from("hero_slides")
    .update({
      product_id: p.id,
      model_public_id: image,
      model_alt: p.name,
      story_name: styleName(p.name),
      bg_hex: hex.toUpperCase(),
      ...shared,
    })
    .eq("id", id);
  if (error) return { error: "Could not save. Please try again." };
  refresh(id);
  return { ok: true, message: on ? "Saved. The slide is on." : "Saved. The slide is off and not shown on the homepage." };
}

export async function setSlideOn(id: string, on: boolean): Promise<void> {
  if (!isUuid(id)) return;
  const db = await adminDb();
  await db.from("hero_slides").update({ is_active: on }).eq("id", id);
  refresh();
}

export async function moveSlide(id: string, dir: -1 | 1): Promise<void> {
  if (!isUuid(id)) return;
  const db = await adminDb();
  await moveInList(db, "hero_slides", id, dir);
  refresh();
}

export async function deleteSlide(id: string): Promise<void> {
  if (!isUuid(id)) return;
  const db = await adminDb();
  await db.from("hero_slides").delete().eq("id", id);
  refresh();
  redirect("/admin/hero?deleted=1");
}

/* ─────────── Photos for the full-screen hero ─────────── */

/** `key` is "<slide id>:<slot>", slot 0 to 2 for the portrait photos or "wide". */
function parseKey(key: string): { id: string; slot: number | "wide" } | null {
  const [id, raw] = key.split(":");
  if (!isUuid(id)) return null;
  if (raw === "wide") return { id, slot: "wide" };
  const n = Number(raw);
  return Number.isInteger(n) && n >= 0 && n <= 2 ? { id, slot: n } : null;
}

export async function getSlideUploadTicket(key: string): Promise<UploadTicket | { error: string }> {
  if (!parseKey(key)) return { error: "Slide not found." };
  if (!cloudinaryServerReady) return { error: "Uploads are not set up (Cloudinary keys missing)." };
  await adminDb();
  return uploadTicket(FOLDER, `slide-${randomUUID().slice(0, 12)}`);
}

/** Saves an uploaded photo into its place. Portrait places fill from the first, without gaps. */
export async function setSlidePhoto(key: string, publicId: string): Promise<FormResult> {
  const k = parseKey(key);
  if (!k || !new RegExp(`^${FOLDER}/[\\w-]+$`).test(publicId)) return { error: "Upload not recognised." };
  const db = await adminDb();
  const { data } = await db.from("hero_slides").select("photos").eq("id", k.id).maybeSingle();
  if (!data) return { error: "Slide not found." };
  let update: Record<string, unknown>;
  if (k.slot === "wide") update = { wide_photo: publicId };
  else {
    const photos = [...((data.photos ?? []) as string[])];
    if (k.slot < photos.length) photos[k.slot] = publicId;
    else photos.push(publicId);
    update = { photos: photos.slice(0, 3), model_public_id: photos[0] };
  }
  const { error } = await db.from("hero_slides").update(update).eq("id", k.id);
  if (error) return { error: "The photo uploaded but could not be saved." };
  refresh(k.id);
  return { ok: true, message: "Photo saved." };
}

export async function removeSlidePhoto(key: string): Promise<FormResult> {
  const k = parseKey(key);
  if (!k) return { error: "Slide not found." };
  const db = await adminDb();
  const { data } = await db.from("hero_slides").select("photos").eq("id", k.id).maybeSingle();
  if (!data) return { error: "Slide not found." };
  const update =
    k.slot === "wide" ? { wide_photo: null } : { photos: ((data.photos ?? []) as string[]).filter((_, i) => i !== k.slot) };
  const { error } = await db.from("hero_slides").update(update).eq("id", k.id);
  if (error) return { error: "Could not remove the photo." };
  refresh(k.id);
  return { ok: true, message: "Photo removed." };
}
