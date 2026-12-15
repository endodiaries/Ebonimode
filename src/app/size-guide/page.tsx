import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/content/ContentPage";
import { SizeChart } from "@/components/product/SizeChart";
import { getSizeGuides } from "@/lib/data/content";
import { getSiteContact } from "@/lib/data/settings";

export const metadata: Metadata = {
  title: "Size guide",
  description: "Women's and men's size charts for Ebonímode, with how our made-to-order sizes work.",
  alternates: { canonical: "/size-guide" },
};

export default async function SizeGuidePage() {
  const contact = await getSiteContact();
  const guides = await getSizeGuides();
  return (
    <>
      <PageHeader
        label="Help"
        title="Size guide"
        intro={<p>Measure over light clothing and compare with the charts below. Not sure? Ask us before you order.</p>}
      />
      {guides.length > 1 && (
        <nav aria-label="Charts" className="gutter -mt-4 mb-4 flex justify-center gap-8">
          {guides.map((g) => (
            <a key={g.department} href={`#${g.department}`} className="text-link label">
              {g.department === "women" ? "Women" : "Men"}
            </a>
          ))}
        </nav>
      )}
      <div className="gutter pb-16 md:pb-24">
        <div className="mx-auto max-w-[45rem] space-y-16">
          {guides.map((g) => (
            <SizeChart key={g.department} id={g.department} guide={g} tone={g.department} headingLevel="h2" />
          ))}
          <p className="text-center text-ink-soft">
            Not sure of your size?{" "}
            <a href={contact.whatsappHref} className="text-link" target="_blank" rel="noopener">
              Message us on WhatsApp
            </a>{" "}
            before you order, or see our{" "}
            <Link href="/shipping-returns#returns" className="text-link">
              exchange policy
            </Link>
            .
          </p>
        </div>
      </div>
    </>
  );
}
