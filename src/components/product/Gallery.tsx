"use client";

import { useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { CldImage } from "@/components/brand/CldImage";

type Photo = { publicId: string; alt: string };
const isCutout = (id: string) => id.startsWith("site/product-cutouts/");

/**
 * Product photos, after neimil.com (owner, 14 Dec 2026): larger screens show every photo
 * (5:7), two side by side, 8px apart; phones swipe through them one at a time, edge to edge,
 * with a thin progress line beneath. Click or tap a photo to zoom.
 */
export function Gallery({ images }: { images: Photo[] }) {
  const [shown, setShown] = useState(0);
  const rail = useRef<HTMLUListElement>(null);
  if (images.length === 0) return <div className="aspect-[4/5] bg-sand" />;
  const single = images.length === 1;

  // Phones: work out which photo is in view from the scroll position.
  const onScroll = () => {
    const first = rail.current?.firstElementChild as HTMLElement | null;
    if (!rail.current || !first) return;
    setShown(Math.min(images.length - 1, Math.round(rail.current.scrollLeft / first.offsetWidth)));
  };

  return (
    <div>
      <ul
        ref={rail}
        onScroll={onScroll}
        aria-label="Photos"
        className={`-mx-[var(--gutter)] flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] md:mx-0 md:grid md:snap-none md:gap-2 md:overflow-visible [&::-webkit-scrollbar]:hidden ${
          single ? "md:grid-cols-1" : "md:grid-cols-2"
        }`}
      >
        {images.map((img, i) => (
          <li key={img.publicId} className={`shrink-0 snap-start ${single ? "w-full md:mx-auto md:max-w-[40rem]" : "w-full md:w-auto"}`}>
            <ZoomPhoto photo={img} priority={i === 0} label={`Photo ${i + 1} of ${images.length}`} />
          </li>
        ))}
      </ul>

      {!single && (
        <div className="-mx-[var(--gutter)] h-[3px] bg-ink/10 md:hidden" aria-hidden="true">
          <div
            className="h-full bg-ink transition-transform duration-[var(--dur-ui)] ease-entrance"
            style={{ width: `${100 / images.length}%`, transform: `translateX(${shown * 100}%)` }}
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
