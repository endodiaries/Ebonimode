import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import { fetchCatalogueForArtisans } from "./home";

/* ─────────────────────────── Journal ─────────────────────────── */

export type JournalPost = {
  title: string;
  slug: string;
  excerpt: string | null;
  body: string;
  cover: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  publishedAt: string | null;
};

export async function getJournalPosts(): Promise<JournalPost[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("journal");
  try {
    const { data, error } = await createPublicClient()
      .from("blog_posts")
      .select("title,slug,excerpt,body,cover_public_id,seo_title,seo_description,published_at")
      .eq("status", "published")
      .order("published_at", { ascending: false });
    if (error) throw error;
    return (data ?? []).map((p) => ({
      title: p.title as string,
      slug: p.slug as string,
      excerpt: p.excerpt as string | null,
      body: p.body as string,
      cover: p.cover_public_id as string | null,
      seoTitle: p.seo_title as string | null,
      seoDescription: p.seo_description as string | null,
      publishedAt: p.published_at as string | null,
    }));
  } catch (e) {
    console.error("getJournalPosts failed", e);
    return [];
  }
}

/* ─────────────────────────── Artisans ─────────────────────────── */

export type ArtisanProfile = {
  name: string;
  slug: string;
  craft: string | null;
  location: string | null;
  story: string | null;
  photo: string | null;
  pieces: Awaited<ReturnType<typeof fetchCatalogueForArtisans>>;
};

export async function getArtisans(): Promise<ArtisanProfile[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("artisans", "products");
  try {
    const db = createPublicClient();
    const [{ data, error }, cards] = await Promise.all([
      db.from("artisans").select("id,name,slug,craft,location,story,photo_public_id").eq("is_published", true).order("sort_order"),
      fetchCatalogueForArtisans(),
    ]);
    if (error) throw error;
    return (data ?? []).map((a) => ({
      name: a.name as string,
      slug: a.slug as string,
      craft: a.craft as string | null,
      location: a.location as string | null,
      story: a.story as string | null,
      photo: a.photo_public_id as string | null,
      pieces: cards.filter((c) => c.artisanId === a.id).slice(0, 8),
    }));
  } catch (e) {
    console.error("getArtisans failed", e);
    return [];
  }
}
