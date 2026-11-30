import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PhotoManager } from "@/components/admin/PhotoManager";
import { AddSizeForm, ProductDetailsForm } from "@/components/admin/ProductDetailsForm";
import { getProductForEdit } from "@/lib/admin/data";

export const metadata: Metadata = { title: "Edit product" };

export default function EditProductPage({ params, searchParams }: PageProps<"/admin/products/[id]">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse bg-sand" aria-hidden="true" />}>
      <Editor params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Editor({ params, searchParams }: Pick<PageProps<"/admin/products/[id]">, "params" | "searchParams">) {
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const data = await getProductForEdit(id);
  if (!data) notFound();
  const { product: p, options } = data;
  return (
    <>
      <Link href="/admin/products" className="text-link label">
        All products
      </Link>
      <header className="mt-6 flex flex-wrap items-center gap-4">
        <h1 className="font-display text-2xl md:text-3xl">{p.name}</h1>
        <span className={`px-2.5 py-1 text-sm font-medium ${p.status === "published" ? "bg-emerald/12 text-emerald-deep" : "bg-ink/8"}`}>
          {p.status === "published" ? "Shown in the shop" : "Hidden"}
        </span>
        {p.status === "published" && (
          <Link href={`/product/${p.slug}`} target="_blank" className="text-link label">
            View in the shop
          </Link>
        )}
      </header>
      {sp.new && (
        <p className="mt-4 border border-emerald/30 bg-emerald/5 p-4">
          Created. Add photos, set the stock for each size, then choose “Shown” and save when it is ready.
        </p>
      )}

      <div className="mt-10 space-y-14">
        <PhotoManager productId={p.id} images={p.images} />

        <section aria-labelledby="sizes-title">
          <h2 id="sizes-title" className="font-display text-xl">
            Sizes and stock
          </h2>
          <p className="mt-2 text-ink-soft">
            {p.sizes.length ? p.sizes.map((s) => `${s.size}: ${s.stock}`).join(" · ") : "No sizes yet."}{" "}
            <Link href={`/admin/stock?q=${encodeURIComponent(p.name)}`} className="text-link">
              Change stock
            </Link>
          </p>
          <div className="mt-4">
            <AddSizeForm productId={p.id} />
          </div>
        </section>

        <section aria-labelledby="details-title">
          <h2 id="details-title" className="font-display mb-6 text-xl">
            Details
          </h2>
          <ProductDetailsForm product={p} options={options} />
        </section>
      </div>
    </>
  );
}
