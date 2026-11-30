import "server-only";
import { parseCsv } from "@/lib/csv";
import type { InventoryRow } from "./inventory";

/**
 * Turns an uploaded stock CSV into a plan: what would change for each size, and every problem
 * with the line it is on. The preview shows this plan; applying recomputes it from the same file
 * on the server, so nothing from the browser is trusted.
 *
 * Columns (any order, header names as exported): variant_id or sku to find the size; then any of
 * stock, reorder_level, reorder_qty, cost_price_ngn, barcode, bin, supplier. A blank cell leaves
 * that value as it is. Other columns (product, colour, size) are ignored.
 */

export const EXPORT_HEADER = ["variant_id", "product", "colour", "size", "sku", "stock", "reorder_level", "reorder_qty", "cost_price_ngn", "barcode", "bin", "supplier"];

type Settings = { cost_price_ngn: number | null; reorder_level: number; reorder_qty: number; barcode: string | null; bin_location: string | null; supplier_id: string | null };

export type PlannedChange = {
  line: number;
  variantId: string;
  label: string;
  stock: { from: number; to: number } | null;
  /** Readable list of settings changes, e.g. "Reorder level 3 → 5". */
  settings: string[];
  /** Full settings row to save, when any setting changed. */
  settingsRow: (Settings & { variant_id: string }) | null;
};

export type ImportPlan = { changes: PlannedChange[]; errors: { line: number; message: string }[]; rowsRead: number };

const naira = (n: number) => `₦${n.toLocaleString("en-NG")}`;

export function planImport(text: string, inventory: InventoryRow[], suppliers: { id: string; name: string }[]): ImportPlan {
  const rows = parseCsv(text);
  const errors: ImportPlan["errors"] = [];
  if (rows.length < 2) return { changes: [], errors: [{ line: 1, message: "The file is empty or has only a header row." }], rowsRead: 0 };
  if (rows.length > 2001) return { changes: [], errors: [{ line: 1, message: "Please import at most 2,000 rows at a time." }], rowsRead: 0 };

  const header = rows[0].map((h) => h.trim().toLowerCase().replace(/\s+/g, "_"));
  const col = (name: string) => header.indexOf(name);
  if (col("variant_id") < 0 && col("sku") < 0) {
    return { changes: [], errors: [{ line: 1, message: "The file needs a variant_id or sku column to know which size each row is. Export the stock first and edit that file." }], rowsRead: 0 };
  }

  const byId = new Map(inventory.map((r) => [r.variantId, r]));
  const bySku = new Map(inventory.filter((r) => r.sku).map((r) => [r.sku!.toLowerCase(), r]));
  const supplierBy = new Map(suppliers.map((s) => [s.name.trim().toLowerCase(), s.id]));
  const barcodeOwner = new Map(inventory.filter((r) => r.barcode).map((r) => [r.barcode!, r.variantId]));
  const seen = new Set<string>();
  const changes: PlannedChange[] = [];

  rows.slice(1).forEach((r, n) => {
    const line = n + 2;
    const get = (name: string) => (col(name) >= 0 ? (r[col(name)] ?? "").trim() : "");
    const id = get("variant_id");
    const sku = get("sku").toLowerCase();
    const v = (id && byId.get(id)) || (sku && bySku.get(sku)) || null;
    if (!v) return errors.push({ line, message: id || sku ? `No size found for ${id || get("sku")}.` : "No variant_id or sku on this row." });
    if (seen.has(v.variantId)) return errors.push({ line, message: `${v.productName} size ${v.size} appears more than once in the file.` });
    seen.add(v.variantId);
    const label = `${v.productName} · size ${v.size}`;

    const whole = (name: string, what: string): number | undefined | null => {
      const raw = get(name).replace(/,/g, "");
      if (raw === "") return undefined;
      if (!/^\d{1,6}$/.test(raw)) {
        errors.push({ line, message: `${label}: ${what} must be a whole number of 0 or more (got “${get(name)}”).` });
        return null;
      }
      return Number(raw);
    };
    const stock = whole("stock", "stock");
    const level = whole("reorder_level", "reorder level");
    const qty = whole("reorder_qty", "reorder quantity");
    let cost: number | undefined | null;
    const costRaw = get("cost_price_ngn").replace(/[₦,\s]/g, "");
    if (costRaw !== "") {
      if (!/^\d{1,9}(\.\d{1,2})?$/.test(costRaw)) {
        errors.push({ line, message: `${label}: cost price must be a number in naira (got “${get("cost_price_ngn")}”).` });
        cost = null;
      } else cost = Number(costRaw);
    }
    const barcode = get("barcode").replace(/^'/, "");
    if (barcode && barcode.length > 64) errors.push({ line, message: `${label}: the barcode is too long.` });
    if (barcode && barcodeOwner.has(barcode) && barcodeOwner.get(barcode) !== v.variantId) errors.push({ line, message: `${label}: barcode ${barcode} already belongs to another size.` });
    if (barcode) barcodeOwner.set(barcode, v.variantId);
    const bin = get("bin").slice(0, 40);
    const supplierName = get("supplier");
    let supplierId: string | null | undefined;
    if (supplierName) {
      supplierId = supplierBy.get(supplierName.toLowerCase());
      if (!supplierId) {
        errors.push({ line, message: `${label}: no supplier called “${supplierName}”. Add the supplier first, or leave the cell empty.` });
        supplierId = null;
      }
    }
    if (stock === null || level === null || qty === null || cost === null || supplierId === null) return;

    const next: Settings = {
      cost_price_ngn: cost ?? v.costNgn,
      reorder_level: level ?? v.reorderLevel,
      reorder_qty: qty ?? v.reorderQty,
      barcode: barcode || v.barcode,
      bin_location: bin || v.bin,
      supplier_id: supplierId ?? v.supplierId,
    };
    const settings: string[] = [];
    if (next.cost_price_ngn !== v.costNgn) settings.push(`Cost ${v.costNgn == null ? "not set" : naira(v.costNgn)} → ${naira(next.cost_price_ngn ?? 0)}`);
    if (next.reorder_level !== v.reorderLevel) settings.push(`Reorder level ${v.reorderLevel} → ${next.reorder_level}`);
    if (next.reorder_qty !== v.reorderQty) settings.push(`Reorder quantity ${v.reorderQty} → ${next.reorder_qty}`);
    if (next.barcode !== v.barcode) settings.push(`Barcode → ${next.barcode}`);
    if (next.bin_location !== v.bin) settings.push(`Shelf → ${next.bin_location}`);
    if (next.supplier_id !== v.supplierId) settings.push(`Supplier → ${supplierName}`);
    const stockChange = stock !== undefined && stock !== v.stock ? { from: v.stock, to: stock } : null;
    if (stockChange || settings.length) {
      changes.push({ line, variantId: v.variantId, label, stock: stockChange, settings, settingsRow: settings.length ? { variant_id: v.variantId, ...next } : null });
    }
  });

  return { changes, errors, rowsRead: rows.length - 1 };
}
