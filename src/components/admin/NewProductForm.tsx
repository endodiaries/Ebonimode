"use client";

import { useActionState } from "react";
import { createProduct, type FormResult } from "@/app/admin/products/actions";

const initial: FormResult = {};

/** Step 1 of adding a piece: name, department and price. Everything else comes on the next page. */
export function NewProductForm() {
  const [state, action, pending] = useActionState(createProduct, initial);
  return (
    <form action={action} className="max-w-xl space-y-6">
      <div>
        <label htmlFor="np-name" className="label mb-2 block">
          Name of the piece
        </label>
        <input id="np-name" name="name" required maxLength={120} className="field" placeholder="e.g. Ada Pant Set in GREEN" />
        <p className="mt-2 text-base text-ink-soft">For a colourway, add the colour in capitals at the end, like the others: “… in GREEN”.</p>
      </div>
      <fieldset>
        <legend className="label mb-2">For</legend>
        <div className="flex flex-wrap gap-3">
          {[
            ["women", "Women"],
            ["men", "Men"],
            ["unisex", "Unisex"],
          ].map(([value, label], i) => (
            <label key={value} className="flex h-12 cursor-pointer items-center gap-3 border border-ink/20 px-4 has-[:checked]:border-ink">
              <input type="radio" name="department" value={value} defaultChecked={i === 0} className="h-4 w-4 accent-[var(--color-ink)]" />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <label htmlFor="np-price" className="label mb-2 block">
          Price (₦)
        </label>
        <input id="np-price" name="price" inputMode="numeric" required className="field w-48" placeholder="180000" />
      </div>
      <button type="submit" className="btn" disabled={pending}>
        {pending ? "Creating…" : "Create and add photos"}
      </button>
      {state.error && (
        <p role="alert" className="text-vermilion">
          {state.error}
        </p>
      )}
      <p className="text-base text-ink-soft">The piece starts hidden from the shop, with the usual sizes at 0 in stock, until you are ready to show it.</p>
    </form>
  );
}
