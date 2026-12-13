"use client";

import { usePathname, useRouter } from "next/navigation";
import { useMemo, useState, useSyncExternalStore } from "react";
import { ProductCard } from "@/components/product/ProductCard";
import type { ProductCardData } from "@/lib/data/home";

type GroupKey = "department" | "category" | "colour" | "size" | "price" | "sleeve" | "stock";
type Option = { value: string; label: string };

const PRICE_BANDS: (Option & { min: number; max: number })[] = [
  { value: "under-150", label: "Under ₦150,000", min: 1, max: 149_999 },
  { value: "150-250", label: "₦150,000 to ₦250,000", min: 150_000, max: 250_000 },
  { value: "over-250", label: "Over ₦250,000", min: 250_001, max: Infinity },
];
const SORTS: Option[] = [
  { value: "new", label: "Newest" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "name", label: "Name: A to Z" },
];
const PAGE = 24;

/*
 * The filters are read from the address bar in the browser only. On the server (and during
 * hydration) the listing renders unfiltered, so the full grid and its photos are in the first
 * HTML instead of waiting for JavaScript (useSearchParams would make Next render it in the
 * browser). A filtered link then narrows a moment after the page appears.
 */
const subscribe = (onChange: () => void) => {
  window.addEventListener("popstate", onChange);
  return () => window.removeEventListener("popstate", onChange);
};
const readSearch = () => window.location.search;
const serverSearch = () => "";
const title = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).replace(/-/g, " ");
const priced = (p: ProductCardData) => !p.tags.includes("price-pending") && !p.tags.includes("sample");

/** The values a product has for each filter group. */
function valuesOf(p: ProductCardData, key: GroupKey): string[] {
  switch (key) {
    case "department":
      return p.department === "unisex" ? ["women", "men"] : [p.department];
    case "category":
      return p.category ? [p.category.slug] : [];
    case "colour":
      return p.colourFamily ? [p.colourFamily] : [];
    case "size":
      return p.sizes.filter((s) => s.stock > 0).map((s) => s.size);
    case "price":
      return priced(p) ? PRICE_BANDS.filter((b) => p.priceNgn >= b.min && p.priceNgn <= b.max).map((b) => b.value) : [];
    case "sleeve":
      return p.sleeve ? [p.sleeve] : [];
    case "stock":
      return p.sizes.some((s) => s.stock > 0) ? ["in"] : [];
  }
}

/**
 * Product grid with filters, sorting and "load more". The catalogue is small, so the page
 * ships every card and filters in the browser; the choices live in the address bar, so a
 * filtered view can be shared and survives the back button.
 */
/** With `collapsed`, the filters sit behind one "Filters" button (Women and Men pages). */
export function ProductListing({ products, hide = [], collapsed = false }: { products: ProductCardData[]; hide?: GroupKey[]; collapsed?: boolean }) {
  const [filtersOpen, setFiltersOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const urlSearch = useSyncExternalStore(subscribe, readSearch, serverSearch);
  // The latest choice made here, until the address bar catches up (or back/forward replaces it).
  const [pending, setPending] = useState<{ from: string; to: string } | null>(null);
  const search = pending && pending.from === urlSearch ? pending.to : urlSearch;
  const params = useMemo(() => new URLSearchParams(search), [search]);
  const [shown, setShown] = useState(PAGE);

  const groups = useMemo(() => {
    const uniq = (key: GroupKey) => [...new Set(products.flatMap((p) => valuesOf(p, key)))];
    const sizeRank = (v: string) => (/^\d+$/.test(v) ? Number(v) : 100 + ["XS", "S", "M", "L", "XL", "XXL", "XXXL"].indexOf(v));
    const all: { key: GroupKey; label: string; options: Option[] }[] = [
      { key: "department", label: "Department", options: uniq("department").sort().reverse().map((v) => ({ value: v, label: title(v) })) },
      {
        key: "category",
        label: "Category",
        options: uniq("category")
          .map((v) => ({ value: v, label: products.find((p) => p.category?.slug === v)?.category?.name ?? title(v) }))
          .sort((a, b) => a.label.localeCompare(b.label)),
      },
      { key: "colour", label: "Colour", options: uniq("colour").sort().map((v) => ({ value: v, label: title(v) })) },
      { key: "size", label: "Size", options: uniq("size").sort((a, b) => sizeRank(a) - sizeRank(b)).map((v) => ({ value: v, label: v })) },
      { key: "price", label: "Price", options: PRICE_BANDS.filter((b) => uniq("price").includes(b.value)) },
      { key: "sleeve", label: "Sleeve", options: uniq("sleeve").sort().map((v) => ({ value: v, label: title(v) })) },
      { key: "stock", label: "Availability", options: [{ value: "in", label: "In stock" }] },
    ];
    return all.filter((g) => !hide.includes(g.key) && g.options.length > (g.key === "stock" ? 0 : 1));
  }, [products, hide]);

  const selected = (key: GroupKey) => params.get(key)?.split(",").filter(Boolean) ?? [];
  const sort = SORTS.some((s) => s.value === params.get("sort")) ? (params.get("sort") as string) : "new";

  const matches = (p: ProductCardData, skip?: GroupKey) =>
    groups.every((g) => {
      if (g.key === skip) return true;
      const want = selected(g.key);
      return want.length === 0 || valuesOf(p, g.key).some((v) => want.includes(v));
    });

  const soldOut = (p: ProductCardData) => p.sizes.length > 0 && p.sizes.every((s) => s.stock < 1);
  const results = products.filter((p) => matches(p)).sort((a, b) => {
    // Pieces that can be bought always come before sold-out ones, whatever the sort.
    const byStock = Number(soldOut(a)) - Number(soldOut(b));
    if (byStock !== 0) return byStock;
    if (sort === "name") return a.name.localeCompare(b.name);
    if (sort === "price-asc" || sort === "price-desc") {
      // Pieces without a price yet always go last.
      if (priced(a) !== priced(b)) return priced(a) ? -1 : 1;
      return sort === "price-asc" ? a.priceNgn - b.priceNgn : b.priceNgn - a.priceNgn;
    }
    return b.createdAt.localeCompare(a.createdAt);
  });

  const update = (mutate: (next: URLSearchParams) => void) => {
    const next = new URLSearchParams(params.toString());
    mutate(next);
    setShown(PAGE);
    const qs = next.toString();
    setPending({ from: urlSearch, to: qs ? `?${qs}` : "" });
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };
  const toggle = (key: GroupKey, value: string) =>
    update((next) => {
      const cur = selected(key);
      const list = cur.includes(value) ? cur.filter((v) => v !== value) : [...cur, value];
      if (list.length) next.set(key, list.join(","));
      else next.delete(key);
    });

  const chips = groups.flatMap((g) => selected(g.key).flatMap((v) => g.options.filter((o) => o.value === v).map((o) => ({ key: g.key, ...o }))));

  return (
    <div>
      {collapsed ? (
        <div className="z-20 -mx-[var(--gutter)] bg-ivory px-[var(--gutter)] md:sticky md:top-0">
          <div className="flex items-center justify-between gap-4 border-t border-ink/10 py-4">
            <button
              type="button"
              aria-expanded={filtersOpen}
              aria-controls="listing-filters"
              onClick={() => setFiltersOpen((o) => !o)}
              className="flex h-12 cursor-pointer items-center gap-3 border border-ink/20 px-5 text-[1.0625rem] hover:border-ink"
            >
              Filters{chips.length > 0 && <span className="tabular-nums">({chips.length})</span>}
              <svg viewBox="0 0 24 24" className={`h-4 w-4 transition-transform duration-[var(--dur-ui)] ${filtersOpen ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>
            <label className="label flex items-center gap-2">
              <span className="sr-only">Sort</span>
              <select
                value={sort}
                onChange={(e) => update((next) => (e.target.value === "new" ? next.delete("sort") : next.set("sort", e.target.value)))}
                className="h-12 cursor-pointer border border-ink/20 bg-ivory px-4 text-[1.0625rem] hover:border-ink"
              >
                {SORTS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {filtersOpen && (
            <div id="listing-filters" className="relative flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-ink/10 py-2">
              {groups.map((g) => {
                const count = selected(g.key).length;
                return (
                  <details key={g.key} name="filters" className="group relative max-sm:static">
                    <summary className="label flex h-11 cursor-pointer list-none items-center gap-2 px-3 hover:bg-sand group-open:bg-sand">
                      {g.label}
                      {count > 0 && <span className="tabular-nums">({count})</span>}
                      <span aria-hidden="true" className="text-base leading-none">
                        +
                      </span>
                    </summary>
                    <ul className="absolute top-full left-0 z-30 max-h-80 min-w-60 overflow-y-auto border border-ink/15 bg-ivory p-2 max-sm:right-0 max-sm:min-w-0">
                      {g.options.map((o) => {
                        const n = products.filter((p) => matches(p, g.key) && valuesOf(p, g.key).includes(o.value)).length;
                        const on = selected(g.key).includes(o.value);
                        return (
                          <li key={o.value}>
                            <label className={`flex min-h-11 cursor-pointer items-center gap-3 px-2 hover:bg-sand ${n === 0 && !on ? "text-ink-soft" : ""}`}>
                              <input
                                type="checkbox"
                                checked={on}
                                disabled={n === 0 && !on}
                                onChange={() => toggle(g.key, o.value)}
                                className="h-4 w-4 accent-[var(--color-emerald)]"
                              />
                              <span className="flex-1">{o.label}</span>
                              <span className="text-sm tabular-nums text-ink-soft">{n}</span>
                            </label>
                          </li>
                        );
                      })}
                    </ul>
                  </details>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="z-20 -mx-[var(--gutter)] md:sticky md:top-0 border-y border-ink/10 bg-ivory px-[var(--gutter)]">
          <div className="relative flex flex-wrap items-center gap-x-2 gap-y-1 py-2">
            {groups.map((g) => {
              const count = selected(g.key).length;
              return (
                <details key={g.key} name="filters" className="group relative max-sm:static">
                  <summary className="label flex h-11 cursor-pointer list-none items-center gap-2 px-3 hover:bg-sand group-open:bg-sand">
                    {g.label}
                    {count > 0 && <span className="tabular-nums">({count})</span>}
                    <span aria-hidden="true" className="text-base leading-none">
                      +
                    </span>
                  </summary>
                  <ul className="absolute top-full left-0 z-30 max-h-80 min-w-60 overflow-y-auto border border-ink/15 bg-ivory p-2 max-sm:right-0 max-sm:min-w-0">
                    {g.options.map((o) => {
                      const n = products.filter((p) => matches(p, g.key) && valuesOf(p, g.key).includes(o.value)).length;
                      const on = selected(g.key).includes(o.value);
                      return (
                        <li key={o.value}>
                          <label className={`flex min-h-11 cursor-pointer items-center gap-3 px-2 hover:bg-sand ${n === 0 && !on ? "text-ink-soft" : ""}`}>
                            <input
                              type="checkbox"
                              checked={on}
                              disabled={n === 0 && !on}
                              onChange={() => toggle(g.key, o.value)}
                              className="h-4 w-4 accent-[var(--color-emerald)]"
                            />
                            <span className="flex-1">{o.label}</span>
                            <span className="text-sm tabular-nums text-ink-soft">{n}</span>
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                </details>
              );
            })}
            <label className="label ml-auto flex h-11 items-center gap-2">
              <span className="max-sm:sr-only">Sort</span>
              <select
                value={sort}
                onChange={(e) => update((next) => (e.target.value === "new" ? next.delete("sort") : next.set("sort", e.target.value)))}
                className="label h-11 cursor-pointer border border-ink/20 bg-ivory px-2"
              >
                {SORTS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 py-5">
        <p className="mr-2 text-base text-ink-soft" aria-live="polite">
          {results.length} {results.length === 1 ? "piece" : "pieces"}
        </p>
        {chips.map((c) => (
          <button
            key={`${c.key}-${c.value}`}
            type="button"
            onClick={() => toggle(c.key, c.value)}
            aria-label={`Remove filter: ${c.label}`}
            className="flex h-9 cursor-pointer items-center gap-2 pointer-coarse:h-11 border border-ink/30 px-3 text-sm font-semibold hover:border-ink"
          >
            {c.label}
            <span aria-hidden="true">×</span>
          </button>
        ))}
        {chips.length > 0 && (
          <button
            type="button"
            className="text-link label ml-1 cursor-pointer"
            onClick={() => update((next) => groups.forEach((g) => next.delete(g.key)))}
          >
            Clear all
          </button>
        )}
      </div>

      {results.length === 0 ? (
        <p className="py-20 text-center font-editorial text-2xl italic">Nothing matches those filters yet. Try removing one.</p>
      ) : (
        <>
        {/* Keeps headings in order: the page title, then this, then each piece's name. */}
        <h2 className="sr-only">{results.length === 1 ? "1 piece" : `${results.length} pieces`}</h2>
        <ul className="grid grid-cols-2 gap-x-4 gap-y-12 md:gap-x-6 lg:grid-cols-4">
          {results.slice(0, shown).map((p, i) => (
            <li key={p.id}>
              <ProductCard product={p} index={i} reveal={false} layout="grid" priority={i < 2} />
            </li>
          ))}
        </ul>
        </>
      )}
      {results.length > shown && (
        <p className="mt-14 text-center">
          <button type="button" className="text-link label cursor-pointer" onClick={() => setShown((n) => n + PAGE)}>
            Show more ({results.length - shown} left)
          </button>
        </p>
      )}
    </div>
  );
}
