import { CldImage } from "@/components/brand/CldImage";
import { cloudinaryEnabled } from "@/lib/cloudinary";

/**
 * Women and Men pages (owner, 12 Dec 2026; reference: neimil.com): a wide location photo
 * edge to edge, the header laid over it in ivory (the `.photo-hero` rules), and the page
 * name centred in ivory.
 */
export function DepartmentBanner({ title, intro, publicId, alt, focus = "50% 35%" }: { title: string; intro?: string; publicId: string; alt: string; focus?: string }) {
  return (
    <header className="photo-hero relative flex h-[clamp(22rem,52vh,34rem)] items-center justify-center overflow-hidden bg-ink text-ivory">
      {cloudinaryEnabled && (
        <span className="absolute inset-0 [&_img]:object-cover" style={{ "--focus": focus } as React.CSSProperties}>
          <CldImage publicId={publicId} alt={alt} sizes="100vw" priority className="[object-position:var(--focus)]" />
        </span>
      )}
      <span className="absolute inset-0 bg-[linear-gradient(to_bottom,rgb(20_14_11/0.55),rgb(20_14_11/0.2)_30%,rgb(20_14_11/0.18)_60%,rgb(20_14_11/0.32))]" aria-hidden="true" />
      <div className="photo-hero-text relative mt-[var(--header-h)] px-6 text-center">
        <h1 className="font-display text-4xl md:text-6xl">{title}</h1>
        {intro && <p className="mx-auto mt-4 max-w-xl text-pretty text-[1.0625rem] md:text-lg">{intro}</p>}
      </div>
    </header>
  );
}
