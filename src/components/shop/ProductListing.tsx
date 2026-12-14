"use client";

import { usePathname, useRouter } from "next/navigation";
import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import { ProductCard } from "@/components/product/ProductCard";
import type { ProductCardData } from "@/lib/data/home";
import { convert, useCurrency } from "@/lib/currency";

type GroupKey = "department" | "category" | "colour" | "size" | "sleeve" | "stock";
type Option = { value: string; label: string };
/** The filter choices: one list per group, plus a price range in naira. */
type Draft = { lists: Partial<Record<GroupKey, string[]>>; min: string; max: string };

const SORTS: Option[] = [
  { value: "new", label: "Date, new to old" },
  { value: "old", label: "Date, old to new" },
  { value: "price-asc", label: "Price, low to high" },
  { value: "price-desc", label: "Price, high to low" },
  { value: "name", label: "Alphabetically, A to Z" },
  { value: "name-desc", label: "Alphabetically, Z to A" },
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
const soldOut = (p: ProductCardData) => p.sizes.length > 0 && p.sizes.every((s) => s.stock < 1);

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
    case "sleeve":
      return p.sleeve ? [p.sleeve] : [];
    case "stock":
      return soldOut(p) ? ["out"] : ["in"];
  }
}

function Chevron({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`h-5 w-5 shrink-0 ${className}`} fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden="true">
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

/**
 * Product grid with a "Filter by" panel, sorting and "Load more" (owner, 14 Dec 2026, after
 * neimil.com). The catalogue is small, so the page ships every card and filters in the browser;
 * the choices live in the address bar, so a filtered view can be shared and survives the back
 * button. Choices in the panel only apply when the visitor presses "Apply filters".
 */
export function ProductListing({ products, hide = [] }: { products: ProductCardData[]; hide?: (GroupKey | "price")[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const currency = useCurrency();
  const panel = useRef<HTMLDialogElement>(null);
  const urlSearch = useSyncExternalStore(subscribe, readSearch, serverSearch);
  // The latest choice made here, until the address bar catches up (or back/forward replaces it).
  const [pending, setPending] = useState<{ from: string; to: string } | null>(null);
  const search = pending && pending.from === urlSearch ? pending.to : urlSearch;
  const params = useMemo(() => new URLSearchParams(search), [search]);
  const [shown, setShown] = useState(PAGE);
  const [draft, setDraft] = useState<Draft>({ lists: {}, min: "", max: "" });

  const groups = useMemo(() => {
    const uniq = (key: GroupKey) => [...new Set(products.flatMap((p) => valuesOf(p, key)))];
    const sizeRank = (v: string) => (/^\d+$/.test(v) ? Number(v) : 100 + ["XS", "S", "M", "L", "XL", "XXL", "XXXL"].indexOf(v));
    const all: { key: GroupKey; label: string; options: Option[] }[] = [
      { key: "department", label: "Department", options: uniq("department").sort().reverse().map((v) => ({ value: v, label: title(v) })) },
      {
        key: "category",
        label: "Product type",
        options: uniq("category")
          .map((v) => ({ value: v, label: products.find((p) => p.category?.slug === v)?.category?.name ?? title(v) }))
          .sort((a, b) => a.label.localeCompare(b.label)),
      },
      { key: "colour", label: "Colour", options: uniq("colour").sort().map((v) => ({ value: v, label: title(v) })) },
      { key: "size", label: "Size", options: uniq("size").sort((a, b) => sizeRank(a) - sizeRank(b)).map((v) => ({ value: v, label: v })) },
      { key: "sleeve", label: "Sleeve", options: uniq("sleeve").sort().map((v) => ({ value: v, label: title(v) })) },
      {
        key: "stock",
        label: "Availability",
        options: [
          { value: "in", label: "In stock" },
          { value: "out", label: "Out of stock" },
        ],
      },
    ];
    return all.filter((g) => !hide.includes(g.key) && g.options.length > (g.key === "stock" ? 0 : 1));
  }, [products, hide]);

  // The price range, from real prices only (pieces without a price yet are left out).
  const prices = products.filter(priced).map((p) => p.priceNgn);
  const showPrice = !hide.includes("price") && new Set(prices).size > 1;
  const lowest = prices.length ? Math.min(...prices) : 0;
  const highest = prices.length ? Math.max(...prices) : 0;

  /** The choices currently applied (from the address bar). */
  const applied: Draft = useMemo(() => {
    const lists: Draft["lists"] = {};
    for (const g of groups) {
      const v = params.get(g.key)?.split(",").filter(Boolean) ?? [];
      if (v.length) lists[g.key] = v;
    }
    const [min = "", max = ""] = (params.get("price") ?? "").split("-");
    return { lists, min: /^\d+$/.test(min) ? min : "", max: /^\d+$/.test(max) ? max : "" };
  }, [params, groups]);

  const sort = SORTS.some((s) => s.value === params.get("sort")) ? (params.get("sort") as string) : "new";

  const matches = (p: ProductCardData, d: Draft, skip?: GroupKey) => {
    if (d.min || d.max) {
      if (!priced(p)) return false;
      if (d.min && p.priceNgn < Number(d.min)) return false;
      if (d.max && p.priceNgn > Number(d.max)) return false;
    }
    return groups.every((g) => {
      if (g.key === skip) return true;
      const want = d.lists[g.key] ?? [];
      return want.length === 0 || valuesOf(p, g.key).some((v) => want.includes(v));
    });
  };

  const results = products
    .filter((p) => matches(p, applied))
    .sort((a, b) => {
      // Pieces that can be bought always come before sold-out ones, whatever the sort.
      const byStock = Number(soldOut(a)) - Number(soldOut(b));
      if (byStock !== 0) return byStock;
      if (sort === "name") return a.name.localeCompare(b.name);
      if (sort === "name-desc") return b.name.localeCompare(a.name);
      if (sort === "price-asc" || sort === "price-desc") {
        // Pieces without a price yet always go last.
        if (priced(a) !== priced(b)) return priced(a) ? -1 : 1;
        return sort === "price-asc" ? a.priceNgn - b.priceNgn : b.priceNgn - a.priceNgn;
      }
      if (sort === "old") return a.createdAt.localeCompare(b.createdAt);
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
  const commit = (d: Draft) =>
    update((next) => {
      for (const g of groups) {
        const list = d.lists[g.key] ?? [];
        if (list.length) next.set(g.key, list.join(","));
        else next.delete(g.key);
      }
      if (d.min || d.max) next.set("price", `${d.min}-${d.max}`);
      else next.delete("price");
    });

  const openPanel = () => {
    setDraft(applied);
    panel.current?.showModal();
  };
  const closePanel = () => panel.current?.close();
  const toggleDraft = (key: GroupKey, value: string) =>
    setDraft((d) => {
      const cur = d.lists[key] ?? [];
      return { ...d, lists: { ...d.lists, [key]: cur.includes(value) ? cur.filter((v) => v !== value) : [...cur, value] } };
    });

  // Prices are typed in the visitor's currency and kept in naira.
  const toShown = (ngn: string) => (ngn ? String(convert(Number(ngn), currency)) : "");
  const toNgn = (typed: string) => {
    const n = Number(typed.replace(/[^\d.]/g, ""));
    if (!typed.trim() || !Number.isFinite(n) || n <= 0) return "";
    return String(Math.round(currency.code === "NGN" ? n : n / currency.ratePerNgn));
  };

  // What is applied, as removable chips under the bar.
  const chips = [
    ...groups.flatMap((g) => (applied.lists[g.key] ?? []).flatMap((v) => g.options.filter((o) => o.value === v).map((o) => ({ key: g.key as string, ...o })))),
    ...(applied.min || applied.max
      ? [{ key: "price", value: "range", label: [applied.min && `from ${currency.symbol}${toShown(applied.min)}`, applied.max && `to ${currency.symbol}${toShown(applied.max)}`].filter(Boolean).join(" ") }]
      : []),
  ].map((c) => ({ ...c, label: c.label.charAt(0).toUpperCase() + c.label.slice(1) }));
  const removeChip = (key: string, value: string) =>
    commit(key === "price" ? { ...applied, min: "", max: "" } : { ...applied, lists: { ...applied.lists, [key]: (applied.lists[key as GroupKey] ?? []).filter((v) => v !== value) } });

  const draftCount = products.filter((p) => matches(p, draft)).length;

  return (
    <div>
      <div className="z-20 -mx-[var(--gutter)] border-t border-ink/10 bg-white px-[var(--gutter)] md:sticky md:top-0">
        <div className="flex items-center justify-between gap-4 py-4">
          <button type="button" aria-haspopup="dialog" onClick={openPanel} className="flex h-12 cursor-pointer items-center gap-3 text-base hover:underline">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden="true">
              <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
              <circle cx="16" cy="7" r="2" />
              <circle cx="10" cy="17" r="2" />
            </svg>
            Filters{chips.length > 0 && <span className="tabular-nums">({chips.length})</span>}
          </button>
          <div className="flex items-center gap-5">
            <p className="text-base text-ink-soft tabular-nums max-sm:sr-only" aria-live="polite">
              {results.length} {results.length === 1 ? "piece" : "pieces"}
            </p>
            <label className="relative flex items-center">
              <span className="sr-only">Sort by</span>
              <select
                value={sort}
                onChange={(e) => update((next) => (e.target.value === "new" ? next.delete("sort") : next.set("sort", e.target.value)))}
                className="h-12 cursor-pointer appearance-none rounded-[var(--radius-card)] border border-ink/20 bg-white pr-11 pl-4 text-base transition-colors hover:border-ink"
              >
                {SORTS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
              <Chevron className="pointer-events-none absolute right-3.5 h-4 w-4" />
            </label>
          </div>
        </div>
      </div>

      {chips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 pb-5">
          {chips.map((c) => (
            <button
              key={`${c.key}-${c.value}`}
              type="button"
              onClick={() => removeChip(c.key, c.value)}
              aria-label={`Remove filter: ${c.label}`}
              className="flex h-9 cursor-pointer items-center gap-2 rounded-full border border-ink/25 px-4 text-sm hover:border-ink pointer-coarse:h-11"
            >
              {c.label}
              <span aria-hidden="true">×</span>
            </button>
          ))}
          <button type="button" className="text-link label ml-2 cursor-pointer" onClick={() => commit({ lists: {}, min: "", max: "" })}>
            Clear all
          </button>
        </div>
      )}

      <dialog
        ref={panel}
        aria-labelledby="filter-title"
        className="filter-drawer"
        onClick={(e) => {
          // A click on the shade (the dialog element itself, outside the panel) closes it.
          if (e.target === e.currentTarget) closePanel();
        }}
      >
        <form
          className="flex h-full flex-col"
          onSubmit={(e) => {
            e.preventDefault();
            commit(draft);
            closePanel();
          }}
        >
          <div className="flex justify-end px-6 pt-6 md:px-12 md:pt-10">
            <button type="button" onClick={closePanel} aria-label="Close filters" className="-mr-3 grid h-11 w-11 cursor-pointer place-items-center rounded-full transition-colors hover:bg-sand">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden="true">
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </button>
          </div>
          <h2 id="filter-title" className="font-display px-6 text-3xl md:px-12">
            Filter by
          </h2>

          <div className="mt-6 flex-1 overflow-y-auto overscroll-contain px-6 md:mt-10 md:px-12">
            {showPrice && (
              <details className="group border-b border-ink/15" open={Boolean(draft.min || draft.max) || undefined}>
                <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 text-lg [&::-webkit-details-marker]:hidden">
                  Price
                  <Chevron className="transition-transform duration-[var(--dur-ui)] group-open:rotate-180" />
                </summary>
                <div className="grid grid-cols-2 gap-3 pb-6">
                  {(
                    [
                      ["min", "From", lowest],
                      ["max", "To", highest],
                    ] as const
                  ).map(([key, label, hint]) => (
                    <label key={key} className="block">
                      <span className="text-sm text-ink-soft">{label}</span>
                      <span className="relative mt-1.5 block">
                        <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-soft" aria-hidden="true">
                          {currency.symbol}
                        </span>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={toShown(draft[key])}
                          placeholder={toShown(String(hint))}
                          onChange={(e) => setDraft((d) => ({ ...d, [key]: toNgn(e.target.value) }))}
                          className="field pl-9 tabular-nums"
                        />
                      </span>
                    </label>
                  ))}
                </div>
              </details>
            )}
            {groups.map((g) => {
              const count = draft.lists[g.key]?.length ?? 0;
              return (
                <details key={g.key} className="group border-b border-ink/15" open={count > 0 || undefined}>
                  <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 text-lg [&::-webkit-details-marker]:hidden">
                    <span>
                      {g.label}
                      {count > 0 && <span className="ml-2 text-base text-ink-soft tabular-nums">({count})</span>}
                    </span>
                    <Chevron className="transition-transform duration-[var(--dur-ui)] group-open:rotate-180" />
                  </summary>
                  <ul className="pb-4">
                    {g.options.map((o) => {
                      const n = products.filter((p) => matches(p, draft, g.key) && valuesOf(p, g.key).includes(o.value)).length;
                      const on = draft.lists[g.key]?.includes(o.value) ?? false;
                      return (
                        <li key={o.value}>
                          <label className={`flex min-h-11 cursor-pointer items-center gap-3 ${n === 0 && !on ? "text-ink-soft" : ""}`}>
                            <input
                              type="checkbox"
                              checked={on}
                              disabled={n === 0 && !on}
                              onChange={() => toggleDraft(g.key, o.value)}
                              className="h-[1.125rem] w-[1.125rem] accent-[var(--color-ink)]"
                            />
                            <span className="flex-1 text-base">{o.label}</span>
                            <span className="text-sm text-ink-soft tabular-nums">{n}</span>
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                </details>
              );
            })}
          </div>

          <div className="grid gap-3 border-t border-ink/10 px-6 py-6 md:px-12 md:py-8">
            <button
              type="button"
              className="btn btn-outline w-full"
              onClick={() => {
                setDraft({ lists: {}, min: "", max: "" });
                commit({ lists: {}, min: "", max: "" });
                closePanel();
              }}
            >
              Clear all
            </button>
            <button type="submit" className="btn w-full">
              Apply filters <span className="sr-only">({draftCount} {draftCount === 1 ? "piece" : "pieces"})</span>
              <span aria-hidden="true" className="ml-2 tabular-nums">
                ({draftCount})
              </span>
            </button>
          </div>
        </form>
      </dialog>

      {results.length === 0 ? (
        <div className="py-20 text-center">
          <p className="font-display text-2xl">Nothing matches those filters yet.</p>
          <button type="button" className="btn btn-outline mt-8" onClick={() => commit({ lists: {}, min: "", max: "" })}>
            Clear all
          </button>
        </div>
      ) : (
        <>
          {/* Keeps headings in order: the page title, then this, then each piece's name. */}
          <h2 className="sr-only">{results.length === 1 ? "1 piece" : `${results.length} pieces`}</h2>
          <ul className="grid grid-cols-2 gap-x-3 gap-y-10 pt-2 md:grid-cols-3 md:gap-y-12 lg:grid-cols-4">
            {results.slice(0, shown).map((p, i) => (
              <li key={p.id}>
                <ProductCard product={p} index={i} reveal={false} layout="grid" priority={i < 2} />
              </li>
            ))}
          </ul>
        </>
      )}
      {results.length > shown && (
        <p className="mt-16 text-center">
          <button type="button" className="btn btn-outline" onClick={() => setShown((n) => n + PAGE)}>
            Load more
          </button>
        </p>
      )}
    </div>
  );
}
