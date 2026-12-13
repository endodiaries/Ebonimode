import Link from "next/link";
import type { ReactNode } from "react";
import type { ProductCardData } from "@/lib/data/home";
import { siteUrl } from "@/lib/site";
import { ProductListing } from "./ProductListing";

type Crumb = { label: string; href?: string };

/** Shared frame for every product listing: breadcrumbs, heading, intro, then the filterable grid. */
export function ListingShell({
  crumbs,
  title,
  intro,
  products,
  hide,
  banner,
  collapsedFilters = false,
}: {
  crumbs: Crumb[];
  title: string;
  intro?: string | null;
  products: ProductCardData[];
  hide?: Parameters<typeof ProductListing>[0]["hide"];
  banner?: ReactNode;
  /** Filters behind one "Filters" button, as on the Women and Men pages. */
  collapsedFilters?: boolean;
}) {
  const trail = [{ label: "Home", href: "/" }, ...crumbs];
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.label,
      ...(c.href ? { item: `${siteUrl}${c.href === "/" ? "" : c.href}` } : {}),
    })),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      {banner}
      <div className="gutter pt-6 pb-24 md:pt-10">
        <div className="mx-auto max-w-[90rem]">
          <nav aria-label="Breadcrumb">
            <ol className="label flex flex-wrap gap-x-2 gap-y-1 text-ink-soft">
              {trail.map((c, i) => (
                <li key={c.label} aria-current={i === trail.length - 1 ? "page" : undefined} className={i === trail.length - 1 ? "text-ink" : ""}>
                  {c.href && i < trail.length - 1 ? (
                    <>
                      <Link href={c.href} className="tap hover:text-ink">
                        {c.label}
                      </Link>
                      <span aria-hidden="true"> /</span>
                    </>
                  ) : (
                    c.label
                  )}
                </li>
              ))}
            </ol>
          </nav>
          {!banner && (
            <header className="mt-6 mb-8 md:mt-10 md:mb-12">
              <h1 className="font-display text-3xl md:text-5xl">{title}</h1>
              {intro && <p className="mt-4 max-w-2xl font-editorial text-xl italic md:text-2xl">{intro}</p>}
            </header>
          )}
          {banner && <div className="h-6" />}
          {/* Rendered in full on the server: the grid and its photos are in the first HTML. */}
          <ProductListing products={products} hide={hide} collapsed={collapsedFilters} />
        </div>
      </div>
    </>
  );
}
