import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminTitle, naira } from "@/components/admin/ui";
import { getInventoryReport, type PieceReport } from "@/lib/admin/inventory";

export const metadata: Metadata = { title: "Stock reports" };

const PERIODS = [30, 90, 365];
const pct = (n: number) => `${Math.round(n * 100)}%`;

export default function ReportsPage({ searchParams }: PageProps<"/admin/stock/reports">) {
  return (
    <>
      <AdminTitle title="Stock reports" sub="What your stock is worth, what sells, and what sits on the shelf." />
      <Suspense fallback={<div className="h-96 animate-pulse bg-sand" aria-hidden="true" />}>
        <Report searchParams={searchParams} />
      </Suspense>
    </>
  );
}

function PieceTable({ rows, empty, cols }: { rows: PieceReport[]; empty: string; cols: ("sold" | "stock" | "sellThrough" | "revenue")[] }) {
  if (rows.length === 0) return <p className="py-4 text-ink-soft">{empty}</p>;
  const head = { sold: "Sold", stock: "In stock", sellThrough: "Sell-through", revenue: "Sales" };
  return (
    <div className="relative overflow-x-auto">
      <table className="w-full min-w-[30rem] text-left text-base">
        <thead className="border-b border-ink/15 text-sm text-ink-soft">
          <tr>
            <th scope="col" className="py-2 pr-3 font-medium">Piece</th>
            {cols.map((c) => (
              <th key={c} scope="col" className="py-2 pr-3 text-right font-medium">
                {head[c]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-ink/10">
          {rows.map((p) => (
            <tr key={p.productId}>
              <td className="py-2 pr-3">
                <Link href={`/admin/stock/piece/${p.productId}`} className="hover:underline">
                  {p.name}
                </Link>
              </td>
              {cols.map((c) => (
                <td key={c} className="py-2 pr-3 text-right tabular-nums">
                  {c === "sold" ? p.sold : c === "stock" ? p.stock : c === "sellThrough" ? pct(p.sellThrough) : naira(p.revenueNgn)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

async function Report({ searchParams }: { searchParams: PageProps<"/admin/stock/reports">["searchParams"] }) {
  const sp = await searchParams;
  const days = PERIODS.includes(Number(sp.days)) ? Number(sp.days) : 90;
  const r = await getInventoryReport(days);
  const best = [...r.pieces].filter((p) => p.sold > 0).sort((a, b) => b.sold - a.sold || b.revenueNgn - a.revenueNgn).slice(0, 10);
  const slow = [...r.pieces].filter((p) => p.stock > 0).sort((a, b) => a.sellThrough - b.sellThrough || b.stock - a.stock).slice(0, 10);
  const all = [...r.pieces].sort((a, b) => b.sellThrough - a.sellThrough || b.sold - a.sold);
  const tiles = [
    { label: "Units in stock", value: r.units.toLocaleString("en-NG") },
    { label: "Stock value at cost", value: naira(r.costValueNgn), note: r.unitsWithoutCost ? `${r.unitsWithoutCost} units have no cost price yet` : "All sizes have a cost price" },
    { label: "Stock value at shop prices", value: naira(r.retailValueNgn) },
    { label: `Sold in the last ${days} days`, value: `${r.soldUnits} units` },
  ];
  return (
    <>
      <nav aria-label="Period" className="flex flex-wrap gap-2">
        {PERIODS.map((d) => (
          <Link
            key={d}
            href={`/admin/stock/reports?days=${d}`}
            aria-current={d === days ? "page" : undefined}
            className={`flex h-11 items-center border px-4 text-base ${d === days ? "border-emerald bg-emerald/10 text-emerald-deep" : "border-ink/20 hover:border-ink"}`}
          >
            Last {d === 365 ? "12 months" : `${d} days`}
          </Link>
        ))}
      </nav>

      <dl className="mt-8 grid gap-px border border-ink/10 bg-ink/10 sm:grid-cols-2 lg:grid-cols-4">
        {tiles.map((t) => (
          <div key={t.label} className="bg-ivory p-5">
            <dt className="text-base text-ink-soft">{t.label}</dt>
            <dd className="font-display mt-2 text-2xl tabular-nums">{t.value}</dd>
            {t.note && <dd className="mt-1 text-sm text-ink-soft">{t.note}</dd>}
          </div>
        ))}
      </dl>
      {r.unitsWithoutCost > 0 && (
        <p className="mt-3 text-base text-ink-soft">
          Add cost prices on each piece’s stock page, or in bulk with{" "}
          <Link href="/admin/stock/import" className="text-link">
            import and export
          </Link>
          , to complete the stock value.
        </p>
      )}
      {r.needsAttention > 0 && (
        <p className="mt-4 border border-tangerine/40 bg-tangerine/10 p-4">
          {r.needsAttention} {r.needsAttention === 1 ? "order needs" : "orders need"} attention (oversold stock or a payment to check).{" "}
          <Link href="/admin/orders?tab=attention" className="text-link">
            See them
          </Link>
        </p>
      )}

      <div className="mt-12 grid gap-12 lg:grid-cols-2">
        <section aria-labelledby="best-title">
          <h2 id="best-title" className="font-display mb-3 text-xl">
            Best sellers
          </h2>
          <PieceTable rows={best} empty="No sales in this period yet." cols={["sold", "revenue"]} />
        </section>
        <section aria-labelledby="slow-title">
          <h2 id="slow-title" className="font-display mb-3 text-xl">
            Slow movers
          </h2>
          <p className="mb-3 text-base text-ink-soft">In stock, with the lowest share sold in this period.</p>
          <PieceTable rows={slow} empty="Nothing in stock." cols={["stock", "sold", "sellThrough"]} />
        </section>
        <section aria-labelledby="size-title">
          <h2 id="size-title" className="font-display mb-3 text-xl">
            By size
          </h2>
          <table className="w-full text-left text-base">
            <thead className="border-b border-ink/15 text-sm text-ink-soft">
              <tr>
                <th scope="col" className="py-2 pr-3 font-medium">Size</th>
                <th scope="col" className="py-2 pr-3 text-right font-medium">Sold</th>
                <th scope="col" className="py-2 text-right font-medium">In stock</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10">
              {r.bySize.map((s) => (
                <tr key={s.size}>
                  <td className="py-2 pr-3">{s.size}</td>
                  <td className="py-2 pr-3 text-right tabular-nums">{s.sold}</td>
                  <td className="py-2 text-right tabular-nums">{s.stock}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <section aria-labelledby="colour-title">
          <h2 id="colour-title" className="font-display mb-3 text-xl">
            By colour
          </h2>
          <table className="w-full text-left text-base">
            <thead className="border-b border-ink/15 text-sm text-ink-soft">
              <tr>
                <th scope="col" className="py-2 pr-3 font-medium">Colour</th>
                <th scope="col" className="py-2 pr-3 text-right font-medium">Sold</th>
                <th scope="col" className="py-2 text-right font-medium">In stock</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10">
              {r.byColour.map((c) => (
                <tr key={c.colour}>
                  <td className="py-2 pr-3">{c.colour}</td>
                  <td className="py-2 pr-3 text-right tabular-nums">{c.sold}</td>
                  <td className="py-2 text-right tabular-nums">{c.stock}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>

      <section aria-labelledby="all-title" className="mt-12">
        <h2 id="all-title" className="font-display mb-3 text-xl">
          Sell-through for every piece
        </h2>
        <p className="mb-3 text-base text-ink-soft">Sell-through is the share sold in this period out of what was sold plus what is still in stock.</p>
        <PieceTable rows={all} empty="No pieces yet." cols={["sold", "stock", "sellThrough", "revenue"]} />
      </section>
    </>
  );
}
