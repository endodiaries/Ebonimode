import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/content/ContentPage";
import { ShopTheLook } from "@/components/home/ShopTheLook";
import { getLooks } from "@/lib/data/home";

export const metadata: Metadata = {
  title: "Lookbook",
  description: "Shop the look: Ebonímode pieces styled together, with every piece tagged.",
  alternates: { canonical: "/lookbook" },
};

/** Every shown look: the campaign photo with numbered tags, and the pieces beside it. */
export default async function LookbookPage() {
  const looks = await getLooks();
  return (
    <>
      <PageHeader label="Lookbook" title="Shop the look" intro={<p>Pieces styled together, the way we wear them. Tap a number to find each piece.</p>} />
      {looks.length === 0 ? (
        <section className="gutter pb-24 text-center">
          <p className="text-ink-soft">New looks are on their way.</p>
          <p className="mt-6">
            <Link href="/shop" className="text-link label">
              Shop all pieces
            </Link>
          </p>
        </section>
      ) : (
        <div className="pb-16 md:pb-24">
          {looks.map((look, i) => (
            <section key={look.slug} id={look.slug} aria-label={look.title} className={`gutter scroll-mt-28 py-12 md:py-16 ${i % 2 ? "bg-sand" : ""}`}>
              <div className="mx-auto max-w-[80rem]">
                <ShopTheLook look={look} heading="h2" />
              </div>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
