"use client";

import { useActionState } from "react";
import { deleteRate, deleteZone, saveRate, saveZone } from "@/app/admin/delivery/actions";
import type { DeliveryRate, DeliveryZone } from "@/lib/admin/shop";
import type { FormResult } from "@/lib/admin/server";
import { ConfirmButton, ResultLine, useAdminAction } from "./controls";

const initial: FormResult = {};
const small = "label mb-1 block text-ink-soft";

/** A delivery zone: its name, the countries it covers, and on/off. Also used to add a zone. */
export function ZoneForm({ zone }: { zone?: DeliveryZone }) {
  const [state, action, pending] = useActionState(saveZone, initial);
  const id = zone?.id ?? "new";
  return (
    <form action={action} className="flex flex-wrap items-end gap-3">
      {zone && <input type="hidden" name="zoneId" value={zone.id} />}
      <div className="w-full sm:w-auto">
        <label htmlFor={`zn-${id}`} className={small}>
          Zone name
        </label>
        <input id={`zn-${id}`} name="name" defaultValue={zone?.name} required maxLength={80} placeholder="e.g. International" className="field h-11 min-h-0 sm:w-56" />
      </div>
      <div className="w-full min-w-0 sm:w-auto sm:flex-1">
        <label htmlFor={`zc-${id}`} className={small}>
          Countries (two-letter codes)
        </label>
        <input id={`zc-${id}`} name="countries" defaultValue={zone?.countries.join(", ")} required placeholder="NG  or  GB, US, CA, GH" className="field h-11 min-h-0 uppercase" />
      </div>
      <div>
        <label htmlFor={`za-${id}`} className={small}>
          At checkout
        </label>
        <select id={`za-${id}`} name="active" defaultValue={zone && !zone.active ? "no" : "yes"} className="field h-11 min-h-0 w-36">
          <option value="yes">Offered</option>
          <option value="no">Not offered</option>
        </select>
      </div>
      <button type="submit" className={`btn h-11 min-h-0 ${zone ? "btn-outline" : ""}`} disabled={pending}>
        {pending ? "Saving…" : zone ? "Save zone" : "Add zone"}
      </button>
      <div className="basis-full">
        <ResultLine result={state} />
      </div>
    </form>
  );
}

/** One delivery option (or a blank one to add): name, fee, how many days, on/off. */
export function RateForm({ zoneId, rate }: { zoneId: string; rate?: DeliveryRate }) {
  const [state, action, pending] = useActionState(saveRate, initial);
  const [run] = useAdminAction();
  const id = rate?.id ?? `new-${zoneId}`;
  return (
    <form action={action} className={`flex flex-wrap items-end gap-3 py-4 ${rate && !rate.active ? "opacity-70" : ""}`}>
      <input type="hidden" name="zoneId" value={zoneId} />
      {rate && <input type="hidden" name="rateId" value={rate.id} />}
      <div className="w-full sm:w-auto">
        <label htmlFor={`rn-${id}`} className={small}>
          Option
        </label>
        <input id={`rn-${id}`} name="name" defaultValue={rate?.name} required maxLength={80} placeholder="e.g. Lagos Island" className="field h-11 min-h-0 sm:w-52" />
      </div>
      <div>
        <label htmlFor={`rp-${id}`} className={small}>
          Fee (₦)
        </label>
        <input id={`rp-${id}`} name="price" defaultValue={rate ? String(rate.priceNgn) : ""} required inputMode="decimal" className="field h-11 min-h-0 w-28" />
      </div>
      <fieldset className="flex items-end gap-2">
        <legend className={small}>Days to arrive</legend>
        <input aria-label="Shortest" name="minDays" defaultValue={rate?.minDays ?? ""} inputMode="numeric" placeholder="from" className="field h-11 min-h-0 w-20" />
        <span className="pb-3">to</span>
        <input aria-label="Longest" name="maxDays" defaultValue={rate?.maxDays ?? ""} inputMode="numeric" placeholder="to" className="field h-11 min-h-0 w-20" />
      </fieldset>
      <div>
        <label htmlFor={`ra-${id}`} className={small}>
          Status
        </label>
        <select id={`ra-${id}`} name="active" defaultValue={rate && !rate.active ? "no" : "yes"} className="field h-11 min-h-0 w-28">
          <option value="yes">On</option>
          <option value="no">Off</option>
        </select>
      </div>
      <button type="submit" className={`btn h-11 min-h-0 ${rate ? "btn-outline" : ""}`} disabled={pending}>
        {pending ? "Saving…" : rate ? "Save" : "Add option"}
      </button>
      {rate && (
        <ConfirmButton
          label="Delete"
          title={`Delete ${rate.name}?`}
          body="Customers can no longer choose it. Past orders keep the fee they paid."
          confirmLabel="Delete option"
          onConfirm={() => run(() => deleteRate(rate.id))}
        />
      )}
      <div className="basis-full">
        <ResultLine result={state} />
      </div>
    </form>
  );
}

export function DeleteZone({ zone }: { zone: DeliveryZone }) {
  const [run] = useAdminAction();
  return (
    <ConfirmButton
      label="Delete zone"
      title={`Delete ${zone.name}?`}
      body={`Its ${zone.rates.length} delivery ${zone.rates.length === 1 ? "option goes" : "options go"} too, so customers in ${zone.countries.join(", ")} cannot check out unless another zone covers them. Past orders are not affected.`}
      confirmLabel="Delete zone"
      onConfirm={() => run(() => deleteZone(zone.id))}
    />
  );
}
