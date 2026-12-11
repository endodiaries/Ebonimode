import type { Metadata } from "next";
import { LegalPage } from "@/components/content/LegalPage";
import { LEGAL_UPDATED, termsSections } from "@/lib/content/legal";
import { getSiteContact } from "@/lib/data/settings";

export const metadata: Metadata = {
  title: "Terms of sale",
  description: "The terms that apply when you shop with Ebonímode: orders, payment, delivery, returns and more.",
  alternates: { canonical: "/terms" },
};

export default async function TermsPage() {
  return <LegalPage title="Terms of sale" updated={LEGAL_UPDATED} sections={termsSections(await getSiteContact())} />;
}
