"use client";

import { useActionState, useState } from "react";
import { updateProduct, type ActionResult } from "@/app/admin/actions";

const initial: ActionResult = {};

/** Price, shown/hidden and featured for one piece, saved together. */
export function ProductRow({ id, priceNgn, status, featured }: { id: string; priceNgn: number; status: string; featured: boolean }) {
  const [state, action, pending] = useActionState(updateProduct, initial);
  const [dirty, setDirty] = useState(false);
  return (
    <form action={action} onChange={() => setDirty(true)} className="flex flex-wrap items-end gap-3">
      <input type="hidden" name="productId" value={id} />
      <div>
        <label htmlFor={`price-${id}`} className="label mb-1 block text-ink-soft">
          Price (₦)
        </label>
        <input id={`price-${id}`} name="price" inputMode="numeric" defaultValue={priceNgn || ""} placeholder="Set a price" className="field h-11 min-h-0 w-36 tabular-nums" />
      </div>
      <div>
        <label htmlFor={`status-${id}`} className="label mb-1 block text-ink-soft">
          In the shop
        </label>
        <select id={`status-${id}`} name="status" defaultValue={status === "published" ? "published" : "draft"} className="field h-11 min-h-0 w-36">
          <option value="published">Shown</option>
          <option value="draft">Hidden</option>
        </select>
      </div>
      <label className="flex h-11 items-center gap-2">
        <input type="checkbox" name="featured" defaultChecked={featured} className="h-5 w-5 accent-[var(--color-ink)]" />
        Featured
      </label>
      <button type="submit" className="btn h-11 min-h-0" disabled={pending || !dirty}>
        {pending ? "Saving…" : "Save"}
      </button>
      {(state.error || state.message) && (
        <p role="status" className={`basis-full text-sm ${state.error ? "text-vermilion" : "text-emerald"}`}>
          {state.error ?? state.message}
        </p>
      )}
    </form>
  );
}
