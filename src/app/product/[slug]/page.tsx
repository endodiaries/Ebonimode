import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BuyBox } from "@/components/product/BuyBox";
import { Gallery } from "@/components/product/Gallery";
import { RevealObserver } from "@/components/motion/RevealObserver";
import { ProductCard } from "@/components/product/ProductCard";
import { ProductTabs } from "@/components/product/ProductTabs";
import { TrackOnView } from "@/components/analytics/TrackOnView";
import { ReviewForm } from "@/components/product/ReviewForm";
import { CldImage } from "@/components/brand/CldImage";
import { cldImage, cloudinaryEnabled } from "@/lib/cloudinary";
import { Price } from "@/lib/currency";
import { getCatalogueCards } from "@/lib/data/home";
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
  const [product, contact, catalogue] = await Promise.all([getProduct(slug), getSiteContact(), getCatalogueCards()]);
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
        <p className="label">Colour: {current?.colour}</p>
        <ul className="mt-3 flex flex-wrap gap-2">
          {card.colourways.map((c) => {
            const photo = photoOf.get(c.slug);
            return (
              <li key={c.slug}>
                <Link
                  href={`/product/${c.slug}`}
                  aria-label={c.colour}
                  aria-current={c.slug === card.slug ? "true" : undefined}
                  className="block border border-transparent p-1 transition-colors duration-[var(--dur-micro)] hover:border-ink/40 aria-[current=true]:border-ink"
                >
                  {photo && cloudinaryEnabled ? (
                    <span className="relative block h-20 w-16 bg-studio [&_img]:object-contain [&_img]:object-bottom">
                      <CldImage publicId={photo.publicId} alt="" sizes="64px" />
                    </span>
                  ) : (
                    <span className="block h-20 w-16" style={{ backgroundColor: c.hex ?? "transparent" }} />
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    ) : null;
  const inStock = card.sizes.some((s) => s.stock > 0);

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

      <div className="gutter pt-6 pb-24 md:pt-10 md:pb-28">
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

          {/* Larger screens: photos on the left with the details under them; the buying column on
              the right stays in view while the photos scroll past. Phones: photos, buying, details. */}
          <div className="mt-6 grid gap-10 md:mt-10 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:gap-x-10 md:gap-y-16 lg:gap-x-16">
            <div className="md:col-start-1 md:row-start-1">
              <Gallery images={images} />
            </div>

            <div className="md:sticky md:top-28 md:col-start-2 md:row-span-2 md:row-start-1 md:self-start">
              <h1 className="font-display text-2xl leading-[1.15] text-balance md:text-3xl">{card.name}</h1>
              <p className="mt-4 text-xl font-semibold tabular-nums">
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

              <div className="mt-8">
                <Suspense fallback={<div className="h-40" />}>
                  <BuyBox product={card} sizeGuide={sizeGuide} whatsappHref={contact.whatsappHref} colourPicker={colourPicker} />
                  <TrackOnView event="view_item" id={card.id} name={card.name} priceNgn={card.priceNgn} />
                </Suspense>
              </div>

              {paragraphs[0] && <p className="mt-6 leading-relaxed text-pretty">{paragraphs[0]}</p>}
            </div>

            <div className="md:col-start-1 md:row-start-2">
              {paragraphs.length > 1 && (
                <div className="max-w-2xl space-y-4 leading-relaxed text-pretty">
                  {paragraphs.slice(1).map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </div>
              )}
              <div className={`max-w-2xl ${paragraphs.length > 1 ? "mt-10" : ""}`}>
                <ProductTabs
                  details={details}
                  occasions={occasions}
                  sizeGuide={sizeGuide}
                  fabric={fabric}
                  weight={fabricWeight}
                  lining={lining}
                  care={care}
                  careNote={fabricCare}
                  artisan={artisan}
                />
              </div>
            </div>
          </div>

          {pairsWith.length > 0 && (
            <section className="mt-20 md:mt-28">
              <h2 className="font-display text-3xl md:text-4xl">Complete the look</h2>
              <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-12 md:gap-x-6 lg:grid-cols-4">
                {pairsWith.map((p, i) => (
                  <li key={p.id}>
                    <ProductCard product={p} index={i} layout="grid" />
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section id="reviews" className="mt-20 scroll-mt-28 border-t border-ink/15 pt-12 md:mt-28">
            <h2 className="font-display text-3xl md:text-4xl">Reviews</h2>
            <div className="mt-8 grid gap-12 md:grid-cols-2">
              <div>
                {reviews.length === 0 ? (
                  <p className="font-editorial text-xl italic">No reviews yet. Be the first to share how it wears.</p>
                ) : (
                  <ul className="space-y-8">
                    {reviews.map((r) => (
                      <li key={r.id} className="border-b border-ink/10 pb-8">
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
              </div>
              <div>
                <h3 className="label mb-5">Write a review</h3>
                <ReviewForm productId={card.id} productName={card.name} />
              </div>
            </div>
          </section>

          {related.length > 0 && (
            <section className="mt-20 md:mt-28">
              <h2 className="font-display text-3xl md:text-4xl">You may also like</h2>
              <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-12 md:gap-x-6 lg:grid-cols-4">
                {related.map((p, i) => (
                  <li key={p.id}>
                    <ProductCard product={p} index={i} layout="grid" />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
      <RevealObserver />
    </>
  );
}
