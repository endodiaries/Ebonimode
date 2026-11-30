import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DeleteSupplier, SupplierForm } from "@/components/admin/stock/SupplierForm";
import { getSupplier } from "@/lib/admin/inventory";

export const metadata: Metadata = { title: "Supplier" };

export default function SupplierPage({ params }: PageProps<"/admin/stock/suppliers/[id]">) {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse bg-sand" aria-hidden="true" />}>
      <Editor params={params} />
    </Suspense>
  );
}

async function Editor({ params }: Pick<PageProps<"/admin/stock/suppliers/[id]">, "params">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const s = await getSupplier(id);
  if (!s) notFound();
  return (
    <>
      <Link href="/admin/stock/suppliers" className="text-link label">
        All suppliers
      </Link>
      <h1 className="font-display mt-6 mb-8 text-2xl md:text-3xl">{s.name}</h1>
      <SupplierForm supplier={s} />
      <section className="mt-14 border-t border-ink/10 pt-8">
        <DeleteSupplier id={s.id} name={s.name} />
      </section>
    </>
  );
}
