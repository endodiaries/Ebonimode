import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CldImage } from "@/components/brand/CldImage";
import { ProductRail } from "@/components/home/ProductRail";
import { CollectionName, CollectionStoryTitle } from "@/components/home/sections";
import { RevealObserver } from "@/components/motion/RevealObserver";
import { ProductCard } from "@/components/product/ProductCard";
import { cldImage, cloudinaryEnabled } from "@/lib/cloudinary";
import { Markup, plainText } from "@/lib/content/markup";
import { getCatalogueCards, getCollections } from "@/lib/data/home";
import { HOME_MEDIA } from "@/lib/home-media";
import { BRAND_NAME, siteUrl } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

const find = async (slug: string) => (await getCollections()).find((c) => c.slug === slug) ?? null;

export async function generateStaticParams() {
  const slugs = (await getCollections()).map((c) => c.slug);
  return (slugs.length ? slugs : ["_"]).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await find((await params).slug);
  if (!c) return { title: "Story not found" };
  const text = c.story ?? c.description;
  const description = text ? plainText(text).slice(0, 160) : `The story of the ${c.name} collection.`;
  const photo = HOME_MEDIA.banners[c.slug]?.wide ?? HOME_MEDIA.collectionTiles[c.slug]?.publicId;
  const image = photo && cloudinaryEnabled ? cldImage(photo, { width: 1200, height: 630, crop: "fill", gravity: "auto" }) : undefined;
  return {
    title: `The story of ${c.name}`,
    description,
    alternates: { canonical: `/journal/${c.slug}` },
    openGraph: { type: "article", title: `The story of ${c.name}`, description, images: image ? [image] : undefined },
  };
}

/**
 * A collection's story, after neimil.com: centred breadcrumbs and title, the full-body photo
 * whole (wide on larger screens, portrait on phones), the story in one column, then the
 * collection's pieces and a "Back to journal" pill.
 */
export default async function CollectionStoryPage({ params }: Props) {
  const { slug } = await params;
  const [c, cards] = await Promise.all([find(slug), getCatalogueCards()]);
  if (!c) notFound();
  const pieces = cards.filter((p) => p.collections.includes(c.slug));
  const banner = HOME_MEDIA.banners[c.slug];
  const tile = HOME_MEDIA.collectionTiles[c.slug];
  const text = c.story ?? c.description;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: `The story of ${c.name}`,
    description: text ? plainText(text).slice(0, 160) : undefined,
    image: banner && cloudinaryEnabled ? cldImage(banner.wide, { width: 1200 }) : undefined,
    mainEntityOfPage: `${siteUrl}/journal/${c.slug}`,
    author: { "@type": "Organization", name: BRAND_NAME, url: siteUrl },
    publisher: { "@type": "Organization", name: BRAND_NAME, logo: { "@type": "ImageObject", url: `${siteUrl}/brand/ebonimode-logo.png` } },
  };
  return (
    <article className="pt-10 pb-16 md:pt-16 md:pb-24">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <nav aria-label="Breadcrumb" className="gutter">
        <ol className="label flex flex-wrap justify-center gap-x-2 gap-y-1 text-ink-soft">
          <li>
            <Link href="/" className="tap hover:text-ink">
              Home
            </Link>
            <span aria-hidden="true"> /</span>
          </li>
          <li>
            <Link href="/journal" className="tap hover:text-ink">
              Journal
            </Link>
            <span aria-hidden="true"> /</span>
          </li>
          <li aria-current="page" className="text-ink">
            The story of {c.name}
          </li>
        </ol>
      </nav>
      <header className="gutter pt-10 pb-10 text-center md:pt-14 md:pb-14">
        <h1 className="font-display mx-auto max-w-[24ch] text-4xl text-balance md:text-6xl">
          <CollectionStoryTitle name={c.name} />
        </h1>
      </header>
      {cloudinaryEnabled && banner ? (
        <div className="gutter">
          {/* Full body, shown whole: the portrait on phones, the wide version on larger screens. */}
          <div className="relative mx-auto aspect-[2/3] max-w-[80rem] overflow-hidden rounded-card bg-sand md:aspect-video">
            <span className="absolute inset-0 md:hidden">
              <CldImage publicId={banner.portrait} alt={banner.alt} sizes="100vw" priority className="object-cover" />
            </span>
            <span className="absolute inset-0 hidden md:block">
              <CldImage publicId={banner.wide} alt={banner.alt} sizes="(min-width: 1440px) 80rem, 92vw" priority className="object-cover" />
            </span>
          </div>
        </div>
      ) : (
        cloudinaryEnabled &&
        tile && (
          <div className="gutter">
            <div className="relative mx-auto aspect-[2/3] w-full max-w-[min(40rem,calc((100svh-6rem)*2/3))] overflow-hidden rounded-card bg-sand">
              <CldImage publicId={tile.publicId} alt={tile.alt} sizes="(min-width: 768px) 40rem, 100vw" priority className="object-cover" />
            </div>
          </div>
        )
      )}
      <div className="gutter pt-10 md:pt-14">
        <div className="mx-auto max-w-[45rem]">
          {text ? <Markup text={text} /> : <p className="text-ink-soft">This story is still being written.</p>}
        </div>
      </div>
      {pieces.length > 0 && (
        <div className="pt-[clamp(3rem,2rem+3vw,5rem)]">
          <ProductRail title={`${c.name} Collection`} heading={<CollectionName name={c.name} />} href={`/collections/${c.slug}`} linkLabel="Shop the collection">
            {pieces.map((p, i) => (
              <li key={p.id}>
                <ProductCard product={p} index={i} />
              </li>
            ))}
          </ProductRail>
        </div>
      )}
      <div className="gutter">
        <div className="mx-auto flex max-w-[45rem] justify-center border-t border-ink/10 pt-10">
          <Link href="/journal" className="btn btn-outline gap-3">
            <span aria-hidden="true">‹</span> Back to journal
          </Link>
        </div>
      </div>
      <RevealObserver />
    </article>
  );
}
