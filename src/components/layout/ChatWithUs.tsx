"use client";

import { usePathname } from "next/navigation";
import { ChatIcon } from "@/components/icons";

/**
 * A quiet "Chat with us" pill to WhatsApp, fixed bottom-right on larger screens (owner, 16 Dec
 * 2026: rounded like every other button, with a small chat icon). Phones reach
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
      className="fixed right-6 bottom-6 z-30 hidden min-h-11 items-center gap-2 rounded-full border border-ink/15 bg-ivory py-2 pr-5 pl-4 text-sm text-ink transition-colors duration-150 hover:border-ink md:inline-flex"
    >
      <ChatIcon size={18} />
      Chat with us<span className="sr-only"> on WhatsApp (opens in a new tab)</span>
    </a>
  );
}
