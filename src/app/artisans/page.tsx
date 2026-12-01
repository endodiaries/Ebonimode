import type { Metadata } from "next";
import Link from "next/link";
import { CldImage } from "@/components/brand/CldImage";
import { PageHeader } from "@/components/content/ContentPage";
import { ProductCard } from "@/components/product/ProductCard";
import { cloudinaryEnabled } from "@/lib/cloudinary";
import { Markup } from "@/lib/content/markup";
import { getArtisans } from "@/lib/data/journal";

export const metadata: Metadata = {
  title: "Artisans",
  description: "Meet the makers behind Ebonímode: the hands that dye, cut and finish every piece.",
  alternates: { canonical: "/artisans" },
};

/** One profile per artisan the owner has chosen to show, with the pieces they made. */
export default async function ArtisansPage() {
  const artisans = await getArtisans();
  return (
    <>
      <PageHeader label="Artisans" title="The hands behind each piece" intro={<p>Uplifting the next generation of artisans is part of why Ebonímode exists. Meet the makers.</p>} />
      {artisans.length === 0 ? (
        <p className="gutter pb-24 text-center text-ink-soft">
          Profiles are on their way.{" "}
          <Link href="/impact" className="text-link">
            Read about our impact
          </Link>
          .
        </p>
      ) : (
        <div className="pb-16 md:pb-24">
          {artisans.map((a, i) => (
            <section key={a.slug} id={a.slug} aria-labelledby={`a-${a.slug}`} className={`gutter scroll-mt-28 py-12 md:py-16 ${i % 2 ? "bg-sand" : ""}`}>
              <div className="mx-auto grid max-w-[80rem] gap-8 md:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] md:gap-14">
                <div className="relative aspect-[4/5] overflow-hidden bg-sand">
                  {a.photo && cloudinaryEnabled && <CldImage publicId={a.photo} alt={`${a.name}${a.craft ? `, ${a.craft}` : ""}`} sizes="(min-width: 768px) 22rem, 100vw" crop={{ ratio: 5 / 4, gravity: "face" }} className="object-cover" />}
                </div>
                <div>
                  <h2 id={`a-${a.slug}`} className="font-display text-2xl md:text-3xl">
                    {a.name}
                  </h2>
                  {(a.craft || a.location) && <p className="label mt-3 text-ink-soft">{[a.craft, a.location].filter(Boolean).join(" · ")}</p>}
                  {a.story && <Markup text={a.story} className="mt-6 max-w-2xl" />}
                  {a.pieces.length > 0 && (
                    <>
                      <h3 className="label mt-10 mb-4">Pieces by {a.name.split(" ")[0]}</h3>
                      <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                        {a.pieces.map((p, n) => (
                          <li key={p.id}>
                            <ProductCard product={p} index={n} reveal={false} layout="grid" />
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
      )}
    </>
  );
}
