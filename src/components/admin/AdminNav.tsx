"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/** The admin's sections, grouped the way the work is done. */
export const ADMIN_GROUPS: { title: string; links: { href: string; label: string }[] }[] = [
  {
    title: "Sell",
    links: [
      { href: "/admin", label: "Overview" },
      { href: "/admin/orders", label: "Orders" },
      { href: "/admin/customers", label: "Customers" },
      { href: "/admin/reviews", label: "Reviews" },
      { href: "/admin/messages", label: "Messages" },
      { href: "/admin/promos", label: "Promo codes" },
      { href: "/admin/gift-cards", label: "Gift cards" },
    ],
  },
  {
    title: "Catalogue",
    links: [
      { href: "/admin/products", label: "Products" },
      { href: "/admin/stock", label: "Stock" },
      { href: "/admin/categories", label: "Categories" },
      { href: "/admin/collections", label: "Collections" },
      { href: "/admin/size-guides", label: "Size guides" },
    ],
  },
  {
    title: "Content",
    links: [
      { href: "/admin/hero", label: "Homepage slides" },
      { href: "/admin/looks", label: "Shop the Look" },
      { href: "/admin/journal", label: "Journal" },
      { href: "/admin/artisans", label: "Artisans" },
    ],
  },
  {
    title: "Settings",
    links: [
      { href: "/admin/settings", label: "Shop details" },
      { href: "/admin/delivery", label: "Delivery" },
      { href: "/admin/currencies", label: "Exchange rates" },
      { href: "/admin/emails", label: "Emails" },
    ],
  },
];

const isActive = (path: string, href: string) => (href === "/admin" ? path === "/admin" : path === href || path.startsWith(`${href}/`));

/** Desktop: a grouped sidebar. Phones: one "Menu" button that opens the same list. */
export function AdminNav() {
  const path = usePathname();
  const details = useRef<HTMLDetailsElement>(null);
  const current = ADMIN_GROUPS.flatMap((g) => g.links).find((l) => isActive(path, l.href));

  // Close the phone menu after choosing a page.
  useEffect(() => {
    if (details.current) details.current.open = false;
  }, [path]);

  const list = (
    <div className="space-y-6">
      {ADMIN_GROUPS.map((g) => (
        <div key={g.title}>
          <p className="admin-eyebrow mb-1.5 px-3">{g.title}</p>
          <ul>
            {g.links.map((l) => {
              const active = isActive(path, l.href);
              return (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-10 items-center border-l-2 px-3 text-[0.9375rem] transition-colors ${
                      active ? "border-emerald bg-white font-medium text-emerald-deep" : "border-transparent text-ink hover:bg-white/70 hover:text-emerald-deep"
                    }`}
                  >
                    {l.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );

  return (
    <>
      <nav aria-label="Admin" className="hidden lg:block">
        {list}
      </nav>
      <details ref={details} className="admin-menu relative lg:hidden">
        <summary className="flex h-11 cursor-pointer list-none items-center justify-between border border-ink/15 bg-white px-4 text-[0.9375rem]">
          <span>
            <span className="text-ink-soft">Menu: </span>
            <span className="font-medium">{current?.label ?? "Admin"}</span>
          </span>
          <span aria-hidden="true" className="admin-menu-caret text-ink-soft">
            ▾
          </span>
        </summary>
        <nav aria-label="Admin" className="absolute inset-x-0 top-12 z-30 max-h-[70dvh] overflow-y-auto border border-ink/15 bg-sand p-3">
          {list}
        </nav>
      </details>
    </>
  );
}
