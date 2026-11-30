import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";

export type PublicReview = {
  id: string;
  rating: number;
  title: string | null;
  body: string | null;
  reply: string | null;
  verified: boolean;
  createdAt: string;
  product: { name: string; slug: string; image: string | null } | null;
};

export type ReviewsPage = { count: number; average: number; byStars: number[]; reviews: PublicReview[] };

/** Every approved review, newest first, with the overall rating. Names are never shown. */
export async function getAllReviews(): Promise<ReviewsPage> {
  "use cache";
  cacheLife("hours");
  cacheTag("reviews", "products");
  try {
    const { data, error } = await createPublicClient()
      .from("reviews")
      .select("id,rating,title,body,admin_reply,is_verified_purchase,created_at,products(name,slug,status,product_images(cloudinary_public_id,sort_order))")
      .eq("status", "approved")
      .order("created_at", { ascending: false })
      .limit(500);
    if (error) throw error;
    type Row = {
      id: string;
      rating: number;
      title: string | null;
      body: string | null;
      admin_reply: string | null;
      is_verified_purchase: boolean;
      created_at: string;
      products: { name: string; slug: string; status: string; product_images: { cloudinary_public_id: string; sort_order: number }[] } | null;
    };
    const rows = (data ?? []) as unknown as Row[];
    const byStars = [1, 2, 3, 4, 5].map((n) => rows.filter((r) => r.rating === n).length);
    return {
      count: rows.length,
      average: rows.length ? rows.reduce((s, r) => s + r.rating, 0) / rows.length : 0,
      byStars,
      reviews: rows.map((r) => ({
        id: r.id,
        rating: r.rating,
        title: r.title,
        body: r.body,
        reply: r.admin_reply,
        verified: r.is_verified_purchase,
        createdAt: r.created_at,
        // Link only to pieces that are in the shop.
        product:
          r.products && r.products.status === "published"
            ? { name: r.products.name, slug: r.products.slug, image: [...r.products.product_images].sort((a, b) => a.sort_order - b.sort_order)[0]?.cloudinary_public_id ?? null }
            : null,
      })),
    };
  } catch (e) {
    console.error("getAllReviews failed", e);
    return { count: 0, average: 0, byStars: [0, 0, 0, 0, 0], reviews: [] };
  }
}
