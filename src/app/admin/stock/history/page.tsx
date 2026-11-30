import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { HistoryList } from "@/components/admin/stock/HistoryList";
import { AdminTitle } from "@/components/admin/ui";
import { REASONS, getMovements } from "@/lib/admin/inventory";

export const metadata: Metadata = { title: "Stock history" };

export default function StockHistoryPage({ searchParams }: PageProps<"/admin/stock/history">) {
  return (
    <>
      <AdminTitle title="Stock history" sub="Every change to stock, newest first: sales, restocks, returns, counts and corrections, with who made them." />
      <Suspense fallback={<div className="h-96 animate-pulse bg-sand" aria-hidden="true" />}>
        <History searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function History({ searchParams }: { searchParams: PageProps<"/admin/stock/history">["searchParams"] }) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const reason = one(sp.reason);
  const q = one(sp.q).trim();
  const page = Math.max(0, Number(one(sp.page)) || 0);
  const { rows, more } = await getMovements({ reason, q, page });
  const href = (over: Record<string, string | number>) => {
    const params = new URLSearchParams({ ...(reason && { reason }), ...(q && { q }), ...Object.fromEntries(Object.entries(over).map(([k, v]) => [k, String(v)])) });
    return `/admin/stock/history?${params}`;
  };
  return (
    <>
      <form className="flex flex-wrap items-end gap-3" role="search">
        <div>
          <label htmlFor="h-reason" className="label mb-1 block text-ink-soft">
            Why
          </label>
          <select id="h-reason" name="reason" defaultValue={reason} className="field h-11 min-h-0 w-52">
            <option value="">All reasons</option>
            {Object.entries(REASONS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="h-q" className="label mb-1 block text-ink-soft">
            Piece
          </label>
          <input id="h-q" name="q" defaultValue={q} placeholder="Find a piece" className="field h-11 min-h-0 w-60 max-w-full" />
        </div>
        <button type="submit" className="btn btn-outline h-11 min-h-0">
          Show
        </button>
      </form>
      <div className="mt-6">
        <HistoryList rows={rows} />
      </div>
      <nav aria-label="Pages" className="mt-6 flex gap-4">
        {page > 0 && (
          <Link href={href({ page: page - 1 })} className="btn btn-outline">
            Newer
          </Link>
        )}
        {more && (
          <Link href={href({ page: page + 1 })} className="btn btn-outline">
            Older
          </Link>
        )}
      </nav>
    </>
  );
}
