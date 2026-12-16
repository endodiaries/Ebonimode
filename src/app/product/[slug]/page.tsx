import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BuyBox } from "@/components/product/BuyBox";
import { Gallery } from "@/components/product/Gallery";
import { RevealObserver } from "@/components/motion/RevealObserver";
import { ProductCard, ProductMedia } from "@/components/product/ProductCard";
import { Fold, ProductSections } from "@/components/product/ProductSections";
import { ProductRail } from "@/components/home/ProductRail";
import { CollectionMosaic } from "@/components/home/sections";
import { TrackOnView } from "@/components/analytics/TrackOnView";
import { ReviewForm } from "@/components/product/ReviewForm";
import { CldImage } from "@/components/brand/CldImage";
import { cldImage, cloudinaryEnabled } from "@/lib/cloudinary";
import { Price } from "@/lib/currency";
import { getCatalogueCards, getCollections, type ProductCardData } from "@/lib/data/home";
import { HOME_MEDIA } from "@/lib/home-media";
import { getProduct, getProductSlugs } from "@/lib/data/product";
import { getSiteContact } from "@/lib/data/settings";
import { formatPrice, PRICE_PLACEHOLDER } from "@/lib/price";
import { BRAND_NAME, siteUrl } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

const DEPARTMENT: Record<string, { label: string; href: string }> = {
  women: { label: "Women", href: "/women" },
  men: { label: "Men", href: "/men" },
  unisex: { label: "Shop all", href: "/shop" },
};

/** Every published piece is prerendered; new ones are built on first visit. */
export async function generateStaticParams() {
  const slugs = await getProductSlugs();
  return (slugs.length > 0 ? slugs : ["_"]).map((slug) => ({ slug }));
}

const firstParagraph = (text: string | null) => text?.split(/\n\s*\n/)[0]?.trim() ?? "";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) return { title: "Piece not found" };
  const description = firstParagraph(product.description).slice(0, 160) || `${product.card.name} by ${BRAND_NAME}.`;
  const photo = product.images.find((i) => !i.publicId.startsWith("site/")) ?? product.images[0];
  const image = photo && cloudinaryEnabled ? cldImage(photo.publicId, { width: 1200, height: 630, crop: "fill", gravity: "auto" }) : undefined;
  return {
    title: product.card.name,
    description,
    alternates: { canonical: `/product/${slug}` },
    openGraph: { title: product.card.name, description, url: `/product/${slug}`, images: image ? [image] : undefined },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const [product, contact, catalogue, collections] = await Promise.all([getProduct(slug), getSiteContact(), getCatalogueCards(), getCollections()]);
  if (!product) notFound();
  const { card, description, fabricCare, images, sizeGuide, related, pairsWith, rating, reviews, artisan } = product;
  const { details, occasions, fabric, fabricWeight, lining, care } = product;
  const dept = DEPARTMENT[card.department];
  const price = formatPrice(card.priceNgn, card.tags);
  const priced = price !== PRICE_PLACEHOLDER;
  const paragraphs = description?.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean) ?? [];
  const current = card.colourways.find((c) => c.slug === card.slug);
  // Each colour is shown as a small photo of the piece in that colour (flat colour if there is no photo).
  const photoOf = new Map(catalogue.map((p) => [p.slug, p.image]));
  const colourPicker =
    card.colourways.length > 1 ? (
      <div>
        <p className="label">
          Colour: <span className="font-semibold">{current?.colour}</span>
        </p>
        <ul className="mt-3 flex flex-wrap gap-2">
          {card.colourways.map((c) => {
            const photo = photoOf.get(c.slug);
            return (
              <li key={c.slug}>
                <Link
                  href={`/product/${c.slug}`}
                  aria-label={c.colour}
                  aria-current={c.slug === card.slug ? "true" : undefined}
                  className="block border border-ink/20 p-1 transition-colors duration-[var(--dur-micro)] hover:border-ink aria-[current=true]:border-ink aria-[current=true]:shadow-[inset_0_0_0_1px_var(--color-ink)]"
                >
                  {photo && cloudinaryEnabled ? (
                    <span className="relative block h-14 w-14 bg-studio [&_img]:object-contain [&_img]:object-bottom">
                      <CldImage publicId={photo.publicId} alt="" sizes="56px" />
                    </span>
                  ) : (
                    <span className="block h-14 w-14" style={{ backgroundColor: c.hex ?? "transparent" }} />
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    ) : null;
  const inStock = card.sizes.some((s) => s.stock > 0);

  // After the piece (after neimil.com): its collection's photo mosaic, then category tiles.
  const collection = collections.find((c) => card.collections.includes(c.slug) && (HOME_MEDIA.mosaics[c.slug]?.length ?? 0) >= 2);
  const sameDept = (p: ProductCardData) => card.department === "unisex" || p.department === card.department || p.department === "unisex";
  const tiles = new Map<string, { name: string; slug: string; count: number; cover: ProductCardData }>();
  for (const p of catalogue) {
    if (!p.category || !sameDept(p)) continue;
    const t = tiles.get(p.category.slug);
    if (t) t.count++;
    else tiles.set(p.category.slug, { ...p.category, count: 1, cover: p });
  }
  const categoryTiles = [...tiles.values()].sort((a, b) => b.count - a.count).slice(0, 4);

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "Product",
      name: card.name,
      description: firstParagraph(description) || undefined,
      brand: { "@type": "Brand", name: BRAND_NAME },
      image: cloudinaryEnabled ? images.slice(0, 4).map((i) => cldImage(i.publicId, { width: 1200 })) : undefined,
      url: `${siteUrl}/product/${card.slug}`,
      ...(rating.count > 0 && { aggregateRating: { "@type": "AggregateRating", ratingValue: rating.average, reviewCount: rating.count } }),
      ...(priced && {
        offers: {
          "@type": "Offer",
          price: card.priceNgn,
          priceCurrency: "NGN",
          availability: inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
          url: `${siteUrl}/product/${card.slug}`,
        },
      }),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
        { "@type": "ListItem", position: 2, name: dept.label, item: `${siteUrl}${dept.href}` },
        { "@type": "ListItem", position: 3, name: card.name },
      ],
    },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      <div className="gutter pt-6 pb-8 md:pt-10 md:pb-12">
        <div className="mx-auto max-w-[90rem]">
          <nav aria-label="Breadcrumb">
            <ol className="label flex flex-wrap gap-x-2 gap-y-1 text-ink-soft">
              <li>
                <Link href="/" className="tap hover:text-ink">
                  Home
                </Link>
                <span aria-hidden="true"> /</span>
              </li>
              <li>
                <Link href={dept.href} className="tap hover:text-ink">
                  {dept.label}
                </Link>
                <span aria-hidden="true"> /</span>
              </li>
              <li aria-current="page" className="text-ink">
                {card.name}
              </li>
            </ol>
          </nav>

          {/* After neimil.com (owner, 14 Dec 2026): the photos on the left, two across; the name,
              buying, description and folding sections on the right. Phones: photos, then the rest. */}
          <div className="mt-6 grid gap-8 md:mt-8 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:gap-8 lg:gap-12">
            <Gallery images={images} />

            <div className="md:pt-2">
              <h1 className="font-display text-xl leading-[1.2] text-balance md:text-2xl">{card.name}</h1>
              <p className="mt-3 text-base tabular-nums">
                <Price ngn={card.priceNgn} tags={card.tags} />
              </p>
              {rating.count > 0 && (
                <p className="mt-2">
                  <a href="#reviews" className="text-link">
                    <span className="text-ink" aria-hidden="true">
                      {"★".repeat(Math.round(rating.average))}
                    </span>{" "}
                    {rating.average.toFixed(1)} from {rating.count} {rating.count === 1 ? "review" : "reviews"}
                  </a>
                </p>
              )}

              <div className="mt-7">
                <Suspense fallback={<div className="h-40" />}>
                  <BuyBox product={card} sizeGuide={sizeGuide} guideTone={card.department === "men" ? "men" : "women"} whatsappHref={contact.whatsappHref} colourPicker={colourPicker} />
                  <TrackOnView event="view_item" id={card.id} name={card.name} priceNgn={card.priceNgn} />
                </Suspense>
              </div>

              {paragraphs.length > 0 && (
                <div className="mt-6 space-y-4 leading-relaxed text-pretty">
                  {paragraphs.map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </div>
              )}

              <div className="mt-10">
                <ProductSections
                  details={details}
                  occasions={occasions}
                  fabric={fabric}
                  weight={fabricWeight}
                  lining={lining}
                  care={care}
                  careNote={fabricCare}
                  artisan={artisan}
                  sizeGuide={sizeGuide}
                  guideTone={card.department === "men" ? "men" : "women"}
                  whatsappHref={contact.whatsappHref}
                  productName={card.name}
                />
                <Fold id="reviews" title={`Reviews (${rating.count})`}>
                  {reviews.length === 0 ? (
                    <p>No reviews yet. Be the first to share how it wears.</p>
                  ) : (
                    <ul className="space-y-6">
                      {reviews.map((r) => (
                        <li key={r.id} className="border-b border-ink/10 pb-6 last:border-b-0">
                          <p className="text-ink" aria-label={`${r.rating} out of 5`}>
                            {"★".repeat(r.rating)}
                            <span className="text-ink/20">{"★".repeat(5 - r.rating)}</span>
                          </p>
                          {r.title && <h3 className="mt-2 font-semibold">{r.title}</h3>}
                          {r.body && <p className="mt-2">{r.body}</p>}
                          {r.reply && <p className="mt-3 border-l-2 border-emerald pl-4 text-ink-soft">Ebonímode: {r.reply}</p>}
                        </li>
                      ))}
                    </ul>
                  )}
                  <h3 className="label mt-8 mb-5">Write a review</h3>
                  <ReviewForm productId={card.id} productName={card.name} />
                </Fold>
              </div>
            </div>
          </div>
        </div>
      </div>

      {pairsWith.length > 0 && (
        <ProductRail title="Complete the look">
          {pairsWith.map((p, i) => (
            <li key={p.id}>
              <ProductCard product={p} index={i} />
            </li>
          ))}
        </ProductRail>
      )}

      {related.length > 0 && (
        <ProductRail title="Similar pieces">
          {related.map((p, i) => (
            <li key={p.id}>
              <ProductCard product={p} index={i} />
            </li>
          ))}
        </ProductRail>
      )}

      {collection && (
        <div className="pt-[clamp(3rem,2rem+3vw,5rem)]">
          <CollectionMosaic name={collection.name} slug={collection.slug} description={collection.description} titled photos={HOME_MEDIA.mosaics[collection.slug]} />
        </div>
      )}

      {categoryTiles.length > 1 && (
        <section aria-labelledby="pdp-categories-h" className="gutter pb-[clamp(4rem,2.75rem+4vw,7rem)]">
          {/* Owner, 16 Dec 2026: the name and count sit on the photo, over a soft shade, instead of big names beneath. */}
          <h2 id="pdp-categories-h" className="mb-6 font-display text-xl text-balance md:mb-8 md:text-2xl">
            Shop by category
          </h2>
          <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {categoryTiles.map((c) => (
              <li key={c.slug}>
                <Link href={`/category/${c.slug}`} className="group card-studio relative block aspect-[4/5] overflow-hidden rounded-card">
                  <span className="absolute inset-0 transition-transform duration-[900ms] ease-entrance group-hover:scale-[1.03]">
                    <ProductMedia product={c.cover} sizes="(min-width: 1024px) 24vw, 50vw" />
                  </span>
                  <span className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-night/60 to-transparent" aria-hidden="true" />
                  <span className="absolute inset-x-0 bottom-0 p-4 text-ivory md:p-5">
                    <span className="block font-display text-lg md:text-2xl">{c.name}</span>
                    <span className="mt-0.5 block text-sm text-ivory/80 tabular-nums">
                      {c.count} {c.count === 1 ? "piece" : "pieces"}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <RevealObserver />
    </>
  );
}
