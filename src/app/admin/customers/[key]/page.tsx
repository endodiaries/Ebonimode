import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { StatusChip, dateTime, naira } from "@/components/admin/ui";
import type { OrderStatus } from "@/lib/admin/data";
import { getCustomer } from "@/lib/admin/shop";

export const metadata: Metadata = { title: "Customer" };

export default function CustomerPage({ params }: PageProps<"/admin/customers/[key]">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse bg-sand" aria-hidden="true" />}>
      <Customer params={params} />
    </Suspense>
  );
}

async function Customer({ params }: Pick<PageProps<"/admin/customers/[key]">, "params">) {
  const { key } = await params;
  const c = await getCustomer(decodeURIComponent(key));
  if (!c) notFound();
  const facts = [
    ["Email", c.email],
    ["Phone", c.phone ?? "Not given"],
    ["Account", c.hasAccount ? `Yes${c.joinedAt ? `, since ${dateTime(c.joinedAt)}` : ""}` : "Guest checkout only"],
    ["Last signed in", c.lastSignInAt ? dateTime(c.lastSignInAt) : "–"],
    ["Newsletter", c.newsletter ? "Subscribed" : "No"],
    ["Wishlist", c.hasAccount ? `${c.wishlist} ${c.wishlist === 1 ? "piece" : "pieces"}` : "–"],
  ];
  return (
    <>
      <Link href="/admin/customers" className="text-link label">
        All customers
      </Link>
      <header className="mt-6">
        <h1 className="font-display text-2xl md:text-3xl">{c.name || c.email}</h1>
        <p className="mt-2 text-ink-soft">
          {c.orders} paid {c.orders === 1 ? "order" : "orders"} · {naira(c.spentNgn)} spent
        </p>
      </header>
      <dl className="mt-8 grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
        {facts.map(([k, v]) => (
          <div key={k}>
            <dt className="label text-ink-soft">{k}</dt>
            <dd className="mt-1 break-words">{v}</dd>
          </div>
        ))}
      </dl>
      {c.addresses.length > 0 && (
        <section aria-labelledby="addr-title" className="mt-10">
          <h2 id="addr-title" className="font-display text-xl">
            Delivery addresses used
          </h2>
          <ul className="mt-3 space-y-1">
            {c.addresses.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        </section>
      )}
      <section aria-labelledby="orders-title" className="mt-10">
        <h2 id="orders-title" className="font-display text-xl">
          Orders
        </h2>
        {c.orderList.length === 0 ? (
          <p className="mt-3 text-ink-soft">No orders yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-ink/10 border-y border-ink/10">
            {c.orderList.map((o) => (
              <li key={o.id}>
                <Link href={`/admin/orders/${o.id}`} className="flex flex-wrap items-center justify-between gap-3 py-4 hover:bg-sand/40 sm:px-2">
                  <span>
                    <span className="font-medium">Order #{o.number}</span>
                    <span className="block text-sm text-ink-soft">{dateTime(o.createdAt)}</span>
                  </span>
                  <span className="flex items-center gap-3">
                    <span className="tabular-nums">{naira(o.totalNgn)}</span>
                    <StatusChip status={o.status as OrderStatus} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
