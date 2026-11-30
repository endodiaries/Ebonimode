import type { Metadata } from "next";
import Link from "next/link";
import { CldImage } from "@/components/brand/CldImage";
import { PageHeader } from "@/components/content/ContentPage";
import { cloudinaryEnabled } from "@/lib/cloudinary";
import { getJournalPosts } from "@/lib/data/journal";

export const metadata: Metadata = {
  title: "Journal",
  description: "Stories from the Ebonímode studio: how our pieces are made, the people behind them, and how to wear them.",
  alternates: { canonical: "/journal" },
};

const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("en-NG", { timeZone: "Africa/Lagos", day: "numeric", month: "long", year: "numeric" }) : "");

export default async function JournalPage() {
  const posts = await getJournalPosts();
  const [lead, ...rest] = posts;
  return (
    <>
      <PageHeader label="Journal" title="Stories from the studio" intro={<p>How our pieces are made, the people behind them, and how to wear them.</p>} />
      {!lead ? (
        <p className="gutter pb-24 text-center text-ink-soft">The first stories are being written.</p>
      ) : (
        <div className="gutter pb-16 md:pb-24">
          <div className="mx-auto max-w-[80rem]">
            <Link href={`/journal/${lead.slug}`} className="group grid gap-6 md:grid-cols-2 md:items-center md:gap-12">
              <span className="relative block aspect-[3/2] overflow-hidden bg-sand">
                {lead.cover && cloudinaryEnabled && <CldImage publicId={lead.cover} alt="" sizes="(min-width: 768px) 40rem, 100vw" priority className="object-cover transition-transform duration-[var(--dur-section)] group-hover:scale-[1.02]" />}
              </span>
              <span>
                <span className="label text-ink-soft">{day(lead.publishedAt)}</span>
                <span className="font-display mt-3 block text-2xl leading-tight md:text-3xl">{lead.title}</span>
                {lead.excerpt && <span className="mt-4 block text-pretty text-ink-soft">{lead.excerpt}</span>}
                <span className="text-link label mt-6 inline-block">Read the story</span>
              </span>
            </Link>
            {rest.length > 0 && (
              <ul className="mt-16 grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
                {rest.map((p) => (
                  <li key={p.slug}>
                    <Link href={`/journal/${p.slug}`} className="group block">
                      <span className="relative block aspect-[3/2] overflow-hidden bg-sand">
                        {p.cover && cloudinaryEnabled && <CldImage publicId={p.cover} alt="" sizes="(min-width: 1024px) 26rem, 50vw" className="object-cover transition-transform duration-[var(--dur-section)] group-hover:scale-[1.02]" />}
                      </span>
                      <span className="label mt-4 block text-ink-soft">{day(p.publishedAt)}</span>
                      <span className="mt-2 block text-lg leading-snug font-semibold group-hover:underline">{p.title}</span>
                      {p.excerpt && <span className="mt-2 block text-pretty text-ink-soft">{p.excerpt}</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </>
  );
}
