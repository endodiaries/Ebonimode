import type { Metadata } from "next";
import Link from "next/link";
import { CldImage } from "@/components/brand/CldImage";
import { ProductCard } from "@/components/product/ProductCard";
import { cloudinaryEnabled } from "@/lib/cloudinary";
import { Markup } from "@/lib/content/markup";
import { getArtisans } from "@/lib/data/journal";

export const metadata: Metadata = {
  title: "Artisans",
  description:
    "Meet the makers behind Ebonímode: the hands that dye, cut and finish every piece.",
  alternates: { canonical: "/artisans" },
};

/** One profile per artisan the owner has chosen to show, with the pieces they made. */
export default async function ArtisansPage() {
  const artisans = await getArtisans();
  return (
    <>
      <section className="gutter pt-12 pb-12 text-center md:pt-20 md:pb-16">
        <h1 className="font-display text-3xl text-balance md:text-5xl">
          Artisans
        </h1>
        <p className="mx-auto mt-6 max-w-[34rem] text-pretty text-ink-soft">
          The hands behind each piece. Uplifting the next generation of artisans
          is part of why Ebonímode exists.
        </p>
      </section>
      {artisans.length === 0 ? (
        <section aria-label="Profiles" className="gutter pb-20 md:pb-28">
          <div className="mx-auto max-w-[45rem] rounded-card bg-sand/50 px-6 py-12 text-center">
            <p className="text-pretty text-ink-soft">
              Profiles of our makers are on their way.
            </p>
            <p className="mt-6">
              <Link href="/impact" className="btn btn-outline">
                Read about our impact
              </Link>
            </p>
          </div>
        </section>
      ) : (
        <div className="gutter pb-20 md:pb-28">
          <div className="mx-auto max-w-[90rem] divide-y divide-ink/15 border-t border-ink/15" data-reveal-children>
            {artisans.map((a) => (
              <section
                key={a.slug}
                id={a.slug}
                aria-labelledby={`a-${a.slug}`}
                className="scroll-mt-28 py-12 md:py-16"
              >
                <div className="grid gap-8 md:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] md:gap-16">
                  <div className="relative aspect-[4/5] overflow-hidden rounded-card bg-sand">
                    {a.photo && cloudinaryEnabled && (
                      <CldImage
                        publicId={a.photo}
                        alt={`${a.name}${a.craft ? `, ${a.craft}` : ""}`}
                        sizes="(min-width: 768px) 22rem, 100vw"
                        crop={{ ratio: 5 / 4, gravity: "face" }}
                        className="object-cover"
                      />
                    )}
                  </div>
                  <div>
                    <h2
                      id={`a-${a.slug}`}
                      className="font-display text-2xl md:text-3xl"
                    >
                      {a.name}
                    </h2>
                    {(a.craft || a.location) && (
                      <p className="mt-3 text-ink-soft">
                        {[a.craft, a.location].filter(Boolean).join(" · ")}
                      </p>
                    )}
                    {a.story && (
                      <Markup text={a.story} className="mt-6 max-w-2xl" />
                    )}
                    {a.pieces.length > 0 && (
                      <>
                        <h3 className="mt-10 mb-4 text-base font-semibold">
                          Pieces by {a.name.split(" ")[0]}
                        </h3>
                        <ul className="grid grid-cols-2 gap-x-3 gap-y-10 lg:grid-cols-4">
                          {a.pieces.map((p, n) => (
                            <li key={p.id}>
                              <ProductCard
                                product={p}
                                index={n}
                                reveal={false}
                                layout="grid"
                              />
                            </li>
                          ))}
                        </ul>
                      </>
                    )}
                  </div>
                </div>
              </section>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
