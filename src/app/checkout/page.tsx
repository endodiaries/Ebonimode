import type { Metadata } from "next";
import { Suspense } from "react";
import { CheckoutForm } from "@/components/checkout/CheckoutForm";
import { CheckoutShell } from "@/components/checkout/CheckoutShell";
import { getCurrentUser } from "@/lib/auth";
import { getShippingRates, NIGERIAN_STATES } from "@/lib/data/checkout";
import { getCatalogueCards } from "@/lib/data/home";
import { getSiteContact } from "@/lib/data/settings";

export const metadata: Metadata = { title: "Checkout", robots: { index: false, follow: false } };

/** After neimil.com (owner, 16 Dec 2026): the form on the left, the order on a pale panel on the right. */
export default function CheckoutPage() {
  return (
    <CheckoutShell>
      <h1 className="sr-only">Checkout</h1>
      {/* The signed-in shopper (if any) is request-time data, so it streams in. */}
      <Suspense fallback={<div className="min-h-[40rem] lg:bg-[linear-gradient(to_right,transparent_50%,var(--color-sand)_50%)]" aria-hidden="true" />}>
        <Checkout />
      </Suspense>
    </CheckoutShell>
  );
}

async function Checkout() {
  const [products, rates, user, contact] = await Promise.all([getCatalogueCards(), getShippingRates(), getCurrentUser(), getSiteContact()]);
  return (
    <CheckoutForm
      products={products}
      rates={rates}
      states={NIGERIAN_STATES}
      defaultEmail={user?.email ?? ""}
      defaultName={user?.fullName ?? ""}
      contact={contact}
    />
  );
}
