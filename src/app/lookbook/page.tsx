import type { Metadata } from "next";
import Link from "next/link";
import { ShopTheLook } from "@/components/home/ShopTheLook";
import { getLooks } from "@/lib/data/home";

export const metadata: Metadata = {
  title: "Lookbook",
  description:
    "Shop the look: Ebonímode pieces styled together, with every piece tagged.",
  alternates: { canonical: "/lookbook" },
};

/** Every shown look: the campaign photo with numbered tags, and the pieces beside it. */
export default async function LookbookPage() {
  const looks = await getLooks();
  return (
    <>
      <section className="gutter pt-12 pb-10 text-center md:pt-20 md:pb-14">
        <h1 className="font-display text-3xl text-balance md:text-5xl">
          Lookbook
        </h1>
        <p className="mx-auto mt-6 max-w-[34rem] text-pretty text-ink-soft">
          Pieces styled together, the way we wear them. Tap a number to find
          each piece.
        </p>
      </section>
      {looks.length === 0 ? (
        <section className="gutter pb-24 text-center">
          <p className="text-ink-soft">New looks are on their way.</p>
          <p className="mt-6">
            <Link href="/shop" className="btn btn-outline">
              Shop all pieces
            </Link>
          </p>
        </section>
      ) : (
        <div className="gutter pb-20 md:pb-28">
          <div className="mx-auto max-w-[90rem] divide-y divide-ink/15 border-t border-ink/15" data-reveal-children>
            {looks.map((look) => (
              <section
                key={look.slug}
                id={look.slug}
                aria-label={look.title}
                className="scroll-mt-28 py-12 md:py-16"
              >
                <ShopTheLook look={look} heading="h2" />
              </section>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
