import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DeleteLook, HotspotEditor, LookDetailsForm } from "@/components/admin/LookEditor";
import { getLookForEdit } from "@/lib/admin/catalogue";

export const metadata: Metadata = { title: "Edit look" };

export default function EditLookPage({ params, searchParams }: PageProps<"/admin/looks/[id]">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse bg-sand" aria-hidden="true" />}>
      <Editor params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Editor({ params, searchParams }: Pick<PageProps<"/admin/looks/[id]">, "params" | "searchParams">) {
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const data = await getLookForEdit(id);
  if (!data) notFound();
  const { look, pieces, collections, first } = data;
  return (
    <>
      <Link href="/admin/looks" className="text-link label">
        All looks
      </Link>
      <header className="mt-6 flex flex-wrap items-center gap-4">
        <h1 className="font-display text-2xl md:text-3xl">{look.title}</h1>
        <span className={`px-2.5 py-1 text-sm font-medium ${look.shown ? "bg-emerald/12 text-emerald-deep" : "bg-ink/8"}`}>{look.shown ? "Shown" : "Hidden"}</span>
        {first && <span className="text-emerald-deep">On the homepage</span>}
      </header>
      {sp.new && <p className="mt-4 border border-emerald/30 bg-emerald/5 p-4">Created, hidden. Upload the photo, tag the pieces, then choose “Shown” and save.</p>}
      <section aria-label="Photo and tags" className="mt-10">
        <HotspotEditor key={`${look.image}-${look.hotspots.length}`} look={look} pieces={pieces} />
      </section>
      <section aria-labelledby="ld-title-h" className="mt-14">
        <h2 id="ld-title-h" className="font-display mb-6 text-xl">
          Details
        </h2>
        <LookDetailsForm look={look} collections={collections} />
      </section>
      <section className="mt-14 border-t border-ink/10 pt-8">
        <DeleteLook id={look.id} title={look.title} />
      </section>
    </>
  );
}
