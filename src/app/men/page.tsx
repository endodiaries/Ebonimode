import type { Metadata } from "next";
import { DepartmentBanner } from "@/components/shop/DepartmentBanner";
import { ListingShell } from "@/components/shop/ListingShell";
import { getCatalogueCards } from "@/lib/data/home";

export const metadata: Metadata = {
  title: "Men",
  description: "Ebonímode menswear: linen shirts and sets, hand-dyed Adire shirts and Asooke trousers.",
  alternates: { canonical: "/men" },
};

export default async function MenPage() {
  const products = (await getCatalogueCards()).filter((p) => p.department !== "women");
  return (
    <ListingShell
      crumbs={[{ label: "Men" }]}
      title="Men"
      intro="Linen shirts and sets, hand-dyed Adire and handwoven Asooke."
      products={products}
      hide={["department"]}
      collapsedFilters
      banner={<DepartmentBanner title="Men" intro="Linen shirts and sets, hand-dyed Adire and handwoven Asooke." publicId="site/hero/wide-IMG_9837" alt="A man in Ebonímode menswear by a wooden lattice" />}
    />
  );
}
