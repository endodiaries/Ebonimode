import type { MetadataRoute } from "next";
import { getCatalogueCards, getCollections, getExplorePages } from "@/lib/data/home";
import { getJournalPosts } from "@/lib/data/journal";
import { siteUrl } from "@/lib/site";

/** Every page that exists today. Add content pages here as they are built. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [cards, collections, explore, posts] = await Promise.all([getCatalogueCards(), getCollections(), getExplorePages(), getJournalPosts()]);
  const categories = [...new Set(cards.flatMap((p) => (p.category ? [p.category.slug] : [])))];
  const page = (path: string, priority: number, lastModified?: string) => ({ url: `${siteUrl}${path}`, priority, lastModified });
  return [
    page("", 1),
    page("/women", 0.9),
    page("/men", 0.9),
    page("/shop", 0.8),
    page("/collections", 0.8),
    page("/about", 0.6),
    page("/impact", 0.5),
    page("/faqs", 0.5),
    page("/shipping-returns", 0.5),
    page("/size-guide", 0.5),
    page("/contact", 0.5),
    page("/gift-cards", 0.4),
    page("/privacy", 0.3),
    page("/terms", 0.3),
    // Optional pages, listed only once they have real content.
    ...(explore.lookbook ? [page("/lookbook", 0.6)] : []),
    ...(explore.reviews ? [page("/reviews", 0.5)] : []),
    ...(explore.artisans ? [page("/artisans", 0.5)] : []),
    ...(posts.length ? [page("/journal", 0.5)] : []),
    ...posts.map((p) => page(`/journal/${p.slug}`, 0.5, p.publishedAt ?? undefined)),
    ...collections.map((c) => page(`/collections/${c.slug}`, 0.8)),
    ...categories.map((slug) => page(`/category/${slug}`, 0.7)),
    ...cards.map((p) => page(`/product/${p.slug}`, 0.6, p.createdAt)),
  ];
}
