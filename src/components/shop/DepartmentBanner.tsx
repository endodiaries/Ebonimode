import { CldImage } from "@/components/brand/CldImage";
import { Parallax } from "@/components/motion/Parallax";
import { cloudinaryEnabled } from "@/lib/cloudinary";

/**
 * Women and Men pages (owner, 12 Dec 2026; reference: neimil.com): a wide location photo
 * edge to edge, the header laid over it in ivory (the `.photo-hero` rules), and the page
 * name in ivory on the left, as neimil sets it (owner, 14 Dec 2026); collection pages
 * centre it (owner, 15 Dec 2026).
 */
export function DepartmentBanner({
  title,
  intro,
  publicId,
  alt,
  focus = "50% 35%",
  centred = false,
}: {
  title: React.ReactNode;
  intro?: string;
  publicId: string;
  alt: string;
  focus?: string;
  /** Collection pages set the name in the middle, as neimil does. */
  centred?: boolean;
}) {
  return (
    <header className="photo-hero relative flex h-[clamp(22rem,52vh,34rem)] items-end overflow-hidden bg-ink text-ivory">
      {cloudinaryEnabled && (
        <span className="absolute inset-0 [&_img]:object-cover" style={{ "--focus": focus } as React.CSSProperties}>
          <Parallax>
            <CldImage publicId={publicId} alt={alt} sizes="100vw" priority className="[object-position:var(--focus)]" />
          </Parallax>
        </span>
      )}
      <span className="absolute inset-0 bg-[linear-gradient(to_bottom,rgb(0_0_0/0.38),rgb(0_0_0/0.18)_45%,rgb(0_0_0/0.32))]" aria-hidden="true" />
      <div className="photo-hero-text gutter relative w-full pb-[clamp(2.5rem,1.5rem+4vw,5rem)]">
        <div className={`mx-auto max-w-[90rem] ${centred ? "text-center" : ""}`}>
          <h1 className="font-display text-5xl text-balance md:text-6xl">{title}</h1>
          {intro && <p className={`mt-4 max-w-md ${centred ? "mx-auto" : ""} text-pretty text-base md:text-lg`}>{intro}</p>}
        </div>
      </div>
    </header>
  );
}
