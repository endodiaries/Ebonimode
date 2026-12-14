"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { CldImage } from "@/components/brand/CldImage";

type Photo = { publicId: string; alt: string };
const isCutout = (id: string) => id.startsWith("site/product-cutouts/");

/**
 * Product photos, after neimil.com (owner, 14 Dec 2026). Larger screens: the photos stay in
 * place while the details beside them scroll (owner's request); two 5:7 photos show side by
 * side, sized to fit the screen, and the arrows (or a sideways swipe) bring the next ones.
 * Phones: one photo at a time, edge to edge. A thin line beneath shows where you are.
 * Click or tap a photo to zoom.
 */
export function Gallery({ images }: { images: Photo[] }) {
  const [view, setView] = useState({ first: 0, perView: 1 });
  const rail = useRef<HTMLUListElement>(null);
  const count = images.length;

  // Which photos are in view, from the scroll position.
  const measure = () => {
    const el = rail.current;
    const first = el?.firstElementChild as HTMLElement | null;
    if (!el || !first) return;
    const step = first.offsetWidth + parseFloat(getComputedStyle(el).columnGap || "0");
    const perView = Math.max(1, Math.min(count, Math.round((el.clientWidth + 1) / step)));
    const at = Math.max(0, Math.min(count - perView, Math.round(el.scrollLeft / step)));
    setView((v) => (v.first === at && v.perView === perView ? v : { first: at, perView }));
  };
  useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count]);

  if (count === 0) return <div className="aspect-[4/5] bg-sand" />;
  const single = count === 1;
  const go = (dir: 1 | -1) => {
    const el = rail.current;
    const first = el?.firstElementChild as HTMLElement | null;
    if (!el || !first) return;
    const step = first.offsetWidth + parseFloat(getComputedStyle(el).columnGap || "0");
    el.scrollBy({ left: dir * step * view.perView, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  const atStart = view.first <= 0;
  const atEnd = view.first + view.perView >= images.length;
  const arrow = "absolute top-1/2 z-10 hidden h-11 w-11 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-white/90 text-ink transition-opacity hover:bg-white disabled:pointer-events-none disabled:opacity-0 md:grid";

  return (
    <div className="md:sticky md:top-[calc(var(--header-h)+1rem)] md:self-start">
      <div className="relative">
        <ul
          ref={rail}
          onScroll={measure}
          aria-label="Photos"
          className="-mx-[var(--gutter)] flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] md:mx-0 md:gap-2 [&::-webkit-scrollbar]:hidden"
        >
          {images.map((img, i) => (
            <li
              key={img.publicId}
              className={`w-full shrink-0 snap-start ${
                single
                  ? "md:mx-auto md:w-[min(100%,calc((100dvh-var(--header-h)-4rem)*5/7))]"
                  : "md:w-[min(calc(50%-0.25rem),calc((100dvh-var(--header-h)-4rem)*5/7))]"
              }`}
            >
              <ZoomPhoto photo={img} priority={i === 0} label={`Photo ${i + 1} of ${images.length}`} />
            </li>
          ))}
        </ul>
        {!single && (
          <>
            <button type="button" className={`${arrow} left-3`} onClick={() => go(-1)} disabled={atStart} aria-label="Previous photos">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                <path d="m15 6-6 6 6 6" />
              </svg>
            </button>
            <button type="button" className={`${arrow} right-3`} onClick={() => go(1)} disabled={atEnd} aria-label="Next photos">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                <path d="m9 6 6 6-6 6" />
              </svg>
            </button>
          </>
        )}
      </div>

      {!single && images.length > view.perView && (
        <div className="-mx-[var(--gutter)] mt-0 h-[3px] bg-ink/10 md:mx-0 md:mt-3" aria-hidden="true">
          <div
            className="h-full bg-ink transition-transform duration-[var(--dur-ui)] ease-entrance"
            style={{ width: `${(100 * view.perView) / images.length}%`, transform: `translateX(${(view.first / view.perView) * 100}%)` }}
          />
        </div>
      )}
    </div>
  );
}

/** One photo that zooms in place and follows the pointer. */
function ZoomPhoto({ photo, priority, label }: { photo: Photo; priority: boolean; label: string }) {
  const [zoom, setZoom] = useState(false);
  const [origin, setOrigin] = useState("50% 50%");
  const cutout = isCutout(photo.publicId);

  const follow = (e: PointerEvent<HTMLButtonElement>) => {
    if (!zoom) return;
    const r = e.currentTarget.getBoundingClientRect();
    setOrigin(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`);
  };

  return (
    <button
      type="button"
      onClick={() => setZoom((z) => !z)}
      onPointerMove={follow}
      onPointerLeave={(e) => e.pointerType === "mouse" && setZoom(false)}
      aria-label={`${label}: ${zoom ? "zoom out" : "zoom in"}`}
      aria-pressed={zoom}
      className={`relative block aspect-[4/5] w-full overflow-hidden bg-sand md:aspect-[5/7] md:rounded-card ${zoom ? "cursor-zoom-out" : "cursor-zoom-in"}`}
    >
      <span
        className="absolute inset-0 transition-transform duration-[var(--dur-section)] ease-entrance"
        style={{ transform: zoom ? "scale(2.2)" : "none", transformOrigin: origin } as CSSProperties}
      >
        <span className={`absolute ${cutout ? "inset-x-[6%] top-[4%] bottom-0" : "inset-0"}`}>
          <CldImage
            publicId={photo.publicId}
            alt={photo.alt}
            sizes="(min-width: 768px) 28vw, 100vw"
            priority={priority}
            className={cutout ? "object-contain object-bottom" : "object-cover object-top"}
          />
        </span>
      </span>
    </button>
  );
}
