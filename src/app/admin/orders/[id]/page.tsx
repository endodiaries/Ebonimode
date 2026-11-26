import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CldImage } from "@/components/brand/CldImage";
import { OrderActions } from "@/components/admin/OrderActions";
import { AttentionChip, StatusChip, dateTime, naira } from "@/components/admin/ui";
import { getOrder } from "@/lib/admin/data";
import { cloudinaryEnabled } from "@/lib/cloudinary";

export const metadata: Metadata = { title: "Order" };

export default function AdminOrderPage({ params }: PageProps<"/admin/orders/[id]">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse bg-sand" aria-hidden="true" />}>
      <Order params={params} />
    </Suspense>
  );
}

async function Order({ params }: { params: PageProps<"/admin/orders/[id]">["params"] }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const o = await getOrder(id);
  if (!o) notFound();
  const a = o.address;
  return (
    <>
      <Link href="/admin/orders" className="text-link label">
        All orders
      </Link>
      <header className="mt-6 flex flex-wrap items-center gap-4">
        <h1 className="font-display text-2xl md:text-3xl">Order #{o.orderNumber}</h1>
        <StatusChip status={o.status} />
        {o.needsAttention && <AttentionChip />}
      </header>
      <p className="mt-2 text-ink-soft">
        Placed {dateTime(o.createdAt)}
        {o.paidAt ? ` · paid ${dateTime(o.paidAt)}` : ""}
      </p>

      <div className="mt-10 grid gap-12 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-10">
          {o.attentionReason && (
            <p className="border border-tangerine/40 bg-tangerine/5 p-4">
              <strong className="font-medium">Why it needs attention:</strong> {o.attentionReason}
            </p>
          )}

          <section aria-labelledby="items-title">
            <h2 id="items-title" className="label text-ink-soft">
              Pieces to pack
            </h2>
            <ul className="mt-4 divide-y divide-ink/10 border-y border-ink/10">
              {o.items.map((i) => (
                <li key={i.id} className="flex items-center gap-4 py-4">
                  <span className="card-studio relative block h-20 w-14 shrink-0 overflow-hidden">
                    {i.image && cloudinaryEnabled && <CldImage publicId={i.image} alt="" sizes="3.5rem" className="object-contain object-bottom" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{i.name}</span>
                    <span className="block text-ink-soft">
                      Size {i.size ?? "–"}
                      {i.colour ? ` · ${i.colour}` : ""} · Qty {i.quantity}
                    </span>
                  </span>
                  <span className="tabular-nums">{naira(i.unitNgn * i.quantity)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-4 ml-auto max-w-xs space-y-1 text-base">
              <div className="flex justify-between">
                <dt>Subtotal</dt>
                <dd className="tabular-nums">{naira(o.subtotalNgn)}</dd>
              </div>
              {o.discountNgn > 0 && (
                <div className="flex justify-between">
                  <dt>Discount</dt>
                  <dd className="tabular-nums">−{naira(o.discountNgn)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt>Delivery{o.deliveryName ? ` (${o.deliveryName})` : ""}</dt>
                <dd className="tabular-nums">{naira(o.shippingNgn)}</dd>
              </div>
              <div className="flex justify-between border-t border-ink/15 pt-2 font-medium">
                <dt>Total</dt>
                <dd className="tabular-nums">{naira(o.totalNgn)}</dd>
              </div>
            </dl>
          </section>

          <section aria-labelledby="ship-title" className="grid gap-8 sm:grid-cols-2">
            <div>
              <h2 id="ship-title" className="label text-ink-soft">
                Deliver to
              </h2>
              <address className="mt-3 not-italic">
                {o.name}
                <br />
                {a.line1}
                {a.line2 ? (
                  <>
                    <br />
                    {a.line2}
                  </>
                ) : null}
                <br />
                {[a.city, a.state].filter(Boolean).join(", ")}
                <br />
                {a.country === "NG" ? "Nigeria" : a.country}
              </address>
            </div>
            <div>
              <h2 className="label text-ink-soft">Customer</h2>
              <p className="mt-3">
                <a href={`mailto:${o.email}`} className="text-link break-all">
                  {o.email}
                </a>
              </p>
              {o.phone && (
                <p className="mt-2">
                  <a href={`tel:${o.phone.replace(/\s/g, "")}`} className="text-link">
                    {o.phone}
                  </a>{" "}
                  ·{" "}
                  <a href={`https://wa.me/${o.phone.replace(/\D/g, "").replace(/^0/, "234")}`} target="_blank" rel="noopener" className="text-link">
                    WhatsApp
                  </a>
                </p>
              )}
              {o.notes && <p className="mt-4 text-ink-soft">Note: {o.notes}</p>}
            </div>
          </section>

          <section aria-labelledby="pay-title">
            <h2 id="pay-title" className="label text-ink-soft">
              Payment
            </h2>
            <p className="mt-3">
              {o.paymentProvider ? `Paid with ${o.paymentProvider[0].toUpperCase()}${o.paymentProvider.slice(1)}` : "Not paid yet"}
              {o.paymentReference ? ` · reference ${o.paymentReference}` : ""}
            </p>
            {o.trackingNumber && <p className="mt-2">Tracking: {o.trackingNumber}</p>}
          </section>
        </div>

        <aside className="h-fit border border-ink/10 bg-sand/50 p-6 lg:sticky lg:top-28">
          <h2 className="font-display text-lg">Next step</h2>
          <div className="mt-5">
            <OrderActions orderId={o.id} status={o.status} needsAttention={o.needsAttention} />
          </div>
        </aside>
      </div>
    </>
  );
}
