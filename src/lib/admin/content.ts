import "server-only";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/** Admin reads for the Journal and Artisans. Each checks for an admin; never cached. */

export type AdminPostRow = { id: string; title: string; slug: string; published: boolean; publishedAt: string | null; createdAt: string; cover: string | null };

export async function getAdminPosts(): Promise<AdminPostRow[]> {
  await requireAdmin();
  const db = await createClient();
  const { data } = await db.from("blog_posts").select("id,title,slug,status,published_at,created_at,cover_public_id").order("created_at", { ascending: false });
  return (data ?? []).map((p) => ({
    id: p.id as string,
    title: p.title as string,
    slug: p.slug as string,
    published: p.status === "published",
    publishedAt: p.published_at as string | null,
    createdAt: p.created_at as string,
    cover: p.cover_public_id as string | null,
  }));
}

export type EditablePost = {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  body: string;
  cover: string | null;
  seoTitle: string;
  seoDescription: string;
  published: boolean;
  publishedAt: string | null;
};

export async function getPostForEdit(id: string): Promise<EditablePost | null> {
  await requireAdmin();
  const db = await createClient();
  const { data: p } = await db.from("blog_posts").select("id,title,slug,excerpt,body,cover_public_id,seo_title,seo_description,status,published_at").eq("id", id).maybeSingle();
  if (!p) return null;
  return {
    id: p.id as string,
    title: p.title as string,
    slug: p.slug as string,
    excerpt: (p.excerpt as string | null) ?? "",
    body: p.body as string,
    cover: p.cover_public_id as string | null,
    seoTitle: (p.seo_title as string | null) ?? "",
    seoDescription: (p.seo_description as string | null) ?? "",
    published: p.status === "published",
    publishedAt: p.published_at as string | null,
  };
}

export type AdminArtisanRow = { id: string; name: string; craft: string | null; photo: string | null; shown: boolean; pieces: number };

export async function getAdminArtisans(): Promise<AdminArtisanRow[]> {
  await requireAdmin();
  const db = await createClient();
  const [{ data }, { data: prods }] = await Promise.all([
    db.from("artisans").select("id,name,craft,photo_public_id,is_published").order("sort_order").order("name"),
    db.from("products").select("artisan_id").neq("status", "archived").not("artisan_id", "is", null),
  ]);
  const list = (prods ?? []) as { artisan_id: string }[];
  return (data ?? []).map((a) => ({
    id: a.id as string,
    name: a.name as string,
    craft: a.craft as string | null,
    photo: a.photo_public_id as string | null,
    shown: a.is_published as boolean,
    pieces: list.filter((p) => p.artisan_id === a.id).length,
  }));
}

export type EditableArtisan = { id: string; name: string; slug: string; craft: string; location: string; story: string; photo: string | null; shown: boolean; pieceIds: string[] };
export type ArtisanPiece = { id: string; name: string; shown: boolean; otherArtisan: string | null };

export async function getArtisanForEdit(id: string): Promise<{ artisan: EditableArtisan; pieces: ArtisanPiece[] } | null> {
  await requireAdmin();
  const db = await createClient();
  const [{ data: a }, { data: prods }, { data: names }] = await Promise.all([
    db.from("artisans").select("id,name,slug,craft,location,story,photo_public_id,is_published").eq("id", id).maybeSingle(),
    db.from("products").select("id,name,status,artisan_id").neq("status", "archived").order("name"),
    db.from("artisans").select("id,name"),
  ]);
  if (!a) return null;
  const nameOf = new Map((names ?? []).map((n) => [n.id as string, n.name as string]));
  const list = (prods ?? []) as { id: string; name: string; status: string; artisan_id: string | null }[];
  return {
    artisan: {
      id: a.id as string,
      name: a.name as string,
      slug: a.slug as string,
      craft: (a.craft as string | null) ?? "",
      location: (a.location as string | null) ?? "",
      story: (a.story as string | null) ?? "",
      photo: a.photo_public_id as string | null,
      shown: a.is_published as boolean,
      pieceIds: list.filter((p) => p.artisan_id === a.id).map((p) => p.id),
    },
    pieces: list.map((p) => ({ id: p.id, name: p.name, shown: p.status === "published", otherArtisan: p.artisan_id && p.artisan_id !== a.id ? nameOf.get(p.artisan_id) ?? null : null })),
  };
}
