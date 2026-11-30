"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/stock", label: "Stock" },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/categories", label: "Categories" },
  { href: "/admin/collections", label: "Collections" },
  { href: "/admin/size-guides", label: "Size guides" },
  { href: "/admin/hero", label: "Homepage slides" },
  { href: "/admin/looks", label: "Shop the Look" },
  { href: "/admin/reviews", label: "Reviews" },
  { href: "/admin/promos", label: "Promo codes" },
  { href: "/admin/delivery", label: "Delivery" },
  { href: "/admin/customers", label: "Customers" },
  { href: "/admin/currencies", label: "Exchange rates" },
];

/** The admin's sections: a row of tabs that scrolls sideways on phones. */
export function AdminNav() {
  const path = usePathname();
  return (
    <nav aria-label="Admin" className="-mx-[var(--gutter)] overflow-x-auto border-b border-ink/10 px-[var(--gutter)]">
      <ul className="flex min-w-max gap-1">
        {LINKS.map((l) => {
          const active = l.href === "/admin" ? path === "/admin" : path.startsWith(l.href);
          return (
            <li key={l.href}>
              <Link
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={`label flex h-12 items-center border-b-2 px-4 ${active ? "border-emerald text-emerald" : "border-transparent text-ink-soft hover:text-ink"}`}
              >
                {l.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
