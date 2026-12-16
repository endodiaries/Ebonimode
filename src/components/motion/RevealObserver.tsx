"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

const PENDING = "[data-reveal]:not([data-revealed]), [data-reveal-children] > :not([data-revealed])";

/**
 * Reveals every `[data-reveal]` element once as it scrolls into view (fade up, see globals.css).
 * One shared observer for the whole site (it lives in the root layout). `data-reveal-children` on a
 * list or column reveals each of its children in turn, for rows of text on the content pages.
 * Set `style={{ "--i": n }}` on siblings for the 60ms stagger.
 * Elements added later (a tab switching a row's cards, "Load more") are picked up as they arrive.
 */
export function RevealObserver() {
  const pathname = usePathname();
  useEffect(() => {
    if (!("IntersectionObserver" in window)) {
      document.querySelectorAll<HTMLElement>(PENDING).forEach((el) => el.setAttribute("data-revealed", ""));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.setAttribute("data-revealed", "");
          io.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
    document.querySelectorAll<HTMLElement>(PENDING).forEach((el) => io.observe(el));

    const mo = new MutationObserver((records) => {
      for (const r of records) {
        r.addedNodes.forEach((node) => {
          if (!(node instanceof HTMLElement)) return;
          if (node.matches(PENDING)) io.observe(node);
          node.querySelectorAll<HTMLElement>(PENDING).forEach((el) => io.observe(el));
        });
      }
    });
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      mo.disconnect();
      io.disconnect();
    };
  }, [pathname]);
  return null;
}
