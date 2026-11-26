import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminTitle, AttentionChip, StatusChip, dateTime, naira } from "@/components/admin/ui";
import { getOrders, type OrderTab } from "@/lib/admin/data";

export const metadata: Metadata = { title: "Orders" };

const TABS: { key: OrderTab; label: string }[] = [
  { key: "to-pack", label: "To pack" },
  { key: "shipped", label: "Shipped" },
  { key: "attention", label: "Needs attention" },
  { key: "all", label: "All paid" },
  { key: "unpaid", label: "Unpaid" },
];

export default function AdminOrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  return (
    <>
      <AdminTitle title="Orders" sub="Open an order to pack it, ship it with a tracking number, or cancel it." />
      <Suspense fallback={<div className="h-80 animate-pulse bg-sand" aria-hidden="true" />}>
        <Orders searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Orders({ searchParams }: { searchParams: PageProps<"/admin/orders">["searchParams"] }) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const tab = (TABS.find((t) => t.key === one(sp.tab))?.key ?? "to-pack") as OrderTab;
  const q = one(sp.q);
  const orders = await getOrders(tab, q);
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <nav aria-label="Order lists" className="flex flex-wrap gap-2">
          {TABS.map((t) => (
            <Link
              key={t.key}
              href={`/admin/orders?tab=${t.key}`}
              aria-current={t.key === tab ? "page" : undefined}
              className={`label flex h-11 items-center border px-4 ${t.key === tab ? "border-ink bg-ink text-ivory" : "border-ink/20 hover:border-ink"}`}
            >
              {t.label}
            </Link>
          ))}
        </nav>
        <form className="flex gap-2" role="search">
          <input type="hidden" name="tab" value={tab} />
          <label htmlFor="order-q" className="sr-only">
            Search orders
          </label>
          <input id="order-q" name="q" defaultValue={q} placeholder="Order number or email" className="field h-11 w-64 max-w-full" />
          <button type="submit" className="btn btn-outline h-11 min-h-0">
            Search
          </button>
        </form>
      </div>

      {orders.length === 0 ? (
        <p className="mt-10 text-ink-soft">{tab === "to-pack" ? "Nothing to pack right now." : "No orders here."}</p>
      ) : (
        <ul className="mt-8 divide-y divide-ink/10 border-y border-ink/10">
          {orders.map((o) => (
            <li key={o.id}>
              <Link href={`/admin/orders/${o.id}`} className="grid grid-cols-[auto_1fr_auto] items-center gap-x-5 gap-y-1 py-4 hover:bg-sand/60 md:grid-cols-[6rem_1fr_10rem_4rem_8rem_auto] md:px-3">
                <span className="font-medium">#{o.orderNumber}</span>
                <span className="min-w-0 truncate">
                  {o.name || o.email}
                  <span className="block truncate text-base text-ink-soft md:hidden">{dateTime(o.createdAt)}</span>
                </span>
                <span className="hidden text-ink-soft md:block">{dateTime(o.createdAt)}</span>
                <span className="hidden text-ink-soft md:block">
                  {o.itemCount} {o.itemCount === 1 ? "piece" : "pieces"}
                </span>
                <span className="text-right tabular-nums">{naira(o.totalNgn)}</span>
                <span className="col-span-3 flex flex-wrap gap-2 md:col-span-1 md:justify-end">
                  <StatusChip status={o.status} />
                  {o.needsAttention && <AttentionChip />}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
