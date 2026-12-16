import type { Metadata } from "next";
import Link from "next/link";
import { WishlistView } from "@/components/shop/WishlistView";
import { getCatalogueCards } from "@/lib/data/home";

export const metadata: Metadata = { title: "Wishlist", robots: { index: false, follow: false } };

/** After neimil.com (owner, 16 Dec 2026), matching the bag page: centred breadcrumbs, then the saved pieces. */
export default async function WishlistPage() {
  const products = await getCatalogueCards();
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
            Wishlist
          </li>
        </ol>
      </nav>
      <WishlistView products={products} />
    </div>
  );
}
