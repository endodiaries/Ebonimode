"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { DEFAULT_REORDER_LEVEL, DEFAULT_REORDER_QTY, getInventory, type InventoryRow } from "@/lib/admin/inventory";
import { adminDb, isUuid, text, type Db, type FormResult } from "@/lib/admin/server";
import { notifyBackInStock } from "@/lib/email/notify";
import { planImport, type ImportPlan } from "@/lib/admin/stock-import";

const MANUAL_REASONS = ["restock", "stocktake", "return", "damage", "adjustment"] as const;

function refresh(stockChanged = false) {
  if (stockChanged) updateTag("products"); // the shop shows sold out / only X left
  revalidatePath("/admin", "layout");
}

/** After stock goes up: email anyone waiting for a size that is back, and say so. */
async function tellWaiting(db: Db): Promise<string> {
  const n = await notifyBackInStock(db);
  return n ? ` ${n} waiting ${n === 1 ? "customer was" : "customers were"} emailed.` : "";
}

const whole = (v: string) => (/^\d{1,6}$/.test(v) ? Number(v) : null);

/* ─────────────────────────── Size settings (cost, reorder, barcode, supplier) ─────────────────────────── */

/** Saves the settings for every size of one piece. Field names carry the size's id: cost-<id>, level-<id>… */
export async function savePieceSettings(_prev: FormResult, form: FormData): Promise<FormResult> {
  const ids = form.getAll("variantId").map(String).filter(isUuid);
  if (ids.length === 0) return { error: "Nothing to save." };
  const db = await adminDb();
  const { data: suppliers } = await db.from("suppliers").select("id");
  const supplierIds = new Set((suppliers ?? []).map((s) => s.id as string));
  const rows = [];
  for (const id of ids) {
    const costRaw = text(form, `cost-${id}`, 20).replace(/[₦,\s]/g, "");
    const level = whole(text(form, `level-${id}`, 6));
    const qty = whole(text(form, `qty-${id}`, 6));
    const supplier = text(form, `supplier-${id}`);
    if (costRaw && !/^\d{1,9}(\.\d{1,2})?$/.test(costRaw)) return { error: "Cost prices must be numbers in naira." };
    if (level === null || qty === null) return { error: "Reorder level and quantity must be whole numbers (0 or more)." };
    rows.push({
      variant_id: id,
      cost_price_ngn: costRaw ? Number(costRaw) : null,
      reorder_level: level,
      reorder_qty: qty,
      barcode: text(form, `barcode-${id}`, 64) || null,
      bin_location: text(form, `bin-${id}`, 40) || null,
      supplier_id: supplierIds.has(supplier) ? supplier : null,
      updated_at: new Date().toISOString(),
    });
  }
  const barcodes = rows.map((r) => r.barcode).filter(Boolean);
  if (new Set(barcodes).size !== barcodes.length) return { error: "Two sizes have the same barcode. Each barcode must be different." };
  const { error } = await db.from("variant_inventory").upsert(rows, { onConflict: "variant_id" });
  if (error) return { error: error.code === "23505" ? "One of those barcodes is already used by another piece." : "Could not save. Please try again." };
  refresh();
  return { ok: true, message: "Saved." };
}

/* ─────────────────────────── Suppliers ─────────────────────────── */

function supplierFields(form: FormData) {
  const lead = text(form, "leadTime", 4);
  return {
    name: text(form, "name", 120),
    contact_name: text(form, "contactName", 120) || null,
    email: text(form, "email", 160) || null,
    phone: text(form, "phone", 40) || null,
    lead_time_days: lead && /^\d{1,3}$/.test(lead) ? Number(lead) : null,
    notes: text(form, "notes", 1000) || null,
  };
}

export async function createSupplier(_prev: FormResult, form: FormData): Promise<FormResult> {
  const fields = supplierFields(form);
  if (fields.name.length < 2) return { error: "Give the supplier a name." };
  if (fields.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email)) return { error: "That email address does not look right." };
  const db = await adminDb();
  const { error } = await db.from("suppliers").insert(fields);
  if (error) return { error: "Could not add the supplier." };
  refresh();
  redirect("/admin/stock/suppliers?added=1");
}

export async function saveSupplier(_prev: FormResult, form: FormData): Promise<FormResult> {
  const id = form.get("supplierId");
  if (!isUuid(id)) return { error: "Supplier not found." };
  const fields = supplierFields(form);
  if (fields.name.length < 2) return { error: "Give the supplier a name." };
  if (fields.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email)) return { error: "That email address does not look right." };
  const db = await adminDb();
  const { error } = await db.from("suppliers").update(fields).eq("id", id);
  if (error) return { error: "Could not save." };
  refresh();
  return { ok: true, message: "Saved." };
}

/** Deletes a supplier. Sizes and purchase orders keep working; they just lose the supplier link. */
export async function deleteSupplier(id: string): Promise<void> {
  if (!isUuid(id)) return;
  const db = await adminDb();
  await db.from("suppliers").delete().eq("id", id);
  refresh();
  redirect("/admin/stock/suppliers?deleted=1");
}

/* ─────────────────────────── Purchase orders ─────────────────────────── */

async function poStatus(db: Db, id: string) {
  const { data } = await db.from("purchase_orders").select("status").eq("id", id).maybeSingle();
  return (data?.status as string | undefined) ?? null;
}

/** Starts a purchase order. With `fromReorder`, it is filled with that supplier's sizes that need reordering. */
export async function createPurchaseOrder(supplierId: string | null, fromReorder: boolean): Promise<FormResult> {
  if (supplierId !== null && !isUuid(supplierId)) return { error: "Supplier not found." };
  const db = await adminDb();
  let lines: InventoryRow[] = [];
  if (fromReorder) {
    lines = (await getInventory()).filter((r) => r.productStatus === "published" && r.status !== "ok" && r.supplierId === supplierId);
    if (lines.length === 0) return { error: "Nothing to reorder for this supplier." };
  }
  const { data: po, error } = await db.from("purchase_orders").insert({ supplier_id: supplierId, status: "draft" }).select("id").single();
  if (error || !po) return { error: "Could not start the purchase order." };
  if (lines.length) {
    await db.from("purchase_order_items").insert(
      lines.map((r) => ({
        purchase_order_id: po.id,
        variant_id: r.variantId,
        // Enough to get back above the reorder level, and at least the usual reorder quantity.
        qty_ordered: Math.max(r.reorderQty || DEFAULT_REORDER_QTY, (r.reorderLevel || DEFAULT_REORDER_LEVEL) + 1 - r.stock, 1),
        unit_cost_ngn: r.costNgn,
      })),
    );
  }
  refresh();
  redirect(`/admin/stock/orders/${po.id}`);
}

export async function savePurchaseOrderDetails(_prev: FormResult, form: FormData): Promise<FormResult> {
  const id = form.get("poId");
  if (!isUuid(id)) return { error: "Purchase order not found." };
  const supplier = text(form, "supplierId");
  const expected = text(form, "expectedAt", 10);
  const db = await adminDb();
  const { error } = await db
    .from("purchase_orders")
    .update({
      supplier_id: isUuid(supplier) ? supplier : null,
      expected_at: /^\d{4}-\d{2}-\d{2}$/.test(expected) ? expected : null,
      notes: text(form, "notes", 1000) || null,
    })
    .eq("id", id);
  if (error) return { error: "Could not save." };
  refresh();
  return { ok: true, message: "Saved." };
}

export async function addPurchaseOrderLine(_prev: FormResult, form: FormData): Promise<FormResult> {
  const id = form.get("poId");
  const variantId = text(form, "variantId");
  const qty = whole(text(form, "qty", 6));
  const costRaw = text(form, "cost", 20).replace(/[₦,\s]/g, "");
  if (!isUuid(id)) return { error: "Purchase order not found." };
  if (!isUuid(variantId)) return { error: "Choose the piece and size." };
  if (!qty) return { error: "Enter how many to order." };
  if (costRaw && !/^\d{1,9}(\.\d{1,2})?$/.test(costRaw)) return { error: "The cost must be a number in naira." };
  const db = await adminDb();
  const status = await poStatus(db, id);
  if (status !== "draft" && status !== "ordered") return { error: "Lines can only be added before anything is received." };
  const { data: existing } = await db.from("purchase_order_items").select("id").eq("purchase_order_id", id).eq("variant_id", variantId).maybeSingle();
  if (existing) return { error: "That size is already on this order. Change its quantity instead." };
  let cost = costRaw ? Number(costRaw) : null;
  if (cost === null) {
    const { data: inv } = await db.from("variant_inventory").select("cost_price_ngn").eq("variant_id", variantId).maybeSingle();
    cost = inv?.cost_price_ngn == null ? null : Number(inv.cost_price_ngn);
  }
  const { error } = await db.from("purchase_order_items").insert({ purchase_order_id: id, variant_id: variantId, qty_ordered: qty, unit_cost_ngn: cost });
  if (error) return { error: "Could not add the line." };
  refresh();
  return { ok: true, message: "Added." };
}

export async function updatePurchaseOrderLine(lineId: string, qty: number, cost: number | null): Promise<FormResult> {
  if (!isUuid(lineId) || !Number.isInteger(qty) || qty < 1 || qty > 99999) return { error: "Enter a whole number of 1 or more." };
  if (cost !== null && !(cost >= 0)) return { error: "The cost must be 0 or more." };
  const db = await adminDb();
  const { data: line } = await db.from("purchase_order_items").select("qty_received").eq("id", lineId).maybeSingle();
  if (!line) return { error: "Line not found." };
  if (qty < line.qty_received) return { error: `${line.qty_received} have already arrived; the order cannot be smaller than that.` };
  const { error } = await db.from("purchase_order_items").update({ qty_ordered: qty, unit_cost_ngn: cost }).eq("id", lineId);
  if (error) return { error: "Could not save the line." };
  refresh();
  return { ok: true };
}

export async function removePurchaseOrderLine(lineId: string): Promise<void> {
  if (!isUuid(lineId)) return;
  const db = await adminDb();
  // Lines with received units stay: they are part of the stock history.
  await db.from("purchase_order_items").delete().eq("id", lineId).eq("qty_received", 0);
  refresh();
}

export async function markOrdered(id: string): Promise<FormResult> {
  if (!isUuid(id)) return { error: "Purchase order not found." };
  const db = await adminDb();
  const { count } = await db.from("purchase_order_items").select("id", { count: "exact", head: true }).eq("purchase_order_id", id);
  if (!count) return { error: "Add at least one line first." };
  await db.from("purchase_orders").update({ status: "ordered" }).eq("id", id).eq("status", "draft");
  refresh();
  return { ok: true, message: "Marked as ordered." };
}

/** Cancels an order. If some units already arrived, they stay in stock and the order closes. */
export async function cancelPurchaseOrder(id: string): Promise<void> {
  if (!isUuid(id)) return;
  const db = await adminDb();
  await db.from("purchase_orders").update({ status: "cancelled" }).eq("id", id).in("status", ["draft", "ordered", "partially_received"]);
  refresh();
}

/**
 * Receives what arrived: for each line, the number typed in (received-<lineId>). Each line goes
 * through receive_purchase_order_item, which adds the stock, logs it against the order and
 * updates the order's status. The size's cost price is updated from the line's cost.
 */
export async function receivePurchaseOrder(_prev: FormResult, form: FormData): Promise<FormResult> {
  const id = form.get("poId");
  if (!isUuid(id)) return { error: "Purchase order not found." };
  const db = await adminDb();
  const status = await poStatus(db, id);
  if (status === "cancelled" || status === "received") return { error: "This order is closed." };
  const { data: lines } = await db.from("purchase_order_items").select("id,variant_id,qty_ordered,qty_received,unit_cost_ngn").eq("purchase_order_id", id);
  const todo: { id: string; variant: string; qty: number; cost: number | null }[] = [];
  for (const l of lines ?? []) {
    const raw = text(form, `received-${l.id}`, 6);
    if (!raw || raw === "0") continue;
    const qty = whole(raw);
    const left = l.qty_ordered - l.qty_received;
    if (!qty) return { error: "Received amounts must be whole numbers." };
    if (qty > left) return { error: `One line has only ${left} still to come; you entered ${qty}.` };
    todo.push({ id: l.id as string, variant: l.variant_id as string, qty, cost: l.unit_cost_ngn == null ? null : Number(l.unit_cost_ngn) });
  }
  if (todo.length === 0) return { error: "Type how many arrived on at least one line." };
  let units = 0;
  for (const t of todo) {
    const { error } = await db.rpc("receive_purchase_order_item", { p_item: t.id, p_qty: t.qty });
    if (error) {
      refresh(units > 0);
      return { error: units ? `Received ${units} units, then one line failed. Please check the order and try the rest again.` : "Could not receive. Please try again." };
    }
    units += t.qty;
    if (t.cost !== null) await db.from("variant_inventory").upsert({ variant_id: t.variant, cost_price_ngn: t.cost, updated_at: new Date().toISOString() }, { onConflict: "variant_id" });
  }
  refresh(true);
  return { ok: true, message: `${units} ${units === 1 ? "unit" : "units"} added to stock.${await tellWaiting(db)}` };
}

/* ─────────────────────────── Stocktake and CSV import ─────────────────────────── */

/** Applies counted numbers from the stocktake screen in one go (all or nothing), logged as a stock count. */
export async function applyCounts(counts: { variantId: string; counted: number }[], note: string): Promise<FormResult> {
  const clean = counts.filter((c) => isUuid(c.variantId) && Number.isInteger(c.counted) && c.counted >= 0 && c.counted < 1_000_000).slice(0, 2000);
  if (clean.length === 0) return { error: "Count at least one size first." };
  const db = await adminDb();
  const { data, error } = await db.rpc("admin_apply_stock_counts", {
    p_counts: clean.map((c) => ({ variant_id: c.variantId, stock: c.counted })),
    p_reason: "stocktake",
    p_note: note.trim().slice(0, 200) || "Stocktake",
  });
  if (error) return { error: "Could not apply the counts. Nothing was changed; please try again." };
  refresh(true);
  const n = Number(data ?? 0);
  return { ok: true, message: (n === 0 ? "Everything matched. No changes needed." : `Done. ${n} ${n === 1 ? "size was" : "sizes were"} corrected.`) + (n ? await tellWaiting(db) : "") };
}

async function plan(textCsv: string): Promise<ImportPlan> {
  const db = await adminDb();
  const [inventory, { data: suppliers }] = await Promise.all([getInventory(), db.from("suppliers").select("id,name")]);
  return planImport(textCsv, inventory, (suppliers ?? []).map((s) => ({ id: s.id as string, name: s.name as string })));
}

/** Dry run: shows what the file would change. Nothing is saved. */
export async function previewImport(csv: string): Promise<ImportPlan> {
  if (csv.length > 2_000_000) return { changes: [], errors: [{ line: 1, message: "The file is too big. Please import at most 2,000 rows at a time." }], rowsRead: 0 };
  return plan(csv);
}

/** Applies the file. The plan is worked out again here, and nothing is applied if the file has problems. */
export async function applyImport(csv: string, reason: string): Promise<FormResult> {
  if (csv.length > 2_000_000) return { error: "The file is too big." };
  if (!(MANUAL_REASONS as readonly string[]).includes(reason)) return { error: "Choose a reason for the stock changes." };
  const p = await plan(csv);
  if (p.errors.length) return { error: "The file has problems. Fix them and preview again; nothing was changed." };
  if (p.changes.length === 0) return { ok: true, message: "Nothing to change." };
  const db = await adminDb();
  const settings = p.changes.flatMap((c) => (c.settingsRow ? [{ ...c.settingsRow, updated_at: new Date().toISOString() }] : []));
  if (settings.length) {
    const { error } = await db.from("variant_inventory").upsert(settings, { onConflict: "variant_id" });
    if (error) return { error: "Could not save the settings. Nothing was changed." };
  }
  const stock = p.changes.flatMap((c) => (c.stock ? [{ variant_id: c.variantId, stock: c.stock.to }] : []));
  if (stock.length) {
    const { error } = await db.rpc("admin_apply_stock_counts", { p_counts: stock, p_reason: reason, p_note: "CSV import" });
    if (error) {
      refresh();
      return { error: settings.length ? "The settings were saved, but the stock numbers could not be applied. Please try the import again." : "Could not apply the stock numbers. Nothing was changed." };
    }
  }
  refresh(stock.length > 0);
  const told = stock.length ? await tellWaiting(db) : "";
  return { ok: true, message: `Imported: ${stock.length} stock ${stock.length === 1 ? "change" : "changes"}, ${settings.length} ${settings.length === 1 ? "size" : "sizes"} with new settings.${told}` };
}
