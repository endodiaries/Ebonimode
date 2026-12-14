"use client";

import type { ProductCardData } from "@/lib/data/home";
import { openQuickAdd } from "@/lib/quick-add";

/**
 * Quick add on a product card (owner, 14 Dec 2026, after neimil.com): a "Quick add" button
 * rises over the photo on hover (a small "+" on touch screens) and opens the "Choose options"
 * panel from the right, where the shopper picks a size.
 */
export function QuickAdd({ product }: { product: ProductCardData }) {
  if (product.sizes.length === 0) return null;
  return (
    <button type="button" className="quick-add-btn" aria-haspopup="dialog" aria-label={`Quick add: ${product.name}`} onClick={() => openQuickAdd(product)}>
      <span className="quick-add-text" aria-hidden="true">
        Quick add
      </span>
      <svg viewBox="0 0 24 24" className="quick-add-icon h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
        <path d="M12 5v14M5 12h14" />
      </svg>
    </button>
  );
}
