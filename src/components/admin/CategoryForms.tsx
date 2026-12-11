"use client";

import { useActionState } from "react";
import { createCategory, deleteCategory, moveCategory, saveCategory } from "@/app/admin/categories/actions";
import type { AdminCategory } from "@/lib/admin/catalogue";
import type { FormResult } from "@/lib/admin/server";
import { ConfirmButton, MoveButtons, ResultLine, useAdminAction } from "./controls";

const initial: FormResult = {};
const small = "label mb-1 block text-ink-soft";

function DepartmentSelect({ id, value }: { id: string; value: string | null }) {
  return (
    <select id={id} name="department" defaultValue={value ?? ""} className="field h-11 min-h-0 w-40">
      <option value="women">Women</option>
      <option value="men">Men</option>
      <option value="">Everyone</option>
    </select>
  );
}

/** One category: name, who it is for, in the menu or not; move, save and delete. */
export function CategoryRow({ c, first, last }: { c: AdminCategory; first: boolean; last: boolean }) {
  const [state, action, pending] = useActionState(saveCategory, initial);
  const [run, moving] = useAdminAction();
  return (
    <li className="py-4">
      <form action={action} className="flex flex-wrap items-end gap-3">
        <input type="hidden" name="categoryId" value={c.id} />
        <MoveButtons name={c.name} first={first} last={last} disabled={moving} onMove={(dir) => run(() => moveCategory(c.id, c.department, dir))} />
        <div className="w-full sm:w-56">
          <label htmlFor={`cn-${c.id}`} className={small}>
            Name
          </label>
          <input id={`cn-${c.id}`} name="name" defaultValue={c.name} required maxLength={60} className="field h-11 min-h-0" />
        </div>
        <div>
          <label htmlFor={`cd-${c.id}`} className={small}>
            For
          </label>
          <DepartmentSelect id={`cd-${c.id}`} value={c.department === "unisex" ? null : c.department} />
        </div>
        <div>
          <label htmlFor={`cm-${c.id}`} className={small}>
            In the menu
          </label>
          <select id={`cm-${c.id}`} name="inMenu" defaultValue={c.inMenu ? "yes" : "no"} className="field h-11 min-h-0 w-28">
            <option value="yes">Yes</option>
            <option value="no">No</option>
          </select>
        </div>
        <button type="submit" className="btn btn-outline h-11 min-h-0" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </button>
        <span className="pb-3 text-base text-ink-soft">
          {c.shownPieces} in the shop{c.pieces !== c.shownPieces && `, ${c.pieces - c.shownPieces} hidden`}. Address: /category/{c.slug}
        </span>
        <ConfirmButton
          label="Delete"
          title={`Delete ${c.name}?`}
          body={c.pieces ? `${c.pieces} ${c.pieces === 1 ? "piece is" : "pieces are"} in this category. They stay in the shop but without a category until you choose another on each product page.` : "No pieces are in this category."}
          confirmLabel="Delete category"
          onConfirm={() => run(() => deleteCategory(c.id))}
        />
        <div className="basis-full">
          <ResultLine result={state} />
        </div>
      </form>
    </li>
  );
}

export function NewCategoryForm() {
  const [state, action, pending] = useActionState(createCategory, initial);
  return (
    <form action={action} className="flex flex-wrap items-end gap-3">
      <div className="w-full sm:w-64">
        <label htmlFor="nc-name" className={small}>
          Name
        </label>
        <input id="nc-name" name="name" required maxLength={60} placeholder="e.g. Jumpsuits" className="field h-11 min-h-0" />
      </div>
      <div>
        <label htmlFor="nc-dept" className={small}>
          For
        </label>
        <DepartmentSelect id="nc-dept" value="women" />
      </div>
      <button type="submit" className="btn h-11 min-h-0" disabled={pending}>
        {pending ? "Adding…" : "Add category"}
      </button>
      <div className="basis-full">
        <ResultLine result={state} />
      </div>
    </form>
  );
}
