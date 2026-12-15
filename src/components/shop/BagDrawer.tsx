"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { bagPieces, type BagPiece } from "@/app/bag/actions";
import { CldImage } from "@/components/brand/CldImage";
import { BAG_ADDED, BAG_OPEN, setBagQty, useBag } from "@/lib/bag";
import { cloudinaryEnabled } from "@/lib/cloudinary";
import { formatIn, Price, useCurrency } from "@/lib/currency";
import { knownPrice } from "@/lib/price";

type Added = { productId: string; size: string; name: string; qty: number };

/**
 * The bag, sliding in from the right after Add to bag (owner, 13 Dec 2026, after neimil.com).
 * A native modal dialog: focus stays inside, Escape and the backdrop close it, the page behind
 * does not scroll. Prices shown here are for display; checkout reprices from the database.
 * Not opened on the bag and checkout pages, where the bag is already in view.
 */
export function BagDrawer() {
  const ref = useRef<HTMLDialogElement>(null);
  const lines = useBag();
  const currency = useCurrency();
  const pathname = usePathname();
  const [pieces, setPieces] = useState<Record<string, BagPiece>>({});
  const [added, setAdded] = useState<Added | null>(null);

  // Open after an add, anywhere but the bag and checkout pages.
  useEffect(() => {
    const onAdded = (e: Event) => {
      if (pathname === "/cart" || pathname.startsWith("/checkout")) return;
      // The "Choose options" panel says "Added" itself: do not cover it.
      if (document.querySelector(".quick-drawer[open]")) return;
      setAdded((e as CustomEvent<Added>).detail ?? null);
      const d = ref.current;
      if (d && !d.open) d.showModal();
    };
    // The header's bag icon: open without the "Added" line (the bag page itself is never covered).
    const onOpen = (e: Event) => {
      if (pathname === "/cart" || pathname.startsWith("/checkout")) return;
      e.preventDefault();
      setAdded(null);
      const d = ref.current;
      if (d && !d.open) d.showModal();
    };
    window.addEventListener(BAG_ADDED, onAdded);
    window.addEventListener(BAG_OPEN, onOpen);
    return () => {
      window.removeEventListener(BAG_ADDED, onAdded);
      window.removeEventListener(BAG_OPEN, onOpen);
    };
  }, [pathname]);

  // Close when the page changes (View bag, Checkout or a product link).
  useEffect(() => {
    ref.current?.close();
  }, [pathname]);

  // Fetch name, photo, price and stock for pieces we have not seen yet.
  const missing = useMemo(() => lines.map((l) => l.productId).filter((id) => !pieces[id]), [lines, pieces]);
  useEffect(() => {
    if (missing.length === 0) return;
    let live = true;
    bagPieces(missing)
      .then((found) => {
        if (live && found.length) setPieces((prev) => ({ ...prev, ...Object.fromEntries(found.map((p) => [p.id, p])) }));
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [missing]);

  const rows = lines.map((line) => ({ line, piece: pieces[line.productId] }));
  const count = lines.reduce((n, l) => n + l.qty, 0);
  const subtotal = rows.reduce((s, r) => s + (r.piece ? (knownPrice(r.piece.priceNgn, r.piece.tags) ?? 0) * r.line.qty : 0), 0);
  const close = () => ref.current?.close();

  return (
    <dialog
      ref={ref}
      aria-labelledby="bag-drawer-title"
      className="bag-drawer"
      onClick={(e) => {
        // A click on the backdrop (the dialog element itself, outside the panel) closes it.
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="flex h-full flex-col">
        <div className="flex items-start justify-between gap-4 px-6 pt-6 pb-4 md:px-8 md:pt-8">
          <h2 id="bag-drawer-title" className="font-display text-2xl">
            Your bag{" "}
            <sup className="font-sans text-base tracking-normal tabular-nums" aria-label={`${count} ${count === 1 ? "item" : "items"}`}>
              {count}
            </sup>
          </h2>
          <button type="button" onClick={close} aria-label="Close the bag" className="-mt-2 -mr-3 grid h-11 w-11 cursor-pointer place-items-center rounded-full transition-colors hover:bg-sand">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden="true">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>

        <p role="status" className="px-6 text-base text-ink-soft md:px-8">
          {added ? `Added: ${added.name}, size ${added.size}${added.qty > 1 ? ` × ${added.qty}` : ""}.` : ""}
        </p>

        {rows.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <p className="font-display text-xl">Your bag is empty</p>
            <Link href="/shop" className="text-link label mt-6 inline-block" onClick={close}>
              Continue shopping
            </Link>
          </div>
        ) : (
          <ul className="mt-4 flex-1 divide-y divide-ink/10 overflow-y-auto overscroll-contain border-t border-ink/10 px-6 md:px-8">
            {rows.map(({ line, piece }) => {
              const stock = piece?.sizes.find((s) => s.size === line.size)?.stock;
              const max = Math.min(10, stock ?? 10);
              const isNew = added && added.productId === line.productId && added.size === line.size;
              return (
                <li key={`${line.productId}-${line.size}`} className="flex gap-4 py-5">
                  <Link href={`/product/${line.slug}`} tabIndex={-1} aria-hidden="true" className="card-studio relative block h-30 w-20 shrink-0 overflow-hidden">
                    {line.image && cloudinaryEnabled && <CldImage publicId={line.image} alt="" sizes="5rem" className="object-contain object-bottom" />}
                  </Link>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <Link href={`/product/${line.slug}`} className="leading-snug text-pretty hover:underline">
                        {piece?.name ?? line.name}
                      </Link>
                      <span className="shrink-0 tabular-nums">{piece ? <Price ngn={piece.priceNgn * line.qty} tags={piece.tags} /> : null}</span>
                    </div>
                    <p className="mt-1 text-base text-ink-soft">
                      Size {line.size}
                      {isNew && <span className="text-emerald"> · just added</span>}
                    </p>
                    {stock !== undefined && stock < line.qty && <p className="mt-1 text-base text-vermilion">Only {stock} left in this size</p>}
                    <div className="mt-3 flex items-center gap-4">
                      <div className="flex h-11 items-center overflow-hidden rounded-full border border-ink/30" role="group" aria-label={`Quantity of ${line.name}, size ${line.size}`}>
                        <button
                          type="button"
                          className="grid h-full w-11 cursor-pointer place-items-center text-xl transition-colors hover:bg-sand disabled:cursor-default disabled:text-ink/25 disabled:hover:bg-transparent"
                          aria-label="One fewer"
                          disabled={line.qty <= 1}
                          onClick={() => setBagQty(line.productId, line.size, line.qty - 1)}
                        >
                          −
                        </button>
                        <span className="w-8 text-center tabular-nums" aria-live="polite">
                          {line.qty}
                        </span>
                        <button
                          type="button"
                          className="grid h-full w-11 cursor-pointer place-items-center text-xl transition-colors hover:bg-sand disabled:cursor-default disabled:text-ink/25 disabled:hover:bg-transparent"
                          aria-label="One more"
                          disabled={line.qty >= max}
                          onClick={() => setBagQty(line.productId, line.size, line.qty + 1)}
                        >
                          +
                        </button>
                      </div>
                      <button type="button" className="text-link label tap cursor-pointer" onClick={() => setBagQty(line.productId, line.size, 0)}>
                        Remove<span className="sr-only">: {line.name}, size {line.size}</span>
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {rows.length > 0 && (
          <div className="border-t border-ink/10 px-6 pt-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] md:px-8 md:pb-8">
            <div className="flex items-baseline justify-between gap-4">
              <span className="font-display text-lg">Subtotal</span>
              <span className="text-xl font-medium tabular-nums">{formatIn(subtotal, currency)}</span>
            </div>
            <p className="mt-1 text-base text-ink-soft">Delivery is worked out at checkout.</p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <Link href="/cart" className="btn btn-outline px-4" onClick={close}>
                View bag
              </Link>
              <Link href="/checkout" className="btn px-4" onClick={close}>
                Checkout
              </Link>
            </div>
          </div>
        )}
      </div>
    </dialog>
  );
}
