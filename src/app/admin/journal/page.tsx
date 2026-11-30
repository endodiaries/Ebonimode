import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminTitle } from "@/components/admin/ui";
import { CldImage } from "@/components/brand/CldImage";
import { getAdminPosts } from "@/lib/admin/content";
import { cloudinaryEnabled } from "@/lib/cloudinary";

export const metadata: Metadata = { title: "Journal" };
const day = (iso: string) => new Date(iso).toLocaleDateString("en-NG", { timeZone: "Africa/Lagos", day: "numeric", month: "short", year: "numeric" });

export default function JournalAdminPage({ searchParams }: PageProps<"/admin/journal">) {
  return (
    <>
      <AdminTitle title="Journal" sub="Stories from the studio: how pieces are made, the people behind them, how to wear them. The Journal appears on the site once a story is published." />
      <Suspense fallback={<div className="h-64 animate-pulse bg-sand" aria-hidden="true" />}>
        <List searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function List({ searchParams }: { searchParams: PageProps<"/admin/journal">["searchParams"] }) {
  const [sp, posts] = await Promise.all([searchParams, getAdminPosts()]);
  return (
    <>
      <div className="flex justify-end">
        <Link href="/admin/journal/new" className="btn">
          Write a story
        </Link>
      </div>
      {sp.deleted && <p className="mt-6 border border-emerald/30 bg-emerald/5 p-4">Story deleted.</p>}
      <ul className="mt-8 divide-y divide-ink/10 border-y border-ink/10">
        {posts.map((p) => (
          <li key={p.id}>
            <Link href={`/admin/journal/${p.id}`} className="flex items-center gap-4 py-4 hover:bg-white/60 sm:px-2">
              <span className="relative block h-14 w-20 shrink-0 overflow-hidden bg-sand">{p.cover && cloudinaryEnabled && <CldImage publicId={p.cover} alt="" sizes="5rem" className="object-cover" />}</span>
              <span className="min-w-0">
                <span className="block font-medium">{p.title}</span>
                <span className="mt-1 flex flex-wrap items-center gap-2 text-sm text-ink-soft">
                  <span className={`px-2 py-0.5 font-medium ${p.published ? "bg-emerald/12 text-emerald-deep" : "bg-ink/8 text-ink"}`}>{p.published ? "Published" : "Draft"}</span>
                  {p.published && p.publishedAt ? day(p.publishedAt) : `Started ${day(p.createdAt)}`}
                </span>
              </span>
            </Link>
          </li>
        ))}
        {posts.length === 0 && <li className="py-10 text-center">No stories yet.</li>}
      </ul>
    </>
  );
}
