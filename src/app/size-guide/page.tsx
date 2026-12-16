import type { Metadata } from "next";
import Link from "next/link";
import { SizeChart } from "@/components/product/SizeChart";
import { getSizeGuides } from "@/lib/data/content";
import { getSiteContact } from "@/lib/data/settings";

export const metadata: Metadata = {
  title: "Size guide",
  description:
    "Women's and men's size charts for Ebonímode, with how our made-to-order sizes work.",
  alternates: { canonical: "/size-guide" },
};

export default async function SizeGuidePage() {
  const contact = await getSiteContact();
  const guides = await getSizeGuides();
  return (
    <>
      <section className="gutter pt-12 pb-10 text-center md:pt-20 md:pb-14">
        <h1 className="font-display text-3xl text-balance md:text-5xl">
          Size guide
        </h1>
        <p className="mx-auto mt-6 max-w-[34rem] text-pretty text-ink-soft">
          Measure over light clothing and compare with the charts below. Not
          sure? Ask us before you order.
        </p>
        {guides.length > 1 && (
          <nav aria-label="Charts" className="mt-8 flex justify-center gap-3">
            {guides.map((g) => (
              <a
                key={g.department}
                href={`#${g.department}`}
                className="btn btn-outline"
              >
                {g.department === "women" ? "Women" : "Men"}
              </a>
            ))}
          </nav>
        )}
      </section>
      <div className="gutter pb-16 md:pb-24">
        <div className="mx-auto max-w-[47rem] space-y-16 border-t border-ink/15 pt-12 md:pt-16" data-reveal-children>
          {guides.map((g) => (
            <SizeChart
              key={g.department}
              id={g.department}
              guide={g}
              tone={g.department}
              headingLevel="h2"
            />
          ))}
          <p className="text-center text-ink-soft">
            Not sure of your size?{" "}
            <a
              href={contact.whatsappHref}
              className="text-link"
              target="_blank"
              rel="noopener"
            >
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
