"use client";

import { useActionState, useState } from "react";
import { createGuide, deleteGuide, moveGuide, saveGuide } from "@/app/admin/size-guides/actions";
import type { AdminGuide, GuideTable } from "@/lib/admin/catalogue";
import type { FormResult } from "@/lib/admin/server";
import { parseCsv } from "@/lib/csv";
import { ConfirmButton, MoveButtons, ResultLine, useAdminAction } from "./controls";

const initial: FormResult = {};

/** Text copied from Excel or Google Sheets arrives tab-separated; a CSV file uses commas. */
function parsePasted(text: string): GuideTable | null {
  const lines = text.includes("\t")
    ? text.replace(/\r/g, "").split("\n").filter((l) => l.trim()).map((l) => l.split("\t"))
    : parseCsv(text);
  if (lines.length < 2) return null;
  const width = Math.max(...lines.map((l) => l.length));
  const pad = (r: string[]) => [...r.map((c) => c.trim()), ...Array(width - r.length).fill("")];
  return { columns: pad(lines[0]), rows: lines.slice(1).map(pad) };
}

/** The size finder reads the women's "Bust" row and the men's "Chest" column. */
function finderCheck(department: AdminGuide["department"], t: GuideTable): string | null {
  if (department === "women" && !t.rows.some((r) => r[0]?.trim().toLowerCase() === "bust"))
    return "The size finder looks for a row called “Bust” (first column). Without it, shoppers can still pick their usual size, but not enter a measurement.";
  if (department === "men" && !t.columns.some((c) => c.trim().toLowerCase() === "chest"))
    return "The size finder looks for a column called “Chest”. Without it, shoppers can still pick their usual size, but not enter a measurement.";
  return null;
}

export function GuideEditor({ guide, first, last, isMain }: { guide: AdminGuide; first: boolean; last: boolean; isMain: boolean }) {
  const [state, action, pending] = useActionState(saveGuide, initial);
  const [run] = useAdminAction();
  const [table, setTable] = useState<GuideTable>(guide.table);
  const [pasting, setPasting] = useState(false);
  const [paste, setPaste] = useState("");
  const [pasteError, setPasteError] = useState("");
  const warn = finderCheck(guide.department, table);
  const cols = table.columns.length;

  const setCell = (r: number, c: number, v: string) => setTable((t) => ({ ...t, rows: t.rows.map((row, i) => (i === r ? row.map((cell, j) => (j === c ? v : cell)) : row)) }));
  const setCol = (c: number, v: string) => setTable((t) => ({ ...t, columns: t.columns.map((x, j) => (j === c ? v : x)) }));
  const addRow = () => setTable((t) => ({ ...t, rows: [...t.rows, Array(cols).fill("")] }));
  const addCol = () => setTable((t) => ({ columns: [...t.columns, ""], rows: t.rows.map((r) => [...r, ""]) }));
  const dropRow = (r: number) => setTable((t) => ({ ...t, rows: t.rows.filter((_, i) => i !== r) }));
  const dropCol = (c: number) => setTable((t) => ({ columns: t.columns.filter((_, j) => j !== c), rows: t.rows.map((r) => r.filter((_, j) => j !== c)) }));

  return (
    <section aria-labelledby={`g-${guide.id}`} className="border border-ink/15 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 id={`g-${guide.id}`} className="font-display text-lg">
          {guide.name}
          {isMain && <span className="ml-3 bg-emerald/12 px-2 py-0.5 align-middle font-sans text-sm font-medium text-emerald-deep normal-case">Used on product pages</span>}
        </h3>
        <MoveButtons name={guide.name} first={first} last={last} onMove={(dir) => run(() => moveGuide(guide.id, guide.department, dir))} />
      </div>

      <form action={action} className="mt-5 space-y-5">
        <input type="hidden" name="guideId" value={guide.id} />
        <input type="hidden" name="table" value={JSON.stringify(table)} />
        <div className="flex flex-wrap gap-4">
          <div className="w-full sm:w-80">
            <label htmlFor={`gn-${guide.id}`} className="label mb-1 block text-ink-soft">
              Name
            </label>
            <input id={`gn-${guide.id}`} name="name" defaultValue={guide.name} required maxLength={80} className="field h-11 min-h-0" />
          </div>
          <div>
            <label htmlFor={`gu-${guide.id}`} className="label mb-1 block text-ink-soft">
              Measured in
            </label>
            <select id={`gu-${guide.id}`} name="unit" defaultValue={guide.unit} className="field h-11 min-h-0 w-40">
              <option value="in">Inches</option>
              <option value="cm">Centimetres</option>
            </select>
          </div>
        </div>

        <div className="relative overflow-x-auto">
          <table className="border-collapse text-base">
            <thead>
              <tr>
                {table.columns.map((c, j) => (
                  <th key={j} scope="col" className="border border-ink/15 bg-sand/60 p-1 align-top">
                    <input aria-label={`Column ${j + 1} heading`} value={c} onChange={(e) => setCol(j, e.target.value)} maxLength={40} className="h-10 w-24 bg-transparent px-2 font-medium outline-none focus:bg-white" />
                    {cols > 2 && (
                      <button type="button" onClick={() => dropCol(j)} aria-label={`Remove column ${c || j + 1}`} className="block h-8 w-full cursor-pointer text-sm text-ink-soft hover:text-crimson">
                        Remove
                      </button>
                    )}
                  </th>
                ))}
                <th className="p-1 align-top">
                  <button type="button" onClick={addCol} disabled={cols >= 20} className="btn btn-outline h-10 min-h-0 px-3 whitespace-nowrap">
                    + Column
                  </button>
                </th>
              </tr>
            </thead>
            <tbody>
              {table.rows.map((row, i) => (
                <tr key={i}>
                  {row.map((cell, j) => (
                    <td key={j} className={`border border-ink/15 p-0 ${j === 0 ? "bg-sand/30" : ""}`}>
                      <input
                        aria-label={`${row[0] || `Row ${i + 1}`}, ${table.columns[j] || `column ${j + 1}`}`}
                        value={cell}
                        onChange={(e) => setCell(i, j, e.target.value)}
                        maxLength={40}
                        className={`h-11 w-24 bg-transparent px-2 outline-none focus:bg-white ${j === 0 ? "font-medium" : "tabular-nums"}`}
                      />
                    </td>
                  ))}
                  <td className="px-1">
                    {table.rows.length > 1 && (
                      <button type="button" onClick={() => dropRow(i)} aria-label={`Remove row ${row[0] || i + 1}`} className="h-11 cursor-pointer px-2 text-sm text-ink-soft hover:text-crimson">
                        Remove
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={addRow} disabled={table.rows.length >= 60} className="btn btn-outline h-11 min-h-0">
            + Row
          </button>
          <button type="button" onClick={() => setPasting((v) => !v)} aria-expanded={pasting} className="btn btn-outline h-11 min-h-0">
            Paste from a spreadsheet
          </button>
        </div>
        {pasting && (
          <div className="border border-ink/15 bg-white p-4">
            <label htmlFor={`gp-${guide.id}`} className="mb-2 block text-base">
              Copy the cells in Excel or Google Sheets (headings included) and paste them here. This replaces the table above; nothing is saved until you press Save.
            </label>
            <textarea id={`gp-${guide.id}`} value={paste} onChange={(e) => setPaste(e.target.value)} rows={5} className="field py-3 font-mono text-sm" />
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button
                type="button"
                className="btn h-11 min-h-0"
                onClick={() => {
                  const t = parsePasted(paste);
                  if (!t) return setPasteError("Paste at least a heading row and one more row.");
                  if (t.columns.length > 20 || t.rows.length > 60) return setPasteError("That is too big: at most 20 columns and 60 rows.");
                  setTable(t);
                  setPaste("");
                  setPasteError("");
                  setPasting(false);
                }}
              >
                Use this table
              </button>
              {pasteError && <span className="text-vermilion">{pasteError}</span>}
            </div>
          </div>
        )}
        {warn && <p className="border border-gold/40 bg-gold/10 p-3 text-base">{warn}</p>}

        <div>
          <label htmlFor={`gnotes-${guide.id}`} className="label mb-1 block text-ink-soft">
            Note under the table (optional)
          </label>
          <textarea id={`gnotes-${guide.id}`} name="notes" defaultValue={guide.notes} rows={2} maxLength={1000} className="field py-3" placeholder="e.g. Sizes 8 to 18 are in stock. Other sizes can be made to order." />
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <button type="submit" className="btn" disabled={pending}>
            {pending ? "Saving…" : "Save"}
          </button>
          <ResultLine result={state} />
        </div>
      </form>
      <div className="mt-4 border-t border-ink/10 pt-3">
        <ConfirmButton
          label="Delete this guide"
          title={`Delete ${guide.name}?`}
          body={isMain ? "This is the guide shown on product pages. If you delete it, the next guide in this list takes its place, or pieces show no size guide." : "It disappears from the Size guide page."}
          confirmLabel="Delete guide"
          onConfirm={() => run(() => deleteGuide(guide.id))}
        />
      </div>
    </section>
  );
}

export function AddGuide({ department }: { department: "women" | "men" }) {
  const [run, pending] = useAdminAction();
  return (
    <button type="button" className="btn btn-outline" disabled={pending} onClick={() => run(() => createGuide(department))}>
      {pending ? "Adding…" : `Add a ${department === "women" ? "women’s" : "men’s"} guide`}
    </button>
  );
}
