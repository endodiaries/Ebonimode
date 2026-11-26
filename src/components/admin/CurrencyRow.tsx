"use client";

import { useActionState } from "react";
import { updateCurrency, type ActionResult } from "@/app/admin/actions";

const initial: ActionResult = {};

/** "1 USD = ₦ [1,400]" with a switch to show the currency on the site. */
export function CurrencyRow({ code, name, symbol, nairaPerUnit, display, ageDays: days }: { code: string; name: string; symbol: string; nairaPerUnit: number; display: boolean; ageDays: number }) {
  const [state, action, pending] = useActionState(updateCurrency, initial);
  return (
    <form action={action} className="grid gap-3 border border-ink/10 p-5 md:grid-cols-[12rem_1fr_auto_auto] md:items-center">
      <input type="hidden" name="code" value={code} />
      <div>
        <p className="font-medium">{name}</p>
        <p className={`text-sm ${days > 7 ? "text-chestnut" : "text-ink-soft"}`}>
          Updated {days === 0 ? "today" : days === 1 ? "yesterday" : `${days} days ago`}
          {days > 7 ? " · please check the rate" : ""}
        </p>
      </div>
      <label className="flex items-center gap-2">
        <span className="whitespace-nowrap">
          1 {code} ({symbol}) = ₦
        </span>
        <input name="naira" inputMode="decimal" defaultValue={nairaPerUnit} className="field h-11 min-h-0 w-32 tabular-nums" aria-label={`Naira per ${code}`} />
      </label>
      <label className="flex h-11 items-center gap-2">
        <input type="checkbox" name="display" defaultChecked={display} className="h-5 w-5 accent-[var(--color-ink)]" />
        Show on the site
      </label>
      <button type="submit" className="btn h-11 min-h-0" disabled={pending}>
        {pending ? "Saving…" : "Save"}
      </button>
      {(state.error || state.message) && (
        <p role="status" className={`text-sm md:col-span-4 ${state.error ? "text-vermilion" : "text-emerald"}`}>
          {state.error ?? state.message}
        </p>
      )}
    </form>
  );
}
