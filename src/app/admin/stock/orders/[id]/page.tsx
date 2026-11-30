import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AddPoLine, PoActions, PoDetailsForm, PoLines, ReceiveForm } from "@/components/admin/stock/PurchaseOrder";
import { naira } from "@/components/admin/ui";
import { PO_STATUS, getPurchaseOrder } from "@/lib/admin/inventory";

export const metadata: Metadata = { title: "Purchase order" };

export default function PurchaseOrderPage({ params }: PageProps<"/admin/stock/orders/[id]">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse bg-sand" aria-hidden="true" />}>
      <Order params={params} />
    </Suspense>
  );
}

async function Order({ params }: Pick<PageProps<"/admin/stock/orders/[id]">, "params">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const data = await getPurchaseOrder(id);
  if (!data) notFound();
  const { po, suppliers, sizes } = data;
  const st = PO_STATUS[po.status];
  const closed = po.status === "received" || po.status === "cancelled";
  const editable = po.status === "draft" || po.status === "ordered";
  return (
    <>
      <Link href="/admin/stock/orders" className="text-link label">
        All purchase orders
      </Link>
      <header className="mt-6 flex flex-wrap items-center gap-4">
        <h1 className="font-display text-2xl md:text-3xl">PO {po.number}</h1>
        <span className={`px-2.5 py-1 text-sm font-medium ${st.cls}`}>{st.label}</span>
        <span className="text-ink-soft">
          {po.received}/{po.units} arrived{po.costNgn > 0 && ` · ${naira(po.costNgn)} in total`}
        </span>
      </header>
      {po.status === "draft" && <p className="mt-4 border border-gold/40 bg-gold/10 p-4">Draft. Check the lines and quantities, send the order to the supplier, then press “Mark as ordered”.</p>}

      <div className="mt-10 space-y-12">
        <PoDetailsForm po={po} suppliers={suppliers} locked={closed} />
        <section aria-labelledby="lines-title">
          <h2 id="lines-title" className="font-display mb-4 text-xl">
            Lines
          </h2>
          <PoLines po={po} editable={editable} />
          {editable && (
            <div className="mt-4">
              <AddPoLine poId={po.id} sizes={sizes} existing={po.lines.map((l) => l.variantId)} />
            </div>
          )}
        </section>
        {!closed && po.status !== "draft" && <ReceiveForm key={po.received} po={po} />}
        <PoActions po={po} />
      </div>
    </>
  );
}
