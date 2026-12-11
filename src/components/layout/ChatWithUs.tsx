"use client";

import { usePathname } from "next/navigation";

/**
 * A quiet "Chat with us" link to WhatsApp, fixed bottom-right on larger screens. Phones reach
 * WhatsApp from the menu, the bag and the product page, so the tab bar stays uncluttered.
 * Hidden where it would get in the way: checkout and the order page.
 */
export function ChatWithUs({ href }: { href: string }) {
  const path = usePathname();
  if (path.startsWith("/checkout") || path.startsWith("/order") || path.startsWith("/admin")) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="fixed right-6 bottom-6 z-30 hidden min-h-11 items-center border border-ink/15 bg-ivory px-4 text-base text-ink transition-colors duration-150 hover:border-emerald hover:text-emerald-deep md:inline-flex"
    >
      Chat with us<span className="sr-only"> on WhatsApp (opens in a new tab)</span>
    </a>
  );
}
