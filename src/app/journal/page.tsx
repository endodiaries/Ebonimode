import type { Metadata } from "next";
import Link from "next/link";
import { CldImage } from "@/components/brand/CldImage";
import { CollectionStoryTitle } from "@/components/home/sections";
import { RevealObserver } from "@/components/motion/RevealObserver";
import { cloudinaryEnabled } from "@/lib/cloudinary";
import { getCollections } from "@/lib/data/home";
import { HOME_MEDIA } from "@/lib/home-media";

export const metadata: Metadata = {
  title: "Journal",
  description: "The story behind each Ebonímode collection: where it comes from, what inspired it and how it is made.",
  alternates: { canonical: "/journal" },
};

/**
 * The Journal is the collections' stories (owner, 15 Dec 2026, after neimil.com): every shown
 * collection is a story, so a new collection appears here on its own. Three tall rounded photos
 * to a row, each title centred beneath. Photos are full body, shown whole in 2:3.
 */
export default async function JournalPage() {
  const collections = await getCollections();
  return (
    <div className="gutter pt-6 pb-24 md:pt-10">
      <div className="mx-auto max-w-[90rem]">
        <h1 className="font-display text-3xl text-balance md:text-5xl">Journal</h1>
        {collections.length === 0 ? (
          <div className="mt-8 border-t border-ink/10 pt-10 md:mt-12">
            <p className="text-pretty text-ink-soft">The first stories are being written.</p>
            <Link href="/shop" className="text-link label mt-4 inline-block">
              Shop all pieces
            </Link>
          </div>
        ) : (
          <ul className="mt-8 grid gap-x-3 gap-y-10 sm:grid-cols-2 md:mt-12 lg:grid-cols-3">
            {collections.map((c, i) => {
              const tile = HOME_MEDIA.collectionTiles[c.slug];
              return (
                <li key={c.id} data-reveal style={{ "--i": i } as React.CSSProperties}>
                  <Link href={`/journal/${c.slug}`} className="group block text-center">
                    <span className="relative block aspect-[2/3] overflow-hidden rounded-card" style={{ backgroundColor: c.themeHex }}>
                      {cloudinaryEnabled && (tile || c.bannerPublicId) && (
                        <span className="absolute inset-0 transition-transform duration-[900ms] ease-entrance group-hover:scale-[1.03]">
                          {tile ? (
                            <CldImage publicId={tile.publicId} alt={tile.alt} sizes="(min-width: 1024px) 30vw, (min-width: 640px) 48vw, 92vw" priority={i < 3} className="object-cover" />
                          ) : (
                            <CldImage publicId={c.bannerPublicId!} alt="" sizes="(min-width: 1024px) 30vw, (min-width: 640px) 48vw, 92vw" className="object-contain object-bottom" />
                          )}
                        </span>
                      )}
                    </span>
                    <span className="font-display mt-5 block text-xl text-balance md:text-2xl">
                      <CollectionStoryTitle name={c.name} />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <RevealObserver />
    </div>
  );
}
