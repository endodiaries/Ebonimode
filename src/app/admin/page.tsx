import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminTitle, AttentionChip, StatusChip, dateTime, naira } from "@/components/admin/ui";
import { getOverview } from "@/lib/admin/data";

export const metadata: Metadata = { title: "Overview" };

export default function AdminOverviewPage() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse bg-sand" aria-hidden="true" />}>
      <Overview />
    </Suspense>
  );
}

async function Overview() {
  const o = await getOverview();
  const tiles = [
    { label: "Sales today", value: naira(o.salesTodayNgn), note: `${o.ordersToday} ${o.ordersToday === 1 ? "order" : "orders"}`, href: "/admin/orders?tab=all" },
    { label: "To pack", value: String(o.toPack), note: "Paid orders waiting", href: "/admin/orders?tab=to-pack", tone: o.toPack ? "text-emerald" : "" },
    { label: "Needs attention", value: String(o.attention), note: "Payment or stock to check", href: "/admin/orders?tab=attention", tone: o.attention ? "text-chestnut" : "" },
    { label: "Sold-out sizes", value: String(o.soldOutSizes), note: `${o.lowSizes} more running low · see what to reorder`, href: "/admin/stock/reorder", tone: o.soldOutSizes ? "text-crimson" : "" },
    { label: "Waiting for restock", value: String(o.waitingAlerts), note: "“Notify me” requests", href: "/admin/stock?view=waiting" },
    { label: "Reviews waiting", value: String(o.reviewsWaiting), note: "To approve or reject", href: "/admin/reviews", tone: o.reviewsWaiting ? "text-emerald" : "" },
  ];
  return (
    <>
      <AdminTitle title="Overview" sub="Today at a glance. Tap any box to see the details." />
      <ul className="grid grid-cols-2 gap-px bg-ink/10 md:grid-cols-3 xl:grid-cols-6">
        {tiles.map((t) => (
          <li key={t.label} className="bg-ivory">
            <Link href={t.href} className="block h-full p-5 transition-colors hover:bg-sand md:p-6">
              <p className="label text-ink-soft">{t.label}</p>
              <p className={`font-display mt-3 text-3xl md:text-4xl ${t.tone ?? ""}`} style={{ textTransform: "none" }}>
                {t.value}
              </p>
              <p className="mt-2 text-base text-ink-soft">{t.note}</p>
            </Link>
          </li>
        ))}
      </ul>

      <div className="mt-10 flex flex-wrap gap-3">
        <Link href="/admin/orders?tab=to-pack" className="btn">
          Pack orders
        </Link>
        <Link href="/admin/stock" className="btn btn-outline">
          Update stock
        </Link>
        <Link href="/admin/products" className="btn btn-outline">
          Change prices
        </Link>
      </div>

      <section className="mt-14" aria-labelledby="recent-title">
        <div className="flex items-end justify-between gap-4">
          <h2 id="recent-title" className="font-display text-xl">
            Recent orders
          </h2>
          <Link href="/admin/orders?tab=all" className="text-link label">
            All orders
          </Link>
        </div>
        {o.recent.length === 0 ? (
          <p className="mt-6 text-ink-soft">No orders yet. Paid orders will appear here.</p>
        ) : (
          <ul className="mt-6 divide-y divide-ink/10 border-y border-ink/10">
            {o.recent.map((r) => (
              <li key={r.id}>
                <Link href={`/admin/orders/${r.id}`} className="flex flex-wrap items-center gap-x-6 gap-y-2 py-4 hover:bg-sand/60 md:px-3">
                  <span className="w-24 font-medium">#{r.orderNumber}</span>
                  <span className="min-w-0 flex-1 truncate">{r.name || r.email}</span>
                  <span className="text-ink-soft">{dateTime(r.createdAt)}</span>
                  <span className="w-28 text-right tabular-nums">{naira(r.totalNgn)}</span>
                  <span className="flex gap-2">
                    <StatusChip status={r.status} />
                    {r.needsAttention && <AttentionChip />}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
