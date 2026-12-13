"use client";

import { useState, type ReactNode } from "react";
import { ProductRail } from "@/components/home/ProductRail";

export type CategoryGroup = { slug: string; name: string; count: number; cards: ReactNode };

/**
 * Shop by category (after neimil.com's "Best sellers" row): pill tabs under the heading switch
 * the row between the largest categories. The cards are rendered on the server.
 */
export function CategoryRail({ groups }: { groups: CategoryGroup[] }) {
  const [active, setActive] = useState(0);
  if (groups.length === 0) return null;
  const group = groups[active] ?? groups[0];
  return (
    <ProductRail
      title={`Shop by category: ${group.name}`}
      heading="Shop by category"
      href={`/category/${group.slug}`}
      linkLabel={`All ${group.name.toLowerCase()} (${group.count})`}
      toolbar={
        <div className="gutter mb-8 -mt-2 md:mb-10">
          <div role="group" aria-label="Categories" className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] md:justify-center [&::-webkit-scrollbar]:hidden">
            {groups.map((g, i) => (
              <button
                key={g.slug}
                type="button"
                aria-pressed={i === active}
                onClick={() => setActive(i)}
                className="label h-11 shrink-0 cursor-pointer rounded-full border border-transparent px-5 whitespace-nowrap transition-colors duration-150 hover:border-ink/30 aria-pressed:border-ink"
              >
                {g.name}
              </button>
            ))}
          </div>
        </div>
      }
    >
      {group.cards}
    </ProductRail>
  );
}
