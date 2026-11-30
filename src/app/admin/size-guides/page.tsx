import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AddGuide, GuideEditor } from "@/components/admin/GuideEditor";
import { AdminTitle } from "@/components/admin/ui";
import { getAdminGuides } from "@/lib/admin/catalogue";

export const metadata: Metadata = { title: "Size guides" };

export default function SizeGuidesPage({ searchParams }: PageProps<"/admin/size-guides">) {
  return (
    <>
      <AdminTitle title="Size guides" sub="The measurement charts on the Size guide page and on every product page. The first guide in each list is the one product pages and the size finder use." />
      <Suspense fallback={<div className="h-96 animate-pulse bg-sand" aria-hidden="true" />}>
        <Guides searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Guides({ searchParams }: { searchParams: PageProps<"/admin/size-guides">["searchParams"] }) {
  const [sp, guides] = await Promise.all([searchParams, getAdminGuides()]);
  return (
    <>
      {sp.deleted && <p className="mb-6 border border-emerald/30 bg-emerald/5 p-4">Guide deleted.</p>}
      <p className="mb-8 text-base text-ink-soft">
        Unisex pieces use the women’s guide when their sizes are numbers (8, 10…) and the men’s guide when they are letters (S, M…).{" "}
        <Link href="/size-guide" target="_blank" className="text-link">
          See the Size guide page
        </Link>
      </p>
      {(["women", "men"] as const).map((dept) => {
        const list = guides.filter((g) => g.department === dept);
        return (
          <section key={dept} aria-labelledby={`dept-${dept}`} className="mb-14">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 id={`dept-${dept}`} className="font-display text-xl">
                {dept === "women" ? "Women" : "Men"}
              </h2>
              <AddGuide department={dept} />
            </div>
            <div className="space-y-6">
              {list.map((g, i) => (
                <GuideEditor key={`${g.id}-${g.sortOrder}`} guide={g} first={i === 0} last={i === list.length - 1} isMain={i === 0} />
              ))}
              {list.length === 0 && <p className="border border-dashed border-ink/25 p-6 text-center">No guide yet: {dept === "women" ? "women’s" : "men’s"} product pages show no size chart.</p>}
            </div>
          </section>
        );
      })}
    </>
  );
}
