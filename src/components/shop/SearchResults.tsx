"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import { CldImage } from "@/components/brand/CldImage";
import { CloseIcon, SearchIcon } from "@/components/icons";
import { Parallax } from "@/components/motion/Parallax";
import { ProductCard } from "@/components/product/ProductCard";
import { cloudinaryEnabled } from "@/lib/cloudinary";
import { colourFamilyToken, readableOn } from "@/lib/colour";
import type { ProductCardData } from "@/lib/data/home";

export type SearchCollection = { name: string; slug: string; themeHex: string; productCount: number };

const RECENT_KEY = "ebonimode:recent-searches";
const RECENT_EVENT = "ebonimode:recent-searches-change";
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]+/g, " ").trim();
const title = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const plural = (n: number) => `${n} ${n === 1 ? "piece" : "pieces"}`;

/** Colour families as swatches, in the brand's own tokens. */
const SWATCH: Record<string, string> = {
  ...colourFamilyToken,
  neutral: "var(--color-studio)",
  white: "var(--color-white)",
  black: "var(--color-ink)",
};

const DEPARTMENTS = [
  { key: "women", label: "Women", href: "/women", publicId: "site/hero/wide-IMG_9808", alt: "A woman in a hand-dyed Ebonímode piece against a brick wall" },
  { key: "men", label: "Men", href: "/men", publicId: "site/hero/wide-IMG_9837", alt: "A man in Ebonímode menswear by a wooden lattice" },
] as const;

const SORTS = [
  { value: "best", label: "Best match" },
  { value: "new", label: "Newest" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
] as const;
type Sort = (typeof SORTS)[number]["value"];
type Dept = "all" | "women" | "men";

const POPULAR = ["Boubou", "Adire", "Linen", "Asooke", "Dresses", "Pant set"];

/** Edit distance, stopping early once it passes `max`. */
function distance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (Math.min(...row) > max) return max + 1;
    prev = row;
  }
  return prev[b.length];
}

const wordsOf = (p: ProductCardData) => norm([p.name, p.category?.name, p.colourFamily, p.department, ...p.collections].filter(Boolean).join(" ")).split(" ");

/** Higher is better; 0 means no match. Forgives one typo in words of 4+ letters, two in 8+. */
function score(p: ProductCardData, terms: string[]): number {
  const words = wordsOf(p);
  let total = 0;
  for (const t of terms) {
    let best = 0;
    for (const w of words) {
      if (w === t) best = Math.max(best, 3);
      else if (w.startsWith(t) || (t.length >= 3 && w.includes(t))) best = Math.max(best, 2);
      else if (t.length >= 4 && distance(t, w, t.length >= 8 ? 2 : 1) <= (t.length >= 8 ? 2 : 1)) best = Math.max(best, 1);
    }
    if (best === 0) return 0;
    total += best;
  }
  return total;
}

const search = (products: ProductCardData[], q: string) => {
  const terms = norm(q).split(" ").filter(Boolean);
  if (terms.length === 0) return [];
  return products
    .map((p) => ({ p, s: score(p, terms) }))
    .filter((r) => r.s > 0)
    .sort((a, b) => b.s - a.s)
    .map((r) => r.p);
};

const inDept = (p: ProductCardData, d: Dept) => d === "all" || p.department === d || p.department === "unisex";
const priced = (p: ProductCardData) => !p.tags.includes("price-pending") && !p.tags.includes("sample");
const soldOut = (p: ProductCardData) => p.sizes.length > 0 && p.sizes.every((s) => s.stock < 1);

const parseRecent = (raw: string): string[] => {
  try {
    const v: unknown = JSON.parse(raw);
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, 5) : [];
  } catch {
    return [];
  }
};
function readRecentRaw(): string {
  try {
    return window.localStorage.getItem(RECENT_KEY) ?? "[]";
  } catch {
    return "[]";
  }
}
function writeRecent(list: string[]) {
  try {
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(list));
  } catch {}
  window.dispatchEvent(new Event(RECENT_EVENT));
}
// The query is read from the address bar in the browser only (as ProductListing does), so the
// page is rendered whole on the server instead of waiting for JavaScript, and nothing jumps.
const subscribeUrl = (onChange: () => void) => {
  window.addEventListener("popstate", onChange);
  return () => window.removeEventListener("popstate", onChange);
};
const readUrlQuery = () => new URLSearchParams(window.location.search).get("q") ?? "";
const serverQuery = () => "";

function subscribeRecent(onChange: () => void) {
  window.addEventListener(RECENT_EVENT, onChange);
  return () => window.removeEventListener(RECENT_EVENT, onChange);
}

const chip = "inline-flex h-11 cursor-pointer items-center border border-ink/25 px-4 font-medium transition-colors hover:border-ink";

/**
 * The search page: one large field that searches as you type (with typo tolerance). Before a
 * word is typed it is a way into the shop: recent and popular searches, colours, collections,
 * Women and Men, and what is new. Every count is worked out from the live catalogue.
 */
export function SearchResults({ products, collections }: { products: ProductCardData[]; collections: SearchCollection[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const urlQuery = useSyncExternalStore(subscribeUrl, readUrlQuery, serverQuery);
  // What has been typed here; until then, the query in the address bar.
  const [typed, setQ] = useState<string | null>(null);
  const q = typed ?? urlQuery;
  const [dept, setDept] = useState<Dept>("all");
  const [sort, setSort] = useState<Sort>("best");
  const input = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const recentRaw = useSyncExternalStore(subscribeRecent, readRecentRaw, () => "[]");
  const recent = useMemo(() => parseRecent(recentRaw), [recentRaw]);

  const query = q.trim();
  const matches = useMemo(() => search(products, q), [products, q]);
  const counts = { all: matches.length, women: matches.filter((p) => inDept(p, "women")).length, men: matches.filter((p) => inDept(p, "men")).length };
  const results = matches
    .filter((p) => inDept(p, dept))
    .map((p, i) => ({ p, i }))
    .sort((a, b) => {
      // Pieces that can be bought come before sold-out ones, whatever the sort.
      const byStock = Number(soldOut(a.p)) - Number(soldOut(b.p));
      if (byStock !== 0) return byStock;
      if (sort === "new") return b.p.createdAt.localeCompare(a.p.createdAt);
      if (sort === "price-asc" || sort === "price-desc") {
        if (priced(a.p) !== priced(b.p)) return priced(a.p) ? -1 : 1;
        return sort === "price-asc" ? a.p.priceNgn - b.p.priceNgn : b.p.priceNgn - a.p.priceNgn;
      }
      return a.i - b.i;
    })
    .map((r) => r.p);

  // Shop by colour: real families with real counts.
  const colours = useMemo(() => {
    const n = new Map<string, number>();
    for (const p of products) if (p.colourFamily) n.set(p.colourFamily, (n.get(p.colourFamily) ?? 0) + 1);
    return [...n].sort((a, b) => b[1] - a[1]).map(([family, count]) => ({ family, count }));
  }, [products]);

  // Each collection on its own colour field, with one of its pieces standing on it.
  const collectionTiles = useMemo(
    () =>
      collections
        .filter((c) => c.productCount > 0)
        .map((c) => ({ ...c, piece: products.find((p) => p.collections.includes(c.slug) && p.image) ?? null })),
    [collections, products],
  );

  const newIn = useMemo(() => [...products].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 4), [products]);
  const popular = useMemo(() => POPULAR.filter((s) => search(products, s).length > 0), [products]);
  const deptCount = (d: "women" | "men") => products.filter((p) => inDept(p, d)).length;

  // Shortcuts: collections, categories and colours whose name matches what was typed.
  const shortcuts = useMemo(() => {
    const t = norm(q);
    if (t.length < 3) return [];
    const hit = (name: string) => norm(name).split(" ").some((w) => w.startsWith(t)) || norm(name).startsWith(t);
    const out: { href: string; label: string; count: number }[] = [];
    for (const c of collections) if (hit(c.name) && c.productCount > 0) out.push({ href: `/collections/${c.slug}`, label: c.name, count: c.productCount });
    const cats = new Map<string, { name: string; count: number }>();
    for (const p of products) if (p.category && hit(p.category.name)) cats.set(p.category.slug, { name: p.category.name, count: (cats.get(p.category.slug)?.count ?? 0) + 1 });
    for (const [slug, c] of cats) out.push({ href: `/category/${slug}`, label: c.name, count: c.count });
    for (const c of colours) if (hit(c.family)) out.push({ href: `/shop?colour=${c.family}`, label: `${title(c.family)} pieces`, count: c.count });
    return out.slice(0, 4);
  }, [q, collections, products, colours]);

  // "Did you mean": swap each unknown word for the closest word in the catalogue.
  const didYouMean = useMemo(() => {
    if (matches.length > 0 || !query) return null;
    const vocab = [...new Set(products.flatMap(wordsOf))].filter((w) => w.length >= 3);
    let changed = false;
    const fixed = norm(q)
      .split(" ")
      .filter(Boolean)
      .map((t) => {
        if (vocab.some((w) => w.startsWith(t))) return t;
        const max = t.length >= 5 ? 3 : 2;
        let best = { w: t, d: max + 1 };
        for (const w of vocab) {
          const d = distance(t, w, max);
          if (d < best.d) best = { w, d };
        }
        if (best.w !== t) changed = true;
        return best.w;
      })
      .join(" ");
    return changed && search(products, fixed).length > 0 ? fixed : null;
  }, [matches.length, query, q, products]);

  const remember = (value: string) => {
    const v = value.trim();
    if (!v) return;
    writeRecent([v, ...parseRecent(readRecentRaw()).filter((r) => r.toLowerCase() !== v.toLowerCase())].slice(0, 5));
  };
  const syncUrl = (value: string) => {
    const v = value.trim();
    router.replace(v ? `${pathname}?q=${encodeURIComponent(v)}` : pathname, { scroll: false });
  };
  const type = (value: string) => {
    setQ(value);
    setDept("all");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => syncUrl(value), 350);
  };
  const choose = (value: string) => {
    clearTimeout(timer.current);
    setQ(value);
    setDept("all");
    syncUrl(value);
    remember(value);
  };
  const clear = () => {
    choose("");
    input.current?.focus();
  };

  return (
    <div>
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          choose(q);
          input.current?.blur();
        }}
      >
        <label htmlFor="search-box" className="label text-ink-soft">
          Search {plural(products.length)}
        </label>
        <div className="group relative mt-3 flex items-center border-b-2 border-ink transition-colors focus-within:border-emerald">
          <SearchIcon size={30} className="shrink-0 text-ink-soft max-md:hidden" />
          <input
            ref={input}
            id="search-box"
            type="search"
            value={q}
            onChange={(e) => type(e.target.value)}
            onBlur={() => remember(q)}
            onKeyDown={(e) => {
              if (e.key === "Escape" && q) {
                e.preventDefault();
                clear();
              }
            }}
            autoFocus
            autoComplete="off"
            enterKeyHint="search"
            spellCheck={false}
            // The underline turns emerald on focus, so the site-wide focus box is not needed here.
            style={{ outline: "none" }}
            placeholder="Boubou, Adire…"
            className="block w-full min-w-0 bg-transparent py-3 font-display text-3xl outline-none placeholder:text-ink/25 md:px-4 md:text-5xl [&::-webkit-search-cancel-button]:hidden"
          />
          {q && (
            <button type="button" onClick={clear} aria-label="Clear search" className="grid size-11 shrink-0 cursor-pointer place-items-center text-ink-soft hover:text-ink">
              <CloseIcon />
            </button>
          )}
        </div>
      </form>

      {!query ? (
        <div className="mt-10 space-y-16 md:mt-12 md:space-y-20">
          <div className="grid gap-10 sm:grid-cols-2">
            {recent.length > 0 && (
              <section aria-labelledby="recent-h">
                <div className="flex items-baseline justify-between gap-4">
                  <h2 id="recent-h" className="label text-ink-soft">
                    Your recent searches
                  </h2>
                  <button type="button" onClick={() => writeRecent([])} className="label cursor-pointer text-ink-soft underline underline-offset-4 hover:text-ink">
                    Clear
                  </button>
                </div>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {recent.map((r) => (
                    <li key={r}>
                      <button type="button" onClick={() => choose(r)} className={chip}>
                        {r}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {popular.length > 0 && (
              <section aria-labelledby="popular-h">
                <h2 id="popular-h" className="label text-ink-soft">
                  Popular right now
                </h2>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {popular.map((r) => (
                    <li key={r}>
                      <button type="button" onClick={() => choose(r)} className={chip}>
                        {r}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          {colours.length > 1 && (
            <section aria-labelledby="colour-h">
              <h2 id="colour-h" className="font-display text-xl text-balance md:text-2xl">
                Shop by colour
              </h2>
              <ul className="mt-6 grid grid-cols-4 gap-x-3 gap-y-6 sm:grid-cols-6 lg:grid-cols-11">
                {colours.map((c) => (
                  <li key={c.family}>
                    <Link href={`/shop?colour=${c.family}`} className="group flex flex-col items-center gap-2 text-center">
                      <span
                        aria-hidden="true"
                        className="block size-14 rounded-full ring-1 ring-ink/15 transition-transform duration-200 ease-out group-hover:scale-110 md:size-16"
                        style={{ background: SWATCH[c.family] ?? "var(--color-sand)" }}
                      />
                      <span className="label">{title(c.family)}</span>
                      <span className="-mt-1.5 text-sm text-ink-soft tabular-nums">{c.count}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {collectionTiles.length > 0 && (
            <section aria-labelledby="coll-h">
              <h2 id="coll-h" className="font-display text-xl text-balance md:text-2xl">
                The collections
              </h2>
              <ul className="mt-6 grid gap-4 sm:grid-cols-2">
                {collectionTiles.map((c) => {
                  const ivory = readableOn(c.themeHex) === "ivory";
                  return (
                    <li key={c.slug}>
                      <Link href={`/collections/${c.slug}`} className={`studio group relative flex h-72 overflow-hidden md:h-80 ${ivory ? "text-ivory" : "text-ink"}`} style={{ "--field": c.themeHex } as React.CSSProperties}>
                        <span className="relative z-[1] mt-auto max-w-[55%] p-6 md:p-8">
                          <span className="block font-display text-xl text-balance md:text-2xl lg:text-3xl">{c.name}</span>
                          <span className="label mt-2 block tabular-nums">{plural(c.productCount)}</span>
                          <span className="label mt-4 inline-block underline underline-offset-4">Shop the collection</span>
                        </span>
                        {c.piece?.image && cloudinaryEnabled && (
                          <span className="absolute inset-y-0 right-0 w-[45%] transition-transform duration-500 ease-out group-hover:-translate-y-1 [&_img]:object-contain [&_img]:object-bottom">
                            <CldImage publicId={c.piece.image.publicId} alt="" sizes="(min-width: 640px) 25vw, 50vw" />
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          <section aria-labelledby="dept-h">
            <h2 id="dept-h" className="sr-only">
              Women and men
            </h2>
            <ul className="grid gap-4 sm:grid-cols-2">
              {DEPARTMENTS.map((d) => (
                <li key={d.key}>
                  <Link href={d.href} className="group relative flex h-64 items-end overflow-hidden bg-ink text-ivory md:h-80">
                    {cloudinaryEnabled && (
                      <span className="absolute inset-0 transition-transform duration-700 ease-out group-hover:scale-[1.03] [&_img]:object-cover">
                        <Parallax>
                          <CldImage publicId={d.publicId} alt={d.alt} sizes="(min-width: 640px) 50vw, 100vw" />
                        </Parallax>
                      </span>
                    )}
                    <span aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(to_top,rgb(20_14_11/0.6),transparent_55%)]" />
                    <span className="relative p-6 md:p-8">
                      <span className="block font-display text-3xl">{d.label}</span>
                      <span className="label mt-2 inline-block underline underline-offset-4">
                        Shop {plural(deptCount(d.key))}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          {newIn.length > 0 && (
            <section aria-labelledby="new-h">
              <div className="flex items-baseline justify-between gap-4">
                <h2 id="new-h" className="font-display text-xl text-balance md:text-2xl">
                  New in
                </h2>
                <Link href="/shop" className="tap label underline underline-offset-4 hover:text-emerald">
                  Shop all
                </Link>
              </div>
              <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-12 md:gap-x-6 lg:grid-cols-4">
                {newIn.map((p, i) => (
                  <li key={p.id}>
                    <ProductCard product={p} index={i} reveal={false} layout="grid" />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      ) : (
        <div className="mt-6">
          <p className="text-base text-ink-soft tabular-nums" aria-live="polite">
            {plural(matches.length)} for “{query}”
          </p>

          {shortcuts.length > 0 && (
            <ul className="mt-5 flex flex-wrap gap-2" aria-label="Go straight to">
              {shortcuts.map((s) => (
                <li key={s.href}>
                  <Link href={s.href} onClick={() => remember(q)} className={`${chip} gap-2`}>
                    {s.label}
                    <span className="text-sm text-ink-soft tabular-nums">{s.count}</span>
                    <span aria-hidden="true">→</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}

          {matches.length === 0 ? (
            <div className="py-14 md:py-20">
              <div className="text-center">
                <p className="font-display text-2xl text-balance md:text-3xl">Nothing matches “{query}”</p>
                {didYouMean ? (
                  <p className="mt-4 text-[1.0625rem] text-pretty">
                    Did you mean{" "}
                    <button type="button" onClick={() => choose(didYouMean)} className="cursor-pointer font-semibold underline underline-offset-4 hover:text-emerald">
                      {didYouMean}
                    </button>
                    ?
                  </p>
                ) : (
                  <p className="mt-4 text-[1.0625rem] text-pretty text-ink-soft">Check the spelling, try a shorter word, or start with something new.</p>
                )}
              </div>
              {newIn.length > 0 && (
                <section aria-labelledby="new-h" className="mt-16">
                  <div className="flex items-baseline justify-between gap-4">
                    <h2 id="new-h" className="font-display text-xl md:text-2xl">
                      New in
                    </h2>
                    <Link href="/shop" className="tap label underline underline-offset-4 hover:text-emerald">
                      Shop all
                    </Link>
                  </div>
                  <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-12 md:gap-x-6 lg:grid-cols-4">
                    {newIn.map((p, i) => (
                      <li key={p.id}>
                        <ProductCard product={p} index={i} reveal={false} layout="grid" />
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          ) : (
            <>
              <div className="mt-8 flex flex-wrap items-end justify-between gap-4 border-b border-ink/15">
                <div role="group" aria-label="Department" className="flex gap-6">
                  {(["all", "women", "men"] as const).map((d) =>
                    d !== "all" && counts[d] === 0 ? null : (
                      <button
                        key={d}
                        type="button"
                        aria-pressed={dept === d}
                        onClick={() => setDept(d)}
                        className={`-mb-px flex h-11 cursor-pointer items-center gap-1.5 border-b-2 font-medium transition-colors ${dept === d ? "border-ink text-ink" : "border-transparent text-ink-soft hover:text-ink"}`}
                      >
                        {d === "all" ? "All" : title(d)}
                        <span className="text-sm tabular-nums">{counts[d]}</span>
                      </button>
                    ),
                  )}
                </div>
                <label className="mb-2 flex items-center gap-2 text-ink-soft">
                  <span className="label">Sort</span>
                  <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="h-11 cursor-pointer bg-transparent font-medium text-ink outline-none">
                    {SORTS.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-12 md:gap-x-6 lg:grid-cols-4">
                {results.map((p, i) => (
                  <li key={p.id} onClickCapture={() => remember(q)}>
                    <ProductCard product={p} index={i} reveal={false} layout="grid" />
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  );
}
