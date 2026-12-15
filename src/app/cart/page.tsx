import type { Metadata } from "next";
import Link from "next/link";
import { BagView } from "@/components/shop/BagView";
import { getCatalogueCards, getCollections } from "@/lib/data/home";
import { getSiteContact } from "@/lib/data/settings";

export const metadata: Metadata = { title: "Your bag", robots: { index: false, follow: false } };

/** The bag page, after neimil.com (owner, 15 Dec 2026). */
export default async function CartPage() {
  const [products, collections, contact] = await Promise.all([getCatalogueCards(), getCollections(), getSiteContact()]);
  return (
    <div className="pt-10 pb-16 md:pt-16">
      <nav aria-label="Breadcrumb" className="gutter">
        <ol className="label flex justify-center gap-2 text-ink-soft">
          <li>
            <Link href="/" className="tap hover:text-ink">
              Home
            </Link>
            <span aria-hidden="true"> /</span>
          </li>
          <li aria-current="page" className="text-ink">
            Your bag
          </li>
        </ol>
      </nav>
      <BagView products={products} collections={collections.map((c) => ({ name: c.name, slug: c.slug }))} whatsappHref={contact.whatsappHref} />
    </div>
  );
}
