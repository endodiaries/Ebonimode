import { describe, expect, it } from "vitest";
import type { InventoryRow } from "@/lib/admin/inventory";
import { planImport } from "@/lib/admin/stock-import";
import { parseCsv, toCsv } from "@/lib/csv";

const row = (o: Partial<InventoryRow>): InventoryRow =>
  ({ variantId: "v1", productId: "p1", productName: "Lore Pant Set", productSlug: "x", productStatus: "published", department: "women", image: null, colour: null, size: "M", sku: null, stock: 4, priceNgn: 180000, costNgn: null, reorderLevel: 3, reorderQty: 10, hasSettings: false, barcode: null, bin: null, supplierId: null, supplierName: null, waiting: 0, status: "ok", ...o }) as InventoryRow;

const inv = [row({ variantId: "v1", sku: "LPS-M", barcode: "111" }), row({ variantId: "v2", size: "L", stock: 0, costNgn: 20000, supplierId: "s1" })];
const sups = [{ id: "s1", name: "Adire Workshop" }];
const H = "variant_id,product,colour,size,sku,stock,reorder_level,reorder_qty,cost_price_ngn,barcode,bin,supplier\n";

describe("CSV", () => {
  it("reads quoted cells with commas, quotes and new lines", () => {
    expect(parseCsv('﻿a,b\r\n"x, y","say ""hi"""\n')).toEqual([["a", "b"], ["x, y", 'say "hi"']]);
  });
  it("neutralises spreadsheet formulas on export", () => {
    expect(toCsv(["h"], [["=SUM(A1)"]])).toBe("h\r\n'=SUM(A1)\r\n");
  });
});

describe("stock import plan", () => {
  it("finds no changes in an unchanged file", () => {
    const p = planImport(H + "v1,,,,LPS-M,4,3,10,,111,,\nv2,,,,,0,3,10,20000,,,Adire Workshop\n", inv, sups);
    expect(p.changes).toHaveLength(0);
    expect(p.errors).toHaveLength(0);
  });
  it("plans stock and settings changes; blank cells keep values", () => {
    const p = planImport(H + 'v1,,,,,6,5,,"₦25,000",,,adire workshop\n', inv, sups);
    expect(p.changes[0].stock).toEqual({ from: 4, to: 6 });
    expect(p.changes[0].settingsRow).toMatchObject({ cost_price_ngn: 25000, reorder_level: 5, barcode: "111", supplier_id: "s1" });
  });
  it("matches by SKU when there is no variant_id", () => {
    expect(planImport("sku,stock\nlps-m,2\n", inv, sups).changes[0].stock).toEqual({ from: 4, to: 2 });
  });
  it("refuses negative or non-numeric stock, unknown sizes and suppliers", () => {
    const p = planImport(H + "v1,,,,,-1,,,,,,\nvX,,,,,1,,,,,,\nv2,,,,,,,,,,,Nobody\n", inv, sups);
    expect(p.errors.map((e) => e.line)).toEqual([2, 3, 4]);
    expect(p.changes).toHaveLength(0);
  });
  it("refuses a barcode that belongs to another size", () => {
    expect(planImport("variant_id,barcode\nv2,111\n", inv, sups).errors).toHaveLength(1);
  });
});
