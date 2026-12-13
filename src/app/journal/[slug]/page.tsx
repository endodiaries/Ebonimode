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
    <article className="pb-16 md:pb-24">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <header className="gutter pt-12 pb-10 text-center md:pt-20">
        <nav aria-label="Breadcrumb" className="label text-ink-soft">
          <Link href="/journal" className="tap hover:text-ink">
            Journal
          </Link>
        </nav>
        <h1 className="font-display mx-auto mt-5 max-w-3xl text-3xl text-balance md:text-5xl">{post.title}</h1>
        {date && (
          <p className="mt-5 text-ink-soft">
            <time dateTime={post.publishedAt ?? undefined}>{date}</time>
          </p>
        )}
      </header>
      {post.cover && cloudinaryEnabled && (
        <div className="gutter">
          <div className="relative mx-auto aspect-[3/2] max-w-[64rem] overflow-hidden bg-sand">
            <CldImage publicId={post.cover} alt="" sizes="(min-width: 1024px) 64rem, 100vw" priority className="object-cover" />
          </div>
        </div>
      )}
      <div className="gutter pt-10 md:pt-14">
        <div className="mx-auto max-w-2xl text-[1.0625rem] leading-relaxed">
          {post.excerpt && <p className="font-editorial mb-8 text-xl leading-snug md:text-2xl">{post.excerpt}</p>}
          <Markup text={post.body} />
          <p className="mt-14 flex flex-wrap gap-x-10 gap-y-4 border-t border-ink/10 pt-8">
            <Link href="/journal" className="text-link label">
              More stories
            </Link>
            <Link href="/shop" className="text-link label">
              Shop the collection
            </Link>
          </p>
        </div>
      </div>
    </article>
  );
}
