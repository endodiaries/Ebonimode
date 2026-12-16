"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Scroll motion for the whole site (owner, 16 Dec 2026; GSAP ScrollTrigger, section 0.2):
 *
 * - `data-parallax` on a wide photo frame (overflow hidden): the photo is shown whole while you look
 *   at it, then eases into a slight zoom and drift as it scrolls away. Larger screens only.
 * - `data-drift` on a banner's words: they rise a little faster than the page as it scrolls away.
 * - `data-zoom` on a photo frame: its photo settles from a slight zoom to rest as it comes into view.
 *
 * Every photo is whole at rest, so full-body photos always show the person head to feet.
 *
 * Only the photo inside (`img` or `video`) moves, so hover zooms on the frame keep working. Scrubbed
 * transforms only, nothing pinned, native scrolling untouched. GSAP is loaded after the page has
 * loaded, never at all with reduced motion or Save-Data, and everything is rebuilt for each page
 * and for content that arrives later (a tab switch, "Load more").
 */
const TARGETS = "[data-parallax], [data-zoom], [data-drift]";
const media = (frame: Element) => frame.querySelectorAll<HTMLElement>("img, video");

export function ScrollMotion() {
  const pathname = usePathname();

  useEffect(() => {
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
    if (saveData || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let cancelled = false;
    let revert: (() => void) | undefined;
    let rebuild: (() => void) | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const start = () =>
      Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(([{ gsap }, { ScrollTrigger }]) => {
        if (cancelled) return;
        gsap.registerPlugin(ScrollTrigger);

        rebuild = () => {
          revert?.();
          if (!document.querySelector(TARGETS)) return;
          const mm = gsap.matchMedia();
          mm.add(
            { wide: "(min-width: 768px)", motion: "(prefers-reduced-motion: no-preference)" },
            (ctx) => {
              const { wide, motion } = ctx.conditions as { wide: boolean; motion: boolean };
              if (!motion) return;
              // Created top to bottom, so ScrollTrigger refreshes them in page order.
              document.querySelectorAll(TARGETS).forEach((frame) => {
                if (frame.hasAttribute("data-drift")) {
                  if (!wide) return;
                  const trigger = frame.closest("header, section") ?? frame.parentElement;
                  gsap.to(frame, { y: -72, ease: "none", scrollTrigger: { trigger, start: "top top", end: "bottom top", scrub: true } });
                  return;
                }
                const items = media(frame);
                if (items.length === 0) return;
                if (frame.hasAttribute("data-parallax")) {
                  if (!wide) return;
                  gsap.fromTo(
                    items,
                    { scale: 1, yPercent: 0 },
                    { scale: 1.08, yPercent: 3, ease: "none", scrollTrigger: { trigger: frame, start: "top top", end: "bottom top", scrub: true } },
                  );
                } else {
                  gsap.fromTo(
                    items,
                    { scale: 1.12 },
                    { scale: 1, ease: "none", scrollTrigger: { trigger: frame, start: "top bottom", end: "top 35%", scrub: 0.6 } },
                  );
                }
              });
            },
          );
          revert = () => mm.revert();
        };
        rebuild();
        // Photos and fonts settle the layout after load: measure again once they have.
        ScrollTrigger.refresh();
      });

    // New frames (a tab switch, "Load more", streamed sections): rebuild once things go quiet.
    const mo = new MutationObserver((records) => {
      const added = records.some((r) =>
        [...r.addedNodes].some((n) => n instanceof HTMLElement && (n.matches(TARGETS) || n.querySelector(TARGETS))),
      );
      if (!added || !rebuild) return;
      clearTimeout(timer);
      timer = setTimeout(() => rebuild?.(), 200);
    });
    mo.observe(document.body, { childList: true, subtree: true });

    // Keep GSAP out of the first load: start once the page has loaded and the browser is idle.
    const idle = (cb: () => void) => {
      if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(cb, { timeout: 1500 });
      else setTimeout(cb, 300);
    };
    const begin = () => idle(() => void start());
    if (document.readyState === "complete") begin();
    else window.addEventListener("load", begin, { once: true });

    return () => {
      cancelled = true;
      clearTimeout(timer);
      mo.disconnect();
      window.removeEventListener("load", begin);
      revert?.();
    };
  }, [pathname]);

  return null;
}
