import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CldImage } from "@/components/brand/CldImage";
import { cldImage, cloudinaryEnabled } from "@/lib/cloudinary";
import { Markup, plainText } from "@/lib/content/markup";
import { getJournalPosts } from "@/lib/data/journal";
import { BRAND_NAME, siteUrl } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

const find = async (slug: string) => (await getJournalPosts()).find((p) => p.slug === slug) ?? null;
const describe = (p: { seoDescription: string | null; excerpt: string | null; body: string }) => p.seoDescription ?? p.excerpt ?? plainText(p.body).slice(0, 160);

export async function generateStaticParams() {
  const slugs = (await getJournalPosts()).map((p) => p.slug);
  return (slugs.length ? slugs : ["_"]).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await find((await params).slug);
  if (!post) return { title: "Story not found" };
  const image = post.cover && cloudinaryEnabled ? cldImage(post.cover, { width: 1200, height: 630, crop: "fill", gravity: "auto" }) : undefined;
  return {
    title: post.seoTitle ?? post.title,
    description: describe(post),
    alternates: { canonical: `/journal/${post.slug}` },
    openGraph: { type: "article", title: post.title, description: describe(post), publishedTime: post.publishedAt ?? undefined, images: image ? [image] : undefined },
  };
}

export default async function JournalPostPage({ params }: Props) {
  const post = await find((await params).slug);
  if (!post) notFound();
  const date = post.publishedAt ? new Date(post.publishedAt).toLocaleDateString("en-NG", { timeZone: "Africa/Lagos", day: "numeric", month: "long", year: "numeric" }) : "";
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: describe(post),
    datePublished: post.publishedAt ?? undefined,
    image: post.cover && cloudinaryEnabled ? cldImage(post.cover, { width: 1200 }) : undefined,
    mainEntityOfPage: `${siteUrl}/journal/${post.slug}`,
    author: { "@type": "Organization", name: BRAND_NAME, url: siteUrl },
    publisher: { "@type": "Organization", name: BRAND_NAME, logo: { "@type": "ImageObject", url: `${siteUrl}/brand/ebonimode-logo.png` } },
  };
  return (
    <article className="pt-10 pb-16 md:pt-16 md:pb-24">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <nav aria-label="Breadcrumb" className="gutter">
        <ol className="label flex flex-wrap justify-center gap-x-2 gap-y-1 text-ink-soft">
          <li>
            <Link href="/" className="tap hover:text-ink">
              Home
            </Link>
            <span aria-hidden="true"> /</span>
          </li>
          <li>
            <Link href="/journal" className="tap hover:text-ink">
              Journal
            </Link>
            <span aria-hidden="true"> /</span>
          </li>
          <li aria-current="page" className="text-ink">
            {post.title}
          </li>
        </ol>
      </nav>
      <header className="gutter pt-10 pb-10 text-center md:pt-14 md:pb-14">
        <h1 className="font-display mx-auto max-w-[24ch] text-4xl text-balance md:text-6xl">{post.title}</h1>
        {date && (
          <p className="mt-4 text-ink-soft tabular-nums">
            <time dateTime={post.publishedAt ?? undefined}>{date}</time>
          </p>
        )}
      </header>
      {post.cover && cloudinaryEnabled && (
        <div className="gutter">
          {/* Full body, shown whole: a 2:3 portrait, never taller than the screen. */}
          <div className="relative mx-auto aspect-[2/3] w-full max-w-[min(40rem,calc((100svh-6rem)*2/3))] overflow-hidden rounded-card bg-sand">
            <CldImage publicId={post.cover} alt="" sizes="(min-width: 768px) 40rem, 100vw" priority className="object-cover" />
          </div>
        </div>
      )}
      <div className="gutter pt-10 md:pt-14">
        <div className="mx-auto max-w-[45rem] text-pretty [&_p]:mb-6">
          {post.excerpt && <p className="font-display text-xl leading-snug text-balance md:text-2xl">{post.excerpt}</p>}
          <Markup text={post.body} />
          <div className="mt-12 flex flex-col items-center gap-6 border-t border-ink/10 pt-10">
            <Link href="/journal" className="btn btn-outline gap-3">
              <span aria-hidden="true">‹</span> Back to journal
            </Link>
            <Link href="/collections" className="text-link label">
              Explore the collections
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
