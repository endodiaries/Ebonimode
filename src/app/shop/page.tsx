import type { Metadata } from "next";
import { DepartmentBanner } from "@/components/shop/DepartmentBanner";
import { ListingShell } from "@/components/shop/ListingShell";
import { HOME_MEDIA } from "@/lib/home-media";
import { getCatalogueCards } from "@/lib/data/home";

export const metadata: Metadata = {
  title: "Shop all",
  description: "Every Ebonímode piece for women and men, in one place.",
  alternates: { canonical: "/shop" },
};

export default async function ShopPage() {
  // After neimil.com (owner, 16 Dec 2026): the same photo banner as Women and Men.
  return (
    <ListingShell
      crumbs={[{ label: "Shop all" }]}
      title="Shop all"
      intro="Every piece, for women and men."
      products={await getCatalogueCards()}
      banner={<DepartmentBanner title="Shop all" intro="Every piece, for women and men." photo={HOME_MEDIA.banners.shop} />}
    />
  );
}
