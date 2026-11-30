import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DeletePromo, PromoForm } from "@/components/admin/PromoForm";
import { naira } from "@/components/admin/ui";
import { getPromoForEdit, promoState } from "@/lib/admin/shop";

export const metadata: Metadata = { title: "Promo code" };

export default function PromoPage({ params }: PageProps<"/admin/promos/[id]">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse bg-sand" aria-hidden="true" />}>
      <Editor params={params} />
    </Suspense>
  );
}

async function Editor({ params }: Pick<PageProps<"/admin/promos/[id]">, "params">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const data = await getPromoForEdit(id);
  if (!data?.promo) notFound();
  const { promo, options, revenueNgn } = data;
  const st = promoState(promo);
  return (
    <>
      <Link href="/admin/promos" className="text-link label">
        All codes
      </Link>
      <header className="mt-6 mb-8 flex flex-wrap items-center gap-4">
        <h1 className="font-mono text-2xl md:text-3xl">{promo.code}</h1>
        <span className={`px-2.5 py-1 text-sm font-medium ${st.cls}`}>{st.label}</span>
        <span className="text-ink-soft">
          Used {promo.timesUsed} {promo.timesUsed === 1 ? "time" : "times"}
          {revenueNgn > 0 && ` · ${naira(revenueNgn)} in paid orders`}
        </span>
      </header>
      <PromoForm key={promo.id} promo={promo} options={options} />
      <section className="mt-14 border-t border-ink/10 pt-8">
        <DeletePromo id={promo.id} used={promo.timesUsed} />
      </section>
    </>
  );
}
