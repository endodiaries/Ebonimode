import type { Metadata } from "next";
import Image from "next/image";
import type { ReactNode } from "react";
import wordmark from "@/assets/brand/ebonimode-wordmark-bold-reversed.svg";
import { GiftCardBalance } from "@/components/checkout/GiftCardBalance";
import { getSiteContact } from "@/lib/data/settings";

export const metadata: Metadata = {
  title: "Gift cards",
  description:
    "Check your Ebonímode gift card balance and learn how to use it at checkout.",
  alternates: { canonical: "/gift-cards" },
};

/** A heading on the left and its text on the right, as on About, Our impact and FAQs. */
function Row({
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
      aria-labelledby={id}
      className="grid gap-6 border-t border-ink/15 py-12 md:grid-cols-2 md:gap-12 md:py-16"
      data-reveal
    >
      <h2 id={id} className="font-display text-2xl text-balance md:text-3xl">
        {title}
      </h2>
      <div className="space-y-4 text-pretty [&_li]:pl-1 [&_ul]:list-disc [&_ul]:space-y-3 [&_ul]:pl-5">
        {children}
      </div>
    </section>
  );
}

export default async function GiftCardsPage() {
  const contact = await getSiteContact();
  return (
    <>
      <section className="gutter pt-12 pb-12 text-center md:pt-20 md:pb-16">
        <h1 className="font-display text-3xl text-balance md:text-5xl">
          Gift cards
        </h1>
        <p className="mx-auto mt-6 max-w-[34rem] text-pretty text-ink-soft">
          Every Ebonímode gift card has its own code. Enter it at checkout and
          it comes off your total.
        </p>
      </section>

      <div className="gutter pb-20 md:pb-28">
        <div className="mx-auto max-w-[90rem]">
          <section
            aria-labelledby="gc-balance"
            className="grid gap-3 md:grid-cols-2"
          >
            <div className="flex aspect-[8/5] flex-col justify-between rounded-card bg-night p-6 text-ivory md:aspect-auto md:min-h-[24rem] md:p-10">
              <span className="text-sm text-ivory/70">Gift card</span>
              <Image
                src={wordmark}
                alt=""
                aria-hidden
                className="mx-auto h-auto w-1/2 max-w-[16rem]"
              />
              <span className="font-mono text-sm tracking-[0.14em] text-ivory/70">
                EBO-XXXX-XXXX-XXXX
              </span>
            </div>
            <div className="flex flex-col justify-center rounded-card bg-sand p-6 md:p-12">
              <h2
                id="gc-balance"
                className="font-display text-2xl text-balance md:text-3xl"
              >
                Check a balance
              </h2>
              <p className="mt-3 mb-8 text-pretty text-ink-soft">
                Type the code from your card to see what is left on it.
              </p>
              <GiftCardBalance />
            </div>
          </section>

          <div className="mt-16 md:mt-24">
            <Row title="Using your card" id="gc-using">
              <ul>
                <li>
                  Type the code into the gift card field at checkout and press
                  Apply.
                </li>
                <li>
                  If the card covers the whole order, you can place it without
                  paying anything more.
                </li>
                <li>
                  If it covers part of the order, you pay the rest with
                  Paystack. Anything left on the card stays there for next time.
                </li>
                <li>
                  Keep your code private: anyone who has it can spend the
                  balance.
                </li>
              </ul>
            </Row>
            <Row title="Buying a gift card" id="gc-buying">
              <p>
                To give an Ebonímode gift card, email{" "}
                <a
                  href={`mailto:${contact.email}?subject=Gift card`}
                  className="text-link"
                >
                  {contact.email}
                </a>{" "}
                or WhatsApp{" "}
                <a
                  href={contact.whatsappHref}
                  className="text-link whitespace-nowrap"
                  target="_blank"
                  rel="noopener"
                >
                  {contact.phone}
                </a>
                .
              </p>
            </Row>
          </div>
        </div>
      </div>
    </>
  );
}
