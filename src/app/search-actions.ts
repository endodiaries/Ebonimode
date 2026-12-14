"use server";

import { getCatalogueCards, type ProductCardData } from "@/lib/data/home";

/** The public catalogue for the header's search panel, fetched the first time it opens. */
export async function getSearchCatalogue(): Promise<ProductCardData[]> {
  return getCatalogueCards();
}
