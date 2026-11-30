"use client";

import { useActionState, useMemo, useState } from "react";
import {
  addPurchaseOrderLine,
  cancelPurchaseOrder,
  createPurchaseOrder,
  markOrdered,
  receivePurchaseOrder,
  removePurchaseOrderLine,
  savePurchaseOrderDetails,
  updatePurchaseOrderLine,
} from "@/app/admin/stock/actions";
import { ConfirmButton, ResultLine, useAdminAction } from "@/components/admin/controls";
import { naira } from "@/components/admin/ui";
import type { InventoryRow, PurchaseOrder, SupplierOption } from "@/lib/admin/inventory";
import type { FormResult } from "@/lib/admin/server";

const initial: FormResult = {};

/** "Create purchase order" on the Reorder list (one per supplier group) or a blank one. */
export function StartPurchaseOrder({ supplierId, fromReorder, label, outline = false }: { supplierId: string | null; fromReorder: boolean; label: string; outline?: boolean }) {
  const [run, pending] = useAdminAction();
  const [result, setResult] = useState<FormResult>({});
  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button type="button" className={`btn ${outline ? "btn-outline" : ""}`} disabled={pending} onClick={() => run(async () => setResult(await createPurchaseOrder(supplierId, fromReorder)))}>
        {pending ? "Starting…" : label}
      </button>
      {result.error && <span className="text-base text-vermilion">{result.error}</span>}
    </span>
  );
}

/* ─────────────────────────── Details (supplier, expected date, notes) ─────────────────────────── */

export function PoDetailsForm({ po, suppliers, locked }: { po: PurchaseOrder; suppliers: SupplierOption[]; locked: boolean }) {
  const [state, action, pending] = useActionState(savePurchaseOrderDetails, initial);
  return (
    <form action={action} className="grid gap-6 md:grid-cols-3">
      <input type="hidden" name="poId" value={po.id} />
      <div>
        <label htmlFor="po-sup" className="label mb-2 block">
          Supplier
        </label>
        <select id="po-sup" name="supplierId" defaultValue={po.supplierId ?? ""} disabled={locked} className="field">
          <option value="">Not set</option>
          {suppliers.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="po-exp" className="label mb-2 block">
          Expected by
        </label>
        <input id="po-exp" name="expectedAt" type="date" defaultValue={po.expectedAt ?? ""} disabled={locked} className="field" />
      </div>
      <div className="md:row-span-2">
        <label htmlFor="po-notes" className="label mb-2 block">
          Notes
        </label>
        <textarea id="po-notes" name="notes" defaultValue={po.notes} disabled={locked} rows={4} maxLength={1000} className="field py-3" />
      </div>
      {!locked && (
        <div className="flex flex-wrap items-center gap-4 md:col-span-2">
          <button type="submit" className="btn btn-outline" disabled={pending}>
            {pending ? "Saving…" : "Save details"}
          </button>
          <ResultLine result={state} />
        </div>
      )}
    </form>
  );
}

/* ─────────────────────────── Lines ─────────────────────────── */

function LineRow({ line, editable }: { line: PurchaseOrder["lines"][number]; editable: boolean }) {
  const [run, pending] = useAdminAction();
  const [qty, setQty] = useState(String(line.ordered));
  const [cost, setCost] = useState(line.unitCostNgn == null ? "" : String(line.unitCostNgn));
  const [result, setResult] = useState<FormResult>({});
  const dirty = qty !== String(line.ordered) || cost !== (line.unitCostNgn == null ? "" : String(line.unitCostNgn));
  const left = line.ordered - line.received;
  return (
    <tr className="align-top">
      <th scope="row" className="py-3 pr-3 text-left font-normal">
        <span className="font-medium">{line.name}</span>
        <span className="block text-sm text-ink-soft">
          Size {line.size} · {line.stock} in stock now
        </span>
      </th>
      <td className="py-3 pr-3">
        {editable ? (
          <input aria-label={`How many of ${line.name} size ${line.size}`} value={qty} onChange={(e) => setQty(e.target.value.replace(/\D/g, ""))} inputMode="numeric" className="field h-11 min-h-0 w-20" />
        ) : (
          <span className="tabular-nums">{line.ordered}</span>
        )}
      </td>
      <td className="py-3 pr-3">
        {editable ? (
          <input aria-label={`Cost each, ${line.name} size ${line.size}`} value={cost} onChange={(e) => setCost(e.target.value)} inputMode="decimal" placeholder="Not set" className="field h-11 min-h-0 w-28" />
        ) : (
          <span className="tabular-nums">{line.unitCostNgn == null ? "–" : naira(line.unitCostNgn)}</span>
        )}
      </td>
      <td className="py-3 pr-3 tabular-nums">
        {line.received}
        {left > 0 && line.received > 0 && <span className="block text-sm text-ink-soft">{left} to come</span>}
      </td>
      {editable && (
        <td className="py-3">
          <div className="flex flex-wrap gap-2">
            {dirty && (
              <button
                type="button"
                className="btn h-11 min-h-0 px-4"
                disabled={pending}
                onClick={() =>
                  run(async () => setResult(await updatePurchaseOrderLine(line.id, Number(qty), cost.trim() === "" ? null : Number(cost.replace(/[₦,\s]/g, "")))))
                }
              >
                Save
              </button>
            )}
            {line.received === 0 && (
              <ConfirmButton
                label="Remove"
                title="Remove this line?"
                body={`${line.name}, size ${line.size} comes off this purchase order.`}
                confirmLabel="Remove line"
                onConfirm={() => run(() => removePurchaseOrderLine(line.id))}
              />
            )}
          </div>
          {result.error && <p className="mt-1 text-sm text-vermilion">{result.error}</p>}
        </td>
      )}
    </tr>
  );
}

export function PoLines({ po, editable }: { po: PurchaseOrder; editable: boolean }) {
  if (po.lines.length === 0) return <p className="border border-dashed border-ink/25 p-6 text-center">No lines yet. Add the pieces and sizes to order below.</p>;
  return (
    <div className="relative overflow-x-auto">
      <table className="w-full min-w-[40rem] text-left text-base">
        <thead className="border-b border-ink/15 text-sm text-ink-soft">
          <tr>
            <th scope="col" className="py-3 pr-3 font-medium">Piece</th>
            <th scope="col" className="py-3 pr-3 font-medium">Ordered</th>
            <th scope="col" className="py-3 pr-3 font-medium">Cost each</th>
            <th scope="col" className="py-3 pr-3 font-medium">Arrived</th>
            {editable && <th scope="col" className="py-3 font-medium"><span className="sr-only">Actions</span></th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-ink/10">
          {po.lines.map((l) => (
            <LineRow key={`${l.id}-${l.ordered}-${l.unitCostNgn}`} line={l} editable={editable} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function AddPoLine({ poId, sizes, existing }: { poId: string; sizes: InventoryRow[]; existing: string[] }) {
  const [state, action, pending] = useActionState(addPurchaseOrderLine, initial);
  const [q, setQ] = useState("");
  const options = useMemo(() => {
    const t = q.trim().toLowerCase();
    return sizes.filter((s) => !existing.includes(s.variantId) && (!t || s.productName.toLowerCase().includes(t))).slice(0, 200);
  }, [sizes, existing, q]);
  return (
    <form action={action} className="flex flex-wrap items-end gap-3 border border-ink/15 bg-white p-4">
      <input type="hidden" name="poId" value={poId} />
      <div className="w-full sm:w-auto">
        <label htmlFor="pl-q" className="label mb-1 block text-ink-soft">
          Find
        </label>
        <input id="pl-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Type a piece name" className="field h-11 min-h-0 sm:w-48" />
      </div>
      <div className="w-full min-w-0 sm:w-auto sm:flex-1">
        <label htmlFor="pl-v" className="label mb-1 block text-ink-soft">
          Piece and size
        </label>
        <select id="pl-v" name="variantId" required defaultValue="" className="field h-11 min-h-0 w-full">
          <option value="" disabled>
            Choose ({options.length})
          </option>
          {options.map((s) => (
            <option key={s.variantId} value={s.variantId}>
              {s.productName} · size {s.size} ({s.stock} in stock)
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="pl-qty" className="label mb-1 block text-ink-soft">
          How many
        </label>
        <input id="pl-qty" name="qty" inputMode="numeric" required className="field h-11 min-h-0 w-24" />
      </div>
      <div>
        <label htmlFor="pl-cost" className="label mb-1 block text-ink-soft">
          Cost each (₦)
        </label>
        <input id="pl-cost" name="cost" inputMode="decimal" placeholder="Saved cost" className="field h-11 min-h-0 w-32" />
      </div>
      <button type="submit" className="btn h-11 min-h-0" disabled={pending}>
        {pending ? "Adding…" : "Add"}
      </button>
      <div className="basis-full">
        <ResultLine result={state} />
      </div>
    </form>
  );
}

/* ─────────────────────────── Status actions and receiving ─────────────────────────── */

export function PoActions({ po }: { po: PurchaseOrder }) {
  const [run, pending] = useAdminAction();
  const [result, setResult] = useState<FormResult>({});
  const open = po.status === "draft" || po.status === "ordered" || po.status === "partially_received";
  return (
    <div className="flex flex-wrap items-center gap-4">
      {po.status === "draft" && (
        <button type="button" className="btn" disabled={pending || po.lines.length === 0} onClick={() => run(async () => setResult(await markOrdered(po.id)))}>
          Mark as ordered
        </button>
      )}
      {open && (
        <ConfirmButton
          label={po.received > 0 ? "Close the order" : "Cancel the order"}
          title={po.received > 0 ? "Close this purchase order?" : "Cancel this purchase order?"}
          body={po.received > 0 ? "What has arrived stays in stock. Nothing more will be expected from this order." : "Nothing has arrived yet, so stock does not change."}
          confirmLabel={po.received > 0 ? "Close order" : "Cancel order"}
          onConfirm={() => run(() => cancelPurchaseOrder(po.id))}
        />
      )}
      <ResultLine result={result} />
    </div>
  );
}

export function ReceiveForm({ po }: { po: PurchaseOrder }) {
  const [state, action, pending] = useActionState(receivePurchaseOrder, initial);
  const waiting = po.lines.filter((l) => l.ordered > l.received);
  const [values, setValues] = useState<Record<string, string>>({});
  if (waiting.length === 0) return null;
  const fillAll = () => setValues(Object.fromEntries(waiting.map((l) => [l.id, String(l.ordered - l.received)])));
  return (
    <form action={action} className="border border-emerald/30 bg-emerald/5 p-4 md:p-6">
      <input type="hidden" name="poId" value={po.id} />
      <h3 className="font-display text-lg">Receive what arrived</h3>
      <p className="mt-1 text-base text-ink-soft">Type how many of each arrived. They are added to stock straight away and recorded against this order.</p>
      <ul className="mt-4 divide-y divide-ink/10">
        {waiting.map((l) => (
          <li key={l.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <label htmlFor={`rcv-${l.id}`} className="min-w-0">
              <span className="font-medium">{l.name}</span> · size {l.size}
              <span className="block text-sm text-ink-soft">{l.ordered - l.received} still to come</span>
            </label>
            <input
              id={`rcv-${l.id}`}
              name={`received-${l.id}`}
              value={values[l.id] ?? ""}
              onChange={(e) => setValues((v) => ({ ...v, [l.id]: e.target.value.replace(/\D/g, "") }))}
              inputMode="numeric"
              placeholder="0"
              className="field h-11 min-h-0 w-24 text-center"
            />
          </li>
        ))}
      </ul>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="submit" className="btn" disabled={pending}>
          {pending ? "Adding to stock…" : "Add to stock"}
        </button>
        <button type="button" className="btn btn-outline" onClick={fillAll}>
          Everything arrived
        </button>
        <ResultLine result={state} />
      </div>
    </form>
  );
}
