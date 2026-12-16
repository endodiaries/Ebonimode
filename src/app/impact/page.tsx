import type { Metadata } from "next";
import Link from "next/link";
import { CldImage } from "@/components/brand/CldImage";
import { RevealObserver } from "@/components/motion/RevealObserver";
import { cloudinaryEnabled } from "@/lib/cloudinary";
import { CORE_VALUES, FAQS } from "@/lib/content/brand";
import { HOME_MEDIA } from "@/lib/home-media";
import { BRAND_MISSION } from "@/lib/site";

export const metadata: Metadata = {
  title: "Our impact",
  description: BRAND_MISSION,
  alternates: { canonical: "/impact" },
};

/** The values that are about people and the planet, in the owner's own words. */
const IMPACT = ["Sustainability & Conscious Production", "Ethical Craftsmanship", "Community Empowerment", "Cultural Authenticity"];
const PHOTO = HOME_MEDIA.banners.impact;

/**
 * Our impact, after neimil.com and our About page (owner, 16 Dec 2026): centred title and the
 * mission, a full-body photo edge to edge, each value as a row (heading left, text right), then
 * the handmade note on a dark band.
 */
export default function ImpactPage() {
  const values = IMPACT.flatMap((t) => CORE_VALUES.filter((v) => v.title === t));
  const handmade = FAQS.find((f) => f.q.startsWith("Are your Adire pieces"));
  return (
    <>
      <section className="gutter pt-12 pb-16 text-center md:pt-20 md:pb-24">
        <div className="mx-auto max-w-[40rem]">
          <h1 className="font-display text-3xl text-balance md:text-5xl">Our impact</h1>
          <p className="mt-8 text-pretty text-ink-soft md:mt-12">{BRAND_MISSION}</p>
        </div>
      </section>

      {/* Full body, nothing cut: the wide version on larger screens, the portrait on phones. */}
      {cloudinaryEnabled && (
        <div className="relative aspect-[2/3] overflow-hidden bg-sand md:aspect-video md:max-h-[100svh] md:w-full">
          <span className="absolute inset-0 md:hidden">
            <CldImage publicId={PHOTO.portrait} alt={PHOTO.alt} sizes="100vw" className="object-cover" />
          </span>
          <span className="absolute inset-0 hidden md:block">
            <CldImage publicId={PHOTO.wide} alt={PHOTO.alt} sizes="100vw" className="object-cover" />
          </span>
        </div>
      )}

      <section className="gutter py-16 md:py-28" aria-label="What we stand for">
        <div className="mx-auto max-w-[90rem] space-y-14 md:space-y-20">
          {values.map((v, i) => (
            <div key={v.title} className={`grid gap-4 md:grid-cols-2 md:gap-12 ${i > 0 ? "border-t border-ink/15 pt-14 md:pt-20" : ""}`} data-reveal>
              <h2 className="font-display text-2xl text-balance md:text-3xl">{v.title}</h2>
              <p className="text-pretty">{v.body}</p>
            </div>
          ))}
        </div>
      </section>

      {handmade && (
        <section className="gutter mb-16 bg-night py-20 text-center text-ivory md:mb-24 md:py-28">
          <div className="mx-auto max-w-[45rem]" data-reveal>
            <h2 className="font-display text-3xl text-balance md:text-5xl">Made by hand, never twice the same</h2>
            <p className="mt-6 text-pretty opacity-85 md:mt-8">{handmade.a.replace(/^No\.\s*/, "")}</p>
            <p className="mt-10 flex flex-wrap justify-center gap-x-10 gap-y-4">
              <Link href="/about" className="text-link label hover:text-ivory hover:opacity-75">
                Our story
              </Link>
              <Link href="/shop" className="text-link label hover:text-ivory hover:opacity-75">
                Shop the pieces
              </Link>
            </p>
          </div>
        </section>
      )}
      <RevealObserver />
    </>
  );
}
