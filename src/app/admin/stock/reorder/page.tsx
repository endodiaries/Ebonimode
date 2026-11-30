import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { StartPurchaseOrder } from "@/components/admin/stock/PurchaseOrder";
import { AdminTitle } from "@/components/admin/ui";
import { getInventory, type InventoryRow } from "@/lib/admin/inventory";

export const metadata: Metadata = { title: "Reorder" };

export default function ReorderPage() {
  return (
    <>
      <AdminTitle title="Reorder" sub="Sizes in the shop that are sold out or at their reorder level, grouped by supplier. Start a purchase order for a supplier in one step." />
      <Suspense fallback={<div className="h-64 animate-pulse bg-sand" aria-hidden="true" />}>
        <List />
      </Suspense>
    </>
  );
}

async function List() {
  const rows = (await getInventory()).filter((r) => r.productStatus === "published" && r.status !== "ok");
  const groups = new Map<string, { supplierId: string | null; name: string; rows: InventoryRow[] }>();
  for (const r of rows) {
    const key = r.supplierId ?? "none";
    const g = groups.get(key) ?? { supplierId: r.supplierId, name: r.supplierName ?? "No supplier set", rows: [] };
    g.rows.push(r);
    groups.set(key, g);
  }
  // Suppliers first, "No supplier set" last.
  const list = [...groups.values()].sort((a, b) => (a.supplierId ? 0 : 1) - (b.supplierId ? 0 : 1) || a.name.localeCompare(b.name));
  if (list.length === 0) return <p className="border border-emerald/30 bg-emerald/5 p-6">Nothing to reorder. Every size in the shop is above its reorder level.</p>;
  return (
    <div className="space-y-12">
      {list.map((g) => (
        <section key={g.supplierId ?? "none"} aria-labelledby={`g-${g.supplierId ?? "none"}`}>
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ink/15 pb-3">
            <h2 id={`g-${g.supplierId ?? "none"}`} className="font-display text-xl">
              {g.name} <span className="text-base text-ink-soft">· {g.rows.length} {g.rows.length === 1 ? "size" : "sizes"}</span>
            </h2>
            <StartPurchaseOrder supplierId={g.supplierId} fromReorder label="Create purchase order" />
          </div>
          {!g.supplierId && (
            <p className="mt-3 text-base text-ink-soft">
              Link these sizes to a supplier on each piece’s stock page to group them here, or order them on one purchase order now.
            </p>
          )}
          <div className="relative overflow-x-auto">
            <table className="mt-2 w-full min-w-[36rem] text-left text-base">
              <thead className="text-sm text-ink-soft">
                <tr>
                  <th scope="col" className="py-2 pr-3 font-medium">Piece</th>
                  <th scope="col" className="py-2 pr-3 font-medium">Size</th>
                  <th scope="col" className="py-2 pr-3 text-right font-medium">In stock</th>
                  <th scope="col" className="py-2 pr-3 text-right font-medium">Low at</th>
                  <th scope="col" className="py-2 text-right font-medium">Waiting</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10">
                {g.rows.map((r) => (
                  <tr key={r.variantId}>
                    <td className="py-2 pr-3">
                      <Link href={`/admin/stock/piece/${r.productId}`} className="hover:underline">
                        {r.productName}
                      </Link>
                    </td>
                    <td className="py-2 pr-3">{r.size}</td>
                    <td className={`py-2 pr-3 text-right tabular-nums ${r.status === "out" ? "font-medium text-crimson" : "text-chestnut"}`}>{r.status === "out" ? "Sold out" : r.stock}</td>
                    <td className="py-2 pr-3 text-right tabular-nums">{r.reorderLevel}</td>
                    <td className="py-2 text-right tabular-nums">{r.waiting || ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </div>
  );
}
