import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminTitle } from "@/components/admin/ui";
import { getSuppliers } from "@/lib/admin/inventory";

export const metadata: Metadata = { title: "Suppliers" };

export default function SuppliersPage({ searchParams }: PageProps<"/admin/stock/suppliers">) {
  return (
    <>
      <AdminTitle title="Suppliers" sub="The workshops and makers you order from. Link sizes to a supplier on a piece’s stock page, then reorder from them in one step." />
      <Suspense fallback={<div className="h-64 animate-pulse bg-sand" aria-hidden="true" />}>
        <List searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function List({ searchParams }: { searchParams: PageProps<"/admin/stock/suppliers">["searchParams"] }) {
  const [sp, suppliers] = await Promise.all([searchParams, getSuppliers()]);
  return (
    <>
      <div className="flex justify-end">
        <Link href="/admin/stock/suppliers/new" className="btn">
          Add a supplier
        </Link>
      </div>
      {sp.added && <p className="mt-6 border border-emerald/30 bg-emerald/5 p-4">Supplier added. Link sizes to them on each piece’s stock page.</p>}
      {sp.deleted && <p className="mt-6 border border-emerald/30 bg-emerald/5 p-4">Supplier deleted.</p>}
      <ul className="mt-8 divide-y divide-ink/10 border-y border-ink/10">
        {suppliers.map((s) => (
          <li key={s.id} className="flex flex-col gap-2 py-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <Link href={`/admin/stock/suppliers/${s.id}`} className="font-medium hover:underline">
                {s.name}
              </Link>
              <p className="text-base text-ink-soft">
                {[s.contactName, s.phone, s.email].filter(Boolean).join(" · ") || "No contact details yet"}
                {s.leadTimeDays != null && ` · usually ${s.leadTimeDays} days`}
              </p>
            </div>
            <p className="text-base text-ink-soft">
              {s.sizesSupplied} {s.sizesSupplied === 1 ? "size" : "sizes"} · {s.openOrders} open {s.openOrders === 1 ? "order" : "orders"}
            </p>
          </li>
        ))}
        {suppliers.length === 0 && <li className="py-10 text-center">No suppliers yet.</li>}
      </ul>
    </>
  );
}
