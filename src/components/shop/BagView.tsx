"use client";

import Link from "next/link";
import { useState } from "react";
import { saveWishlistChange } from "@/app/actions";
import { CldImage } from "@/components/brand/CldImage";
import { ProductRail } from "@/components/home/ProductRail";
import { ProductCard } from "@/components/product/ProductCard";
import { readOrderNote, restoreBagLine, setBagQty, useBag, writeOrderNote, type BagLine } from "@/lib/bag";
import { cloudinaryEnabled } from "@/lib/cloudinary";
import { formatIn, Price, useCurrency } from "@/lib/currency";
import type { ProductCardData } from "@/lib/data/home";
import { readWishlist, toggleWishlist } from "@/lib/wishlist";

const priced = (p: ProductCardData) => !p.tags.includes("price-pending") && !p.tags.includes("sample");
const isCutout = (id: string) => id.startsWith("site/product-cutouts/");
// The colour is only worth naming when the piece comes in more than one.
const colourOf = (p: ProductCardData) => (p.colourways.length > 1 ? (p.colourways.find((c) => c.slug === p.slug)?.colour ?? null) : null);
// One key per style, shared by all its colourways.
const styleOf = (p: ProductCardData) => (p.colourways.length > 1 ? [...p.colourways.map((c) => c.slug)].sort()[0] : p.slug);
/** One card per style, newest first. */
const oneEach = (cards: ProductCardData[], skip: Set<string>) =>
  cards.filter((p) => {
    const style = styleOf(p);
    if (skip.has(style)) return false;
    skip.add(style);
    return true;
  });

/** Product, Price, Quantity, Total: the columns of the bag on larger screens (after neimil.com). */
const COLS = "md:grid-cols-[minmax(0,1fr)_7rem_10.5rem_7rem]";

function TrashIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-[1.125rem] w-[1.125rem]" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" aria-hidden="true">
      <path d="M4.5 6.5h15M9.5 6.5V4.5h5v2M6.5 6.5l1 13h9l1-13" />
      <path d="M10.5 10v6M13.5 10v6" />
    </svg>
  );
}

/**
 * The bag (owner, 15 Dec 2026, after neimil.com): "Your bag" with the count, the pieces as a
 * table (Product, Price, Quantity, Total), a grey panel with the subtotal, an order note and
 * Checkout, then a sliding row from the bag's collection. Lines come from this device; names,
 * photos, prices and stock always come from the live catalogue, so a stale or edited bag can
 * never show the wrong price.
 */
export function BagView({ products, collections, whatsappHref }: { products: ProductCardData[]; collections: { name: string; slug: string }[]; whatsappHref: string }) {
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

  const rail = (title: string, cards: ProductCardData[], heading?: React.ReactNode, href = "/shop", linkLabel = "Shop all") =>
    cards.length > 0 && (
      <div className="mt-16 md:mt-24">
        <ProductRail title={title} heading={heading} href={href} linkLabel={linkLabel}>
          {cards.map((p, i) => (
            <li key={p.id}>
              <ProductCard product={p} index={i} reveal={false} />
            </li>
          ))}
        </ProductRail>
      </div>
    );

  if (rows.length === 0) {
    return (
      <div>
        <div className="gutter mt-10 md:mt-14">
          <h1 className="text-center font-display text-3xl md:text-5xl">Your bag</h1>
          {undoNote && <div className="mx-auto mt-8 max-w-2xl">{undoNote}</div>}
          <div className="py-12 text-center md:py-16">
            <p className="font-display text-xl text-balance md:text-2xl">Your bag is empty</p>
            <p className="mx-auto mt-4 max-w-md text-base text-pretty text-ink-soft">
              {gone > 0 ? "Some pieces you added are no longer available. " : ""}Find something you love, then come back here to check out.
            </p>
            <p className="mt-8">
              <Link href="/shop" className="btn">
                Continue shopping
              </Link>
            </p>
          </div>
        </div>
        {rail("New in", oneEach(newest, new Set()).slice(0, 8))}
      </div>
    );
  }

  const subtotal = rows.reduce((sum, r) => sum + (priced(r.product) ? r.product.priceNgn * Math.min(r.line.qty, Math.max(r.stock, 0)) : 0), 0);
  const unpriced = rows.some((r) => !priced(r.product));
  const short = rows.some((r) => r.stock < r.line.qty);
  const count = rows.reduce((n, r) => n + r.line.qty, 0);
  const blocked = unpriced || short;

  // Under the bag: the first bag collection's other pieces, or other styles from the bag's departments.
  const collection = collections.find((c) => rows.some((r) => r.product.collections.includes(c.slug)));
  const taken = new Set(rows.map((r) => styleOf(r.product)));
  const fromCollection = collection ? oneEach(newest.filter((p) => p.collections.includes(collection.slug)), new Set(taken)).slice(0, 8) : [];
  const departments = new Set(rows.map((r) => r.product.department));
  const suggestions = oneEach([...newest.filter((p) => departments.has(p.department)), ...newest], new Set(taken)).slice(0, 8);

  const qtyBox = (line: BagLine, product: ProductCardData, stock: number) => (
    <div className="flex items-center gap-3">
      <div className="flex h-11 items-center rounded-[var(--radius-card)] border border-ink/20" role="group" aria-label={`Quantity of ${product.name}, size ${line.size}`}>
        <button
          type="button"
          className="grid h-full w-9 cursor-pointer place-items-center text-lg text-ink-soft transition-colors hover:text-ink disabled:cursor-default disabled:text-ink/20"
          aria-label="One fewer"
          disabled={line.qty <= 1}
          onClick={() => setBagQty(line.productId, line.size, line.qty - 1)}
        >
          −
        </button>
        <span className="w-6 text-center tabular-nums" aria-live="polite">
          {line.qty}
        </span>
        <button
          type="button"
          className="grid h-full w-9 cursor-pointer place-items-center text-lg text-ink-soft transition-colors hover:text-ink disabled:cursor-default disabled:text-ink/20"
          aria-label="One more"
          disabled={line.qty >= stock}
          onClick={() => setBagQty(line.productId, line.size, line.qty + 1)}
        >
          +
        </button>
      </div>
      <button
        type="button"
        className="grid h-11 w-11 cursor-pointer place-items-center rounded-full text-ink-soft transition-colors hover:bg-sand hover:text-ink"
        aria-label={`Remove ${product.name}, size ${line.size}`}
        onClick={() => remove(line, product.name)}
      >
        <TrashIcon />
      </button>
    </div>
  );

  return (
    <div>
      <div className="gutter mt-10 md:mt-14">
        <div className="mx-auto grid max-w-[90rem] gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,27rem)] lg:gap-16">
          <div>
            <div className="flex items-end justify-between gap-6">
              <h1 className="font-display text-3xl md:text-5xl">
                Your bag
                <sup className="ml-1 align-super font-sans text-base tracking-normal tabular-nums" aria-hidden="true">
                  {count}
                </sup>
                <span className="sr-only">
                  , {count} {count === 1 ? "piece" : "pieces"}
                </span>
              </h1>
              <Link href="/shop" className="text-link label mb-2 max-lg:hidden">
                Continue shopping
              </Link>
            </div>

            <div className={`label mt-8 grid grid-cols-[minmax(0,1fr)_auto] gap-4 border-b border-ink/15 pb-3 text-ink-soft md:mt-10 ${COLS}`} aria-hidden="true">
              <span>Product</span>
              <span className="max-md:hidden">Price</span>
              <span className="max-md:hidden">Quantity</span>
              <span className="text-right">Total</span>
            </div>

            <ul>
              {rows.map(({ line, product, stock }) => {
                const colour = colourOf(product);
                const photo = product.image;
                return (
                  <li key={`${line.productId}-${line.size}`} className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-b border-ink/10 py-6 ${COLS}`}>
                    <div className="flex min-w-0 gap-4 md:gap-5">
                      <Link
                        href={`/product/${product.slug}`}
                        className="card-studio relative block aspect-[5/7] w-20 shrink-0 self-start overflow-hidden rounded-card md:w-24"
                        tabIndex={-1}
                        aria-hidden="true"
                      >
                        {photo && cloudinaryEnabled && (
                          <span className={`absolute ${isCutout(photo.publicId) ? "inset-x-[6%] top-[5%] bottom-0" : "inset-0"}`}>
                            <CldImage publicId={photo.publicId} alt="" sizes="6rem" className={isCutout(photo.publicId) ? "object-contain object-bottom" : "object-cover object-top"} />
                          </span>
                        )}
                      </Link>
                      <div className="min-w-0 self-center">
                        <h2 className="text-xs leading-snug font-semibold tracking-[0.04em] text-pretty uppercase">
                          <Link href={`/product/${product.slug}`} className="hover:underline">
                            {product.name}
                          </Link>
                        </h2>
                        <p className="mt-1.5 text-sm tabular-nums md:hidden">
                          <Price ngn={product.priceNgn} tags={product.tags} />
                        </p>
                        <p className="mt-1.5 text-sm text-ink-soft">
                          Size {line.size}
                          {colour && (
                            <>
                              <span aria-hidden="true" className="mx-2">
                                ·
                              </span>
                              {colour}
                            </>
                          )}
                        </p>
                        {stock < 1 ? (
                          <p className="mt-2 text-sm text-vermilion">This size has sold out. Remove it to check out.</p>
                        ) : stock < line.qty ? (
                          <p className="mt-2 text-sm text-vermilion">Only {stock} left in this size. Lower the quantity to check out.</p>
                        ) : stock <= 3 ? (
                          <p className="mt-2 text-sm text-ink-soft">Only {stock} left in this size.</p>
                        ) : null}
                        <div className="mt-3 md:hidden">{qtyBox(line, product, stock)}</div>
                        <button type="button" className="text-link mt-3 cursor-pointer text-sm text-ink-soft hover:text-ink" onClick={() => saveForLater(line, product)}>
                          Save for later
                        </button>
                      </div>
                    </div>
                    <p className="text-sm tabular-nums max-md:hidden">
                      <Price ngn={product.priceNgn} tags={product.tags} />
                    </p>
                    <div className="max-md:hidden">{qtyBox(line, product, stock)}</div>
                    <p className="self-start text-right text-sm tabular-nums md:self-center">
                      <Price ngn={product.priceNgn * line.qty} tags={product.tags} />
                    </p>
                  </li>
                );
              })}
            </ul>
            {undoNote}
          </div>

          <aside aria-labelledby="summary-h" className="h-fit rounded-card bg-sand p-6 md:p-8 lg:sticky lg:top-28">
            <h2 id="summary-h" className="sr-only">
              Summary
            </h2>
            <div className="flex items-baseline justify-between gap-4">
              <p className="font-display text-xl md:text-2xl">Subtotal</p>
              <p className="text-xl tabular-nums md:text-2xl">{formatIn(subtotal, currency)}</p>
            </div>
            <p className="mt-2 text-sm text-pretty">
              <Link href="/shipping-returns" className="text-link">
                Delivery
              </Link>{" "}
              is worked out at checkout.
            </p>
            {currency.code !== "NGN" && <p className="mt-2 text-sm text-ink-soft">Shown in {currency.code} for reference. You will be charged in naira.</p>}
            {unpriced && <p className="mt-3 text-sm text-vermilion">One of these pieces has no price yet, so it is not in the subtotal.</p>}
            {short && <p className="mt-3 text-sm text-vermilion">Please adjust the pieces marked in red before checking out.</p>}

            <details className="group mt-6 border-y border-ink/15">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 text-base [&::-webkit-details-marker]:hidden">
                Order note
                <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden="true">
                  <path d="M5 12h14" />
                  <path d="M12 5v14" className="origin-center transition-transform duration-[var(--dur-ui)] group-open:scale-y-0" />
                </svg>
              </summary>
              <div className="pb-5">
                <label htmlFor="order-note" className="sr-only">
                  Order note
                </label>
                <textarea
                  id="order-note"
                  rows={3}
                  maxLength={500}
                  className="field min-h-24"
                  placeholder="A gift message, or anything we should know about delivery"
                  ref={(el) => {
                    if (el && !el.value) el.value = readOrderNote();
                  }}
                  onChange={(e) => writeOrderNote(e.target.value)}
                />
                <p className="mt-2 text-sm text-ink-soft">You can change it at checkout.</p>
              </div>
            </details>

            {blocked ? (
              <button type="button" className="btn mt-6 w-full" disabled>
                Checkout
              </button>
            ) : (
              <Link href="/checkout" className="btn mt-6 w-full">
                Checkout
              </Link>
            )}
            <p className="mt-5 text-center lg:hidden">
              <Link href="/shop" className="text-link label">
                Continue shopping
              </Link>
            </p>
            <p className="mt-5 text-center text-sm text-ink-soft">
              Questions?{" "}
              <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="text-link">
                Ask us on WhatsApp
              </a>
            </p>
          </aside>
        </div>
      </div>

      {collection && fromCollection.length > 0
        ? rail(collection.name, fromCollection, <><span className="font-accent text-[1.2em] leading-none">{collection.name}</span> Collection</>, `/collections/${collection.slug}`, "Shop the collection")
        : rail("You may also like", suggestions)}
    </div>
  );
}
