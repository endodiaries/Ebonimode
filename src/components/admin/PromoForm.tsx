"use client";

import { useActionState, useMemo, useState } from "react";
import { deletePromo, savePromo, setPromoActive } from "@/app/admin/promos/actions";
import type { PromoCode, PromoOptions } from "@/lib/admin/shop";
import type { FormResult } from "@/lib/admin/server";
import { ConfirmButton, ResultLine, useAdminAction } from "./controls";

const initial: FormResult = {};
const label = "label mb-2 block";
const toDate = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("en-CA", { timeZone: "Africa/Lagos" }) : "");

/** A short, readable code: letters without look-alikes (no O/0, I/1). */
function randomCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from(crypto.getRandomValues(new Uint8Array(6)), (n) => chars[n % chars.length]).join("");
}

/** Create or edit a promo code, in plain words. */
export function PromoForm({ promo, options }: { promo: PromoCode | null; options: PromoOptions }) {
  const [state, action, pending] = useActionState(savePromo, initial);
  const [code, setCode] = useState(promo?.code ?? "");
  const [type, setType] = useState<PromoCode["type"]>(promo?.type ?? "percentage");
  const [value, setValue] = useState(promo ? String(promo.value) : "");
  const [scope, setScope] = useState<"all" | "some">(promo && (promo.productIds.length || promo.collectionIds.length) ? "some" : "all");
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<Set<string>>(new Set(promo?.productIds ?? []));
  const products = useMemo(() => options.products.filter((p) => picked.has(p.id) || p.name.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 80), [options.products, q, picked]);

  const summary =
    value && Number(value) > 0
      ? `${type === "percentage" ? `${value}% off` : `₦${Number(value).toLocaleString("en-NG")} off`} ${scope === "all" ? "the whole bag" : "the chosen pieces"}`
      : "";

  return (
    <form action={action} className="max-w-3xl space-y-8">
      {promo && <input type="hidden" name="promoId" value={promo.id} />}
      <div>
        <label htmlFor="pc-code" className={label}>
          Code customers type
        </label>
        <div className="flex flex-wrap gap-2">
          <input id="pc-code" name="code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ""))} required maxLength={30} className="field w-64 font-mono uppercase" placeholder="e.g. EID20" />
          <button type="button" className="btn btn-outline" onClick={() => setCode(randomCode())}>
            Make one up
          </button>
        </div>
      </div>

      <fieldset>
        <legend className={label}>Discount</legend>
        <div className="flex flex-wrap items-center gap-3">
          {[
            ["percentage", "Percentage off"],
            ["fixed", "Amount off (₦)"],
          ].map(([v, l]) => (
            <label key={v} className="flex h-12 cursor-pointer items-center gap-3 border border-ink/20 px-4 has-[:checked]:border-ink">
              <input type="radio" name="type" value={v} checked={type === v} onChange={() => setType(v as PromoCode["type"])} className="h-4 w-4 accent-[var(--color-ink)]" />
              {l}
            </label>
          ))}
          <label htmlFor="pc-value" className="sr-only">
            {type === "percentage" ? "Percentage" : "Amount in naira"}
          </label>
          <span className="flex items-center gap-2">
            {type === "fixed" && <span aria-hidden="true">₦</span>}
            <input id="pc-value" name="value" value={value} onChange={(e) => setValue(e.target.value.replace(/[^\d.]/g, ""))} inputMode="decimal" required className="field w-32" />
            {type === "percentage" && <span aria-hidden="true">%</span>}
          </span>
        </div>
        {summary && <p className="mt-3 text-emerald-deep">{summary}</p>}
      </fieldset>

      <fieldset>
        <legend className={label}>Which pieces</legend>
        <div className="flex flex-wrap gap-3">
          {[
            ["all", "Everything"],
            ["some", "Only some collections or pieces"],
          ].map(([v, l]) => (
            <label key={v} className="flex h-12 cursor-pointer items-center gap-3 border border-ink/20 px-4 has-[:checked]:border-ink">
              <input type="radio" name="scope" value={v} checked={scope === v} onChange={() => setScope(v as "all" | "some")} className="h-4 w-4 accent-[var(--color-ink)]" />
              {l}
            </label>
          ))}
        </div>
        {scope === "some" && (
          <div className="mt-4 space-y-5 border border-ink/15 bg-white p-4">
            <div>
              <p className="mb-2 text-base">Collections</p>
              <div className="flex flex-wrap gap-2">
                {options.collections.map((c) => (
                  <label key={c.id} className="flex min-h-11 cursor-pointer items-center gap-2 border border-ink/20 px-3 has-[:checked]:border-ink">
                    <input type="checkbox" name="collections" value={c.id} defaultChecked={promo?.collectionIds.includes(c.id)} className="h-4 w-4 accent-[var(--color-ink)]" />
                    {c.name}
                  </label>
                ))}
              </div>
            </div>
            <div>
              <label htmlFor="pc-q" className="mb-2 block text-base">
                Pieces ({picked.size} chosen)
              </label>
              <input id="pc-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a piece" className="field h-11 min-h-0 w-72 max-w-full" />
              <ul className="mt-2 grid max-h-64 gap-1 overflow-y-auto sm:grid-cols-2">
                {products.map((p) => (
                  <li key={p.id}>
                    <label className="flex min-h-11 cursor-pointer items-center gap-3 px-2 hover:bg-sand/60">
                      <input
                        type="checkbox"
                        name="products"
                        value={p.id}
                        checked={picked.has(p.id)}
                        onChange={(e) =>
                          setPicked((s) => {
                            const n = new Set(s);
                            if (e.target.checked) n.add(p.id);
                            else n.delete(p.id);
                            return n;
                          })
                        }
                        className="h-4 w-4 accent-[var(--color-ink)]"
                      />
                      <span className="text-base">{p.name}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </div>
            <p className="text-base text-ink-soft">The discount applies only to these pieces in the bag; the rest is full price.</p>
          </div>
        )}
      </fieldset>

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor="pc-min" className={label}>
            Minimum spend (optional, ₦)
          </label>
          <input id="pc-min" name="minSpend" inputMode="decimal" defaultValue={promo?.minSpendNgn ?? ""} className="field" />
        </div>
        <div>
          <label htmlFor="pc-limit" className={label}>
            Can be used how many times (optional)
          </label>
          <input id="pc-limit" name="usageLimit" inputMode="numeric" defaultValue={promo?.usageLimit ?? ""} placeholder="No limit" className="field" />
          {promo && <p className="mt-2 text-base text-ink-soft">Used {promo.timesUsed} {promo.timesUsed === 1 ? "time" : "times"} so far.</p>}
        </div>
        <div>
          <label htmlFor="pc-start" className={label}>
            Starts (optional)
          </label>
          <input id="pc-start" name="startsAt" type="date" defaultValue={toDate(promo?.startsAt ?? null)} className="field" />
        </div>
        <div>
          <label htmlFor="pc-end" className={label}>
            Ends (optional, last day)
          </label>
          <input id="pc-end" name="endsAt" type="date" defaultValue={toDate(promo?.endsAt ?? null)} className="field" />
        </div>
        <div>
          <label htmlFor="pc-active" className={label}>
            Status
          </label>
          <select id="pc-active" name="active" defaultValue={promo && !promo.active ? "no" : "yes"} className="field">
            <option value="yes">On</option>
            <option value="no">Off</option>
          </select>
        </div>
      </div>
      <p className="text-base text-ink-soft">Dates are Lagos time. Each code is checked again on the server when the customer pays.</p>
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" className="btn" disabled={pending}>
          {pending ? "Saving…" : promo ? "Save" : "Create code"}
        </button>
        <ResultLine result={state} />
      </div>
    </form>
  );
}

export function PromoRowToggle({ id, active, code }: { id: string; active: boolean; code: string }) {
  const [run, pending] = useAdminAction();
  return (
    <button type="button" className="btn btn-outline h-11 min-h-0 w-32" disabled={pending} aria-label={`${active ? "Switch off" : "Switch on"} ${code}`} onClick={() => run(() => setPromoActive(id, !active))}>
      {active ? "Switch off" : "Switch on"}
    </button>
  );
}

export function DeletePromo({ id, used }: { id: string; used: number }) {
  const [run] = useAdminAction();
  const [result, setResult] = useState<FormResult>({});
  if (used > 0) return <p className="text-base text-ink-soft">This code has been used, so it is kept for your records. Switch it off to stop it working.</p>;
  return (
    <div>
      <ConfirmButton
        label="Delete this code"
        className="h-11 cursor-pointer text-base text-crimson underline underline-offset-4"
        title="Delete this code?"
        body="It has never been used. Customers who type it will be told it is not valid."
        confirmLabel="Delete code"
        onConfirm={() => run(async () => setResult(await deletePromo(id)))}
      />
      <ResultLine result={result} />
    </div>
  );
}
