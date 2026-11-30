import { notFound } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import { getInventory } from "@/lib/admin/inventory";
import { EXPORT_HEADER } from "@/lib/admin/stock-import";
import { toCsv } from "@/lib/csv";

/** Downloads every size's stock and settings as a CSV that opens in Excel or Google Sheets. Admins only. */
export async function GET() {
  if (!(await isAdmin())) notFound();
  const rows = await getInventory();
  const csv = toCsv(
    EXPORT_HEADER,
    rows.map((r) => [r.variantId, r.productName, r.colour, r.size, r.sku, r.stock, r.reorderLevel, r.reorderQty, r.costNgn, r.barcode, r.bin, r.supplierName]),
  );
  const day = new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Lagos" });
  return new Response("﻿" + csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="ebonimode-stock-${day}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
