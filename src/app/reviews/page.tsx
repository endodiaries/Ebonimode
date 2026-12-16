import type { Metadata } from "next";
import Link from "next/link";
import { CldImage } from "@/components/brand/CldImage";
import { cloudinaryEnabled } from "@/lib/cloudinary";
import { getAllReviews } from "@/lib/data/reviews";

export const metadata: Metadata = {
  title: "Reviews",
  description: "What customers say about their Ebonímode pieces.",
  alternates: { canonical: "/reviews" },
};

const date = (iso: string) =>
  new Date(iso).toLocaleDateString("en-NG", {
    timeZone: "Africa/Lagos",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

function Stars({
  value,
  size = "text-base",
}: {
  value: number;
  size?: string;
}) {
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
      <section className="gutter pt-12 pb-12 text-center md:pt-20 md:pb-16">
        <h1 className="font-display text-3xl text-balance md:text-5xl">
          Reviews
        </h1>
        {count > 0 ? (
          <p className="mt-6 text-ink-soft">
            <Stars value={average} size="text-xl" />{" "}
            <span className="sr-only">Rated {average.toFixed(1)} out of 5</span>
            <span className="ml-2 tabular-nums">
              {average.toFixed(1)} from {count}{" "}
              {count === 1 ? "review" : "reviews"}
            </span>
          </p>
        ) : (
          <p className="mx-auto mt-6 max-w-[34rem] text-pretty text-ink-soft">
            What customers say about their Ebonímode pieces.
          </p>
        )}
      </section>
      {count === 0 && (
        <section aria-label="No reviews yet" className="gutter pb-20 md:pb-28">
          <div className="mx-auto max-w-[45rem] rounded-card bg-sand/50 px-6 py-12 text-center">
            <p className="text-pretty text-ink-soft">
              The first reviews will appear here once customers share them.
            </p>
            <p className="mt-6">
              <Link href="/shop" className="btn btn-outline">
                Shop all
              </Link>
            </p>
          </div>
        </section>
      )}
      {count > 0 && (
        <section className="gutter pb-20 md:pb-28">
          <div className="mx-auto grid max-w-[90rem] gap-12 lg:grid-cols-[14rem_minmax(0,1fr)]">
            <aside
              aria-label="Ratings"
              className="lg:sticky lg:top-28 lg:self-start"
            >
              <ul className="space-y-1 text-base">
                {[5, 4, 3, 2, 1].map((n) => (
                  <li key={n} className="flex justify-between gap-4">
                    <span>
                      {n} {n === 1 ? "star" : "stars"}
                    </span>
                    <span className="tabular-nums text-ink-soft">
                      {byStars[n - 1]}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-6 text-sm text-ink-soft">
                Every review is from a customer with an account, and is checked
                before it appears.
              </p>
            </aside>
            <ul className="divide-y divide-ink/15 border-y border-ink/15" data-reveal-children>
              {reviews.map((r) => (
                <li
                  key={r.id}
                  className="grid gap-5 py-8 sm:grid-cols-[minmax(0,1fr)_6rem]"
                >
                  <article>
                    <p className="flex flex-wrap items-center gap-3">
                      <Stars value={r.rating} />
                      <span className="sr-only">{r.rating} out of 5</span>
                      {r.verified && (
                        <span className="label text-emerald-deep">
                          Verified purchase
                        </span>
                      )}
                    </p>
                    {r.title && (
                      <h2 className="mt-3 text-lg font-semibold">{r.title}</h2>
                    )}
                    {r.body && (
                      <p className="mt-2 whitespace-pre-line text-pretty">
                        {r.body}
                      </p>
                    )}
                    <p className="mt-3 text-sm text-ink-soft">
                      {date(r.createdAt)}
                      {r.product && (
                        <>
                          {" · "}
                          <Link
                            href={`/product/${r.product.slug}`}
                            className="text-link"
                          >
                            {r.product.name}
                          </Link>
                        </>
                      )}
                    </p>
                    {r.reply && (
                      <div className="mt-4 rounded-card bg-sand/50 p-4">
                        <p className="font-semibold">Ebonímode replied</p>
                        <p className="mt-1 whitespace-pre-line">{r.reply}</p>
                      </div>
                    )}
                  </article>
                  {r.product?.image && cloudinaryEnabled && (
                    <Link
                      href={`/product/${r.product.slug}`}
                      tabIndex={-1}
                      aria-hidden="true"
                      className="card-studio relative hidden aspect-[2/3] overflow-hidden rounded-[6px] sm:block"
                    >
                      <CldImage
                        publicId={r.product.image}
                        alt=""
                        sizes="6rem"
                        className="object-contain object-bottom"
                      />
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
