import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ProductListing } from "@/components/shop/ProductListing";
import { getCatalogueCards } from "@/lib/data/home";
import { POPULAR, searchProducts, suggestFix } from "@/lib/search";

export const metadata: Metadata = {
  title: "Search",
  robots: { index: false, follow: true },
};

type Props = { searchParams: Promise<{ q?: string | string[] }> };

/**
 * Search results (owner, 16 Dec 2026, after neimil.com): the header's search band shows matches
 * as you type; pressing Search opens this page with the same matches, Filters and sorting.
 */
export default function SearchPage({ searchParams }: Props) {
  return (
    <div className="pt-10 pb-20 md:pt-16 md:pb-28">
      <nav aria-label="Breadcrumb" className="gutter">
        <ol className="label flex justify-center gap-2 text-ink-soft">
          <li>
            <Link href="/" className="tap hover:text-ink">
              Home
            </Link>
            <span aria-hidden="true"> /</span>
          </li>
          <li aria-current="page" className="text-ink">
            Search
          </li>
        </ol>
      </nav>
      {/* The query is request-time data, so the results stream in behind this boundary. */}
      <Suspense fallback={<ResultsSkeleton />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

function ResultsSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="gutter mx-auto flex max-w-[90rem] flex-col items-center pt-10"
    >
      <div className="h-12 w-80 max-w-full animate-pulse rounded-card bg-sand" />
      <div className="mt-8 h-12 w-[36rem] max-w-full animate-pulse rounded-full bg-sand" />
      <div className="mt-16 h-96 w-full animate-pulse rounded-card bg-sand" />
    </div>
  );
}

async function Results({ searchParams }: Props) {
  const raw = (await searchParams).q;
  const q = (Array.isArray(raw) ? raw[0] : (raw ?? "")).trim().slice(0, 80);
  const catalogue = await getCatalogueCards();
  const results = q ? searchProducts(catalogue, q) : [];
  const fix = q && results.length === 0 ? suggestFix(catalogue, q) : null;
  const popular = POPULAR.filter(
    (s) => searchProducts(catalogue, s).length > 0,
  );

  return (
    <>
      <header className="gutter pt-8 pb-10 text-center md:pt-12 md:pb-14">
        <h1 className="font-display text-3xl text-balance md:text-5xl">
          {q ? <>Results for “{q}”</> : "Search"}
        </h1>
        {q && (
          <p className="mt-5 text-ink-soft tabular-nums">
            {results.length} {results.length === 1 ? "piece" : "pieces"}
          </p>
        )}
        {/* A plain form, so a new search works even before the page's scripts load. */}
        <form
          role="search"
          action="/search"
          className="mx-auto mt-8 flex max-w-[36rem] items-center rounded-full border border-ink/35 pl-5 focus-within:border-emerald"
        >
          <label htmlFor="search-page-q" className="sr-only">
            Search the shop
          </label>
          <input
            id="search-page-q"
            name="q"
            type="search"
            defaultValue={q}
            placeholder="Search by keyword"
            autoComplete="off"
            enterKeyHint="search"
            spellCheck={false}
            maxLength={80}
            style={{ outline: "none" }}
            className="h-12 min-w-0 flex-1 bg-transparent text-base placeholder:text-ink-soft [&::-webkit-search-cancel-button]:hidden"
          />
          <button type="submit" className="btn shrink-0 rounded-full">
            Search
          </button>
        </form>
      </header>

      {results.length > 0 ? (
        <div className="gutter">
          <div className="mx-auto max-w-[90rem]">
            <ProductListing key={q} products={results} />
          </div>
        </div>
      ) : (
        <section aria-label="Try another search" className="gutter">
          <div className="mx-auto max-w-[45rem] rounded-card bg-sand/50 px-6 py-12 text-center">
            <p className="text-pretty text-ink-soft">
              {q ? (
                <>
                  Nothing matches “{q}”.{" "}
                  {fix ? (
                    <>
                      Did you mean{" "}
                      <Link
                        href={`/search?q=${encodeURIComponent(fix)}`}
                        className="text-link text-ink"
                      >
                        {fix}
                      </Link>
                      ?
                    </>
                  ) : (
                    "Check the spelling or try a shorter word."
                  )}
                </>
              ) : (
                "Type a word above, such as a piece, a fabric or a colour."
              )}
            </p>
            {popular.length > 0 && (
              <ul
                aria-label="Popular searches"
                className="mt-6 flex flex-wrap justify-center gap-2"
              >
                {popular.map((s) => (
                  <li key={s}>
                    <Link
                      href={`/search?q=${encodeURIComponent(s)}`}
                      className="inline-flex min-h-11 items-center rounded-full border border-ink/25 px-5 text-sm hover:border-ink"
                    >
                      {s}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-8">
              <Link href="/shop" className="btn btn-outline">
                Shop all
              </Link>
            </p>
          </div>
        </section>
      )}
    </>
  );
}
