import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CollectionDetailsForm, CollectionMedia, CollectionPieces, DeleteCollection } from "@/components/admin/CollectionEditor";
import { getCollectionForEdit } from "@/lib/admin/merch";

export const metadata: Metadata = { title: "Edit collection" };

export default function EditCollectionPage({ params, searchParams }: PageProps<"/admin/collections/[id]">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse bg-sand" aria-hidden="true" />}>
      <Editor params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Editor({ params, searchParams }: Pick<PageProps<"/admin/collections/[id]">, "params" | "searchParams">) {
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const data = await getCollectionForEdit(id);
  if (!data) notFound();
  const { collection: c, pieces } = data;
  const byId = new Map(pieces.map((p) => [p.id, p]));
  const inCollection = c.pieceIds.flatMap((pid) => (byId.has(pid) ? [byId.get(pid)!] : []));
  const others = pieces.filter((p) => !c.pieceIds.includes(p.id));
  const piecePhotos = inCollection.flatMap((p) => (p.image ? [{ publicId: p.image, name: p.name }] : []));

  return (
    <>
      <Link href="/admin/collections" className="text-link label">
        All collections
      </Link>
      <header className="mt-6 flex flex-wrap items-center gap-4">
        <h1 className="font-display text-2xl md:text-3xl">{c.name}</h1>
        <span className={`px-2.5 py-1 text-sm font-medium ${c.shown ? "bg-emerald/12 text-emerald-deep" : "bg-ink/8"}`}>{c.shown ? "Shown on the site" : "Hidden"}</span>
        {c.shown && (
          <Link href={`/collections/${c.slug}`} target="_blank" className="text-link label">
            View on the site
          </Link>
        )}
      </header>
      {sp.new && (
        <p className="mt-4 border border-emerald/30 bg-emerald/5 p-4">
          Created. Add its pieces, choose a colour and a banner photo, then choose “Shown” and save when it is ready.
        </p>
      )}

      <div className="mt-10 space-y-14">
        <section aria-labelledby="pieces-title">
          <h2 id="pieces-title" className="font-display text-xl">
            Pieces in this collection
          </h2>
          <p className="mt-2 mb-5 text-ink-soft">Every colour of a style is its own piece; add each colour you want in the collection.</p>
          <CollectionPieces collectionId={c.id} inCollection={inCollection} others={others} />
        </section>

        <section aria-labelledby="media-title">
          <h2 id="media-title" className="font-display mb-5 text-xl">
            Banner
          </h2>
          <CollectionMedia c={c} piecePhotos={piecePhotos} />
        </section>

        <section aria-labelledby="details-title">
          <h2 id="details-title" className="font-display mb-6 text-xl">
            Details
          </h2>
          <CollectionDetailsForm c={c} />
        </section>

        <section className="border-t border-ink/10 pt-8">
          <DeleteCollection id={c.id} name={c.name} />
        </section>
      </div>
    </>
  );
}
