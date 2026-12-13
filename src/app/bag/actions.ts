"use server";

import { getCatalogueCards } from "@/lib/data/home";

export type BagPiece = {
  id: string;
  slug: string;
  name: string;
  priceNgn: number;
  tags: string[];
  image: string | null;
  colourways: number;
  sizes: { size: string; stock: number }[];
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * What the bag drawer shows for the pieces in a bag: name, photo, price and stock, read from
 * the (cached, public) catalogue. Display only: checkout reprices every line from the database.
 */
export async function bagPieces(ids: string[]): Promise<BagPiece[]> {
  const wanted = new Set((Array.isArray(ids) ? ids : []).filter((id) => typeof id === "string" && UUID.test(id)).slice(0, 50));
  if (wanted.size === 0) return [];
  const cards = await getCatalogueCards();
  return cards
    .filter((p) => wanted.has(p.id))
    .map((p) => ({
      id: p.id,
      slug: p.slug,
      name: p.name,
      priceNgn: p.priceNgn,
      tags: p.tags,
      image: p.image?.publicId ?? null,
      colourways: p.colourways.length,
      sizes: p.sizes,
    }));
}
