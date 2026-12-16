"use client";

import { useRouter } from "next/navigation";
import { useDeferredValue, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { getSearchCatalogue } from "@/app/search-actions";
import { CloseIcon } from "@/components/icons";
import { ProductCard } from "@/components/product/ProductCard";
import type { ProductCardData } from "@/lib/data/home";
import { POPULAR, parseRecent, readRecentRaw, rememberSearch, searchProducts, subscribeRecent, suggestFix, writeRecent } from "@/lib/search";

const plural = (n: number) => `${n} ${n === 1 ? "piece" : "pieces"}`;
const quiet = "cursor-pointer underline-offset-4 hover:underline hover:text-ink";

/**
 * Search, after balmoralrunning.com: a band drops down under the header with one underlined
 * field ("Search by keyword") and a plain "Search" beside it. Results appear in the band as
 * you type; pressing Search opens the results page (/search). The catalogue loads the first time it opens.
 */
export function SearchPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [products, setProducts] = useState<ProductCardData[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [q, setQ] = useState("");
  const deferred = useDeferredValue(q);
  const input = useRef<HTMLInputElement>(null);
  const recentRaw = useSyncExternalStore(subscribeRecent, readRecentRaw, () => "[]");
  const recent = useMemo(() => parseRecent(recentRaw), [recentRaw]);
  const router = useRouter();

  useEffect(() => {
    if (!open) return;
    // Focus the field as the band appears.
    const id = requestAnimationFrame(() => input.current?.focus());
    if (products === null && !failed) {
      getSearchCatalogue()
        .then(setProducts)
        .catch(() => setFailed(true));
    }
    return () => cancelAnimationFrame(id);
  }, [open, products, failed]);

  const query = deferred.trim();
  const results = useMemo(() => (products ? searchProducts(products, deferred) : []), [products, deferred]);
  const popular = useMemo(() => (products ? POPULAR.filter((s) => searchProducts(products, s).length > 0) : []), [products]);
  const fix = useMemo(() => (products && query && results.length === 0 ? suggestFix(products, query) : null), [products, query, results.length]);

  const choose = (value: string) => {
    setQ(value);
    rememberSearch(value);
    input.current?.focus();
  };

  return (
    <>
      {/* The page dims behind the band; a click there closes it. */}
      <div aria-hidden="true" onClick={onClose} className="search-scrim absolute inset-x-0 top-full h-dvh bg-ink/30" data-open={open || undefined} />
      <div
        id="search-panel"
        role="region"
        aria-label="Search"
        className="search-panel mega absolute inset-x-0 top-full max-h-[calc(100dvh-var(--header-h))] overflow-y-auto overscroll-contain border-b border-ink/10 bg-ivory"
        data-open={open || undefined}
        onClickCapture={(e) => {
          // Opening a piece closes the band (and keeps what was searched).
          if ((e.target as HTMLElement).closest("a")) {
            rememberSearch(q);
            onClose();
          }
        }}
      >
        <div className="gutter pt-8 pb-[calc(var(--tabbar-h)+2.5rem)] md:pt-12 md:pb-14">
          <form
            role="search"
            className="mx-auto flex max-w-[46rem] items-center gap-3 border-b border-ink transition-colors focus-within:border-emerald"
            onSubmit={(e) => {
              e.preventDefault();
              const term = q.trim();
              if (!term) return;
              // Pressing Search opens the full results page, with Filters and sorting.
              rememberSearch(term);
              onClose();
              router.push(`/search?q=${encodeURIComponent(term)}`);
            }}
          >
            <label htmlFor="site-search" className="sr-only">
              Search the shop
            </label>
            <input
              ref={input}
              id="site-search"
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape" && q) {
                  e.preventDefault();
                  e.stopPropagation();
                  setQ("");
                }
              }}
              autoComplete="off"
              enterKeyHint="search"
              spellCheck={false}
              // The underline turns emerald on focus, so the site-wide focus box is not needed here.
              style={{ outline: "none" }}
              placeholder="Search by keyword"
              className="h-14 min-w-0 flex-1 bg-transparent text-lg placeholder:text-ink-soft md:text-xl [&::-webkit-search-cancel-button]:hidden"
            />
            {q && (
              <button type="button" onClick={() => choose("")} aria-label="Clear search" className="grid size-11 shrink-0 cursor-pointer place-items-center text-ink-soft hover:text-ink">
                <CloseIcon size={18} />
              </button>
            )}
            <button type="submit" className="h-14 shrink-0 cursor-pointer text-base underline underline-offset-4 hover:text-emerald">
              Search
            </button>
          </form>

          <div className="mx-auto mt-5 max-w-[46rem] text-base text-ink-soft" aria-live="polite">
            {failed ? (
              <p>Search is not available right now. Please try again in a moment.</p>
            ) : !query ? (
              <div className="flex flex-col gap-3">
                {recent.length > 0 && (
                  <p className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                    <span className="text-ink">Recent</span>
                    {recent.map((r) => (
                      <button key={r} type="button" onClick={() => choose(r)} className={quiet}>
                        {r}
                      </button>
                    ))}
                    <button type="button" onClick={() => writeRecent([])} className={`${quiet} text-sm`}>
                      Clear
                    </button>
                  </p>
                )}
                {popular.length > 0 && (
                  <p className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                    <span className="text-ink">Popular</span>
                    {popular.map((r) => (
                      <button key={r} type="button" onClick={() => choose(r)} className={quiet}>
                        {r}
                      </button>
                    ))}
                  </p>
                )}
              </div>
            ) : products === null ? (
              <p>Searching…</p>
            ) : results.length > 0 ? (
              <p className="tabular-nums">
                {plural(results.length)} for “{query}”
              </p>
            ) : (
              <p className="text-pretty">
                Nothing matches “{query}”.{" "}
                {fix ? (
                  <>
                    Did you mean{" "}
                    <button type="button" onClick={() => choose(fix)} className="cursor-pointer font-medium text-ink underline underline-offset-4 hover:text-emerald">
                      {fix}
                    </button>
                    ?
                  </>
                ) : (
                  "Check the spelling or try a shorter word."
                )}
              </p>
            )}
          </div>

          {query && results.length > 0 && (
            <ul className="mx-auto mt-8 grid max-w-[90rem] grid-cols-2 gap-x-3 gap-y-10 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {results.map((p, i) => (
                <li key={p.id}>
                  <ProductCard product={p} index={i} reveal={false} layout="grid" />
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}
