"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { adminDb, isUuid, text, uniqueSlug, type FormResult } from "@/lib/admin/server";
import { cloudinaryServerReady, uploadTicket, type UploadTicket } from "@/lib/cloudinary-server";

const FOLDER = "site/journal";

function refresh(id?: string) {
  updateTag("journal"); // journal pages, the homepage journal row, menu links
  revalidatePath("/admin", "layout");
  if (id) revalidatePath(`/admin/journal/${id}`);
}

export async function createPost(_prev: FormResult, form: FormData): Promise<FormResult> {
  const title = text(form, "title", 160);
  if (title.length < 3) return { error: "Give the story a title." };
  const db = await adminDb();
  const user = await getCurrentUser();
  const slug = await uniqueSlug(db, "blog_posts", title);
  const { data, error } = await db.from("blog_posts").insert({ title, slug, body: "", status: "draft", author_id: user?.id ?? null }).select("id").single();
  if (error || !data) return { error: "Could not create the story." };
  refresh();
  redirect(`/admin/journal/${data.id}?new=1`);
}

/** Saves a story. Publishing for the first time stamps today's date (it can be changed). */
export async function savePost(_prev: FormResult, form: FormData): Promise<FormResult> {
  const id = form.get("postId");
  if (!isUuid(id)) return { error: "Story not found." };
  const title = text(form, "title", 160);
  const body = text(form, "body", 60_000);
  const published = text(form, "published") === "yes";
  const dateRaw = text(form, "publishedOn", 10);
  if (title.length < 3) return { error: "Give the story a title." };
  if (published && body.length < 40) return { error: "Write the story before publishing it." };
  const db = await adminDb();
  const { data: current } = await db.from("blog_posts").select("published_at,cover_public_id").eq("id", id).maybeSingle();
  if (!current) return { error: "Story not found." };
  if (published && !current.cover_public_id) return { error: "Add a cover photo before publishing." };
  const publishedAt = /^\d{4}-\d{2}-\d{2}$/.test(dateRaw) ? `${dateRaw}T09:00:00+01:00` : current.published_at ?? (published ? new Date().toISOString() : null);
  const { error } = await db
    .from("blog_posts")
    .update({
      title,
      body,
      excerpt: text(form, "excerpt", 300) || null,
      seo_title: text(form, "seoTitle", 70) || null,
      seo_description: text(form, "seoDescription", 170) || null,
      status: published ? "published" : "draft",
      published_at: publishedAt,
    })
    .eq("id", id);
  if (error) return { error: "Could not save. Please try again." };
  refresh(id);
  return { ok: true, message: published ? "Saved. The story is live in the Journal." : "Saved as a draft. Only you can see it." };
}

export async function getPostUploadTicket(postId: string): Promise<UploadTicket | { error: string }> {
  if (!isUuid(postId)) return { error: "Story not found." };
  if (!cloudinaryServerReady) return { error: "Uploads are not set up (Cloudinary keys missing)." };
  const db = await adminDb();
  const { data } = await db.from("blog_posts").select("slug").eq("id", postId).maybeSingle();
  if (!data) return { error: "Story not found." };
  return uploadTicket(FOLDER, `${data.slug}-${randomUUID().slice(0, 8)}`);
}

export async function setPostCover(postId: string, publicId: string): Promise<FormResult> {
  if (!isUuid(postId) || !new RegExp(`^${FOLDER}/[\\w-]+$`).test(publicId)) return { error: "Upload not recognised." };
  const db = await adminDb();
  const { error } = await db.from("blog_posts").update({ cover_public_id: publicId }).eq("id", postId);
  if (error) return { error: "The photo uploaded but could not be saved." };
  refresh(postId);
  return { ok: true, message: "Cover photo saved." };
}

export async function deletePost(id: string): Promise<void> {
  if (!isUuid(id)) return;
  const db = await adminDb();
  await db.from("blog_posts").delete().eq("id", id);
  refresh();
  redirect("/admin/journal?deleted=1");
}
