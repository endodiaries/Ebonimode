import type { Metadata } from "next";
import { Suspense } from "react";
import { DeleteZone, RateForm, ZoneForm } from "@/components/admin/DeliveryForms";
import { AdminTitle } from "@/components/admin/ui";
import { getDelivery } from "@/lib/admin/shop";

export const metadata: Metadata = { title: "Delivery" };

export default function DeliveryPage() {
  return (
    <>
      <AdminTitle
        title="Delivery"
        sub="Where you deliver, the options customers choose at checkout, and what each costs. Changes show at checkout straight away; past orders keep the fee they paid."
      />
      <Suspense fallback={<div className="h-96 animate-pulse bg-sand" aria-hidden="true" />}>
        <Zones />
      </Suspense>
    </>
  );
}

async function Zones() {
  const zones = await getDelivery();
  const names = new Intl.DisplayNames(["en"], { type: "region" });
  return (
    <div className="space-y-12">
      {zones.map((z) => (
        <section key={z.id} aria-labelledby={`zone-${z.id}`} className="border border-ink/15 p-4 md:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 id={`zone-${z.id}`} className="font-display text-xl">
              {z.name}
              {!z.active && <span className="ml-3 text-base text-chestnut">Not offered at checkout</span>}
            </h2>
            <p className="text-base text-ink-soft">{z.countries.map((c) => names.of(c) ?? c).join(", ")}</p>
          </div>
          <div className="mt-4">
            <ZoneForm zone={z} />
          </div>
          <h3 className="label mt-6 border-b border-ink/10 pb-2">Delivery options</h3>
          <div className="divide-y divide-ink/10">
            {z.rates.map((r) => (
              <RateForm key={`${r.id}-${r.priceNgn}-${r.active}`} zoneId={z.id} rate={r} />
            ))}
            {z.rates.length === 0 && <p className="py-4 text-chestnut">No options yet: customers in this zone cannot check out until you add one.</p>}
          </div>
          <div className="mt-2 border-t border-dashed border-ink/20 pt-2">
            <p className="label mt-3 text-ink-soft">Add an option</p>
            <RateForm key={`new-${z.id}-${z.rates.length}`} zoneId={z.id} />
          </div>
          <div className="mt-4">
            <DeleteZone zone={z} />
          </div>
        </section>
      ))}
      <section aria-labelledby="new-zone" className="border border-dashed border-ink/25 p-4 md:p-6">
        <h2 id="new-zone" className="font-display text-xl">
          Add a zone
        </h2>
        <p className="mt-2 mb-4 text-base text-ink-soft">For example “International” with the countries you send to by DHL. Customers only see options for the country in their address.</p>
        <ZoneForm key={zones.length} />
      </section>
    </div>
  );
}
