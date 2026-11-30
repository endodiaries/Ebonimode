"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { adminDb, isUuid, moveInList, text, uniqueSlug, type FormResult } from "@/lib/admin/server";
import { cloudinaryServerReady, uploadTicket, type UploadTicket } from "@/lib/cloudinary-server";

const PLACEHOLDER = "placeholder/look";
const FOLDER = "site/looks";

function refresh(id?: string) {
  updateTag("looks"); // homepage Shop the Look and "complete the look" on product pages
  revalidatePath("/admin", "layout");
  if (id) revalidatePath(`/admin/looks/${id}`);
}

const pct = (n: number) => Math.min(100, Math.max(0, Math.round(n * 100) / 100));

/** Step 1: a title. The look starts hidden, waiting for its photo. */
export async function createLook(_prev: FormResult, form: FormData): Promise<FormResult> {
  const title = text(form, "title", 120);
  if (title.length < 2) return { error: "Give the look a title, e.g. Eko III Mesh Dress in blue and green." };
  const db = await adminDb();
  const slug = await uniqueSlug(db, "looks", title);
  const { data: last } = await db.from("looks").select("sort_order").order("sort_order", { ascending: false }).limit(1).maybeSingle();
  const { data, error } = await db.from("looks").insert({ title, slug, image_public_id: PLACEHOLDER, is_published: false, sort_order: (last?.sort_order ?? -1) + 1 }).select("id").single();
  if (error || !data) return { error: "Could not create the look." };
  refresh();
  redirect(`/admin/looks/${data.id}?new=1`);
}

export async function saveLookDetails(_prev: FormResult, form: FormData): Promise<FormResult> {
  const id = form.get("lookId");
  if (!isUuid(id)) return { error: "Look not found." };
  const title = text(form, "title", 120);
  const shown = text(form, "shown") === "yes";
  const collection = text(form, "collectionId");
  const dept = text(form, "department");
  if (title.length < 2) return { error: "Give the look a title." };
  const db = await adminDb();
  if (shown) {
    const { data: look } = await db.from("looks").select("image_public_id,look_hotspots(id)").eq("id", id).maybeSingle();
    if (!look || look.image_public_id === PLACEHOLDER) return { error: "Upload the photo before showing the look." };
    if (!(look.look_hotspots as unknown[]).length) return { error: "Tap the photo to tag at least one piece before showing the look." };
  }
  const { error } = await db
    .from("looks")
    .update({
      title,
      description: text(form, "description", 500) || null,
      collection_id: isUuid(collection) ? collection : null,
      department: dept === "women" || dept === "men" || dept === "unisex" ? dept : null,
      is_published: shown,
    })
    .eq("id", id);
  if (error) return { error: "Could not save." };
  refresh(id);
  return { ok: true, message: shown ? "Saved. The look is on the site." : "Saved. The look is hidden." };
}

export async function getLookUploadTicket(lookId: string): Promise<UploadTicket | { error: string }> {
  if (!isUuid(lookId)) return { error: "Look not found." };
  if (!cloudinaryServerReady) return { error: "Uploads are not set up (Cloudinary keys missing)." };
  const db = await adminDb();
  const { data } = await db.from("looks").select("slug").eq("id", lookId).maybeSingle();
  if (!data) return { error: "Look not found." };
  return uploadTicket(FOLDER, `${data.slug}-${randomUUID().slice(0, 8)}`);
}

export async function setLookPhoto(lookId: string, publicId: string): Promise<FormResult> {
  if (!isUuid(lookId) || !new RegExp(`^${FOLDER}/[\\w-]+$`).test(publicId)) return { error: "Upload not recognised." };
  const db = await adminDb();
  const { data: look } = await db.from("looks").select("look_hotspots(id)").eq("id", lookId).maybeSingle();
  const { error } = await db.from("looks").update({ image_public_id: publicId }).eq("id", lookId);
  if (error) return { error: "The photo uploaded but could not be saved." };
  refresh(lookId);
  const tagged = ((look?.look_hotspots as unknown[] | undefined) ?? []).length;
  return { ok: true, message: tagged ? "Photo saved. Check the dots still sit on the right pieces, and drag any that moved." : "Photo saved. Now tap a piece in the photo to tag it." };
}

/* ─────────────────────────── Hotspots ─────────────────────────── */

export async function addHotspot(lookId: string, productId: string, x: number, y: number): Promise<FormResult> {
  if (!isUuid(lookId) || !isUuid(productId) || !Number.isFinite(x) || !Number.isFinite(y)) return { error: "Choose a piece." };
  const db = await adminDb();
  const { data: last } = await db.from("look_hotspots").select("sort_order").eq("look_id", lookId).order("sort_order", { ascending: false }).limit(1).maybeSingle();
  const { error } = await db.from("look_hotspots").insert({ look_id: lookId, product_id: productId, x_pct: pct(x), y_pct: pct(y), sort_order: (last?.sort_order ?? -1) + 1 });
  if (error) return { error: "Could not tag the piece." };
  refresh(lookId);
  return { ok: true, message: "Tagged." };
}

export async function updateHotspot(id: string, lookId: string, changes: { x?: number; y?: number; productId?: string }): Promise<FormResult> {
  if (!isUuid(id)) return { error: "Tag not found." };
  const fields: Record<string, unknown> = {};
  if (changes.x !== undefined && Number.isFinite(changes.x)) fields.x_pct = pct(changes.x);
  if (changes.y !== undefined && Number.isFinite(changes.y)) fields.y_pct = pct(changes.y);
  if (changes.productId !== undefined) {
    if (!isUuid(changes.productId)) return { error: "Choose a piece." };
    fields.product_id = changes.productId;
  }
  const db = await adminDb();
  const { error } = await db.from("look_hotspots").update(fields).eq("id", id).eq("look_id", lookId);
  if (error) return { error: "Could not save the tag." };
  refresh(lookId);
  return { ok: true };
}

export async function removeHotspot(id: string, lookId: string): Promise<void> {
  if (!isUuid(id)) return;
  const db = await adminDb();
  await db.from("look_hotspots").delete().eq("id", id).eq("look_id", lookId);
  refresh(lookId);
}

/* ─────────────────────────── Order and delete ─────────────────────────── */

export async function moveLook(id: string, dir: -1 | 1): Promise<void> {
  if (!isUuid(id)) return;
  const db = await adminDb();
  await moveInList(db, "looks", id, dir);
  refresh();
}

export async function deleteLook(id: string): Promise<void> {
  if (!isUuid(id)) return;
  const db = await adminDb();
  await db.from("looks").delete().eq("id", id); // its tags go with it
  refresh();
  redirect("/admin/looks?deleted=1");
}
