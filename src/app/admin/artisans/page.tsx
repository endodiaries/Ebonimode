import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArtisanRowControls } from "@/components/admin/ArtisanEditor";
import { AdminTitle } from "@/components/admin/ui";
import { CldImage } from "@/components/brand/CldImage";
import { getAdminArtisans } from "@/lib/admin/content";
import { cloudinaryEnabled } from "@/lib/cloudinary";

export const metadata: Metadata = { title: "Artisans" };

export default function ArtisansAdminPage({ searchParams }: PageProps<"/admin/artisans">) {
  return (
    <>
      <AdminTitle title="Artisans" sub="The makers behind your pieces. Profiles you show appear on the Artisans page, and their pieces say “Made by” in Fabric & care." />
      <Suspense fallback={<div className="h-64 animate-pulse bg-sand" aria-hidden="true" />}>
        <List searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function List({ searchParams }: { searchParams: PageProps<"/admin/artisans">["searchParams"] }) {
  const [sp, list] = await Promise.all([searchParams, getAdminArtisans()]);
  return (
    <>
      <div className="flex justify-end">
        <Link href="/admin/artisans/new" className="btn">
          Add an artisan
        </Link>
      </div>
      {sp.deleted && <p className="mt-6 border border-emerald/30 bg-emerald/5 p-4">Profile deleted.</p>}
      <ul className="mt-8 divide-y divide-ink/10 border-y border-ink/10">
        {list.map((a, i) => (
          <li key={a.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
            <Link href={`/admin/artisans/${a.id}`} className="group flex items-center gap-4">
              <span className="relative block h-16 w-14 shrink-0 overflow-hidden bg-sand">{a.photo && cloudinaryEnabled && <CldImage publicId={a.photo} alt="" sizes="3.5rem" className="object-cover" />}</span>
              <span>
                <span className="block font-medium group-hover:underline">{a.name}</span>
                <span className="mt-1 flex flex-wrap items-center gap-2 text-sm text-ink-soft">
                  <span className={`px-2 py-0.5 font-medium ${a.shown ? "bg-emerald/12 text-emerald-deep" : "bg-ink/8 text-ink"}`}>{a.shown ? "Shown" : "Hidden"}</span>
                  {a.craft && <span>{a.craft}</span>}
                  <span>
                    · {a.pieces} {a.pieces === 1 ? "piece" : "pieces"}
                  </span>
                </span>
              </span>
            </Link>
            <div className="flex items-center gap-3">
              <ArtisanRowControls id={a.id} name={a.name} first={i === 0} last={i === list.length - 1} />
              <Link href={`/admin/artisans/${a.id}`} className="btn btn-outline h-11 min-h-0">
                Edit
              </Link>
            </div>
          </li>
        ))}
        {list.length === 0 && <li className="py-10 text-center">No artisans yet.</li>}
      </ul>
    </>
  );
}
