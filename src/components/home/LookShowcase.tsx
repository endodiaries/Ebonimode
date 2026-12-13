"use client";

import Link from "next/link";
import { useState } from "react";
import { CldImage } from "@/components/brand/CldImage";
import { PlaceholderFigure } from "@/components/brand/PlaceholderFigure";
import { ProductMedia } from "@/components/product/ProductCard";
import { addToBag } from "@/lib/bag";
import { cloudinaryEnabled } from "@/lib/cloudinary";
import { Price } from "@/lib/currency";
import type { LookData } from "@/lib/data/home";
import { knownPrice } from "@/lib/price";

type Dept = "women" | "men";
const DEPT_LABEL: Record<Dept, string> = { women: "Women", men: "Men" };

/** A look belongs to Men when its pieces are men's (or unisex) only; otherwise to Women. */
function deptOf(look: LookData): Dept {
  const depts = look.hotspots.map((h) => h.product.department);
  return depts.includes("men") && !depts.includes("women") ? "men" : "women";
}

/**
 * Homepage "Shop the look": Women and Men tabs above the photo, arrows to move between
 * that department's looks, small dots on the pieces. Beside it, every piece with its
 * price and a size choice, and one button that puts the whole look in the bag.
 */
export function LookShowcase({ looks }: { looks: LookData[] }) {
  const groups = (["women", "men"] as Dept[])
    .map((d) => ({ dept: d, looks: looks.filter((l) => deptOf(l) === d) }))
    .filter((g) => g.looks.length > 0);
  const [dept, setDept] = useState<Dept>(groups[0]?.dept ?? "women");
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState(0);
  const [sizes, setSizes] = useState<Record<string, string>>({});
  const [note, setNote] = useState("");

  const group = groups.find((g) => g.dept === dept) ?? groups[0];
  if (!group) return null;
  const look = group.looks[index % group.looks.length];
  const count = group.looks.length;
  const hasPhoto = cloudinaryEnabled && !look.image.startsWith("placeholder/");

  const show = (d: Dept, i: number) => {
    setDept(d);
    setIndex(i);
    setSelected(0);
    setNote("");
  };
  const step = (by: number) => show(dept, (index + by + count) % count);

  // Pieces that can be bought: in stock in at least one size.
  const buyable = look.hotspots.filter((h) => h.product.sizes.some((s) => s.stock > 0));
  const missing = buyable.filter((h) => !sizes[h.product.id]);

  const addLook = () => {
    if (missing.length > 0) {
      setNote(`Choose a size for ${missing.map((h) => h.product.name).join(" and ")}.`);
      return;
    }
    let added = 0;
    for (const h of buyable) {
      const p = h.product;
      const size = sizes[p.id];
      const stock = p.sizes.find((s) => s.size === size)?.stock ?? 0;
      if (addToBag({ productId: p.id, slug: p.slug, name: p.name, size, image: p.image?.publicId ?? null }, stock, knownPrice(p.priceNgn, p.tags))) added++;
    }
    setNote(added === buyable.length ? "The look is in your bag." : added > 0 ? "Some pieces were added; the rest have no more stock in that size." : "No more stock in those sizes.");
  };

  return (
    <div className="grid gap-10 lg:grid-cols-2 lg:items-start lg:gap-20">
      {/* Photo side: tabs, then the look with arrows and dots */}
      <div className="mx-auto w-full max-w-[34rem]">
        {groups.length > 1 && (
          <div role="tablist" aria-label="Looks by department" className="mb-6 flex justify-center gap-8">
            {groups.map((g) => (
              <button
                key={g.dept}
                type="button"
                role="tab"
                aria-selected={g.dept === dept}
                onClick={() => show(g.dept, 0)}
                className="cursor-pointer pb-1 text-[1.0625rem] text-ink-soft transition-colors duration-[var(--dur-ui)] hover:text-ink aria-selected:border-b aria-selected:border-ink aria-selected:font-medium aria-selected:text-ink"
              >
                {DEPT_LABEL[g.dept]}
              </button>
            ))}
          </div>
        )}

        <div className="relative aspect-[4/5] w-full overflow-hidden bg-ivory" style={{ backgroundColor: look.themeHex ?? undefined }}>
          <div key={look.slug} className="look-fade absolute inset-0">
            {hasPhoto ? (
              <CldImage publicId={look.image} alt={look.title} sizes="(min-width: 1024px) 34rem, 100vw" crop={{ ratio: 4 / 5, gravity: "auto" }} className="object-cover" />
            ) : (
              <div className="absolute inset-0 flex items-end justify-center gap-[8%] opacity-30" aria-hidden="true">
                <PlaceholderFigure className="h-[88%] w-auto" />
                <PlaceholderFigure className="h-[92%] w-auto" />
              </div>
            )}
            {look.hotspots.map((h, i) => (
              <button
                key={h.id}
                type="button"
                aria-pressed={i === selected}
                aria-label={`Show ${h.product.name}`}
                onClick={() => setSelected(i)}
                className="look-dot group absolute flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center"
                style={{ left: `${h.x}%`, top: `${h.y}%` }}
              >
                <span className="look-dot-mark" aria-hidden="true" />
              </button>
            ))}
          </div>

          {count > 1 && (
            <>
              <button type="button" onClick={() => step(-1)} aria-label="Previous look" className="look-arrow left-2">
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                  <path d="M19 12H5m6-6-6 6 6 6" />
                </svg>
              </button>
              <button type="button" onClick={() => step(1)} aria-label="Next look" className="look-arrow right-2">
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                  <path d="M5 12h14m-6-6 6 6-6 6" />
                </svg>
              </button>
            </>
          )}
        </div>
        {count > 1 && (
          <p className="mt-3 text-center text-sm text-ink-soft" aria-live="polite">
            Look {index + 1} of {count}
          </p>
        )}
      </div>

      {/* Pieces side */}
      <div className="lg:pt-14">
        <h2 className="font-display text-xl md:text-2xl">Shop the look</h2>
        <p className="mt-3 text-ink-soft">{look.title}</p>

        <ul className="mt-8 space-y-6">
          {look.hotspots.map((h, i) => {
            const p = h.product;
            const href = `/product/${p.slug}`;
            const inStock = p.sizes.some((s) => s.stock > 0);
            return (
              <li key={h.id} data-selected={i === selected ? "" : undefined} className="look-piece flex gap-5">
                <Link href={href} tabIndex={-1} aria-hidden="true" className="relative block aspect-[3/4] w-24 shrink-0 overflow-hidden bg-ivory md:w-28">
                  <ProductMedia product={p} sizes="7rem" />
                </Link>
                <div className="min-w-0 self-center">
                  <p className="text-[1.0625rem] leading-snug font-semibold">{p.name}</p>
                  <p className="mt-1">
                    <Price ngn={p.priceNgn} tags={p.tags} />
                  </p>
                  {inStock ? (
                    <fieldset className="mt-3">
                      <legend className="sr-only">Size for {p.name}</legend>
                      <div className="flex flex-wrap gap-1">
                        {p.sizes.map((s) => {
                          const on = sizes[p.id] === s.size;
                          return (
                            <button
                              key={s.size}
                              type="button"
                              disabled={s.stock < 1}
                              aria-pressed={on}
                              aria-label={`Size ${s.size}${s.stock < 1 ? " (sold out)" : ""}`}
                              onClick={() => {
                                setSizes((prev) => ({ ...prev, [p.id]: s.size }));
                                setNote("");
                              }}
                              className="flex h-9 min-w-9 cursor-pointer items-center pointer-coarse:h-11 pointer-coarse:min-w-11 justify-center border border-ink/25 px-2 text-sm transition-colors duration-[var(--dur-micro)] hover:border-ink aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-ivory disabled:cursor-not-allowed disabled:text-ink-soft disabled:line-through disabled:hover:border-ink/25"
                            >
                              {s.size}
                            </button>
                          );
                        })}
                      </div>
                    </fieldset>
                  ) : (
                    <p className="mt-2 text-sm text-ink-soft">Sold out</p>
                  )}
                  <Link href={href} className="text-link label mt-3 inline-block">
                    View
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>

        <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
          {buyable.length > 0 && (
            <button type="button" onClick={addLook} className="btn">
              Add the look to bag
            </button>
          )}
          <Link href="/lookbook" className="text-link label">
            See every look
          </Link>
        </div>
        <p role="status" className="mt-4 min-h-6 text-sm">
          {note}
        </p>
      </div>
    </div>
  );
}
