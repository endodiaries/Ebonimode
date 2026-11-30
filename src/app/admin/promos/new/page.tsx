import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PromoForm } from "@/components/admin/PromoForm";
import { AdminTitle } from "@/components/admin/ui";
import { getPromoForEdit } from "@/lib/admin/shop";

export const metadata: Metadata = { title: "Create a promo code" };

export default function NewPromoPage() {
  return (
    <>
      <Link href="/admin/promos" className="text-link label">
        All codes
      </Link>
      <div className="mt-6">
        <AdminTitle title="Create a promo code" />
      </div>
      <Suspense fallback={<div className="h-96 animate-pulse bg-sand" aria-hidden="true" />}>
        <Form />
      </Suspense>
    </>
  );
}

async function Form() {
  const data = await getPromoForEdit(null);
  return <PromoForm promo={null} options={data!.options} />;
}
