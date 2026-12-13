"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * A photo that drifts a little slower than the page as it scrolls past (GSAP ScrollTrigger,
 * scrubbed, transform only). The photo is drawn `amount`% taller than its frame, so the edges
 * never show. GSAP is loaded only when a Parallax is on the page, and nothing moves on phones,
 * with reduced motion or with Save-Data on: the photo then simply sits still.
 *
 * Put it inside a positioned frame with overflow hidden; the children should fill it.
 */
export function Parallax({ children, amount = 8 }: { children: ReactNode; amount?: number }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (!el || saveData) return;
    let revert: (() => void) | undefined;
    let cancelled = false;
    Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(([{ gsap }, { ScrollTrigger }]) => {
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);
      // yPercent is measured against the photo's own (taller) height, so the travel is scaled to
      // stay inside the extra margin and an edge never shows.
      const travel = ((amount / 2) * 100) / (100 + amount);
      const mm = gsap.matchMedia();
      mm.add("(min-width: 768px) and (prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          el,
          { yPercent: -travel },
          { yPercent: travel, ease: "none", scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "bottom top", scrub: true } },
        );
      });
      revert = () => mm.revert();
    });
    return () => {
      cancelled = true;
      revert?.();
    };
  }, [amount]);

  return (
    <span ref={ref} className="absolute inset-x-0 block" style={{ top: `-${amount / 2}%`, bottom: `-${amount / 2}%` }}>
      {children}
    </span>
  );
}
