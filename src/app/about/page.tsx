import type { Metadata } from "next";
import Link from "next/link";
import { CldImage } from "@/components/brand/CldImage";
import { ValuesSlider } from "@/components/content/ValuesSlider";
import { Parallax } from "@/components/motion/Parallax";
import { RevealObserver } from "@/components/motion/RevealObserver";
import { cloudinaryEnabled } from "@/lib/cloudinary";
import { ABOUT_STORY, CORE_VALUES, MISSION, VISION } from "@/lib/content/brand";
import { BRAND_STORY } from "@/lib/site";

/** A location photo not used elsewhere on the site's main pages. */
const ABOUT_PHOTO = {
  publicId: "site/hero/wide-IMG_9829",
  alt: "Model in a hand-dyed Ebonímode wrap dress in a brick archway",
};

export const metadata: Metadata = {
  title: "About",
  description: BRAND_STORY,
  alternates: { canonical: "/about" },
};

/**
 * About, after neimil.com (owner, 15 Dec 2026): centred short text, a photo edge to edge,
 * vision and mission in two columns, then the values one at a time with arrows.
 */
export default function AboutPage() {
  return (
    <>
      <section className="gutter pt-12 pb-16 text-center md:pt-20 md:pb-24">
        <div className="mx-auto max-w-[40rem]">
          <h1 className="font-display text-3xl text-balance md:text-5xl">
            {ABOUT_STORY.title}
          </h1>
          <div className="mt-8 space-y-6 text-pretty text-ink-soft md:mt-12">
            <p>{BRAND_STORY}</p>
            {ABOUT_STORY.paragraphs.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
        </div>
      </section>

      {cloudinaryEnabled && (
        <div className="relative h-[clamp(20rem,62vw,48rem)] overflow-hidden bg-sand [&_img]:object-cover">
          <Parallax>
            <CldImage
              publicId={ABOUT_PHOTO.publicId}
              alt={ABOUT_PHOTO.alt}
              sizes="100vw"
              className="[object-position:50%_30%]"
            />
          </Parallax>
        </div>
      )}

      <section className="gutter py-16 md:py-28">
        <div className="mx-auto max-w-[90rem] space-y-14 md:space-y-20">
          {[
            { title: "Our vision", lines: VISION },
            { title: "Our mission", lines: MISSION },
          ].map((block) => (
            <div
              key={block.title}
              className="grid gap-4 md:grid-cols-2 md:gap-12"
              data-reveal
            >
              <h2 className="font-display text-2xl md:text-3xl">
                {block.title}
              </h2>
              <div className="space-y-4 text-pretty">
                {block.lines.map((l) => (
                  <p key={l}>{l}</p>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="gutter pb-20 md:pb-28" aria-labelledby="values-title">
        <div className="mx-auto max-w-[90rem] border-t border-ink/15 pt-14 md:pt-20">
          <h2 id="values-title" className="font-display text-2xl md:text-3xl">
            Our core values
          </h2>
          <div className="mt-8 md:mt-10">
            <ValuesSlider values={CORE_VALUES} labelledBy="values-title" />
          </div>
          <p className="mt-14 flex flex-wrap gap-x-10 gap-y-4">
            <Link href="/impact" className="text-link label">
              Our impact
            </Link>
            <Link href="/collections" className="text-link label">
              Explore the collections
            </Link>
          </p>
        </div>
      </section>
      <RevealObserver />
    </>
  );
}
