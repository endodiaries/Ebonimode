import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LookRowControls } from "@/components/admin/LookEditor";
import { AdminTitle } from "@/components/admin/ui";
import { CldImage } from "@/components/brand/CldImage";
import { getAdminLooks } from "@/lib/admin/catalogue";
import { cloudinaryEnabled } from "@/lib/cloudinary";

export const metadata: Metadata = { title: "Shop the Look" };

export default function LooksPage({ searchParams }: PageProps<"/admin/looks">) {
  return (
    <>
      <AdminTitle title="Shop the Look" sub="Campaign photos with tappable tags on each piece. The first shown look is on the homepage; tagged pieces also suggest each other on product pages." />
      <Suspense fallback={<div className="h-64 animate-pulse bg-sand" aria-hidden="true" />}>
        <List searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function List({ searchParams }: { searchParams: PageProps<"/admin/looks">["searchParams"] }) {
  const [sp, looks] = await Promise.all([searchParams, getAdminLooks()]);
  const firstShown = looks.find((l) => l.shown)?.id;
  return (
    <>
      <div className="flex justify-end">
        <Link href="/admin/looks/new" className="btn">
          Add a look
        </Link>
      </div>
      {sp.deleted && <p className="mt-6 border border-emerald/30 bg-emerald/5 p-4">Look deleted.</p>}
      <ul className="mt-8 divide-y divide-ink/10 border-y border-ink/10">
        {looks.map((l, i) => (
          <li key={l.id} className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between">
            <Link href={`/admin/looks/${l.id}`} className="group flex min-w-0 items-center gap-4">
              <span className="relative block h-20 w-16 shrink-0 overflow-hidden bg-sand">
                {cloudinaryEnabled && !l.image.startsWith("placeholder/") && <CldImage publicId={l.image} alt="" sizes="4rem" crop={{ ratio: 5 / 4, gravity: "auto" }} className="object-cover" />}
              </span>
              <span className="min-w-0">
                <span className="block font-medium group-hover:underline">{l.title}</span>
                <span className="mt-1 flex flex-wrap items-center gap-2 text-base text-ink-soft">
                  <span className={`px-2 py-0.5 text-sm font-medium ${l.shown ? "bg-emerald/12 text-emerald-deep" : "bg-ink/8 text-ink"}`}>{l.shown ? "Shown" : "Hidden"}</span>
                  {l.id === firstShown && <span className="text-emerald-deep">On the homepage</span>}
                  <span>
                    {l.hotspots} {l.hotspots === 1 ? "piece" : "pieces"} tagged
                  </span>
                  {l.image.startsWith("placeholder/") && <span className="text-chestnut">No photo yet</span>}
                </span>
              </span>
            </Link>
            <div className="flex items-center gap-3">
              <LookRowControls id={l.id} title={l.title} first={i === 0} last={i === looks.length - 1} />
              <Link href={`/admin/looks/${l.id}`} className="btn btn-outline h-11 min-h-0">
                Edit
              </Link>
            </div>
          </li>
        ))}
        {looks.length === 0 && <li className="py-10 text-center">No looks yet.</li>}
      </ul>
    </>
  );
}
