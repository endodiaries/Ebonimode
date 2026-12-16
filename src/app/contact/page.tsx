import type { Metadata } from "next";
import Link from "next/link";
import { ContactForm } from "@/components/content/ContactForm";
import { getSiteContact } from "@/lib/data/settings";

export const metadata: Metadata = {
  title: "Contact",
  description: "Email, call or WhatsApp Ebonímode, or visit us in Lekki, Lagos.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  const contact = await getSiteContact();
  const socialLinks = contact.social;
  const ways = [
    { label: "WhatsApp", value: contact.phone, href: contact.whatsappHref, note: "The quickest way to reach us, including for sizing and orders from abroad.", external: true },
    { label: "Email", value: contact.email, href: `mailto:${contact.email}`, note: "For orders, please include your order number." },
    { label: "Phone", value: contact.phone, href: contact.phoneHref },
    { label: "Address", value: contact.address, href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(contact.address)}`, external: true },
  ];
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "ClothingStore",
            name: "Ebonímode",
            email: contact.email,
            telephone: contact.phone,
            address: { "@type": "PostalAddress", streetAddress: "25b Oladimeji Alo Street", addressLocality: "Lekki Phase I, Lagos", addressCountry: "NG" },
            sameAs: socialLinks.map((s) => s.href),
          }).replace(/</g, "\\u003c"),
        }}
      />
      {/* After neimil.com (owner, 15 Dec 2026): a centred title, the form, then the other ways to reach us. */}
      <div className="gutter pt-12 pb-20 md:pt-20 md:pb-28">
        <div className="mx-auto max-w-[45rem]">
          <header className="text-center">
            <h1 className="font-display text-4xl md:text-5xl">Contact</h1>
            <p className="mt-5 text-pretty">We would love to hear from you. Ask us about sizing, an order or anything else.</p>
          </header>
          <div className="mt-10 md:mt-14">
            <ContactForm />
          </div>
        </div>
        <h2 className="sr-only">Other ways to reach us</h2>
        <ul className="mx-auto mt-16 grid max-w-[45rem] gap-x-8 gap-y-8 border-t border-ink/15 pt-12 sm:grid-cols-2 md:mt-20" data-reveal-children>
          {ways.map((w) => (
            <li key={w.label}>
              <p className="label text-ink-soft">{w.label}</p>
              <a href={w.href} className="text-link mt-2 inline-block break-words" {...(w.external ? { target: "_blank", rel: "noopener" } : {})}>
                {w.value}
              </a>
              {w.note && <p className="mt-2 text-ink-soft">{w.note}</p>}
            </li>
          ))}
        </ul>
        {socialLinks.length > 0 && (
          <div className="mt-12 text-center">
            <p className="label text-ink-soft">Follow us</p>
            <p className="mt-4 flex justify-center gap-8">
              {socialLinks.map((s) => (
                <a key={s.label} href={s.href} className="text-link label" target="_blank" rel="noopener">
                  {s.label}
                </a>
              ))}
            </p>
          </div>
        )}
        <p className="mt-12 text-center text-ink-soft">
          Questions about delivery or returns? See our{" "}
          <Link href="/faqs" className="text-link">
            FAQs
          </Link>{" "}
          and{" "}
          <Link href="/shipping-returns" className="text-link">
            shipping & returns
          </Link>
          .
        </p>
      </div>
    </>
  );
}
