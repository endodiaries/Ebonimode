"use client";

import { useActionState, useState } from "react";
import { setStock, type ActionResult } from "@/app/admin/actions";

const initial: ActionResult = {};

/** One size: its stock number, a reason, and Save. Low and sold-out sizes are highlighted. */
export function StockSize({ variantId, size, stock, waiting, reorderLevel = 2 }: { variantId: string; size: string; stock: number; waiting: number; reorderLevel?: number }) {
  const [state, action, pending] = useActionState(setStock, initial);
  const [value, setValue] = useState(String(stock));
  const changed = value !== String(stock);
  const increasing = Number(value) > stock;
  const low = stock > 0 && stock <= reorderLevel;
  const tone = stock < 1 ? "border-crimson/50 bg-crimson/5" : low ? "border-gold/60 bg-gold/10" : "border-ink/15";
  return (
    <form action={action} className={`border p-3 ${tone}`}>
      <input type="hidden" name="variantId" value={variantId} />
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={`stock-${variantId}`} className="font-medium">
          Size {size}
        </label>
        <span className="text-sm text-ink-soft">{stock < 1 ? "Sold out" : low ? "Low" : ""}</span>
      </div>
      <div className="mt-2 flex items-center gap-1">
        <button type="button" className="h-11 w-11 shrink-0 border border-ink/20 text-xl" aria-label={`One fewer of size ${size}`} onClick={() => setValue(String(Math.max(0, (Number(value) || 0) - 1)))}>
          −
        </button>
        <input
          id={`stock-${variantId}`}
          name="stock"
          inputMode="numeric"
          value={value}
          onChange={(e) => setValue(e.target.value.replace(/\D/g, "").slice(0, 5))}
          className="field h-11 min-h-0 w-full text-center tabular-nums"
        />
        <button type="button" className="h-11 w-11 shrink-0 border border-ink/20 text-xl" aria-label={`One more of size ${size}`} onClick={() => setValue(String((Number(value) || 0) + 1))}>
          +
        </button>
      </div>
      {changed && (
        <div className="mt-2 space-y-2">
          <label className="sr-only" htmlFor={`reason-${variantId}`}>
            Reason
          </label>
          <select id={`reason-${variantId}`} name="reason" defaultValue={increasing ? "restock" : "stocktake"} key={increasing ? "up" : "down"} className="field h-11 min-h-0 text-base">
            <option value="restock">Restock (new pieces made)</option>
            <option value="stocktake">Stock count correction</option>
            <option value="return">Customer return</option>
            <option value="damage">Damaged / removed</option>
            <option value="adjustment">Other adjustment</option>
          </select>
          <button type="submit" className="btn h-11 min-h-0 w-full" disabled={pending}>
            {pending ? "Saving…" : "Save"}
          </button>
        </div>
      )}
      {waiting > 0 && (
        <p className="mt-2 text-sm text-ink-soft">
          {waiting} {waiting === 1 ? "person" : "people"} waiting
        </p>
      )}
      {(state.error || state.message) && (
        <p role="status" className={`mt-2 text-sm ${state.error ? "text-vermilion" : "text-emerald"}`}>
          {state.error ?? state.message}
        </p>
      )}
    </form>
  );
}
