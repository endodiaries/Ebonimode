import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getPostUploadTicket, setPostCover } from "@/app/admin/journal/actions";
import { DeletePost, PostForm } from "@/components/admin/JournalEditor";
import { PhotoField } from "@/components/admin/PhotoField";
import { getPostForEdit } from "@/lib/admin/content";

export const metadata: Metadata = { title: "Edit story" };

export default function EditPostPage({ params, searchParams }: PageProps<"/admin/journal/[id]">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse bg-sand" aria-hidden="true" />}>
      <Editor params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Editor({ params, searchParams }: Pick<PageProps<"/admin/journal/[id]">, "params" | "searchParams">) {
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const post = await getPostForEdit(id);
  if (!post) notFound();
  return (
    <>
      <Link href="/admin/journal" className="text-link label">
        All stories
      </Link>
      <header className="mt-6 flex flex-wrap items-center gap-4">
        <h1 className="font-display text-2xl md:text-3xl">{post.title}</h1>
        <span className={`px-2.5 py-1 text-sm font-medium ${post.published ? "bg-emerald/12 text-emerald-deep" : "bg-ink/8"}`}>{post.published ? "Published" : "Draft"}</span>
        {post.published && (
          <Link href={`/journal/${post.slug}`} target="_blank" className="text-link label">
            View on the site
          </Link>
        )}
      </header>
      {sp.new && <p className="mt-4 border border-emerald/30 bg-emerald/5 p-4">Created as a draft. Add a cover photo, write the story, then choose Published and save.</p>}
      <div className="mt-10 space-y-12">
        <PhotoField id={post.id} current={post.cover} label="Cover photo" help="Shown at the top of the story and on the Journal page. Landscape photos work best." frame="aspect-[3/2]" getTicket={getPostUploadTicket} save={setPostCover} />
        <PostForm key={post.id} post={post} />
      </div>
      <section className="mt-14 border-t border-ink/10 pt-8">
        <DeletePost id={post.id} title={post.title} />
      </section>
    </>
  );
}
