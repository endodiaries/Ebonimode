import type { Metadata } from "next";
import Link from "next/link";
import { Fold } from "@/components/product/ProductSections";
import { FAQS } from "@/lib/content/brand";
import { getShippingRates } from "@/lib/data/checkout";
import { getSiteContact } from "@/lib/data/settings";

export const metadata: Metadata = {
  title: "FAQs",
  description: "Answers about Ebonímode's hand-dyed Adire, sizing, delivery and returns.",
  alternates: { canonical: "/faqs" },
};

/** Practical questions, answered only with facts from the owner's own policies. */
function ordersFaq(fees: string) {
  return [
  {
    q: "Which sizes do you make?",
    a: "Women's sizes 8 to 18 are made ready to ship. Sizes below 8 or above 18 are made to order in 5 to 7 days. Men's pieces come in S to XXL.",
  },
  {
    q: "How long does delivery take?",
    a: "Orders are prepared within 1 to 3 working days. After dispatch, delivery takes 1 to 3 working days within Lagos, 2 to 5 working days elsewhere in Nigeria, and 5 to 10 working days internationally.",
  },
  {
    q: "How much is delivery?",
    a: `${fees} Your fee is shown at checkout.`,
  },
  {
    q: "Can I return or exchange a piece?",
    a: "Yes, within 5 days of delivery, if the piece is unused, unworn, unwashed and has its tags and packaging. Eligible returns receive store credit. Sale items and pop-up purchases are final sale.",
  },
  {
    q: "How can I pay?",
    a: "Securely with Paystack: card, bank transfer or USSD.",
  },
  ];
}

const naira = (n: number) => new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(n);

export default async function FaqsPage() {
  const contact = await getSiteContact();
  // Fees come from the delivery rates the owner sets, so this answer never goes stale.
  const rates = (await getShippingRates()).filter((r) => r.countries.includes("NG"));
  const fees = rates.length ? `${rates.map((r) => `${r.name} ${naira(r.priceNgn)}`).join(", ")}.` : "Delivery fees depend on your location.";
  const GROUPS = [
    { title: "About our pieces", items: FAQS },
    { title: "Orders and delivery", items: ordersFaq(fees) },
  ];
  const all = GROUPS.flatMap((g) => g.items);
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: all.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
          }).replace(/</g, "\\u003c"),
        }}
      />
      {/* After neimil.com (owner, 16 Dec 2026): a centred title, then each group as a row with its name on the left and the questions folding open on the right. */}
      <section className="gutter pt-12 pb-12 text-center md:pt-20 md:pb-20">
        <h1 className="font-display text-3xl text-balance md:text-5xl">FAQs</h1>
        <p className="mx-auto mt-6 max-w-[34rem] text-pretty text-ink-soft">Answers about our pieces, sizing, delivery and returns. Can&apos;t find yours? We are happy to help.</p>
      </section>
      <div className="gutter pb-16 md:pb-24">
        <div className="mx-auto max-w-[90rem] space-y-14 md:space-y-20" data-reveal-children>
          {GROUPS.map((g, i) => (
            <section key={g.title} aria-labelledby={`faq-${i}`} className="grid gap-6 md:grid-cols-2 md:gap-12">
              <h2 id={`faq-${i}`} className="font-display text-2xl text-balance md:text-3xl">
                {g.title}
              </h2>
              <div className="border-t border-ink/15">
                {g.items.map((f) => (
                  <Fold key={f.q} title={f.q}>
                    <p className="text-ink-soft">{f.a}</p>
                  </Fold>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
      <section className="gutter pb-20 md:pb-28" aria-labelledby="faq-more">
        <div className="mx-auto max-w-[90rem] rounded-card bg-sand px-6 py-12 text-center md:py-16">
          <h2 id="faq-more" className="font-display text-2xl text-balance md:text-3xl">
            Still have a question?
          </h2>
          <p className="mx-auto mt-4 max-w-[30rem] text-pretty text-ink-soft">Send us a message and we will get back to you, or chat with us on WhatsApp.</p>
          <p className="mt-8 flex flex-wrap items-center justify-center gap-x-8 gap-y-4">
            <Link href="/contact" className="btn">
              Contact us
            </Link>
            <a href={contact.whatsappHref} className="text-link" target="_blank" rel="noopener">
              Message us on WhatsApp
            </a>
          </p>
        </div>
      </section>
    </>
  );
}
