"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CldImage } from "@/components/brand/CldImage";
import { addToBag } from "@/lib/bag";
import { cloudinaryEnabled } from "@/lib/cloudinary";
import { Price } from "@/lib/currency";
import type { ProductCardData } from "@/lib/data/home";
import { knownPrice } from "@/lib/price";
import { QUICK_ADD_OPEN, type QuickAddRequest } from "@/lib/quick-add";

const isCutout = (id: string) => id.startsWith("site/product-cutouts/");

/**
 * "Choose options" (owner, 15 Dec 2026, after neimil.com): picking a size in a product card's
 * quick add opens this panel from the right, with that size chosen, the piece's photos, name,
 * price and colours, then Add to bag and Buy it now. Adding keeps the panel open with a note
 * (the bag drawer does not open over it). One panel serves every card on the page.
 */
export function QuickAddDrawer() {
  const ref = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const pathname = usePathname();
  const [product, setProduct] = useState<ProductCardData | null>(null);
  const [size, setSize] = useState<string | null>(null);
  const [message, setMessage] = useState<{ tone: "ok" | "warn"; text: string } | null>(null);

  useEffect(() => {
    const onOpen = (e: Event) => {
      const req = (e as CustomEvent<QuickAddRequest>).detail;
      if (!req?.product) return;
      const p = req.product;
      setProduct(p);
      // The size picked on the card; otherwise a piece with only one size left starts with it.
      const open = p.sizes.filter((s) => s.stock > 0);
      setSize(open.some((s) => s.size === req.size) ? req.size! : open.length === 1 ? open[0].size : null);
      setMessage(null);
      const d = ref.current;
      if (d && !d.open) d.showModal();
    };
    window.addEventListener(QUICK_ADD_OPEN, onOpen);
    return () => window.removeEventListener(QUICK_ADD_OPEN, onOpen);
  }, []);

  // Close when the page changes (the name, a colour or "Buy it now").
  useEffect(() => {
    ref.current?.close();
  }, [pathname]);

  const close = () => ref.current?.close();
  const chosen = product?.sizes.find((s) => s.size === size);
  const soldOut = Boolean(product && product.sizes.every((s) => s.stock < 1));
  const photos = product ? [product.image, product.altImage].filter((i): i is { publicId: string; alt: string } => Boolean(i)) : [];
  const colour = product?.colourways.find((c) => c.slug === product.slug)?.colour;

  /** Puts the chosen size in the bag; the panel stays open and says so. */
  const add = (): boolean => {
    if (!product) return false;
    if (!chosen) {
      setMessage({ tone: "warn", text: "Choose a size first." });
      return false;
    }
    const ok = addToBag(
      { productId: product.id, slug: product.slug, name: product.name, size: chosen.size, image: product.image?.publicId ?? null },
      chosen.stock,
      knownPrice(product.priceNgn, product.tags),
    );
    setMessage(ok ? { tone: "ok", text: `Added to your bag: size ${chosen.size}.` } : { tone: "warn", text: "That is all we have in this size." });
    return true;
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby="quick-add-title"
      className="quick-drawer"
      onClick={(e) => {
        // A click on the shade (the dialog element itself, outside the panel) closes it.
        if (e.target === e.currentTarget) close();
      }}
    >
      {product && (
        <div className="flex h-full flex-col overflow-y-auto overscroll-contain">
          <div className="flex items-start justify-between gap-4 px-6 pt-6 md:px-12 md:pt-10">
            <h2 id="quick-add-title" className="font-display text-3xl">
              Choose options
            </h2>
            <button type="button" onClick={close} aria-label="Close" className="-mt-1 -mr-3 grid h-11 w-11 cursor-pointer place-items-center rounded-full transition-colors hover:bg-sand">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden="true">
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
          </div>

          {photos.length > 0 && cloudinaryEnabled && (
            <ul
              aria-label="Photos"
              className="mt-6 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-6 px-6 [scrollbar-width:none] md:mt-8 md:scroll-px-12 md:px-12 [&::-webkit-scrollbar]:hidden"
            >
              {photos.map((ph, i) => (
                <li key={ph.publicId} className="w-[72%] shrink-0 snap-start sm:w-[calc(50%-0.375rem)]">
                  <span className="card-studio relative block aspect-[3/4] overflow-hidden rounded-card">
                    <span className={`absolute ${isCutout(ph.publicId) ? "inset-x-[2%] top-[3%] bottom-0" : "inset-0"}`}>
                      <CldImage
                        publicId={ph.publicId}
                        alt={i === 0 ? ph.alt : ""}
                        sizes="(min-width: 640px) 16rem, 72vw"
                        className={isCutout(ph.publicId) ? "object-contain object-bottom" : "object-cover object-top"}
                      />
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}

          <div className="flex-1 px-6 pt-8 pb-8 md:px-12 md:pb-10">
            <p className="text-lg leading-snug font-semibold tracking-[0.02em] uppercase">
              <Link href={`/product/${product.slug}`} className="underline decoration-1 underline-offset-[6px] hover:decoration-2">
                {product.name}
              </Link>
            </p>
            <p className="mt-3 text-lg tabular-nums">
              <Price ngn={product.priceNgn} tags={product.tags} />
            </p>

            <fieldset className="mt-8">
              <legend className="label">
                Size{size ? ": " : ""}
                {size && <span className="font-semibold">{size}</span>}
              </legend>
              <div className="mt-3 flex flex-wrap gap-2">
                {product.sizes.map((s) => {
                  const out = s.stock < 1;
                  return (
                    <label
                      key={s.size}
                      className={`flex h-11 min-w-12 items-center justify-center border px-3 text-xs tracking-[0.06em] uppercase transition-colors duration-[var(--dur-micro)] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 sm:min-w-14 ${
                        out
                          ? "size-out cursor-not-allowed border-ink/15 text-ink/35"
                          : s.size === size
                            ? "cursor-pointer border-ink shadow-[inset_0_0_0_1px_var(--color-ink)]"
                            : "cursor-pointer border-ink/25 hover:border-ink"
                      }`}
                    >
                      <input
                        type="radio"
                        name="quick-size"
                        value={s.size}
                        checked={s.size === size}
                        disabled={out}
                        onChange={() => {
                          setSize(s.size);
                          setMessage(null);
                        }}
                        className="sr-only"
                      />
                      {s.size}
                      {out && <span className="sr-only"> sold out</span>}
                    </label>
                  );
                })}
              </div>
              {chosen && chosen.stock > 0 && chosen.stock <= 3 && <p className="mt-3 text-base text-vermilion">Only {chosen.stock} left</p>}
            </fieldset>

            {product.colourways.length > 1 && (
              <div className="mt-6">
                <p className="label">
                  Colour: <span className="font-semibold">{colour}</span>
                </p>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {product.colourways.map((c) => (
                    <li key={c.slug}>
                      <Link
                        href={`/product/${c.slug}`}
                        aria-label={`${c.colour}${c.slug === product.slug ? " (this colour)" : ""}`}
                        aria-current={c.slug === product.slug ? "true" : undefined}
                        className="grid h-11 w-11 place-items-center border border-ink/20 transition-colors hover:border-ink aria-[current=true]:border-ink aria-[current=true]:shadow-[inset_0_0_0_1px_var(--color-ink)]"
                      >
                        <span className="block h-7 w-7" style={{ backgroundColor: c.hex ?? "transparent" }} />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <p aria-live="polite" className={`mt-5 min-h-6 text-base ${message?.tone === "ok" ? "text-emerald" : "text-vermilion"}`}>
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

            {soldOut ? (
              <Link href={`/product/${product.slug}`} className="btn btn-outline mt-2 w-full">
                Sold out: get notified
              </Link>
            ) : (
              <div className="mt-2 grid gap-3">
                <button type="button" className="btn w-full" onClick={() => add()}>
                  Add to bag
                </button>
                <button
                  type="button"
                  className="btn btn-outline w-full"
                  onClick={() => {
                    if (add()) router.push("/checkout");
                  }}
                >
                  Buy it now
                </button>
              </div>
            )}
            <p className="mt-6 text-center">
              <Link href={`/product/${product.slug}`} className="text-link label">
                View full details
              </Link>
            </p>
          </div>
        </div>
      )}
    </dialog>
  );
}
