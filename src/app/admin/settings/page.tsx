import type { Metadata } from "next";
import { Suspense } from "react";
import { ShopDetailsForm } from "@/components/admin/ShopDetailsForm";
import { AdminTitle } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { DEFAULT_CONTACT, type SavedContact } from "@/lib/contact";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Shop details" };

export default function ShopDetailsPage() {
  return (
    <>
      <AdminTitle title="Shop details" sub="How customers reach you. These show in the menu, footer, contact page, policies, checkout and emails." />
      <Suspense fallback={<div className="h-96 animate-pulse bg-sand" aria-hidden="true" />}>
        <Body />
      </Suspense>
    </>
  );
}

async function Body() {
  await requireAdmin();
  const db = await createClient();
  const { data } = await db.from("site_settings").select("value").eq("key", "contact").maybeSingle();
  const saved = (data?.value ?? {}) as SavedContact;
  // Fields never saved show the original details; a social link saved empty stays empty.
  const values = { ...DEFAULT_CONTACT, ...Object.fromEntries(Object.entries(saved).filter(([, v]) => typeof v === "string")) } as Required<SavedContact>;
  return <ShopDetailsForm values={values} />;
}
