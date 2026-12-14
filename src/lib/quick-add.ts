import type { ProductCardData } from "@/lib/data/home";

/** Asks the "Choose options" panel to open for a piece (a product card's Quick add). */
export const QUICK_ADD_OPEN = "ebonimode:quick-add-open";

export function openQuickAdd(product: ProductCardData): void {
  window.dispatchEvent(new CustomEvent<ProductCardData>(QUICK_ADD_OPEN, { detail: product }));
}
