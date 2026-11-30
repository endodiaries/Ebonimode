import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { StartPurchaseOrder } from "@/components/admin/stock/PurchaseOrder";
import { AdminTitle, naira } from "@/components/admin/ui";
import { PO_STATUS, getPurchaseOrders } from "@/lib/admin/inventory";

export const metadata: Metadata = { title: "Purchase orders" };

const day = (iso: string) => new Date(iso).toLocaleDateString("en-NG", { timeZone: "Africa/Lagos", day: "numeric", month: "short", year: "numeric" });

export default function PurchaseOrdersPage() {
  return (
    <>
      <AdminTitle title="Purchase orders" sub="What you have ordered from suppliers. When pieces arrive, open the order and receive them: stock goes up and the history shows which order they came from." />
      <Suspense fallback={<div className="h-64 animate-pulse bg-sand" aria-hidden="true" />}>
        <List />
      </Suspense>
    </>
  );
}

async function List() {
  const pos = await getPurchaseOrders();
  return (
    <>
      <div className="flex flex-wrap justify-end gap-3">
        <Link href="/admin/stock/reorder" className="btn btn-outline">
          From the reorder list
        </Link>
        <StartPurchaseOrder supplierId={null} fromReorder={false} label="New blank order" />
      </div>
      <ul className="mt-8 divide-y divide-ink/10 border-y border-ink/10">
        {pos.map((p) => {
          const st = PO_STATUS[p.status];
          return (
            <li key={p.id}>
              <Link href={`/admin/stock/orders/${p.id}`} className="flex flex-col gap-2 py-5 hover:bg-sand/40 sm:flex-row sm:items-center sm:justify-between sm:px-2">
                <span>
                  <span className="font-medium">PO {p.number}</span> · {p.supplierName ?? "No supplier"}
                  <span className="block text-base text-ink-soft">
                    Started {day(p.createdAt)}
                    {p.expectedAt && ` · expected ${day(p.expectedAt)}`}
                  </span>
                </span>
                <span className="flex flex-wrap items-center gap-3 text-base">
                  <span className="tabular-nums text-ink-soft">
                    {p.received}/{p.units} arrived{p.costNgn > 0 && ` · ${naira(p.costNgn)}`}
                  </span>
                  <span className={`px-2.5 py-1 text-sm font-medium ${st.cls}`}>{st.label}</span>
                </span>
              </Link>
            </li>
          );
        })}
        {pos.length === 0 && <li className="py-10 text-center">No purchase orders yet.</li>}
      </ul>
    </>
  );
}
