"use client";

import { useActionState } from "react";
import { createSupplier, deleteSupplier, saveSupplier } from "@/app/admin/stock/actions";
import { ConfirmButton, ResultLine, useAdminAction } from "@/components/admin/controls";
import type { Supplier } from "@/lib/admin/inventory";
import type { FormResult } from "@/lib/admin/server";

const initial: FormResult = {};
const label = "label mb-2 block";

/** Add or edit a supplier: who makes or sells you pieces, how to reach them and how long they take. */
export function SupplierForm({ supplier }: { supplier?: Supplier }) {
  const [state, action, pending] = useActionState(supplier ? saveSupplier : createSupplier, initial);
  const s = supplier;
  return (
    <form action={action} className="max-w-3xl space-y-6">
      {s && <input type="hidden" name="supplierId" value={s.id} />}
      <div className="grid gap-6 md:grid-cols-2">
        <div className="md:col-span-2">
          <label htmlFor="sp-name" className={label}>
            Name
          </label>
          <input id="sp-name" name="name" defaultValue={s?.name} required maxLength={120} className="field" placeholder="e.g. Adire workshop, Abeokuta" />
        </div>
        <div>
          <label htmlFor="sp-contact" className={label}>
            Contact person
          </label>
          <input id="sp-contact" name="contactName" defaultValue={s?.contactName} maxLength={120} className="field" />
        </div>
        <div>
          <label htmlFor="sp-phone" className={label}>
            Phone or WhatsApp
          </label>
          <input id="sp-phone" name="phone" type="tel" inputMode="tel" defaultValue={s?.phone} maxLength={40} className="field" />
        </div>
        <div>
          <label htmlFor="sp-email" className={label}>
            Email
          </label>
          <input id="sp-email" name="email" type="email" inputMode="email" defaultValue={s?.email} maxLength={160} className="field" />
        </div>
        <div>
          <label htmlFor="sp-lead" className={label}>
            Usual time to deliver (days)
          </label>
          <input id="sp-lead" name="leadTime" inputMode="numeric" defaultValue={s?.leadTimeDays ?? ""} maxLength={3} className="field w-32" />
        </div>
        <div className="md:col-span-2">
          <label htmlFor="sp-notes" className={label}>
            Notes
          </label>
          <textarea id="sp-notes" name="notes" defaultValue={s?.notes} maxLength={1000} rows={3} className="field py-3" placeholder="Fabrics they work with, minimum order, payment terms…" />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" className="btn" disabled={pending}>
          {pending ? "Saving…" : s ? "Save" : "Add supplier"}
        </button>
        <ResultLine result={state} />
      </div>
    </form>
  );
}

export function DeleteSupplier({ id, name }: { id: string; name: string }) {
  const [run] = useAdminAction();
  return (
    <ConfirmButton
      label="Delete this supplier"
      className="h-11 cursor-pointer text-base text-crimson underline underline-offset-4"
      title={`Delete ${name}?`}
      body="Sizes linked to this supplier keep their stock and settings, and past purchase orders stay in the records; they just lose the supplier name."
      confirmLabel="Delete supplier"
      onConfirm={() => run(() => deleteSupplier(id))}
    />
  );
}
