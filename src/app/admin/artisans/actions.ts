"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { adminDb, isUuid, moveInList, text, uniqueSlug, type FormResult } from "@/lib/admin/server";
import { cloudinaryServerReady, uploadTicket, type UploadTicket } from "@/lib/cloudinary-server";

const FOLDER = "site/artisans";

function refresh(id?: string) {
  updateTag("artisans"); // the Artisans page and menu links
  updateTag("products"); // "Made by" on product pages
  revalidatePath("/admin", "layout");
  if (id) revalidatePath(`/admin/artisans/${id}`);
}

export async function createArtisan(_prev: FormResult, form: FormData): Promise<FormResult> {
  const name = text(form, "name", 120);
  if (name.length < 2) return { error: "Enter the artisan’s name." };
  const db = await adminDb();
  const slug = await uniqueSlug(db, "artisans", name);
  const { data: last } = await db.from("artisans").select("sort_order").order("sort_order", { ascending: false }).limit(1).maybeSingle();
  // Hidden until the profile is written and has a photo.
  const { data, error } = await db.from("artisans").insert({ name, slug, is_published: false, sort_order: (last?.sort_order ?? -1) + 1 }).select("id").single();
  if (error || !data) return { error: "Could not add the artisan." };
  refresh();
  redirect(`/admin/artisans/${data.id}?new=1`);
}

/** Saves the profile and which pieces this artisan made. */
export async function saveArtisan(_prev: FormResult, form: FormData): Promise<FormResult> {
  const id = form.get("artisanId");
  if (!isUuid(id)) return { error: "Artisan not found." };
  const name = text(form, "name", 120);
  const shown = text(form, "shown") === "yes";
  const story = text(form, "story", 6000);
  const pieces = form.getAll("pieces").map(String).filter(isUuid);
  if (name.length < 2) return { error: "Enter the artisan’s name." };
  const db = await adminDb();
  const { data: current } = await db.from("artisans").select("photo_public_id").eq("id", id).maybeSingle();
  if (!current) return { error: "Artisan not found." };
  if (shown && (!current.photo_public_id || story.length < 40)) return { error: "Add a photo and a few lines of their story before showing the profile." };
  const { error } = await db
    .from("artisans")
    .update({ name, craft: text(form, "craft", 120) || null, location: text(form, "location", 120) || null, story: story || null, is_published: shown })
    .eq("id", id);
  if (error) return { error: "Could not save. Please try again." };
  // Pieces: link the ticked ones, unlink the rest that pointed here.
  await db.from("products").update({ artisan_id: null }).eq("artisan_id", id).not("id", "in", `(${pieces.length ? pieces.join(",") : "00000000-0000-0000-0000-000000000000"})`);
  if (pieces.length) await db.from("products").update({ artisan_id: id }).in("id", pieces);
  refresh(id);
  return { ok: true, message: shown ? "Saved. The profile is on the Artisans page." : "Saved. The profile is hidden until you choose Shown." };
}

export async function getArtisanUploadTicket(artisanId: string): Promise<UploadTicket | { error: string }> {
  if (!isUuid(artisanId)) return { error: "Artisan not found." };
  if (!cloudinaryServerReady) return { error: "Uploads are not set up (Cloudinary keys missing)." };
  const db = await adminDb();
  const { data } = await db.from("artisans").select("slug").eq("id", artisanId).maybeSingle();
  if (!data) return { error: "Artisan not found." };
  return uploadTicket(FOLDER, `${data.slug}-${randomUUID().slice(0, 8)}`);
}

export async function setArtisanPhoto(artisanId: string, publicId: string): Promise<FormResult> {
  if (!isUuid(artisanId) || !new RegExp(`^${FOLDER}/[\\w-]+$`).test(publicId)) return { error: "Upload not recognised." };
  const db = await adminDb();
  const { error } = await db.from("artisans").update({ photo_public_id: publicId }).eq("id", artisanId);
  if (error) return { error: "The photo uploaded but could not be saved." };
  refresh(artisanId);
  return { ok: true, message: "Photo saved." };
}

export async function moveArtisan(id: string, dir: -1 | 1): Promise<void> {
  if (!isUuid(id)) return;
  const db = await adminDb();
  await moveInList(db, "artisans", id, dir);
  refresh();
}

/** Deletes a profile. Their pieces stay in the shop without a "Made by" line. */
export async function deleteArtisan(id: string): Promise<void> {
  if (!isUuid(id)) return;
  const db = await adminDb();
  await db.from("artisans").delete().eq("id", id);
  refresh();
  redirect("/admin/artisans?deleted=1");
}
