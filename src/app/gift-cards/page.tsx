import type { Metadata } from "next";
import { PageHeader, ProseSection } from "@/components/content/ContentPage";
import { GiftCardBalance } from "@/components/checkout/GiftCardBalance";
import { getSiteContact } from "@/lib/data/settings";

export const metadata: Metadata = {
  title: "Gift cards",
  description: "Check your Ebonímode gift card balance and learn how to use it at checkout.",
  alternates: { canonical: "/gift-cards" },
};

export default async function GiftCardsPage() {
  const contact = await getSiteContact();
  return (
    <>
      <PageHeader title="Gift cards" intro="Every Ebonímode gift card has its own code. Enter it at checkout and it comes off your total." />

      <section className="gutter pb-6">
        <div className="mx-auto max-w-md">
          <h2 className="font-display mb-5 text-center text-xl md:text-2xl">Check a balance</h2>
          <GiftCardBalance />
        </div>
      </section>

      <ProseSection title="Using your card">
        <ul>
          <li>Type the code into the gift card field at checkout and press Apply.</li>
          <li>If the card covers the whole order, you can place it without paying anything more.</li>
          <li>If it covers part of the order, you pay the rest with Paystack. Anything left on the card stays there for next time.</li>
          <li>Keep your code private: anyone who has it can spend the balance.</li>
        </ul>
      </ProseSection>

      <ProseSection title="Buying a gift card">
        <p>
          To give an Ebonímode gift card, email{" "}
          <a href={`mailto:${contact.email}?subject=Gift card`} className="text-link">
            {contact.email}
          </a>{" "}
          or WhatsApp{" "}
          <a href={contact.whatsappHref} className="text-link" target="_blank" rel="noopener">
            {contact.phone}
          </a>
          .
        </p>
      </ProseSection>
    </>
  );
}
