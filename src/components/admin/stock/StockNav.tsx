"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/admin/stock", label: "Levels" },
  { href: "/admin/stock/reorder", label: "Reorder" },
  { href: "/admin/stock/orders", label: "Purchase orders" },
  { href: "/admin/stock/suppliers", label: "Suppliers" },
  { href: "/admin/stock/count", label: "Count" },
  { href: "/admin/stock/history", label: "History" },
  { href: "/admin/stock/import", label: "Import / export" },
  { href: "/admin/stock/reports", label: "Reports" },
];

/** The stock section's own tabs, under the main admin tabs. Scrolls sideways on phones. */
export function StockNav() {
  const path = usePathname();
  return (
    <nav aria-label="Stock" className="-mx-[var(--gutter)] mb-8 overflow-x-auto px-[var(--gutter)]">
      <ul className="flex min-w-max gap-2">
        {LINKS.map((l) => {
          const active = l.href === "/admin/stock" ? path === "/admin/stock" || path.startsWith("/admin/stock/piece") : path.startsWith(l.href);
          return (
            <li key={l.href}>
              <Link
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={`flex h-11 items-center border px-4 text-base ${active ? "border-ink bg-ink text-ivory" : "border-ink/20 hover:border-ink"}`}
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
