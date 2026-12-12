import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DeleteSlide, SlideForm, SlidePhotos } from "@/components/admin/SlideEditor";
import { getSlideForEdit } from "@/lib/admin/merch";

export const metadata: Metadata = { title: "Edit slide" };

export default function EditSlidePage({ params, searchParams }: PageProps<"/admin/hero/[id]">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse bg-sand" aria-hidden="true" />}>
      <Editor params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Editor({ params, searchParams }: Pick<PageProps<"/admin/hero/[id]">, "params" | "searchParams">) {
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const data = await getSlideForEdit(id);
  if (!data) notFound();
  const pieceName = data.options.pieces.find((p) => p.id === data.slide.productId)?.name;
  return (
    <>
      <Link href="/admin/hero" className="text-link label">
        All slides
      </Link>
      <header className="mt-6 flex flex-wrap items-center gap-4">
        <h1 className="font-display text-2xl md:text-3xl">{pieceName ? `Slide: ${pieceName}` : data.slide.photos.length ? "Photo slide" : "Slide"}</h1>
        <span className={`px-2.5 py-1 text-sm font-medium ${data.slide.on ? "bg-emerald/12 text-emerald-deep" : "bg-ink/8"}`}>{data.slide.on ? "On" : "Off"}</span>
        <Link href="/" target="_blank" className="text-link label">
          View the homepage
        </Link>
      </header>
      {sp.new && (
        <p className="mt-4 border border-emerald/30 bg-emerald/5 p-4">
          {data.slide.photos.length || !data.slide.productId ? "Created, switched off. Add its photos, choose a collection or department, then switch it on and save." : "Created, switched off. Write a headline, choose a colour, then switch it on and save."}
        </p>
      )}
      <div className="mt-10">
        <SlidePhotos id={data.slide.id} photos={data.slide.photos} widePhoto={data.slide.widePhoto} />
      </div>
      <div className="mt-10">
        <SlideForm key={`${data.slide.productId}-${data.slide.image}-${data.slide.photos.join()}`} slide={data.slide} options={data.options} />
      </div>
      <section className="mt-14 border-t border-ink/10 pt-8">
        <DeleteSlide id={data.slide.id} />
      </section>
    </>
  );
}
