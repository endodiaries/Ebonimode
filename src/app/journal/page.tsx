import type { Metadata } from "next";
import Link from "next/link";
import { CldImage } from "@/components/brand/CldImage";
import { RevealObserver } from "@/components/motion/RevealObserver";
import { cloudinaryEnabled } from "@/lib/cloudinary";
import { getJournalPosts } from "@/lib/data/journal";

export const metadata: Metadata = {
  title: "Journal",
  description: "Stories from the Ebonímode studio: how our pieces are made, the people behind them, and how to wear them.",
  alternates: { canonical: "/journal" },
};

const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("en-NG", { timeZone: "Africa/Lagos", day: "numeric", month: "long", year: "numeric" }) : "");

/**
 * After neimil.com (owner, 15 Dec 2026): three tall rounded photos to a row, each story's
 * title centred beneath it. Covers are full-body portraits, shown whole in 2:3.
 */
export default async function JournalPage() {
  const posts = await getJournalPosts();
  return (
    <div className="gutter pt-6 pb-24 md:pt-10">
      <div className="mx-auto max-w-[90rem]">
        <h1 className="font-display text-3xl text-balance md:text-5xl">Journal</h1>
        {posts.length === 0 ? (
          <div className="mt-8 border-t border-ink/10 pt-10 md:mt-12">
            <p className="text-pretty text-ink-soft">The first stories are being written.</p>
            <Link href="/collections" className="text-link label mt-4 inline-block">
              Explore the collections
            </Link>
          </div>
        ) : (
          <ul className="mt-8 grid gap-x-3 gap-y-10 sm:grid-cols-2 md:mt-12 lg:grid-cols-3">
            {posts.map((p, i) => (
              <li key={p.slug} data-reveal style={{ "--i": i } as React.CSSProperties}>
                <Link href={`/journal/${p.slug}`} className="group block text-center">
                  <span className="relative block aspect-[2/3] overflow-hidden rounded-card bg-sand">
                    {p.cover && cloudinaryEnabled && (
                      <span className="absolute inset-0 transition-transform duration-[900ms] ease-entrance group-hover:scale-[1.03]">
                        <CldImage publicId={p.cover} alt="" sizes="(min-width: 1024px) 30vw, (min-width: 640px) 48vw, 92vw" priority={i < 3} className="object-cover" />
                      </span>
                    )}
                  </span>
                  <span className="font-display mt-5 block text-xl text-balance md:text-2xl">{p.title}</span>
                  {p.publishedAt && (
                    <time dateTime={p.publishedAt} className="mt-2 block text-sm text-ink-soft tabular-nums">
                      {day(p.publishedAt)}
                    </time>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
      <RevealObserver />
    </div>
  );
}
