"use client";

import Link from "next/link";
import { ProductRail } from "@/components/home/ProductRail";
import { ProductCard } from "@/components/product/ProductCard";
import type { ProductCardData } from "@/lib/data/home";
import { useWishlist } from "@/lib/wishlist";

/**
 * Saved pieces, newest heart first (owner, 16 Dec 2026, after neimil.com and our bag page):
 * "Wishlist" with the count and Continue shopping, then rows of four cards 12px apart.
 * Works for guests; signed-in customers get the same list on every device.
 */
export function WishlistView({ products }: { products: ProductCardData[] }) {
  const ids = useWishlist();
  const saved = [...ids].reverse().flatMap((id) => products.filter((p) => p.id === id));
  const count = saved.length;

  if (count === 0) {
    const newest = [...products].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 8);
    return (
      <div>
        <div className="gutter mt-10 md:mt-14">
          <h1 className="text-center font-display text-3xl md:text-5xl">Wishlist</h1>
          <div className="py-12 text-center md:py-16">
            <p className="font-display text-xl text-balance md:text-2xl">Nothing saved yet</p>
            <p className="mx-auto mt-4 max-w-md text-base text-pretty text-ink-soft">Tap the heart on any piece to keep it here for later.</p>
            <p className="mt-8">
              <Link href="/shop" className="btn">
                Continue shopping
              </Link>
            </p>
          </div>
        </div>
        {newest.length > 0 && (
          <ProductRail title="New in" href="/shop?sort=new" linkLabel="Shop new in">
            {newest.map((p, i) => (
              <li key={p.id}>
                <ProductCard product={p} index={i} reveal={false} />
              </li>
            ))}
          </ProductRail>
        )}
      </div>
    );
  }

  return (
    <div className="gutter mt-10 md:mt-14">
      <div className="mx-auto max-w-[90rem]">
        <div className="flex items-end justify-between gap-6">
          <h1 className="font-display text-3xl md:text-5xl">
            Wishlist
            <sup className="ml-1 align-super font-sans text-base tracking-normal tabular-nums" aria-hidden="true">
              {count}
            </sup>
            <span className="sr-only">
              , {count} {count === 1 ? "piece" : "pieces"}
            </span>
          </h1>
          <Link href="/shop" className="text-link label mb-2">
            Continue shopping
          </Link>
        </div>
        <p className="mt-3 text-base text-ink-soft">Saved on this device. Sign in to keep it on every device.</p>
        <ul className="mt-8 grid grid-cols-2 gap-x-3 gap-y-10 md:mt-10 md:grid-cols-3 lg:grid-cols-4">
          {saved.map((p, i) => (
            <li key={p.id}>
              <ProductCard product={p} index={i} reveal={false} layout="grid" />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
