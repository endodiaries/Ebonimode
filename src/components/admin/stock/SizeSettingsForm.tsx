"use client";

import { useActionState, useState } from "react";
import { savePieceSettings } from "@/app/admin/stock/actions";
import { ResultLine } from "@/components/admin/controls";
import type { InventoryRow, SupplierOption } from "@/lib/admin/inventory";
import type { FormResult } from "@/lib/admin/server";

const initial: FormResult = {};
const cell = "field h-11 min-h-0";

/**
 * Per-size settings for one piece: cost price, reorder level and quantity, barcode, shelf and
 * supplier. "Same for all sizes" copies the first row down, since sizes of a piece usually match.
 */
export function SizeSettingsForm({ sizes, suppliers }: { sizes: InventoryRow[]; suppliers: SupplierOption[] }) {
  const [state, action, pending] = useActionState(savePieceSettings, initial);
  const [values, setValues] = useState(() =>
    Object.fromEntries(
      sizes.map((s) => [
        s.variantId,
        { cost: s.costNgn == null ? "" : String(s.costNgn), level: String(s.reorderLevel), qty: String(s.reorderQty), barcode: s.barcode ?? "", bin: s.bin ?? "", supplier: s.supplierId ?? "" },
      ]),
    ),
  );
  type Key = keyof (typeof values)[string];
  const set = (id: string, k: Key, v: string) => setValues((all) => ({ ...all, [id]: { ...all[id], [k]: v } }));
  const copyDown = () =>
    setValues((all) => {
      const first = all[sizes[0].variantId];
      return Object.fromEntries(sizes.map((s) => [s.variantId, { ...all[s.variantId], cost: first.cost, level: first.level, qty: first.qty, supplier: first.supplier }]));
    });

  return (
    <form action={action}>
      <div className="relative overflow-x-auto">
        <table className="w-full min-w-[56rem] text-left text-base">
          <thead className="border-b border-ink/15 text-sm text-ink-soft">
            <tr>
              <th scope="col" className="py-3 pr-3 font-medium">Size</th>
              <th scope="col" className="py-3 pr-3 font-medium">In stock</th>
              <th scope="col" className="py-3 pr-3 font-medium">Cost price (₦)</th>
              <th scope="col" className="py-3 pr-3 font-medium">Low at</th>
              <th scope="col" className="py-3 pr-3 font-medium">Reorder how many</th>
              <th scope="col" className="py-3 pr-3 font-medium">Supplier</th>
              <th scope="col" className="py-3 pr-3 font-medium">Barcode</th>
              <th scope="col" className="py-3 font-medium">Shelf</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink/10">
            {sizes.map((s) => {
              const v = values[s.variantId];
              return (
                <tr key={s.variantId}>
                  <th scope="row" className="py-2 pr-3 font-medium">
                    <input type="hidden" name="variantId" value={s.variantId} />
                    {s.size}
                  </th>
                  <td className={`py-2 pr-3 tabular-nums ${s.status === "out" ? "text-crimson" : s.status === "low" ? "text-chestnut" : ""}`}>{s.stock}</td>
                  <td className="py-2 pr-3">
                    <input aria-label={`Cost price, size ${s.size}`} name={`cost-${s.variantId}`} value={v.cost} onChange={(e) => set(s.variantId, "cost", e.target.value)} inputMode="decimal" placeholder="Not set" className={`${cell} w-32`} />
                  </td>
                  <td className="py-2 pr-3">
                    <input aria-label={`Low at, size ${s.size}`} name={`level-${s.variantId}`} value={v.level} onChange={(e) => set(s.variantId, "level", e.target.value.replace(/\D/g, ""))} inputMode="numeric" className={`${cell} w-20`} />
                  </td>
                  <td className="py-2 pr-3">
                    <input aria-label={`Reorder how many, size ${s.size}`} name={`qty-${s.variantId}`} value={v.qty} onChange={(e) => set(s.variantId, "qty", e.target.value.replace(/\D/g, ""))} inputMode="numeric" className={`${cell} w-20`} />
                  </td>
                  <td className="py-2 pr-3">
                    <select aria-label={`Supplier, size ${s.size}`} name={`supplier-${s.variantId}`} value={v.supplier} onChange={(e) => set(s.variantId, "supplier", e.target.value)} className={`${cell} w-44`}>
                      <option value="">None</option>
                      {suppliers.map((sup) => (
                        <option key={sup.id} value={sup.id}>
                          {sup.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-2 pr-3">
                    <input aria-label={`Barcode, size ${s.size}`} name={`barcode-${s.variantId}`} value={v.barcode} onChange={(e) => set(s.variantId, "barcode", e.target.value)} maxLength={64} className={`${cell} w-40`} />
                  </td>
                  <td className="py-2">
                    <input aria-label={`Shelf, size ${s.size}`} name={`bin-${s.variantId}`} value={v.bin} onChange={(e) => set(s.variantId, "bin", e.target.value)} maxLength={40} className={`${cell} w-28`} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-base text-ink-soft">
        “Low at”: the size shows as low (and appears on the Reorder list) when stock reaches this number. Cost prices and suppliers are never shown to shoppers.
      </p>
      <div className="mt-5 flex flex-wrap items-center gap-4">
        <button type="submit" className="btn" disabled={pending}>
          {pending ? "Saving…" : "Save settings"}
        </button>
        {sizes.length > 1 && (
          <button type="button" className="btn btn-outline" onClick={copyDown}>
            Same cost, levels and supplier for all sizes
          </button>
        )}
        <ResultLine result={state} />
      </div>
    </form>
  );
}
