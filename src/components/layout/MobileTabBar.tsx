"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BagIcon, HeartIcon, HomeIcon, SearchIcon, ShopIcon } from "@/components/icons";
import { openSearch } from "@/lib/search";

const tabs = [
  { label: "Home", href: "/", Icon: HomeIcon },
  { label: "Shop", href: "/shop", Icon: ShopIcon },
  // Search opens the band under the header (there is no search page).
  { label: "Search", href: null, Icon: SearchIcon },
  { label: "Wishlist", href: "/wishlist", Icon: HeartIcon },
  { label: "Bag", href: "/cart", Icon: BagIcon },
];

/** Thumb-reach navigation on phones. Hidden from md up. */
export function MobileTabBar() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Quick navigation"
      className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-ink/10 bg-ivory md:hidden"
    >
      <ul className="grid h-[var(--tabbar-h)] grid-cols-5">
        {tabs.map(({ label, href, Icon }) => {
          const tab = "flex h-full w-full flex-col items-center justify-center gap-1 text-sm font-semibold";
          if (href === null)
            return (
              <li key={label}>
                <button type="button" onClick={openSearch} className={`${tab} cursor-pointer text-ink`}>
                  <Icon size={20} />
                  {label}
                </button>
              </li>
            );
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`${tab} ${
                  active ? "text-emerald" : "text-ink"
                }`}
              >
                <Icon size={20} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
