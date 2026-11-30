"use client";

import { useActionState } from "react";
import { addSizes, saveProductDetails, type FormResult } from "@/app/admin/products/actions";
import type { EditableProduct, ProductFormOptions } from "@/lib/admin/data";

const initial: FormResult = {};
const FAMILIES = ["black", "blue", "brown", "green", "neutral", "orange", "pink", "purple", "red", "white", "yellow"];
const SLEEVES = [
  ["", "Not set"],
  ["short", "Short"],
  ["three-quarter", "Three-quarter"],
  ["long", "Long"],
];

/** Everything about a piece, in plain sections, saved with one button. */
export function ProductDetailsForm({ product: p, options }: { product: EditableProduct; options: ProductFormOptions }) {
  const [state, action, pending] = useActionState(saveProductDetails, initial);
  const cats = options.categories.filter((c) => !c.department || c.department === p.department || p.department === "unisex");
  const siblings = p.groupId ? options.products.filter((o) => o.groupId === p.groupId) : [];
  const label = "label mb-2 block";
  return (
    <form action={action} className="space-y-10">
      <input type="hidden" name="productId" value={p.id} />

      <section className="grid gap-6 md:grid-cols-2">
        <div className="md:col-span-2">
          <label htmlFor="pd-name" className={label}>
            Name
          </label>
          <input id="pd-name" name="name" defaultValue={p.name} required maxLength={120} className="field" />
        </div>
        <div>
          <label htmlFor="pd-price" className={label}>
            Price (₦)
          </label>
          <input id="pd-price" name="price" inputMode="numeric" defaultValue={p.priceNgn || ""} required className="field" />
        </div>
        <div>
          <label htmlFor="pd-status" className={label}>
            In the shop
          </label>
          <select id="pd-status" name="status" defaultValue={p.status === "published" ? "published" : "draft"} className="field">
            <option value="draft">Hidden (not ready yet)</option>
            <option value="published">Shown</option>
          </select>
        </div>
        <div>
          <label htmlFor="pd-cat" className={label}>
            Category
          </label>
          <select id="pd-cat" name="categoryId" defaultValue={p.categoryId ?? ""} className="field">
            <option value="">No category</option>
            {cats.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <label className="flex h-12 items-center gap-3 self-end">
          <input type="checkbox" name="featured" defaultChecked={p.featured} className="h-5 w-5 accent-[var(--color-ink)]" />
          Featured (shown first)
        </label>
      </section>

      <fieldset>
        <legend className="font-display mb-4 text-lg">Collections</legend>
        <div className="flex flex-wrap gap-3">
          {options.collections.map((c) => (
            <label key={c.id} className="flex min-h-12 cursor-pointer items-center gap-3 border border-ink/20 px-4 has-[:checked]:border-ink">
              <input type="checkbox" name="collections" value={c.id} defaultChecked={p.collectionIds.includes(c.id)} className="h-4 w-4 accent-[var(--color-ink)]" />
              {c.name}
              {!c.published && <span className="text-sm text-ink-soft">(hidden)</span>}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="grid gap-6 md:grid-cols-2">
        <legend className="font-display mb-4 text-lg">Colour</legend>
        <div>
          <label htmlFor="pd-colour" className={label}>
            Colour name
          </label>
          <input id="pd-colour" name="colour" defaultValue={p.colour} maxLength={40} className="field uppercase" placeholder="e.g. GREEN" />
        </div>
        <div>
          <label htmlFor="pd-hex" className={label}>
            Swatch colour
          </label>
          <div className="flex items-center gap-3">
            <input id="pd-hex" name="colourHex" type="color" defaultValue={p.colourHex || "#8a8a8a"} className="h-12 w-16 cursor-pointer border border-ink/20 bg-transparent p-1" />
            <span className="text-base text-ink-soft">Shown as the little colour square on cards.</span>
          </div>
        </div>
        <div>
          <label htmlFor="pd-family" className={label}>
            Colour group (for “Shop by colour”)
          </label>
          <select id="pd-family" name="colourFamily" defaultValue={p.colourFamily ?? ""} className="field capitalize">
            <option value="">Not set</option>
            {FAMILIES.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="pd-same" className={label}>
            Same style in another colour
          </label>
          <select id="pd-same" name="sameStyleAs" defaultValue="" className="field">
            <option value="">{siblings.length ? "Keep as it is" : "No other colours"}</option>
            {siblings.length > 0 && <option value="none">Unlink from its other colours</option>}
            {options.products.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </select>
          {siblings.length > 0 && <p className="mt-2 text-base text-ink-soft">Linked with: {siblings.map((s) => s.name).join(", ")}.</p>}
        </div>
      </fieldset>

      <fieldset className="grid gap-6">
        <legend className="font-display mb-4 text-lg">Description and care</legend>
        <div>
          <label htmlFor="pd-desc" className={label}>
            Description
          </label>
          <textarea id="pd-desc" name="description" defaultValue={p.description} rows={6} className="field min-h-36" />
          <p className="mt-2 text-base text-ink-soft">Leave an empty line between paragraphs.</p>
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <label htmlFor="pd-details" className={label}>
              Details (one per line)
            </label>
            <textarea id="pd-details" name="details" defaultValue={p.details.join("\n")} rows={6} className="field min-h-36" />
          </div>
          <div>
            <label htmlFor="pd-occ" className={label}>
              Where to wear (one per line)
            </label>
            <textarea id="pd-occ" name="occasions" defaultValue={p.occasions.join("\n")} rows={6} className="field min-h-36" />
          </div>
          <div>
            <label htmlFor="pd-fabric" className={label}>
              Fabric
            </label>
            <input id="pd-fabric" name="fabric" defaultValue={p.fabric} maxLength={200} className="field" placeholder="e.g. 100% cotton Adire" />
          </div>
          <div>
            <label htmlFor="pd-sleeve" className={label}>
              Sleeve length
            </label>
            <select id="pd-sleeve" name="sleeve" defaultValue={p.sleeve ?? ""} className="field">
              {SLEEVES.map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <label htmlFor="pd-care" className={label}>
              Care (one per line)
            </label>
            <textarea id="pd-care" name="care" defaultValue={p.care.join("\n")} rows={5} className="field min-h-32" />
          </div>
        </div>
      </fieldset>

      <div className="sticky bottom-[calc(var(--tabbar-h)+0.5rem)] z-10 flex flex-wrap items-center gap-4 border border-ink/10 bg-ivory p-4 md:bottom-4">
        <button type="submit" className="btn" disabled={pending}>
          {pending ? "Saving…" : "Save changes"}
        </button>
        <p role="status" className={state.error ? "text-vermilion" : "text-emerald"}>
          {state.error ?? state.message}
        </p>
      </div>
    </form>
  );
}

/** Adds one extra size (for example 20, 22 or XXXL). */
export function AddSizeForm({ productId }: { productId: string }) {
  const [state, action, pending] = useActionState(addSizes, initial);
  return (
    <form action={action} className="flex flex-wrap items-end gap-3">
      <input type="hidden" name="productId" value={productId} />
      <div>
        <label htmlFor="as-size" className="label mb-2 block">
          New size
        </label>
        <input id="as-size" name="size" maxLength={12} className="field h-11 min-h-0 w-28" placeholder="20" />
      </div>
      <div>
        <label htmlFor="as-stock" className="label mb-2 block">
          In stock
        </label>
        <input id="as-stock" name="stock" inputMode="numeric" defaultValue="0" className="field h-11 min-h-0 w-24" />
      </div>
      <button type="submit" className="btn btn-outline h-11 min-h-0" disabled={pending}>
        {pending ? "Adding…" : "Add size"}
      </button>
      {(state.error || state.message) && (
        <p role="status" className={`basis-full text-base ${state.error ? "text-vermilion" : "text-emerald"}`}>
          {state.error ?? state.message}
        </p>
      )}
    </form>
  );
}
