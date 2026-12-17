import type { Metadata } from "next";
import Link from "next/link";
import { LookbookGallery } from "@/components/shop/LookbookGallery";
import { getLooks } from "@/lib/data/home";

export const metadata: Metadata = {
  title: "Lookbook",
  description:
    "Shop the look: Ebonímode pieces styled together, with every piece tagged.",
  alternates: { canonical: "/lookbook" },
};

/** Every shown look as a photo gallery; tapping one opens its pieces in a panel (owner, 17 Dec 2026). */
export default async function LookbookPage() {
  const looks = await getLooks();
  return (
    <>
      <section className="gutter pt-12 pb-10 text-center md:pt-20 md:pb-14">
        <h1 className="font-display text-3xl text-balance md:text-5xl">
          Lookbook
        </h1>
        <p className="mx-auto mt-6 max-w-[34rem] text-pretty text-ink-soft">
          Pieces styled together, the way we wear them. Tap a look to shop
          its pieces.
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
          <div className="mx-auto max-w-[90rem]">
            <LookbookGallery looks={looks} />
          </div>
        </div>
      )}
    </>
  );
}
