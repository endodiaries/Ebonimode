import type { Metadata } from "next";
import Link from "next/link";
import { CldImage } from "@/components/brand/CldImage";
import { PageHeader } from "@/components/content/ContentPage";
import { cloudinaryEnabled } from "@/lib/cloudinary";
import { getAllReviews } from "@/lib/data/reviews";

export const metadata: Metadata = {
  title: "Reviews",
  description: "What customers say about their Ebonímode pieces.",
  alternates: { canonical: "/reviews" },
};

const date = (iso: string) => new Date(iso).toLocaleDateString("en-NG", { timeZone: "Africa/Lagos", day: "numeric", month: "long", year: "numeric" });

function Stars({ value, size = "text-base" }: { value: number; size?: string }) {
  const full = Math.round(value);
  return (
    <span aria-hidden="true" className={`${size} tracking-[0.15em]`}>
      {"★".repeat(full)}
      <span className="text-ink/20">{"★".repeat(5 - full)}</span>
    </span>
  );
}

/** Every approved review. Shown in the menu only once real reviews exist. */
export default async function ReviewsPage() {
  const { count, average, byStars, reviews } = await getAllReviews();
  return (
    <>
      <PageHeader
        label="Reviews"
        title="Let customers speak for us"
        intro={
          count > 0 ? (
            <p>
              <Stars value={average} size="text-xl" /> <span className="sr-only">Rated {average.toFixed(1)} out of 5</span>
              <span className="ml-2">
                {average.toFixed(1)} from {count} {count === 1 ? "review" : "reviews"}
              </span>
            </p>
          ) : (
            <p>Reviews from customers will appear here.</p>
          )
        }
      />
      {count > 0 && (
        <section className="gutter pb-16 md:pb-24">
          <div className="mx-auto grid max-w-[70rem] gap-12 lg:grid-cols-[14rem_minmax(0,1fr)]">
            <aside aria-label="Ratings" className="lg:sticky lg:top-28 lg:self-start">
              <ul className="space-y-1 text-base">
                {[5, 4, 3, 2, 1].map((n) => (
                  <li key={n} className="flex justify-between gap-4">
                    <span>
                      {n} {n === 1 ? "star" : "stars"}
                    </span>
                    <span className="tabular-nums text-ink-soft">{byStars[n - 1]}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-6 text-sm text-ink-soft">Every review is from a customer with an account, and is checked before it appears.</p>
            </aside>
            <ul className="divide-y divide-ink/10 border-y border-ink/10">
              {reviews.map((r) => (
                <li key={r.id} className="grid gap-5 py-8 sm:grid-cols-[minmax(0,1fr)_6rem]">
                  <article>
                    <p className="flex flex-wrap items-center gap-3">
                      <Stars value={r.rating} />
                      <span className="sr-only">{r.rating} out of 5</span>
                      {r.verified && <span className="label text-emerald-deep">Verified purchase</span>}
                    </p>
                    {r.title && <h2 className="mt-3 text-lg font-semibold">{r.title}</h2>}
                    {r.body && <p className="mt-2 whitespace-pre-line text-pretty">{r.body}</p>}
                    <p className="mt-3 text-sm text-ink-soft">
                      {date(r.createdAt)}
                      {r.product && (
                        <>
                          {" · "}
                          <Link href={`/product/${r.product.slug}`} className="text-link">
                            {r.product.name}
                          </Link>
                        </>
                      )}
                    </p>
                    {r.reply && (
                      <div className="mt-4 border-l-2 border-ink/20 pl-4">
                        <p className="label text-ink-soft">Ebonímode replied</p>
                        <p className="mt-1 whitespace-pre-line">{r.reply}</p>
                      </div>
                    )}
                  </article>
                  {r.product?.image && cloudinaryEnabled && (
                    <Link href={`/product/${r.product.slug}`} tabIndex={-1} aria-hidden="true" className="card-studio relative hidden aspect-[2/3] overflow-hidden sm:block">
                      <CldImage publicId={r.product.image} alt="" sizes="6rem" className="object-contain object-bottom" />
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </>
  );
}
