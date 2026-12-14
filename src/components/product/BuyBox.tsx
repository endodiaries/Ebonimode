"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useRef, useState, type ReactNode } from "react";
import { HeartIcon } from "@/components/icons";
import { saveWishlistChange } from "@/app/actions";
import { addToBag } from "@/lib/bag";
import { knownPrice } from "@/lib/price";
import { NotifyMe } from "./NotifyMe";
import { Price } from "@/lib/currency";
import type { ProductCardData } from "@/lib/data/home";
import type { SizeGuide } from "@/lib/data/product";
import { toggleWishlist, useWishlist } from "@/lib/wishlist";
import { FitFinder } from "./FitFinder";

const LOW_STOCK = 3;

/** Size choice, Add to Bag (the one primary button), wishlist, WhatsApp order and the size guide. */
export function BuyBox({
  product,
  sizeGuide,
  whatsappHref,
  colourPicker,
}: {
  product: ProductCardData;
  sizeGuide: SizeGuide | null;
  whatsappHref: string;
  /** The colourways, shown under the sizes as on the reference shop page. */
  colourPicker?: ReactNode;
}) {
  const router = useRouter();
  const wanted = useSearchParams().get("size");
  const startSize = product.sizes.find((s) => s.size === wanted && s.stock > 0)?.size ?? null;
  const [size, setSize] = useState<string | null>(startSize);
  const [qty, setQty] = useState(1);
  const [message, setMessage] = useState<{ tone: "ok" | "warn"; text: string } | null>(null);
  const saved = useWishlist().includes(product.id);
  const dialog = useRef<HTMLDialogElement>(null);

  const chosen = product.sizes.find((s) => s.size === size);
  // Never offer more than the chosen size has in stock (10 at most before a size is chosen).
  const maxQty = Math.max(1, Math.min(10, chosen?.stock ?? 10));
  const pick = (v: string) => {
    setSize(v);
    setQty(1);
    setMessage(null);
  };
  const hasSizes = product.sizes.length > 0;
  const allSoldOut = hasSizes && product.sizes.every((s) => s.stock < 1);

  const add = () => {
    if (!chosen) {
      setMessage({ tone: "warn", text: "Choose a size first." });
      return;
    }
    const ok = addToBag(
      { productId: product.id, slug: product.slug, name: product.name, size: chosen.size, image: product.image?.publicId ?? null },
      chosen.stock,
      knownPrice(product.priceNgn, product.tags),
      Math.min(qty, maxQty),
    );
    setMessage(
      ok
        ? { tone: "ok", text: `Added to your bag: ${Math.min(qty, maxQty) > 1 ? `${Math.min(qty, maxQty)} × ` : ""}size ${chosen.size}.` }
        : { tone: "warn", text: "That is all we have in this size." },
    );
  };

  // Sizes below 8 or above 18 (women's) are made to order and arranged on WhatsApp.
  const madeToOrderLink = (s?: string) =>
    `${whatsappHref}?text=${encodeURIComponent(`Hello Ebonímode, I would like to order the ${product.name} in ${s ? `size ${s}` : "a made-to-order size"}.`)}`;

  return (
    <div>
      {hasSizes && (
        <fieldset>
          <div className="flex items-baseline justify-between gap-4">
            <legend className="label">Size{size ? `: ${size}` : ""}</legend>
            {sizeGuide && (
              <span className="flex gap-5">
                <FitFinder
                  guide={sizeGuide}
                  sizes={product.sizes}
                  madeToOrderLink={madeToOrderLink}
                  onPick={pick}
                />
                <button type="button" className="text-link label cursor-pointer" onClick={() => dialog.current?.showModal()}>
                  Size guide
                </button>
              </span>
            )}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {product.sizes.map((s) => {
              const out = s.stock < 1;
              return (
                <label
                  key={s.size}
                  className={`flex h-11 min-w-12 sm:min-w-14 items-center justify-center border px-3 text-xs tracking-[0.06em] uppercase transition-colors duration-[var(--dur-micro)] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 ${
                    out
                      ? "size-out cursor-not-allowed border-ink/15 text-ink/35"
                      : s.size === size
                        ? "cursor-pointer border-ink shadow-[inset_0_0_0_1px_var(--color-ink)]"
                        : "cursor-pointer border-ink/25 hover:border-ink"
                  }`}
                >
                  <input
                    type="radio"
                    name="size"
                    value={s.size}
                    checked={s.size === size}
                    disabled={out}
                    onChange={() => pick(s.size)}
                    className="sr-only"
                  />
                  {s.size}
                  {out && <span className="sr-only"> sold out</span>}
                </label>
              );
            })}
          </div>
          {chosen && chosen.stock > 0 && chosen.stock <= LOW_STOCK && <p className="mt-3 text-base text-vermilion">Only {chosen.stock} left</p>}
          {sizeGuide?.notes && <p className="mt-3 text-base text-ink-soft">{sizeGuide.notes}</p>}
          {product.department === "women" && (
            <p className="mt-2 text-base">
              <a href={madeToOrderLink()} target="_blank" rel="noopener noreferrer" className="text-link">
                Order a made-to-order size on WhatsApp
              </a>
            </p>
          )}
        </fieldset>
      )}

      {colourPicker && <div className={hasSizes ? "mt-8" : ""}>{colourPicker}</div>}

      <div className="mt-8 flex gap-3">
        {hasSizes && !allSoldOut && (
          <div role="group" aria-label="Quantity" className="flex h-12 shrink-0 items-center overflow-hidden rounded-full border border-ink/30">
            <button
              type="button"
              aria-label="One fewer"
              disabled={qty <= 1}
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              className="grid h-full w-11 cursor-pointer place-items-center text-xl transition-colors hover:bg-sand disabled:cursor-default disabled:text-ink/25 disabled:hover:bg-transparent"
            >
              −
            </button>
            <output aria-live="polite" aria-label={`Quantity ${qty}`} className="w-8 text-center text-base font-semibold tabular-nums">
              {qty}
            </output>
            <button
              type="button"
              aria-label="One more"
              disabled={qty >= maxQty}
              onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
              className="grid h-full w-11 cursor-pointer place-items-center text-xl transition-colors hover:bg-sand disabled:cursor-default disabled:text-ink/25 disabled:hover:bg-transparent"
            >
              +
            </button>
          </div>
        )}
        <button type="button" className="btn min-w-0 flex-1 max-sm:px-4" onClick={() => add()} disabled={!hasSizes || allSoldOut}>
          {!hasSizes ? "Sizes to come" : allSoldOut ? "Sold out" : "Add to bag"}
        </button>
        <button
          type="button"
          aria-pressed={saved}
          aria-label={`${saved ? "Remove" : "Save"} ${product.name} ${saved ? "from" : "to"} wishlist`}
          onClick={() => {
            toggleWishlist(product.id);
            void saveWishlistChange(product.id, !saved);
          }}
          className="flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-full border border-ink/30 transition-colors hover:border-ink"
        >
          <HeartIcon size={20} fill={saved ? "currentColor" : "none"} className={saved ? "text-crimson" : ""} />
        </button>
      </div>
      {hasSizes && !allSoldOut && (
        <button
          type="button"
          className="btn btn-outline mt-3 w-full"
          onClick={() => {
            // Straight to checkout, even if this size was already in the bag.
            add();
            if (chosen) router.push("/checkout");
          }}
        >
          Buy it now
        </button>
      )}
      {allSoldOut && <NotifyMe productId={product.id} sizes={product.sizes.map((s) => s.size)} />}
      <p aria-live="polite" className={`mt-3 min-h-6 text-base ${message?.tone === "warn" ? "text-vermilion" : "text-emerald"}`}>
        {message?.text}
        {message?.tone === "ok" && (
          <>
            {" "}
            <Link href="/cart" className="text-link">
              View bag
            </Link>
          </>
        )}
      </p>

      {/* Phones: Add to bag stays in reach above the tab bar */}
      {hasSizes && !allSoldOut && (
        <div className="gutter fixed inset-x-0 bottom-[var(--tabbar-h)] z-30 flex items-center gap-3 border-t border-ink/10 bg-ivory py-3 md:hidden">
          <p className="min-w-0 flex-1 truncate text-base font-semibold">
            <Price ngn={product.priceNgn} tags={product.tags} />
            {size ? ` · size ${size}` : ""}
          </p>
          <button type="button" className="btn" onClick={() => add()}>
            Add to bag
          </button>
        </div>
      )}

      {sizeGuide && (
        <dialog
          ref={dialog}
          aria-labelledby="size-guide-title"
          className="m-auto w-[min(56rem,calc(100vw-2rem))] bg-ivory p-0 text-ink backdrop:bg-ink/50"
          onClick={(e) => {
            if (e.target === e.currentTarget) e.currentTarget.close();
          }}
        >
          <div className="p-6 md:p-10">
            <div className="flex items-start justify-between gap-6">
              <h2 id="size-guide-title" className="font-display text-3xl md:text-4xl">
                {sizeGuide.name}
              </h2>
              <button type="button" className="text-link label cursor-pointer" onClick={() => dialog.current?.close()}>
                Close
              </button>
            </div>
            <p className="mt-2 text-base text-ink-soft">Measurements in {sizeGuide.unit === "in" ? "inches" : sizeGuide.unit}.</p>
            <div className="mt-6 overflow-x-auto">
              <table className="w-full border-collapse text-left text-base">
                <thead>
                  <tr>
                    {sizeGuide.columns.map((c) => (
                      <th key={c} scope="col" className="label border-b border-ink py-3 pr-5 whitespace-nowrap">
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {sizeGuide.rows.map((row, r) => (
                    <tr key={r}>
                      {row.map((cell, c) =>
                        c === 0 ? (
                          <th key={c} scope="row" className="border-b border-ink/10 py-3 pr-5 font-semibold whitespace-nowrap">
                            {cell}
                          </th>
                        ) : (
                          <td key={c} className="border-b border-ink/10 py-3 pr-5 tabular-nums whitespace-nowrap">
                            {cell ?? "–"}
                          </td>
                        ),
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {sizeGuide.notes && <p className="mt-6 text-base text-ink-soft">{sizeGuide.notes}</p>}
          </div>
        </dialog>
      )}
    </div>
  );
}
