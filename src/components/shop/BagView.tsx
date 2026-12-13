"use client";

import Link from "next/link";
import { useState } from "react";
import { saveWishlistChange } from "@/app/actions";
import { CldImage } from "@/components/brand/CldImage";
import { ProductCard } from "@/components/product/ProductCard";
import { restoreBagLine, setBagQty, useBag, type BagLine } from "@/lib/bag";
import { cloudinaryEnabled } from "@/lib/cloudinary";
import { formatIn, Price, useCurrency } from "@/lib/currency";
import type { ProductCardData } from "@/lib/data/home";
import { readWishlist, toggleWishlist } from "@/lib/wishlist";

const priced = (p: ProductCardData) => !p.tags.includes("price-pending") && !p.tags.includes("sample");
const pieces = (n: number) => `${n} ${n === 1 ? "piece" : "pieces"}`;
// The colour is only worth naming when the piece comes in more than one.
const colourOf = (p: ProductCardData) => (p.colourways.length > 1 ? (p.colourways.find((c) => c.slug === p.slug)?.colour ?? null) : null);
// One key per style, shared by all its colourways.
const styleOf = (p: ProductCardData) => (p.colourways.length > 1 ? [...p.colourways.map((c) => c.slug)].sort()[0] : p.slug);

/** A grid of product cards under the bag (suggestions, or new pieces when the bag is empty). */
function CardRow({ title, cards }: { title: string; cards: ProductCardData[] }) {
  if (cards.length === 0) return null;
  return (
    <section className="mt-20 md:mt-28" aria-labelledby="bag-row-h">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="bag-row-h" className="font-display text-2xl text-balance md:text-3xl">
          {title}
        </h2>
        <Link href="/shop" className="text-link label">
          Shop all
        </Link>
      </div>
      <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-12 md:gap-x-6 lg:grid-cols-4">
        {cards.map((p, i) => (
          <li key={p.id}>
            <ProductCard product={p} index={i} reveal={false} layout="grid" />
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * The bag. Lines come from this device; names, photos, prices and stock always come from
 * the live catalogue, so a stale or edited bag can never show the wrong price.
 */
export function BagView({ products, whatsappHref }: { products: ProductCardData[]; whatsappHref: string }) {
  const lines = useBag();
  const currency = useCurrency();
  // The last piece taken out, so it can be put back ("Undo").
  const [removed, setRemoved] = useState<{ line: BagLine; index: number; name: string; saved: boolean } | null>(null);

  const rows = lines.flatMap((l) => {
    const product = products.find((p) => p.id === l.productId);
    return product ? [{ line: l, product, stock: product.sizes.find((s) => s.size === l.size)?.stock ?? 0 }] : [];
  });
  const gone = lines.length - rows.length;
  const inBag = new Set(rows.map((r) => r.product.id));
  const newest = [...products].filter((p) => !inBag.has(p.id)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const remove = (line: BagLine, name: string, saved = false) => {
    setRemoved({ line, index: lines.indexOf(line), name, saved });
    setBagQty(line.productId, line.size, 0);
  };
  const saveForLater = (line: BagLine, product: ProductCardData) => {
    if (!readWishlist().includes(product.id)) {
      toggleWishlist(product.id);
      void saveWishlistChange(product.id, true);
    }
    remove(line, product.name, true);
  };
  const undo = () => {
    if (!removed) return;
    restoreBagLine(removed.line, removed.index);
    setRemoved(null);
  };

  const undoNote = removed && (
    <p role="status" className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-ink/15 py-4 text-base">
      <span>
        {removed.saved ? "Saved to your wishlist" : "Removed"}: {removed.name}, size {removed.line.size}.
      </span>
      <button type="button" onClick={undo} className="text-link label cursor-pointer">
        Undo
      </button>
      {removed.saved && (
        <Link href="/wishlist" className="text-link label">
          View wishlist
        </Link>
      )}
    </p>
  );

  if (rows.length === 0) {
    return (
      <div>
        {undoNote}
        <div className="py-14 text-center md:py-20">
          <p className="font-display text-2xl text-balance md:text-3xl">Your bag is empty</p>
          <p className="mx-auto mt-4 max-w-md text-[1.0625rem] text-pretty text-ink-soft">
            {gone > 0 ? "Some pieces you added are no longer available. " : ""}Find something you love, then come back here to check out.
          </p>
          <p className="mt-8 flex flex-wrap justify-center gap-8">
            <Link href="/women" className="text-link label">
              Shop women
            </Link>
            <Link href="/men" className="text-link label">
              Shop men
            </Link>
          </p>
        </div>
        <CardRow title="New in" cards={newest.filter((p, i) => newest.findIndex((q) => styleOf(q) === styleOf(p)) === i).slice(0, 4)} />
      </div>
    );
  }

  const subtotal = rows.reduce((sum, r) => sum + (priced(r.product) ? r.product.priceNgn * Math.min(r.line.qty, Math.max(r.stock, 0)) : 0), 0);
  const unpriced = rows.some((r) => !priced(r.product));
  const short = rows.some((r) => r.stock < r.line.qty);
  const count = rows.reduce((n, r) => n + r.line.qty, 0);
  const blocked = unpriced || short;
  // Suggestions: other styles (never another colour of a piece already in the bag, and one
  // colour per style), from the bag's collections and departments first, then the newest.
  const collections = new Set(rows.flatMap((r) => r.product.collections));
  const departments = new Set(rows.map((r) => r.product.department));
  const seen = new Set(rows.map((r) => styleOf(r.product)));
  const suggestions = [
    ...newest.filter((p) => p.collections.some((c) => collections.has(c))),
    ...newest.filter((p) => departments.has(p.department)),
    ...newest,
  ]
    .filter((p) => {
      const style = styleOf(p);
      if (seen.has(style)) return false;
      seen.add(style);
      return true;
    })
    .slice(0, 4);

  const checkout = (extra = "") =>
    blocked ? (
      <button type="button" className={`btn ${extra}`} disabled>
        Checkout
      </button>
    ) : (
      <Link href="/checkout" className={`btn ${extra}`}>
        Checkout
      </Link>
    );

  return (
    <div>
      <p className="-mt-4 mb-8 text-ink-soft tabular-nums md:-mt-6 md:mb-10">{pieces(count)}</p>
      <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_26rem] lg:gap-16">
        <div>
          <ul className="border-t border-ink/15">
            {rows.map(({ line, product, stock }) => {
              const colour = colourOf(product);
              return (
                <li key={`${line.productId}-${line.size}`} className="flex gap-4 border-b border-ink/15 py-6 md:gap-8 md:py-8">
                  <Link
                    href={`/product/${product.slug}`}
                    className="relative block aspect-[2/3] w-28 shrink-0 overflow-hidden bg-studio md:w-40"
                    tabIndex={-1}
                    aria-hidden="true"
                  >
                    {product.image && cloudinaryEnabled && (
                      <span className="absolute inset-x-[6%] top-[5%] bottom-0">
                        <CldImage publicId={product.image.publicId} alt="" sizes="10rem" className="object-contain object-bottom" />
                      </span>
                    )}
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex flex-col gap-1 md:flex-row md:items-start md:justify-between md:gap-6">
                      <h2 className="text-lg leading-snug font-semibold text-pretty">
                        <Link href={`/product/${product.slug}`} className="hover:underline">
                          {product.name}
                        </Link>
                      </h2>
                      <p className="font-semibold tabular-nums md:text-right">
                        <Price ngn={product.priceNgn * line.qty} tags={product.tags} />
                      </p>
                    </div>
                    <p className="mt-1 text-ink-soft">
                      {colour ? `${colour} · ` : ""}Size {line.size}
                    </p>
                    {line.qty > 1 && priced(product) && (
                      <p className="mt-1 text-sm text-ink-soft tabular-nums">
                        <Price ngn={product.priceNgn} tags={product.tags} /> each
                      </p>
                    )}
                    {stock < 1 ? (
                      <p className="mt-2 text-vermilion">This size has sold out. Remove it to check out.</p>
                    ) : stock < line.qty ? (
                      <p className="mt-2 text-vermilion">Only {stock} left in this size. Lower the quantity to check out.</p>
                    ) : stock <= 3 ? (
                      <p className="mt-2 text-ink-soft">Only {stock} left in this size.</p>
                    ) : null}
                    <div className="mt-auto flex flex-wrap items-center gap-x-6 gap-y-3 pt-5">
                      <div className="flex h-11 items-center overflow-hidden rounded-full border border-ink/30" role="group" aria-label={`Quantity of ${product.name}, size ${line.size}`}>
                        <button
                          type="button"
                          className="grid h-full w-11 cursor-pointer place-items-center text-xl transition-colors hover:bg-sand disabled:cursor-default disabled:text-ink/25 disabled:hover:bg-transparent"
                          aria-label="One fewer"
                          disabled={line.qty <= 1}
                          onClick={() => setBagQty(line.productId, line.size, line.qty - 1)}
                        >
                          −
                        </button>
                        <span className="w-8 text-center font-semibold tabular-nums" aria-live="polite">
                          {line.qty}
                        </span>
                        <button
                          type="button"
                          className="grid h-full w-11 cursor-pointer place-items-center text-xl transition-colors hover:bg-sand disabled:cursor-default disabled:text-ink/25 disabled:hover:bg-transparent"
                          aria-label="One more"
                          disabled={line.qty >= stock}
                          onClick={() => setBagQty(line.productId, line.size, line.qty + 1)}
                        >
                          +
                        </button>
                      </div>
                      <button type="button" className="text-link label cursor-pointer" onClick={() => saveForLater(line, product)}>
                        Save for later
                      </button>
                      <button type="button" className="text-link label cursor-pointer" onClick={() => remove(line, product.name)}>
                        Remove
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          {undoNote}
          <p className="mt-6">
            <Link href="/shop" className="text-link label">
              Keep shopping
            </Link>
          </p>
        </div>

        <aside aria-labelledby="summary-h" className="h-fit rounded-card bg-sand p-6 md:p-8 lg:sticky lg:top-28">
          <h2 id="summary-h" className="font-display text-2xl md:text-3xl">
            Summary
          </h2>
          <dl className="mt-6 space-y-3">
            <div className="flex justify-between gap-4">
              <dt>Subtotal ({pieces(count)})</dt>
              <dd className="font-semibold tabular-nums">{formatIn(subtotal, currency)}</dd>
            </div>
            <div className="flex justify-between gap-4 text-ink-soft">
              <dt>Delivery</dt>
              <dd className="text-right">Worked out at checkout</dd>
            </div>
          </dl>
          {currency.code !== "NGN" && <p className="mt-4 text-sm text-ink-soft">Shown in {currency.code} for reference. You will be charged in naira.</p>}
          {unpriced && <p className="mt-4 text-vermilion">One of these pieces has no price yet, so it is not in the subtotal.</p>}
          {short && <p className="mt-4 text-vermilion">Please adjust the pieces marked in red before checking out.</p>}
          {checkout("mt-6 w-full")}

          <ul className="mt-6 space-y-3 border-t border-ink/15 pt-6 text-sm text-pretty text-ink-soft">
            <li>Delivered across Lagos in 1 to 3 working days after dispatch, the rest of Nigeria in 2 to 5 and worldwide in 5 to 10.</li>
            <li>Pay by card, bank transfer or USSD.</li>
            <li>Sizes 8 to 18 are in stock; other sizes are made to order in 5 to 7 days.</li>
          </ul>
          <p className="mt-5 text-sm text-ink-soft">
            <Link href="/shipping-returns" className="text-link">
              Delivery and returns
            </Link>
            <span aria-hidden="true"> · </span>
            <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="text-link">
              Ask us on WhatsApp
            </a>
          </p>
        </aside>
      </div>

      <CardRow title="You may also like" cards={suggestions} />

      {/* Room for the bar below, so it never covers the end of the page. */}
      <div aria-hidden="true" className="h-20 lg:hidden" />
      {/* Phones: the subtotal and Checkout stay in reach above the tab bar. */}
      <div className="gutter fixed inset-x-0 bottom-[var(--tabbar-h)] z-30 flex items-center gap-3 border-t border-ink/10 bg-ivory py-3 lg:hidden">
        <p className="min-w-0 flex-1 text-base">
          <span className="block text-sm text-ink-soft">Subtotal</span>
          <span className="font-semibold tabular-nums">{formatIn(subtotal, currency)}</span>
        </p>
        {checkout()}
      </div>
    </div>
  );
}
