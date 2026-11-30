import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CollectionRowControls } from "@/components/admin/CollectionEditor";
import { AdminTitle } from "@/components/admin/ui";
import { CldImage } from "@/components/brand/CldImage";
import { getAdminCollections } from "@/lib/admin/merch";
import { cloudinaryEnabled } from "@/lib/cloudinary";

export const metadata: Metadata = { title: "Collections" };

export default function AdminCollectionsPage({ searchParams }: PageProps<"/admin/collections">) {
  return (
    <>
      <AdminTitle title="Collections" sub="Group pieces into collections, give each a colour, banner photo or film, and choose the order they appear in." />
      <Suspense fallback={<div className="h-96 animate-pulse bg-sand" aria-hidden="true" />}>
        <List searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function List({ searchParams }: { searchParams: PageProps<"/admin/collections">["searchParams"] }) {
  const [sp, collections] = await Promise.all([searchParams, getAdminCollections()]);
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-ink-soft">The order here is the order on the homepage and in the menu. Only shown collections appear.</p>
        <Link href="/admin/collections/new" className="btn">
          Add a collection
        </Link>
      </div>
      {sp.deleted && <p className="mt-6 border border-emerald/30 bg-emerald/5 p-4">Collection deleted. Its pieces are still in the shop.</p>}
      <ul className="mt-8 divide-y divide-ink/10 border-y border-ink/10">
        {collections.map((c, i) => (
          <li key={c.id} className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between">
            <Link href={`/admin/collections/${c.id}`} className="group flex min-w-0 items-center gap-4">
              <span className="relative block h-20 w-16 shrink-0 overflow-hidden border border-ink/10" style={{ background: c.themeHex ?? undefined }}>
                {c.banner && cloudinaryEnabled && <CldImage publicId={c.banner} alt="" sizes="4rem" className="object-contain object-bottom" />}
              </span>
              <span className="min-w-0">
                <span className="block font-medium group-hover:underline">{c.name}</span>
                <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-base text-ink-soft">
                  <span className={`px-2 py-0.5 text-sm font-medium ${c.shown ? "bg-emerald/12 text-emerald-deep" : "bg-ink/8 text-ink"}`}>{c.shown ? "Shown" : "Hidden"}</span>
                  <span>
                    {c.pieces === 1 ? "1 piece" : `${c.pieces} pieces`}
                    {c.pieces !== c.shownPieces && ` (${c.shownPieces} shown in the shop)`}
                  </span>
                  {c.hasFilm && <span>· Has a film</span>}
                  {!c.banner && !c.hasFilm && <span className="text-chestnut">· No banner yet</span>}
                </span>
              </span>
            </Link>
            <div className="flex items-center gap-3">
              <CollectionRowControls id={c.id} name={c.name} first={i === 0} last={i === collections.length - 1} />
              <Link href={`/admin/collections/${c.id}`} className="btn btn-outline h-11 min-h-0">
                Edit
              </Link>
            </div>
          </li>
        ))}
        {collections.length === 0 && <li className="py-10 text-center">No collections yet.</li>}
      </ul>
    </>
  );
}
