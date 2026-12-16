import type { Metadata } from "next";
import type { ReactNode } from "react";
import { RETURNS_POLICY, SHIPPING_POLICY } from "@/lib/content/brand";
import { getShippingRates } from "@/lib/data/checkout";
import { getSiteContact } from "@/lib/data/settings";

export const metadata: Metadata = {
  title: "Shipping & returns",
  description:
    "Delivery times and fees across Nigeria and worldwide, and how returns and exchanges work at Ebonímode.",
  alternates: { canonical: "/shipping-returns" },
};

const COLUMN =
  "mx-auto max-w-[47rem] divide-y divide-ink/15 border-t border-ink/15";
const H3 = "pt-4 text-base font-semibold text-ink";

function Section({
  title,
  id,
  children,
}: {
  title: string;
  id: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="scroll-mt-28 py-12 md:py-16"
    >
      <h2
        id={`${id}-title`}
        className="font-display mb-6 text-2xl text-balance md:text-3xl"
      >
        {title}
      </h2>
      <div className="space-y-4 text-pretty [&_li]:pl-1 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">
        {children}
      </div>
    </section>
  );
}

const naira = (n: number) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(n);

export default async function ShippingReturnsPage() {
  const contact = await getSiteContact();
  const rates = (await getShippingRates()).filter((r) =>
    r.countries.includes("NG"),
  );
  return (
    <>
      <section className="gutter pt-12 pb-10 text-center md:pt-20 md:pb-14">
        <h1 className="font-display text-3xl text-balance md:text-5xl">
          Shipping &amp; returns
        </h1>
        <p className="mx-auto mt-6 max-w-[34rem] text-pretty text-ink-soft">
          How we make and deliver your order, and how returns and exchanges
          work.
        </p>
        <nav
          aria-label="On this page"
          className="mt-8 flex justify-center gap-3"
        >
          <a href="#delivery" className="btn btn-outline">
            Delivery
          </a>
          <a href="#returns" className="btn btn-outline">
            Returns
          </a>
        </nav>
      </section>

      <div className="gutter pb-20 md:pb-28">
        <div className={COLUMN} data-reveal-children>
          <Section title="Delivery & shipping policy" id="delivery">
            <h3 className={H3}>Order processing</h3>
            {SHIPPING_POLICY.processing.map((p) => (
              <p key={p}>{p}</p>
            ))}

            <h3 className={H3}>Shipping timelines</h3>
            <ul>
              {SHIPPING_POLICY.timelines.map((t) => (
                <li key={t.where}>
                  <strong className="font-medium">{t.where}:</strong> {t.when}
                </li>
              ))}
            </ul>
            {SHIPPING_POLICY.timelineNotes.map((p) => (
              <p key={p} className="text-ink-soft">
                {p}
              </p>
            ))}

            <h3 className={H3}>Delivery fees within Nigeria</h3>
            {rates.length > 0 && (
              <table className="w-full border-collapse text-left">
                <tbody>
                  {rates.map((r) => (
                    <tr key={r.id} className="border-b border-ink/15">
                      <th scope="row" className="py-3 font-normal">
                        {r.name}
                      </th>
                      <td className="py-3 text-right tabular-nums">
                        {naira(r.priceNgn)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <p>{SHIPPING_POLICY.feesNote}</p>

            <h3 className={H3}>International orders</h3>
            <p>International orders are delivered by DHL Express.</p>
            {SHIPPING_POLICY.international.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </Section>

          <Section title="Returns, exchanges & refunds" id="returns">
            <p>{RETURNS_POLICY.intro}</p>
            <h3 className={H3}>Eligibility for returns</h3>
            <p>To qualify for a return:</p>
            <ul>
              {RETURNS_POLICY.eligibility.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
            <h3 className={H3}>Non-returnable items</h3>
            <p>The following purchases are considered final sale:</p>
            <ul>
              {RETURNS_POLICY.finalSale.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
            <p>{RETURNS_POLICY.finalSaleNote}</p>
            <h3 className={H3}>Exchanges</h3>
            {RETURNS_POLICY.exchanges.map((p) => (
              <p key={p}>{p}</p>
            ))}
            <h3 className={H3}>Refunds & store credit</h3>
            {RETURNS_POLICY.refunds.map((p) => (
              <p key={p}>{p}</p>
            ))}
            <h3 className={H3}>Return & exchange shipping</h3>
            <p>{RETURNS_POLICY.shipping}</p>
            <h3 className={H3}>Damaged or incorrect orders</h3>
            {RETURNS_POLICY.damaged.map((p) => (
              <p key={p}>{p}</p>
            ))}
            <p className="pt-2">
              Contact us at{" "}
              <a href={`mailto:${contact.email}`} className="text-link">
                {contact.email}
              </a>{" "}
              or on{" "}
              <a
                href={contact.whatsappHref}
                className="text-link"
                target="_blank"
                rel="noopener"
              >
                WhatsApp ({contact.phone})
              </a>
              .
            </p>
          </Section>
        </div>
      </div>
    </>
  );
}
