"use client";

import { useRef, useState } from "react";
import { applyImport, previewImport } from "@/app/admin/stock/actions";
import { ResultLine, useAdminAction } from "@/components/admin/controls";
import type { FormResult } from "@/lib/admin/server";
import type { ImportPlan } from "@/lib/admin/stock-import";

/** Upload a CSV, see exactly what it would change (a dry run), then apply it. */
export function ImportScreen() {
  const input = useRef<HTMLInputElement>(null);
  const [csv, setCsv] = useState("");
  const [fileName, setFileName] = useState("");
  const [plan, setPlan] = useState<ImportPlan | null>(null);
  const [reason, setReason] = useState("stocktake");
  const [result, setResult] = useState<FormResult>({});
  const [run, pending] = useAdminAction();

  const choose = async (file: File | undefined) => {
    if (!file) return;
    setResult({});
    setPlan(null);
    if (file.size > 2_000_000) return setResult({ error: "That file is too big. Please import at most 2,000 rows at a time." });
    const text = await file.text();
    setCsv(text);
    setFileName(file.name);
    run(async () => setPlan(await previewImport(text)));
  };

  const stockChanges = plan?.changes.filter((c) => c.stock).length ?? 0;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="btn" disabled={pending} onClick={() => input.current?.click()}>
          {fileName ? "Choose another file" : "Choose a CSV file"}
        </button>
        {fileName && <span className="text-base text-ink-soft">{fileName}</span>}
        <input ref={input} type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => choose(e.target.files?.[0])} />
      </div>
      {pending && !plan && <p className="text-ink-soft">Checking the file…</p>}

      {plan && (
        <section aria-labelledby="preview-title" className="border border-ink/15 bg-white p-4 md:p-6">
          <h2 id="preview-title" className="font-display text-xl">
            Preview (nothing is saved yet)
          </h2>
          <p className="mt-2 text-ink-soft">
            {plan.rowsRead} rows read · {plan.changes.length} sizes would change · {plan.errors.length} {plan.errors.length === 1 ? "problem" : "problems"}
          </p>

          {plan.errors.length > 0 && (
            <div className="mt-4 border border-crimson/30 bg-crimson/5 p-4">
              <p className="font-medium text-crimson">Fix these in the file, then choose it again. Nothing is imported while there are problems.</p>
              <ul className="mt-2 max-h-72 list-disc space-y-1 overflow-y-auto pl-5 text-base">
                {plan.errors.map((e, i) => (
                  <li key={i}>
                    Row {e.line}: {e.message}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {plan.changes.length > 0 && (
            <div className="relative mt-4 max-h-[28rem] overflow-auto">
              <table className="w-full min-w-[32rem] text-left text-base">
                <thead className="sticky top-0 bg-white text-sm text-ink-soft">
                  <tr>
                    <th scope="col" className="py-2 pr-3 font-medium">Row</th>
                    <th scope="col" className="py-2 pr-3 font-medium">Piece and size</th>
                    <th scope="col" className="py-2 pr-3 font-medium">Stock</th>
                    <th scope="col" className="py-2 font-medium">Settings</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/10">
                  {plan.changes.map((c) => (
                    <tr key={c.variantId} className="align-top">
                      <td className="py-2 pr-3 text-ink-soft">{c.line}</td>
                      <td className="py-2 pr-3">{c.label}</td>
                      <td className="py-2 pr-3 whitespace-nowrap tabular-nums">
                        {c.stock ? (
                          <>
                            {c.stock.from} → <strong>{c.stock.to}</strong>
                          </>
                        ) : (
                          <span className="text-ink-soft">same</span>
                        )}
                      </td>
                      <td className="py-2 text-ink-soft">{c.settings.join(" · ") || "same"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {plan.errors.length === 0 && plan.changes.length > 0 && (
            <div className="mt-6 flex flex-wrap items-end gap-4">
              {stockChanges > 0 && (
                <div>
                  <label htmlFor="imp-reason" className="label mb-1 block">
                    Why the stock changed
                  </label>
                  <select id="imp-reason" value={reason} onChange={(e) => setReason(e.target.value)} className="field h-11 min-h-0 w-64">
                    <option value="stocktake">Stock count correction</option>
                    <option value="restock">Restock (new pieces made)</option>
                    <option value="return">Customer returns</option>
                    <option value="damage">Damaged / removed</option>
                    <option value="adjustment">Other adjustment</option>
                  </select>
                </div>
              )}
              <button
                type="button"
                className="btn"
                disabled={pending}
                onClick={() =>
                  run(async () => {
                    const r = await applyImport(csv, reason);
                    setResult(r);
                    if (r.ok) {
                      setPlan(null);
                      setCsv("");
                      setFileName("");
                      if (input.current) input.current.value = "";
                    }
                  })
                }
              >
                {pending ? "Importing…" : `Import ${plan.changes.length} ${plan.changes.length === 1 ? "change" : "changes"}`}
              </button>
            </div>
          )}
          {plan.errors.length === 0 && plan.changes.length === 0 && <p className="mt-4">The file matches what is already saved. Nothing to import.</p>}
        </section>
      )}
      <ResultLine result={result} />
    </div>
  );
}
