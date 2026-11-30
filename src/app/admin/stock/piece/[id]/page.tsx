import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { StockSize } from "@/components/admin/StockSize";
import { HistoryList } from "@/components/admin/stock/HistoryList";
import { SizeSettingsForm } from "@/components/admin/stock/SizeSettingsForm";
import { CldImage } from "@/components/brand/CldImage";
import { getPieceStock } from "@/lib/admin/inventory";
import { cloudinaryEnabled } from "@/lib/cloudinary";

export const metadata: Metadata = { title: "Piece stock" };

export default function PieceStockPage({ params }: PageProps<"/admin/stock/piece/[id]">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse bg-sand" aria-hidden="true" />}>
      <Piece params={params} />
    </Suspense>
  );
}

async function Piece({ params }: Pick<PageProps<"/admin/stock/piece/[id]">, "params">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const data = await getPieceStock(id);
  if (!data) notFound();
  const { sizes, suppliers, history } = data;
  const first = sizes[0];
  return (
    <>
      <Link href="/admin/stock" className="text-link label">
        All stock
      </Link>
      <header className="mt-6 flex items-center gap-4">
        <span className="card-studio relative block h-20 w-14 shrink-0 overflow-hidden">
          {first.image && cloudinaryEnabled && <CldImage publicId={first.image} alt="" sizes="3.5rem" className="object-contain object-bottom" />}
        </span>
        <div>
          <h1 className="font-display text-2xl md:text-3xl">{first.productName}</h1>
          <p className="mt-1 text-ink-soft">
            {sizes.reduce((n, s) => n + s.stock, 0)} in stock ·{" "}
            <Link href={`/admin/products/${first.productId}`} className="text-link">
              Edit photos and details
            </Link>
          </p>
        </div>
      </header>

      <section aria-labelledby="levels-title" className="mt-10">
        <h2 id="levels-title" className="font-display text-xl">
          Stock
        </h2>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
          {sizes.map((s) => (
            <StockSize key={s.variantId} variantId={s.variantId} size={s.size} stock={s.stock} waiting={s.waiting} reorderLevel={s.reorderLevel} />
          ))}
        </div>
      </section>

      <section aria-labelledby="settings-title" className="mt-14">
        <h2 id="settings-title" className="font-display text-xl">
          Settings for each size
        </h2>
        {suppliers.length === 0 && (
          <p className="mt-2 text-base text-ink-soft">
            No suppliers yet.{" "}
            <Link href="/admin/stock/suppliers/new" className="text-link">
              Add a supplier
            </Link>{" "}
            to link sizes to who makes them.
          </p>
        )}
        <div className="mt-4">
          <SizeSettingsForm sizes={sizes} suppliers={suppliers} />
        </div>
      </section>

      <section aria-labelledby="history-title" className="mt-14">
        <h2 id="history-title" className="font-display text-xl">
          History
        </h2>
        <p className="mt-2 text-base text-ink-soft">The latest 200 changes for this piece.</p>
        <div className="mt-4">
          <HistoryList rows={history} showPiece={false} />
        </div>
      </section>
    </>
  );
}
