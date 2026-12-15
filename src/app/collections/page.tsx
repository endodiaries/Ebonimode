import type { Metadata } from "next";
import Link from "next/link";
import { CldImage } from "@/components/brand/CldImage";
import { CollectionName } from "@/components/home/sections";
import { RevealObserver } from "@/components/motion/RevealObserver";
import { cloudinaryEnabled } from "@/lib/cloudinary";
import { readableOn } from "@/lib/colour";
import { getCollections } from "@/lib/data/home";
import { HOME_MEDIA } from "@/lib/home-media";

export const metadata: Metadata = {
  title: "Collections",
  description: "The Ebonímode collections: Chronicles of Africa: Eko, Eid Luxe and more.",
  alternates: { canonical: "/collections" },
};

/**
 * After neimil.com (owner, 15 Dec 2026): a large rounded photo per collection with its name
 * big underneath. A collection without a photo yet shows its theme colour instead.
 */
export default async function CollectionsPage() {
  const collections = await getCollections();
  return (
    <div className="gutter pt-6 pb-24 md:pt-10">
      <div className="mx-auto max-w-[90rem]">
        <h1 className="font-display text-3xl text-balance md:text-5xl">Collections</h1>
        <ul className="mt-8 grid gap-x-3 gap-y-10 sm:grid-cols-2 md:mt-12 lg:grid-cols-3">
          {collections.map((c, i) => {
            const tile = HOME_MEDIA.collectionPages[c.slug]?.tile;
            const tone = readableOn(c.themeHex) === "ink" ? "text-ink" : "text-ivory";
            return (
              <li key={c.id} data-reveal style={{ "--i": i } as React.CSSProperties}>
                <Link href={`/collections/${c.slug}`} className="group block">
                  <span className={`${tone} relative block aspect-[3/4] overflow-hidden rounded-card`} style={{ backgroundColor: c.themeHex }}>
                    {cloudinaryEnabled && (tile || c.bannerPublicId) && (
                      <span className="absolute inset-0 transition-transform duration-[900ms] ease-entrance group-hover:scale-[1.03]">
                        {tile ? (
                          <CldImage publicId={tile.publicId} alt={tile.alt} sizes="(min-width: 1024px) 30vw, (min-width: 640px) 48vw, 92vw" priority={i < 2} className="object-cover object-top" crop={{ ratio: 4 / 3, gravity: "auto" }} />
                        ) : (
                          <CldImage publicId={c.bannerPublicId!} alt="" sizes="(min-width: 1024px) 30vw, (min-width: 640px) 48vw, 92vw" className="object-contain object-bottom" />
                        )}
                      </span>
                    )}
                  </span>
                  <span className="mt-4 block font-display text-2xl text-balance md:text-3xl">
                    <CollectionName name={c.name} />
                  </span>
                  <span className="mt-1 block text-ink-soft tabular-nums">{c.productCount} pieces</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
      <RevealObserver />
    </div>
  );
}
