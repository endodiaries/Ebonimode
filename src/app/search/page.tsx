import type { Metadata } from "next";
import { SearchResults } from "@/components/shop/SearchResults";
import { getCatalogueCards, getCollections } from "@/lib/data/home";

export const metadata: Metadata = { title: "Search", robots: { index: false, follow: true }, alternates: { canonical: "/search" } };

export default async function SearchPage() {
  const [products, collections] = await Promise.all([getCatalogueCards(), getCollections()]);
  return (
    <div className="gutter pt-8 pb-24 md:pt-14">
      <div className="mx-auto max-w-[90rem]">
        <h1 className="sr-only">Search</h1>
        <SearchResults products={products} collections={collections.map(({ name, slug, themeHex, productCount }) => ({ name, slug, themeHex, productCount }))} />
      </div>
    </div>
  );
}
