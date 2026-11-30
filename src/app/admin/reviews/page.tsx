import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ReviewCard } from "@/components/admin/ReviewCard";
import { AdminTitle } from "@/components/admin/ui";
import { getAdminReviews, getReviewCounts, type ReviewStatus } from "@/lib/admin/shop";

export const metadata: Metadata = { title: "Reviews" };

const TABS: { key: ReviewStatus; label: string }[] = [
  { key: "pending", label: "Waiting" },
  { key: "approved", label: "On the site" },
  { key: "rejected", label: "Rejected" },
];

export default function ReviewsPage({ searchParams }: PageProps<"/admin/reviews">) {
  return (
    <>
      <AdminTitle title="Reviews" sub="Customers’ reviews appear on the site only after you approve them. Approving also checks whether the reviewer bought the piece." />
      <Suspense fallback={<div className="h-96 animate-pulse bg-sand" aria-hidden="true" />}>
        <List searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function List({ searchParams }: { searchParams: PageProps<"/admin/reviews">["searchParams"] }) {
  const sp = await searchParams;
  const tab = TABS.find((t) => t.key === sp.tab)?.key ?? "pending";
  const [reviews, counts] = await Promise.all([getAdminReviews(tab), getReviewCounts()]);
  return (
    <>
      <nav aria-label="Review status" className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={`/admin/reviews?tab=${t.key}`}
            aria-current={t.key === tab ? "page" : undefined}
            className={`flex h-11 items-center gap-2 border px-4 text-base ${t.key === tab ? "border-emerald bg-emerald/10 text-emerald-deep" : "border-ink/20 hover:border-ink"}`}
          >
            {t.label} <span className="tabular-nums text-ink-soft">{counts[t.key]}</span>
          </Link>
        ))}
      </nav>
      {reviews.length === 0 ? (
        <p className="mt-10 text-ink-soft">{tab === "pending" ? "No reviews waiting. New reviews from customers will appear here." : "Nothing here."}</p>
      ) : (
        <div className="mt-4 border-t border-ink/10">
          {reviews.map((r) => (
            <ReviewCard key={`${r.id}-${r.status}`} r={r} />
          ))}
        </div>
      )}
    </>
  );
}
