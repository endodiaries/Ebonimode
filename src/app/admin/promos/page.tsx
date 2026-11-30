import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PromoRowToggle } from "@/components/admin/PromoForm";
import { AdminTitle, naira } from "@/components/admin/ui";
import { getPromoCodes, promoState } from "@/lib/admin/shop";

export const metadata: Metadata = { title: "Promo codes" };

const day = (iso: string) => new Date(iso).toLocaleDateString("en-NG", { timeZone: "Africa/Lagos", day: "numeric", month: "short" });

export default function PromosPage({ searchParams }: PageProps<"/admin/promos">) {
  return (
    <>
      <AdminTitle title="Promo codes" sub="Codes customers type at checkout for a discount. Each one is checked on the server when they pay." />
      <Suspense fallback={<div className="h-64 animate-pulse bg-sand" aria-hidden="true" />}>
        <List searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function List({ searchParams }: { searchParams: PageProps<"/admin/promos">["searchParams"] }) {
  const [sp, promos] = await Promise.all([searchParams, getPromoCodes()]);
  return (
    <>
      <div className="flex justify-end">
        <Link href="/admin/promos/new" className="btn">
          Create a code
        </Link>
      </div>
      {sp.added && <p className="mt-6 border border-emerald/30 bg-emerald/5 p-4">Code {String(sp.added)} created.</p>}
      {sp.deleted && <p className="mt-6 border border-emerald/30 bg-emerald/5 p-4">Code deleted.</p>}
      <ul className="mt-8 divide-y divide-ink/10 border-y border-ink/10">
        {promos.map((p) => {
          const st = promoState(p);
          return (
            <li key={p.id} className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between">
              <Link href={`/admin/promos/${p.id}`} className="group min-w-0">
                <span className="font-mono text-lg font-medium group-hover:underline">{p.code}</span>
                <span className="ml-3 text-base">{p.type === "percentage" ? `${p.value}% off` : `${naira(p.value)} off`}</span>
                <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-base text-ink-soft">
                  <span className={`px-2 py-0.5 text-sm font-medium ${st.cls}`}>{st.label}</span>
                  <span>
                    Used {p.timesUsed}
                    {p.usageLimit != null && ` of ${p.usageLimit}`}
                  </span>
                  {p.minSpendNgn != null && <span>· over {naira(p.minSpendNgn)}</span>}
                  {(p.productIds.length > 0 || p.collectionIds.length > 0) && <span>· some pieces only</span>}
                  {(p.startsAt || p.endsAt) && (
                    <span>
                      · {p.startsAt ? day(p.startsAt) : "now"} to {p.endsAt ? day(p.endsAt) : "no end"}
                    </span>
                  )}
                </span>
              </Link>
              <div className="flex gap-3">
                <PromoRowToggle id={p.id} active={p.active} code={p.code} />
                <Link href={`/admin/promos/${p.id}`} className="btn btn-outline h-11 min-h-0">
                  Edit
                </Link>
              </div>
            </li>
          );
        })}
        {promos.length === 0 && <li className="py-10 text-center">No codes yet.</li>}
      </ul>
    </>
  );
}
