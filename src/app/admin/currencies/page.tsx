import type { Metadata } from "next";
import { Suspense } from "react";
import { CurrencyRow } from "@/components/admin/CurrencyRow";
import { AdminTitle } from "@/components/admin/ui";
import { getAdminCurrencies } from "@/lib/admin/data";

export const metadata: Metadata = { title: "Exchange rates" };

export default function AdminCurrenciesPage() {
  return (
    <>
      <AdminTitle
        title="Exchange rates"
        sub="Visitors can browse in these currencies. Prices are converted from naira and shown as approximate; everyone still pays in naira."
      />
      <Suspense fallback={<div className="h-80 animate-pulse bg-sand" aria-hidden="true" />}>
        <Rates />
      </Suspense>
    </>
  );
}

async function Rates() {
  const rates = (await getAdminCurrencies()).filter((c) => c.code !== "NGN");
  return (
    <div className="space-y-3">
      {rates.map((c) => (
        <CurrencyRow key={c.code} {...c} />
      ))}
    </div>
  );
}
