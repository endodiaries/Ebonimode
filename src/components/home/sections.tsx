import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { CldImage } from "@/components/brand/CldImage";
import { cloudinaryEnabled } from "@/lib/cloudinary";
import { readableOn } from "@/lib/colour";
import type { JournalCard, ProductCardData, ReviewCard } from "@/lib/data/home";
import { HOME_MEDIA } from "@/lib/home-media";
import { ProductMedia } from "@/components/product/ProductCard";
import { BRAND_STORY } from "@/lib/site";
import { ABOUT_STORY } from "@/lib/content/brand";
import { Parallax } from "@/components/motion/Parallax";

/** What the pieces are made of and how, taken from the brand's own product descriptions. */
const CRAFT = [
  { term: "Hand-dyed Adire", note: "Hand-drawn and hand-dyed, so no two pieces are quite the same." },
  { term: "Handwoven Asooke", note: "Traditional Nigerian weaving, cut into contemporary shapes." },
  { term: "Lagos in every print", note: "Skylines, waterways and landmarks, told in cloth." },
];

/**
 * The signature mark: one phrase circled by hand in burnt orange, like a mark on a pattern draft.
 * Used once per page at most. The circle is decoration only (hidden from screen readers).
 */
function circled(text: string, phrase: string) {
  const at = text.indexOf(phrase);
  if (at < 0) return text;
  return (
    <>
      {text.slice(0, at)}
      <span className="hand-circle">
        {phrase}
        <svg className="hand-circle-mark" viewBox="0 0 200 60" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <path d="M30 13C70 3 158 2 186 17c18 10 6 33-52 38C78 60 14 54 8 35 3 19 38 9 76 7" />
        </svg>
      </span>
      {text.slice(at + phrase.length)}
    </>
  );
}

const stagger = (i: number) => ({ "--i": i }) as CSSProperties;

function SectionHeading({ title, action }: { title: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-10 flex flex-wrap items-end justify-between gap-x-8 gap-y-4 md:mb-14" data-reveal>
      <h2 className="font-display text-xl md:text-2xl">{title}</h2>
      {action}
    </div>
  );
}

/**
 * Campaign banner: one cut-out model on a lit colour backdrop, the name in spaced
 * capitals in the open space beside her. The whole banner opens the collection.
 */
export function CampaignBanner({
  title,
  kicker,
  note,
  href,
  linkLabel,
  publicId,
  alt,
  field,
  side = "left",
}: {
  title: string;
  kicker?: string;
  note?: string | null;
  href: string;
  linkLabel: string;
  publicId: string | null;
  alt: string;
  field: string;
  side?: "left" | "right";
}) {
  const tone = readableOn(field) === "ink" ? "text-ink" : "text-ivory";
  return (
    <Link
      href={href}
      className={`campaign studio group ${tone}`}
      style={{ "--field": field, "--model-x": side === "left" ? "27%" : "73%" } as CSSProperties}
    >
      {publicId && cloudinaryEnabled && (
        <span className="campaign-model" aria-hidden={alt ? undefined : true}>
          <span className="absolute inset-0" data-reveal="rise">
            <CldImage publicId={publicId} alt={alt} sizes="(min-width: 768px) 30rem, 78vw" className="object-contain object-bottom" />
          </span>
        </span>
      )}
      <span
        className={`absolute inset-x-0 top-0 flex flex-col items-center px-6 pt-10 text-center md:inset-y-0 md:w-1/2 md:justify-center md:pt-0 ${
          side === "left" ? "md:left-1/2" : "md:left-0"
        }`}
      >
        <span data-reveal className="flex flex-col items-center">
          <span className="campaign-title font-display block">{title}</span>
          {kicker && <span className="mt-3 block opacity-85">{kicker}</span>}
          {note && <span className="font-editorial mt-4 block max-w-sm text-lg text-pretty opacity-90 max-md:hidden">{note}</span>}
          <span className="text-link label mt-6 inline-block md:mt-8">{linkLabel}</span>
        </span>
      </span>
    </Link>
  );
}

/** Shop by category: a tile per category, with how many pieces it holds. */
export function CategoryTiles({ items }: { items: { name: string; slug: string; count: number; cover: ProductCardData }[] }) {
  if (items.length === 0) return null;
  return (
    <section className="gutter section-y">
      <div className="mx-auto max-w-[96rem]">
        <SectionHeading title="Shop by category" />
        <ul className="grid grid-cols-2 gap-x-3 gap-y-10 md:gap-x-5 lg:grid-cols-4">
          {items.map((c, i) => (
            <li key={c.slug} data-reveal style={stagger(i % 4)}>
              <Link href={`/category/${c.slug}`} className="group block">
                <span className="card-studio relative block aspect-[4/5] overflow-hidden">
                  <ProductMedia product={c.cover} sizes="(min-width: 1024px) 24vw, 50vw" />
                </span>
                <span className="font-display mt-4 block text-lg underline-offset-4 group-hover:underline">{c.name}</span>
                <span className="mt-1 block text-base text-ink-soft">
                  {c.count} {c.count === 1 ? "piece" : "pieces"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/**
 * What to know before ordering, said the way a house would say it: two quiet sentences, no icons.
 * Only facts the business has confirmed. No returns promise until the policy exists.
 */
export function TrustRow() {
  return (
    <section aria-label="Before you order" className="gutter section-y">
      <div className="mx-auto max-w-3xl text-center" data-reveal>
        <p className="text-lg text-pretty text-ink-soft md:text-xl md:leading-relaxed">
          Sizes 8 to 18 are in stock, and other sizes are made to order in 5 to 7 days. We deliver across Lagos in 1 to 3
          working days after dispatch, the rest of Nigeria in 2 to 5 and worldwide in 5 to 10, and you can pay by card, bank
          transfer or USSD.
        </p>
        <Link href="/shipping-returns" className="text-link label mt-6 inline-block">
          Delivery and returns
        </Link>
      </div>
    </section>
  );
}

/** 8. Wrapper for Shop the Look (the interactive part is a client component). */
export function LookSection({ children }: { children: ReactNode }) {
  return (
    <section className="gutter section-y bg-sand" aria-label="Shop the look">
      <div className="mx-auto max-w-[80rem]">
        <div data-reveal>{children}</div>
      </div>
    </section>
  );
}

/** Our story: the brand story, verbatim, with three craft notes. */
export function OurStory() {
  const { story } = HOME_MEDIA;
  return (
    <section className="gutter section-y">
      <div className="mx-auto grid max-w-[90rem] items-center gap-10 md:grid-cols-2 md:gap-16">
        {cloudinaryEnabled && (
          <div className="relative aspect-[2/3] w-full overflow-hidden rounded-card bg-sand md:max-w-[34rem]" data-reveal data-zoom>
            <CldImage publicId={story.publicId} alt={story.alt} sizes="(min-width: 768px) 34rem, 100vw" className="object-cover" />
          </div>
        )}
        <div className={cloudinaryEnabled ? "max-w-xl" : "mx-auto max-w-3xl text-center md:col-span-2"} data-reveal>
          <h2 className="font-display text-xl md:text-2xl">Our story</h2>
          <p className="mt-6 font-editorial text-xl leading-relaxed md:text-2xl md:leading-relaxed">{BRAND_STORY}</p>
          <dl className="mt-12 grid gap-6 text-left sm:grid-cols-3">
            {CRAFT.map((c) => (
              <div key={c.term}>
                <dt className="label">{c.term}</dt>
                <dd className="mt-2 text-base text-ink-soft">{c.note}</dd>
              </div>
            ))}
          </dl>
          <p className={`mt-10 flex flex-wrap gap-x-10 gap-y-4 ${cloudinaryEnabled ? "" : "justify-center"}`}>
            <Link href="/impact" className="text-link label">
              Our impact
            </Link>
            <Link href="/about" className="text-link label">
              About us
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}

/** 10. Reviews. Until real approved reviews exist, the count and cards are marked placeholders. */
export function Reviews({ count, latest }: { count: number; latest: ReviewCard[] }) {
  const hasReal = latest.length > 0;
  if (!hasReal) return null; // no placeholder reviews on the live page
  return (
    <section className="gutter section-y bg-sand">
      <div className="mx-auto max-w-[90rem]">
        <SectionHeading
          title={<>Let customers speak for us</>}
          action={
            <p className="text-ink-soft">
              From {hasReal ? count : "[N]"} reviews.{" "}
              <Link href="/reviews" className="text-link">
                Read all
              </Link>
            </p>
          }
        />
        <ul className="grid gap-px bg-ink/10 md:grid-cols-3">
          {(hasReal ? latest : [null, null, null]).map((r, i) => (
            <li key={r?.id ?? i} className="bg-sand py-8 md:px-8 md:first:pl-0" data-reveal style={stagger(i)}>
              <p className="text-ink" aria-label={r ? `${r.rating} out of 5` : "Rating to come"}>
                {r ? "★".repeat(r.rating) + "☆".repeat(5 - r.rating) : "☆☆☆☆☆"}
              </p>
              {r?.title && <h3 className="mt-3 font-medium">{r.title}</h3>}
              <blockquote className="mt-3 font-editorial text-xl italic">{r ? r.body : "[CUSTOMER REVIEW]"}</blockquote>
              {!r && <p className="label mt-4 text-ink-soft">[CUSTOMER NAME]</p>}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** 11. Journal: three stories (placeholders until posts are published). */
export function Journal({ posts }: { posts: JournalCard[] }) {
  if (posts.length === 0) return null; // no placeholder stories on the live page
  const cards: (JournalCard | null)[] = posts.length > 0 ? posts : [null, null, null];
  const fields = ["bg-sage", "bg-tangerine", "bg-aubergine"];
  return (
    <section className="gutter section-y">
      <div className="mx-auto max-w-[90rem]">
        <SectionHeading
          title="Stories from the studio"
          action={
            <Link href="/journal" className="text-link label">
              Read the journal
            </Link>
          }
        />
        <ul className="grid gap-10 md:grid-cols-3 md:gap-6">
          {cards.map((post, i) => (
            <li key={post?.slug ?? i} data-reveal style={stagger(i)}>
              <Link href={post ? `/journal/${post.slug}` : "/journal"} className="group block">
                {/* PLACEHOLDER cover: a colour field until a cover photo is uploaded. */}
                <span className={`${fields[i % 3]} block aspect-[4/3]`} aria-hidden="true" />
                <h3 className="mt-5 font-display text-2xl leading-tight group-hover:underline">
                  {post?.title ?? "[JOURNAL STORY TITLE]"}
                </h3>
                <p className="mt-2 text-ink-soft">{post ? post.excerpt : "[SHORT SUMMARY OF THE STORY]"}</p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** 12. Newsletter frame (the form itself is a client component). */
export function NewsletterSection({ children }: { children: ReactNode }) {
  return (
    <section className="gutter section-y bg-sand text-center">
      <div data-reveal>
        <h2 className="font-display text-xl md:text-2xl">Letters from the studio</h2>
        <p className="mt-4 mb-10 text-ink-soft">Be first to see new collections and stories from the studio.</p>
        {children}
      </div>
    </section>
  );
}

/** A collection's name in the italic accent beside the plain word, as neimil sets it (owner, 13 Dec 2026). */
/** A collection's Journal title: "The story of" with the name in the accent italic. */
export function CollectionStoryTitle({ name }: { name: string }) {
  return (
    <>
      The story of <span className="font-accent text-[1.2em] leading-none">{name}</span>
    </>
  );
}

export function CollectionName({ name }: { name: string }) {
  return (
    <>
      <span className="font-accent text-[1.2em] leading-none">{name}</span> Collection
    </>
  );
}

type MosaicPhoto = { publicId: string; alt: string; href: string };

function MosaicPhotoTile({ photo, sizes }: { photo: MosaicPhoto; sizes: string }) {
  return (
    <Link href={photo.href} className="group relative block aspect-[2/3] overflow-hidden rounded-card bg-sand" data-reveal data-zoom>
      {cloudinaryEnabled && (
        <span className="absolute inset-0 transition-transform duration-[900ms] ease-entrance group-hover:scale-[1.03]">
          <CldImage publicId={photo.publicId} alt={photo.alt} sizes={sizes} className="object-cover" />
        </span>
      )}
    </Link>
  );
}

/**
 * Collection mosaic (after neimil.com): a dark tile with the collection's words and a photo on
 * the left; a photo and a dark tile with the links on the right, so both columns end level.
 * The name is not repeated here (owner, 16 Dec 2026): the row of pieces just above carries it.
 * Phones stack them in reading order: words, photo, photo, links.
 */
export function CollectionMosaic({
  name,
  slug,
  description,
  count = 0,
  titled = false,
  photos,
}: {
  name: string;
  slug: string;
  description: string | null;
  count?: number;
  /** Show the name in the first tile, where nothing above carries it (the product page). */
  titled?: boolean;
  photos: MosaicPhoto[];
}) {
  if (photos.length < 2) return null;
  const [a, b] = photos;
  const sizes = "(min-width: 768px) 48vw, 100vw";
  return (
    <section className="gutter pb-[clamp(4rem,2.75rem+4vw,7rem)]" aria-label={`${name}: the campaign`}>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="grid content-start gap-3">
          <div className="flex min-h-[18rem] flex-col items-center justify-center rounded-card bg-night px-8 py-12 text-center text-ivory md:aspect-[4/3] md:min-h-0 md:px-16" data-reveal>
            {titled ? (
              <>
                <p className="font-display text-xl text-balance md:text-3xl">
                  <CollectionName name={name} />
                </p>
                {description && <p className="mt-5 max-w-md text-pretty text-ivory/85">{description}</p>}
              </>
            ) : (
              <p className="max-w-md font-display text-2xl leading-snug text-balance md:text-3xl md:leading-tight">{description ?? name}</p>
            )}
          </div>
          <MosaicPhotoTile photo={a} sizes={sizes} />
        </div>
        <div className="grid content-start gap-3">
          <MosaicPhotoTile photo={b} sizes={sizes} />
          <div className="flex min-h-[18rem] flex-col items-center justify-center rounded-card bg-night px-8 py-12 text-center text-ivory md:aspect-[4/3] md:min-h-0" data-reveal>
            <p className="font-display text-2xl text-balance md:text-3xl">The story behind the pieces</p>
            {count > 0 && (
              <p className="mt-3 text-ivory/70 tabular-nums">
                {count} {count === 1 ? "piece" : "pieces"}, made by hand
              </p>
            )}
            <div className="mt-6 flex flex-wrap justify-center gap-x-8 gap-y-3">
              <Link href={`/collections/${slug}`} className="text-link label hover:text-ivory hover:opacity-80">
                Shop the collection
              </Link>
              <Link href={`/journal/${slug}`} className="text-link label hover:text-ivory hover:opacity-80">
                Read the story
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** A location photo of one piece, its name at the foot, linking to that piece. */
function MenswearPhoto({ photo, sizes, className }: { photo: (typeof HOME_MEDIA.menswear)[number]; sizes: string; className: string }) {
  return (
    <Link href={photo.href} className={`group relative block overflow-hidden rounded-card bg-sand ${className}`} data-reveal>
      {cloudinaryEnabled && (
        <span className="absolute inset-0 transition-transform duration-[900ms] ease-entrance group-hover:scale-[1.03]">
          <CldImage publicId={photo.publicId} alt={photo.alt} sizes={sizes} className="object-cover" />
        </span>
      )}
      <span className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-night/55 to-transparent" aria-hidden="true" />
      <span className="absolute bottom-4 left-4 text-xs tracking-[0.04em] text-ivory uppercase md:bottom-5 md:left-5">{photo.name}</span>
    </Link>
  );
}

/**
 * Menswear (owner, 14 Dec 2026, after neimil.com; replaces the cut-out turntable): a tall
 * location portrait on the left; on the right a dark title tile above two more photos. Phones
 * read title, portrait, then the two photos side by side.
 */
export function MenswearFeature({ count, note }: { count: number; note: string }) {
  const [main, ...rest] = HOME_MEDIA.menswear;
  return (
    <section aria-labelledby="menswear-h" className="gutter pt-[clamp(4rem,2.75rem+4vw,7rem)]">
      <div className="grid gap-3 md:grid-cols-[5fr_7fr]">
        <MenswearPhoto photo={main} sizes="(min-width: 768px) 42vw, 100vw" className="order-2 aspect-[2/3] md:order-1 md:aspect-auto md:min-h-full" />
        <div className="contents md:order-2 md:grid md:content-start md:gap-3">
          <div className="order-1 flex min-h-[18rem] flex-col justify-end rounded-card bg-night p-8 text-ivory md:min-h-[20rem] md:p-12" data-reveal>
            <p className="label text-ivory/75 tabular-nums">
              {count} {count === 1 ? "piece" : "pieces"}
            </p>
            <h2 id="menswear-h" className="mt-3 font-display text-4xl text-balance md:text-5xl">
              Menswear
            </h2>
            <p className="mt-4 max-w-sm text-pretty text-ivory/85">{note}</p>
            <Link href="/men" className="text-link label mt-8 self-start hover:text-ivory hover:opacity-80">
              Shop men
            </Link>
          </div>
          <div className="order-3 grid grid-cols-2 gap-3">
            {rest.map((p) => (
              <MenswearPhoto key={p.publicId} photo={p} sizes="(min-width: 768px) 29vw, 50vw" className="aspect-[2/3]" />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/** Two photographs edge to edge, half the width each (after neimil.com): Women and Men. */
export function PhotoPair() {
  return (
    <section aria-label="Shop by department" className="grid md:grid-cols-2">
      {HOME_MEDIA.pair.map((p) => (
        <Link key={p.href} href={p.href} className="group relative block aspect-[2/3] overflow-hidden bg-sand" data-parallax>
          {/* The whole photo, head to feet (owner, 15 Dec 2026). */}
          {cloudinaryEnabled && <CldImage publicId={p.publicId} alt={p.alt} sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />}
          {/* A soft shade at the foot so the ivory words read on any photo. */}
          <span className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-night/60 to-transparent" aria-hidden="true" />
          <span className="absolute inset-x-0 bottom-0 flex flex-col items-center px-6 pb-12 text-center text-ivory md:pb-16" data-reveal>
            <span className="font-display text-3xl md:text-5xl">{p.title}</span>
            <span className="text-link label mt-5 inline-block">{p.linkLabel}</span>
          </span>
        </Link>
      ))}
    </section>
  );
}

/** The brand's own words over a wide photograph, edge to edge (after neimil.com's closing band). */
export function StatementBand() {
  const [first, , , , last] = ABOUT_STORY.paragraphs;
  return (
    <section aria-label="About Ebonímode" className="relative isolate overflow-hidden bg-night text-ivory">
      {cloudinaryEnabled && (
        <span className="absolute inset-0 -z-10" aria-hidden="true">
          <Parallax amount={10}>
            <CldImage publicId={HOME_MEDIA.statement.publicId} alt="" sizes="100vw" className="object-cover object-[50%_30%]" />
          </Parallax>
          <span className="absolute inset-0 bg-night/55" />
        </span>
      )}
      <div className="gutter flex min-h-[34rem] flex-col items-center justify-center py-24 text-center md:min-h-[42rem]" data-reveal>
        {/* Sentence case: the unlayered .font-display rule would otherwise set it in capitals. */}
        <p className="font-display max-w-4xl text-3xl leading-snug text-balance md:text-5xl md:leading-[1.2]" style={{ textTransform: "none", letterSpacing: "0.01em" }}>
          {circled(last, "African stories")}
        </p>
        <p className="mt-8 max-w-2xl text-pretty text-ivory/85">{first}</p>
        <Link href="/about" className="text-link label mt-9 inline-block hover:text-ivory hover:opacity-80">
          Our story
        </Link>
      </div>
    </section>
  );
}
