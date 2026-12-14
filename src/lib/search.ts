import type { ProductCardData } from "@/lib/data/home";

/**
 * Catalogue search used by the header's search panel: matches as you type, forgives small
 * typos, and suggests a fix when nothing matches. Runs in the browser on the live catalogue.
 */

/** Asks the header's search panel to open (the phone tab bar and the menu drawer use it). */
export const SEARCH_OPEN = "ebonimode:search-open";
export function openSearch() {
  window.dispatchEvent(new Event(SEARCH_OPEN));
}

export const norm = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]+/g, " ").trim();

/** Words worth suggesting before anything is typed; only those with real matches are shown. */
export const POPULAR = ["Boubou", "Adire", "Linen", "Asooke", "Dresses", "Pant set"];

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

const wordsOf = (p: ProductCardData) =>
  norm([p.name, p.category?.name, p.colourFamily, p.department, ...p.collections].filter(Boolean).join(" ")).split(" ");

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

const soldOut = (p: ProductCardData) => p.sizes.length > 0 && p.sizes.every((s) => s.stock < 1);

/** Best matches first; pieces that can be bought come before sold-out ones. */
export function searchProducts(products: ProductCardData[], q: string): ProductCardData[] {
  const terms = norm(q).split(" ").filter(Boolean);
  if (terms.length === 0) return [];
  return products
    .map((p, i) => ({ p, s: score(p, terms), i }))
    .filter((r) => r.s > 0)
    .sort((a, b) => Number(soldOut(a.p)) - Number(soldOut(b.p)) || b.s - a.s || a.i - b.i)
    .map((r) => r.p);
}

/** "Did you mean": swaps each unknown word for the closest word in the catalogue, if that finds pieces. */
export function suggestFix(products: ProductCardData[], q: string): string | null {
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
  return changed && searchProducts(products, fixed).length > 0 ? fixed : null;
}

/* Recent searches, kept on this device only. */
const RECENT_KEY = "ebonimode:recent-searches";
const RECENT_EVENT = "ebonimode:recent-searches-change";

export const parseRecent = (raw: string): string[] => {
  try {
    const v: unknown = JSON.parse(raw);
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, 5) : [];
  } catch {
    return [];
  }
};
export function readRecentRaw(): string {
  try {
    return window.localStorage.getItem(RECENT_KEY) ?? "[]";
  } catch {
    return "[]";
  }
}
export function writeRecent(list: string[]) {
  try {
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(list));
  } catch {}
  window.dispatchEvent(new Event(RECENT_EVENT));
}
export function rememberSearch(value: string) {
  const v = value.trim();
  if (!v) return;
  writeRecent([v, ...parseRecent(readRecentRaw()).filter((r) => r.toLowerCase() !== v.toLowerCase())].slice(0, 5));
}
export function subscribeRecent(onChange: () => void) {
  window.addEventListener(RECENT_EVENT, onChange);
  return () => window.removeEventListener(RECENT_EVENT, onChange);
}
