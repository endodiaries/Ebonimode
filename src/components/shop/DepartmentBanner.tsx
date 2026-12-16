import { CldImage } from "@/components/brand/CldImage";
import { cloudinaryEnabled } from "@/lib/cloudinary";
import type { BannerPhoto } from "@/lib/home-media";

/**
 * Women, Men, collection and About banners (owner, 12 Dec 2026, after neimil.com; full-body
 * photos only since 15 Dec 2026). The header lies over the photo in ivory (the `.photo-hero`
 * rules). Nothing of the person is cut: larger screens show the wide version whole (16:9, at
 * most a screen tall) with the name at the bottom left, beside the person; phones show the
 * portrait whole and set the name beneath it.
 */
export function DepartmentBanner({ title, intro, photo, as = "h1" }: { title?: React.ReactNode; intro?: string; photo: BannerPhoto; as?: "h1" | "h2" }) {
  const Heading = as;
  return (
    <header className="photo-hero relative">
      <div className="relative aspect-[2/3] overflow-hidden bg-sand md:aspect-video md:max-h-[100svh] md:w-full" data-parallax>
        {cloudinaryEnabled && (
          <>
            <span className="absolute inset-0 md:hidden">
              <CldImage publicId={photo.portrait} alt={photo.alt} sizes="100vw" className="object-cover" />
            </span>
            <span className="absolute inset-0 hidden md:block">
              <CldImage publicId={photo.wide} alt={photo.alt} sizes="100vw" className="object-cover" />
            </span>
          </>
        )}
        {/* Top shade for the ivory header; on larger screens a bottom shade for the name. */}
        <span className="absolute inset-0 bg-[linear-gradient(to_bottom,rgb(0_0_0/0.38),transparent_22%)] md:bg-[linear-gradient(to_bottom,rgb(0_0_0/0.38),transparent_22%,transparent_60%,rgb(0_0_0/0.4))]" aria-hidden="true" />
      </div>
      {title && (
        // One heading: beneath the photo in ink on phones, over its foot in ivory on larger screens.
        <div className="gutter pt-6 md:absolute md:[text-shadow:0_1px_14px_rgb(20_14_11/0.45)] md:inset-x-0 md:bottom-0 md:pt-0 md:pb-[clamp(2.5rem,1.5rem+4vw,5rem)] md:text-ivory">
          <div className="mx-auto max-w-[90rem]" data-drift>
            <Heading className="max-w-[24ch] font-display text-4xl text-balance md:text-6xl">{title}</Heading>
            {intro && <p className="mt-3 max-w-md text-pretty md:mt-4 md:text-lg">{intro}</p>}
          </div>
        </div>
      )}
    </header>
  );
}
