"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CldImage } from "@/components/brand/CldImage";
import { PlaceholderFigure } from "@/components/brand/PlaceholderFigure";
import { ProductMedia } from "@/components/product/ProductCard";
import { cloudinaryEnabled } from "@/lib/cloudinary";
import { Price } from "@/lib/currency";
import type { LookData } from "@/lib/data/home";
import { openQuickAdd } from "@/lib/quick-add";

const hasPhoto = (look: LookData) => cloudinaryEnabled && !look.image.startsWith("placeholder/");
const pieces = (n: number) => `${n} ${n === 1 ? "piece" : "pieces"}`;

const isCutout = (look: LookData) => look.image.startsWith("site/");

/**
 * The look's photo on the studio beige, like the homepage cards (owner, 17 Dec 2026): cut-outs
 * stand whole, head to feet, on the plain backdrop; any other photo fills the frame.
 */
function LookPhoto({ look, sizes, priority = false }: { look: LookData; sizes: string; priority?: boolean }) {
  if (!hasPhoto(look))
    return (
      <span className="absolute inset-0 flex items-end justify-center gap-[8%] opacity-30" aria-hidden="true">
        <PlaceholderFigure className="h-[88%] w-auto" />
        <PlaceholderFigure className="h-[92%] w-auto" />
      </span>
    );
  return isCutout(look) ? (
    <span className="absolute inset-x-[6%] top-[5%] bottom-0">
      <CldImage publicId={look.image} alt={look.title} sizes={sizes} priority={priority} className="object-contain object-bottom" />
    </span>
  ) : (
    <CldImage publicId={look.image} alt={look.title} sizes={sizes} priority={priority} className="object-cover" />
  );
}

/**
 * The Lookbook (owner, 17 Dec 2026): every look as a tall rounded photo, three to a row (two on
 * phones), its name and piece count beneath. Tapping a look opens a white panel from the right
 * with the photo, the story and its pieces (photo, name, price, Choose size, View piece), with
 * arrows to the previous and next look. A link to /lookbook#slug opens that look's panel.
 */
export function LookbookGallery({ looks }: { looks: LookData[] }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState<number | null>(null);
  const look = index === null ? null : looks[index];

  const open = (i: number) => {
    setIndex(i);
    history.replaceState(null, "", `#${looks[i].slug}`);
    const d = ref.current;
    if (d && !d.open) d.showModal();
  };
  const close = () => ref.current?.close();

  // A shared link to one look (/lookbook#slug) opens it straight away.
  useEffect(() => {
    const i = looks.findIndex((l) => `#${l.slug}` === window.location.hash);
    if (i < 0) return;
    const frame = requestAnimationFrame(() => open(i));
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-3 md:gap-y-14" data-reveal-children>
        {looks.map((l, i) => (
          <li key={l.slug} style={{ "--i": i % 3 } as React.CSSProperties}>
            <button
              type="button"
              onClick={() => open(i)}
              aria-haspopup="dialog"
              className="group block w-full cursor-pointer text-left"
            >
              <span
                className="card-studio relative block aspect-[2/3] overflow-hidden rounded-card"
                data-zoom
              >
                <span className="absolute inset-0 transition-transform duration-[900ms] ease-entrance group-hover:scale-[1.03]">
                  <LookPhoto look={l} sizes="(min-width: 768px) 31vw, 48vw" priority={i < 3} />
                </span>
                <span className="absolute top-3 left-3 rounded-full bg-white/90 px-3 py-1 text-sm text-ink tabular-nums">
                  Look {String(i + 1).padStart(2, "0")}
                </span>
              </span>
              <span className="mt-4 block text-base leading-snug text-balance group-hover:underline md:text-lg">{l.title}</span>
              <span className="mt-1 block text-sm text-ink-soft tabular-nums">{pieces(l.hotspots.length)}</span>
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={ref}
        aria-labelledby="look-title"
        className="quick-drawer"
        onClose={() => {
          setIndex(null);
          history.replaceState(null, "", window.location.pathname + window.location.search);
        }}
        onClick={(e) => {
          // A click on the shade (outside the panel) closes it.
          if (e.target === e.currentTarget) close();
        }}
      >
        {look && index !== null && (
          <div className="flex h-full flex-col overflow-y-auto overscroll-contain">
            <div className="flex items-center justify-between gap-4 px-6 pt-6 md:px-12 md:pt-10">
              <p className="text-sm text-ink-soft tabular-nums">
                Look {index + 1} of {looks.length}
              </p>
              <div className="-mr-3 flex items-center">
                <button
                  type="button"
                  onClick={() => setIndex((index - 1 + looks.length) % looks.length)}
                  aria-label="Previous look"
                  className="grid h-11 w-11 cursor-pointer place-items-center rounded-full transition-colors hover:bg-sand"
                >
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden="true">
                    <path d="M15 5l-7 7 7 7" />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={() => setIndex((index + 1) % looks.length)}
                  aria-label="Next look"
                  className="grid h-11 w-11 cursor-pointer place-items-center rounded-full transition-colors hover:bg-sand"
                >
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden="true">
                    <path d="M9 5l7 7-7 7" />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={close}
                  aria-label="Close"
                  className="grid h-11 w-11 cursor-pointer place-items-center rounded-full transition-colors hover:bg-sand"
                >
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden="true">
                    <path d="M6 6l12 12M18 6 6 18" />
                  </svg>
                </button>
              </div>
            </div>

            <div className="px-6 pt-4 md:px-12">
              <h2 id="look-title" className="font-display text-2xl text-balance md:text-3xl">
                {look.title}
              </h2>
              {look.description && <p className="mt-3 text-pretty text-ink-soft">{look.description}</p>}
            </div>

            <div className="px-6 pt-6 md:px-12">
              <div
                key={look.slug}
                className="card-studio relative mx-auto aspect-[2/3] w-full max-w-[22rem] overflow-hidden rounded-card md:max-w-[17rem]"
              >
                <LookPhoto look={look} sizes="22rem" />
              </div>
            </div>

            <div className="flex-1 px-6 pt-8 pb-10 md:px-12">
              <h3 className="text-base font-semibold">Shop the look</h3>
              <ul className="mt-4 divide-y divide-ink/15 border-y border-ink/15">
                {look.hotspots.map((h) => {
                  const href = `/product/${h.product.slug}`;
                  const soldOut = h.product.sizes.length > 0 && h.product.sizes.every((s) => s.stock < 1);
                  return (
                    <li key={h.id} className="flex items-center gap-4 py-4">
                      <Link
                        href={href}
                        tabIndex={-1}
                        aria-hidden="true"
                        className="card-studio relative block aspect-[3/4] w-20 shrink-0 overflow-hidden rounded-card md:w-24"
                      >
                        <ProductMedia product={h.product} sizes="6rem" />
                      </Link>
                      <div className="min-w-0 flex-1">
                        <Link href={href} className="block text-xs leading-snug font-semibold tracking-[0.04em] uppercase hover:underline">
                          {h.product.name}
                        </Link>
                        <p className="mt-1 text-xs tracking-[0.04em] uppercase tabular-nums">
                          <Price ngn={h.product.priceNgn} tags={h.product.tags} />
                        </p>
                        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
                          {soldOut ? (
                            <span className="text-sm text-ink-soft">Sold out</span>
                          ) : (
                            h.product.sizes.length > 0 && (
                              <button
                                type="button"
                                onClick={() => {
                                  close();
                                  openQuickAdd(h.product);
                                }}
                                aria-haspopup="dialog"
                                className="btn btn-outline min-h-11 px-5"
                              >
                                Choose size
                              </button>
                            )
                          )}
                          <Link href={href} className="text-link text-sm">
                            View piece
                          </Link>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
