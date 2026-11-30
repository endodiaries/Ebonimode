import type { Metadata } from "next";
import { Suspense } from "react";
import { CountScreen } from "@/components/admin/stock/CountScreen";
import { AdminTitle } from "@/components/admin/ui";
import { byPiece, getInventory } from "@/lib/admin/inventory";

export const metadata: Metadata = { title: "Stock count" };

export default function CountPage() {
  return (
    <>
      <AdminTitle title="Stock count" sub="Count what is on the shelf. Type each number, or scan barcodes. Your count is kept on this device until you apply it, and only differences are changed." />
      <Suspense fallback={<div className="h-96 animate-pulse bg-sand" aria-hidden="true" />}>
        <Count />
      </Suspense>
    </>
  );
}

async function Count() {
  const pieces = byPiece(await getInventory()).map((p) => ({
    productId: p.productId,
    name: p.name,
    sizes: p.sizes.map((s) => ({ variantId: s.variantId, size: s.size, stock: s.stock, codes: [s.barcode, s.sku].filter((c): c is string => Boolean(c)) })),
  }));
  return <CountScreen pieces={pieces} />;
}
