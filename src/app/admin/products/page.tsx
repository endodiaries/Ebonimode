import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CldImage } from "@/components/brand/CldImage";
import { ProductRow } from "@/components/admin/ProductRow";
import { AdminTitle } from "@/components/admin/ui";
import { getAdminProducts } from "@/lib/admin/data";
import { cloudinaryEnabled } from "@/lib/cloudinary";

export const metadata: Metadata = { title: "Products" };

export default function AdminProductsPage({ searchParams }: PageProps<"/admin/products">) {
  return (
    <>
      <AdminTitle title="Products" sub="Change a price, hide or feature a piece, edit its photos and details, or add a new one." />
      <Suspense fallback={<div className="h-96 animate-pulse bg-sand" aria-hidden="true" />}>
        <Products searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Products({ searchParams }: { searchParams: PageProps<"/admin/products">["searchParams"] }) {
  const sp = await searchParams;
  const q = (Array.isArray(sp.q) ? sp.q[0] : sp.q ?? "").trim().toLowerCase();
  const products = (await getAdminProducts()).filter((p) => !q || p.name.toLowerCase().includes(q));
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
      <form className="flex gap-2" role="search">
        <label htmlFor="product-q" className="sr-only">
          Find a piece
        </label>
        <input id="product-q" name="q" defaultValue={q} placeholder="Find a piece" className="field h-11 w-64 max-w-full" />
        <button type="submit" className="btn btn-outline h-11 min-h-0">
          Find
        </button>
      </form>
        <Link href="/admin/products/new" className="btn">
          Add a product
        </Link>
      </div>
      <ul className="mt-8 divide-y divide-ink/10 border-y border-ink/10">
        {products.map((p) => (
          <li key={p.id} className="flex flex-col gap-4 py-5 md:flex-row md:items-center md:justify-between">
            <div className="flex min-w-0 items-center gap-4">
              <span className="card-studio relative block h-16 w-11 shrink-0 overflow-hidden">
                {p.image && cloudinaryEnabled && <CldImage publicId={p.image} alt="" sizes="2.75rem" className="object-contain object-bottom" />}
              </span>
              <div className="min-w-0">
                <p className="font-medium">{p.name}</p>
                <p className="text-base text-ink-soft">
                  {p.status === "published" ? "Shown in the shop" : "Hidden"} ·{" "}
                  <Link href={`/admin/products/${p.id}`} className="text-link">
                    Edit photos and details
                  </Link>
                </p>
              </div>
            </div>
            <ProductRow id={p.id} priceNgn={p.priceNgn} status={p.status} featured={p.featured} />
          </li>
        ))}
      </ul>
    </>
  );
}
