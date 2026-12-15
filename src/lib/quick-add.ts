import type { ProductCardData } from "@/lib/data/home";

/** Asks the "Choose options" panel to open for a piece, with the size picked on the card. */
export const QUICK_ADD_OPEN = "ebonimode:quick-add-open";
export type QuickAddRequest = { product: ProductCardData; size?: string };

export function openQuickAdd(product: ProductCardData, size?: string): void {
  window.dispatchEvent(new CustomEvent<QuickAddRequest>(QUICK_ADD_OPEN, { detail: { product, size } }));
}
