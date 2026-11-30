import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CldImage } from "@/components/brand/CldImage";
import { StockSize } from "@/components/admin/StockSize";
import { AdminTitle } from "@/components/admin/ui";
import { byPiece, getInventory } from "@/lib/admin/inventory";
import { cloudinaryEnabled } from "@/lib/cloudinary";

export const metadata: Metadata = { title: "Stock" };

const VIEWS = [
  { key: "all", label: "All" },
  { key: "low", label: "Low or sold out" },
  { key: "out", label: "Sold out" },
  { key: "waiting", label: "People waiting" },
];

export default function AdminStockPage({ searchParams }: PageProps<"/admin/stock">) {
  return (
    <>
      <AdminTitle title="Stock" sub="Change a number and press Save. Restocking a sold-out size puts it back on sale straight away. Every change is kept in the history." />
      <Suspense fallback={<div className="h-96 animate-pulse bg-sand" aria-hidden="true" />}>
        <Stock searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Stock({ searchParams }: { searchParams: PageProps<"/admin/stock">["searchParams"] }) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const view = VIEWS.find((v) => v.key === one(sp.view))?.key ?? "all";
  const q = one(sp.q).trim().toLowerCase();
  const products = byPiece(await getInventory()).filter((p) => {
    if (q && !p.name.toLowerCase().includes(q) && !p.sizes.some((s) => s.sku?.toLowerCase() === q || s.barcode === q)) return false;
    if (view === "low") return p.sizes.some((s) => s.status !== "ok");
    if (view === "out") return p.sizes.some((s) => s.status === "out");
    if (view === "waiting") return p.sizes.some((s) => s.waiting > 0);
    return true;
  });
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <nav aria-label="Stock views" className="flex flex-wrap gap-2">
          {VIEWS.map((v) => (
            <Link
              key={v.key}
              href={`/admin/stock?view=${v.key}`}
              aria-current={v.key === view ? "page" : undefined}
              className={`label flex h-11 items-center border px-4 ${v.key === view ? "border-emerald bg-emerald/10 text-emerald-deep" : "border-ink/20 hover:border-ink"}`}
            >
              {v.label}
            </Link>
          ))}
        </nav>
        <form className="flex gap-2" role="search">
          <input type="hidden" name="view" value={view} />
          <label htmlFor="stock-q" className="sr-only">
            Find a piece, SKU or barcode
          </label>
          <input id="stock-q" name="q" defaultValue={q} placeholder="Find a piece, SKU or barcode" className="field h-11 w-64 max-w-full" />
          <button type="submit" className="btn btn-outline h-11 min-h-0">
            Find
          </button>
        </form>
      </div>
      <p className="mt-4 text-base text-ink-soft">“Low” means at or below the size’s reorder level (3 unless you set another on the piece’s stock page).</p>
      {products.length === 0 ? (
        <p className="mt-10 text-ink-soft">Nothing here.</p>
      ) : (
        <ul className="mt-8 space-y-6">
          {products.map((p) => (
            <li key={p.productId} className="border-b border-ink/10 pb-6">
              <div className="flex items-center gap-4">
                <span className="card-studio relative block h-16 w-11 shrink-0 overflow-hidden">
                  {p.image && cloudinaryEnabled && <CldImage publicId={p.image} alt="" sizes="2.75rem" className="object-contain object-bottom" />}
                </span>
                <div className="min-w-0">
                  <h2 className="font-medium">{p.name}</h2>
                  <p className="text-base text-ink-soft">
                    {p.sizes.reduce((n, s) => n + s.stock, 0)} in stock
                    {p.status !== "published" ? " · hidden from the shop" : ""} ·{" "}
                    <Link href={`/admin/stock/piece/${p.productId}`} className="text-link">
                      Settings and history
                    </Link>
                  </p>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
                {p.sizes.map((s) => (
                  <StockSize key={s.variantId} variantId={s.variantId} size={s.size} stock={s.stock} waiting={s.waiting} reorderLevel={s.reorderLevel} />
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
