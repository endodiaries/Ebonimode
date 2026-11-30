import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getArtisanUploadTicket, setArtisanPhoto } from "@/app/admin/artisans/actions";
import { ArtisanForm, DeleteArtisan } from "@/components/admin/ArtisanEditor";
import { PhotoField } from "@/components/admin/PhotoField";
import { getArtisanForEdit } from "@/lib/admin/content";

export const metadata: Metadata = { title: "Edit artisan" };

export default function EditArtisanPage({ params, searchParams }: PageProps<"/admin/artisans/[id]">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse bg-sand" aria-hidden="true" />}>
      <Editor params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Editor({ params, searchParams }: Pick<PageProps<"/admin/artisans/[id]">, "params" | "searchParams">) {
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const data = await getArtisanForEdit(id);
  if (!data) notFound();
  const { artisan, pieces } = data;
  return (
    <>
      <Link href="/admin/artisans" className="text-link label">
        All artisans
      </Link>
      <header className="mt-6 flex flex-wrap items-center gap-4">
        <h1 className="font-display text-2xl md:text-3xl">{artisan.name}</h1>
        <span className={`px-2.5 py-1 text-sm font-medium ${artisan.shown ? "bg-emerald/12 text-emerald-deep" : "bg-ink/8"}`}>{artisan.shown ? "Shown" : "Hidden"}</span>
      </header>
      {sp.new && <p className="mt-4 border border-emerald/30 bg-emerald/5 p-4">Added, hidden. Add their photo and story, tick the pieces they made, then choose Shown and save.</p>}
      <div className="mt-10 space-y-12">
        <PhotoField id={artisan.id} current={artisan.photo} label="Portrait" help="A photo of them at work, with their permission." frame="aspect-[4/5]" getTicket={getArtisanUploadTicket} save={setArtisanPhoto} />
        <ArtisanForm key={artisan.id} artisan={artisan} pieces={pieces} />
      </div>
      <section className="mt-14 border-t border-ink/10 pt-8">
        <DeleteArtisan id={artisan.id} name={artisan.name} />
      </section>
    </>
  );
}
