import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CldImage } from "@/components/brand/CldImage";
import { StockSize } from "@/components/admin/StockSize";
import { AdminTitle } from "@/components/admin/ui";
import { LOW_STOCK, getStock } from "@/lib/admin/data";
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
      <AdminTitle title="Stock" sub="Change a number and press Save. Restocking a sold-out size puts it back on sale straight away." />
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
  const products = (await getStock()).filter((p) => {
    if (q && !p.name.toLowerCase().includes(q)) return false;
    if (view === "low") return p.sizes.some((s) => s.stock <= LOW_STOCK);
    if (view === "out") return p.sizes.some((s) => s.stock < 1);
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
              className={`label flex h-11 items-center border px-4 ${v.key === view ? "border-ink bg-ink text-ivory" : "border-ink/20 hover:border-ink"}`}
            >
              {v.label}
            </Link>
          ))}
        </nav>
        <form className="flex gap-2" role="search">
          <input type="hidden" name="view" value={view} />
          <label htmlFor="stock-q" className="sr-only">
            Find a piece
          </label>
          <input id="stock-q" name="q" defaultValue={q} placeholder="Find a piece" className="field h-11 w-56 max-w-full" />
          <button type="submit" className="btn btn-outline h-11 min-h-0">
            Find
          </button>
        </form>
      </div>
      {products.length === 0 ? (
        <p className="mt-10 text-ink-soft">Nothing here.</p>
      ) : (
        <ul className="mt-8 space-y-6">
          {products.map((p) => (
            <li key={p.id} className="border-b border-ink/10 pb-6">
              <div className="flex items-center gap-4">
                <span className="card-studio relative block h-16 w-11 shrink-0 overflow-hidden">
                  {p.image && cloudinaryEnabled && <CldImage publicId={p.image} alt="" sizes="2.75rem" className="object-contain object-bottom" />}
                </span>
                <div className="min-w-0">
                  <h2 className="font-medium">{p.name}</h2>
                  <p className="text-base text-ink-soft">
                    {p.sizes.reduce((n, s) => n + s.stock, 0)} in stock
                    {p.status !== "published" ? " · hidden from the shop" : ""} ·{" "}
                    <Link href={`/product/${p.slug}`} className="text-link" target="_blank">
                      View
                    </Link>
                  </p>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
                {p.sizes.map((s) => (
                  <StockSize key={s.variantId} {...s} />
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
