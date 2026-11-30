import type { Metadata } from "next";
import { Suspense } from "react";
import { CategoryRow, NewCategoryForm } from "@/components/admin/CategoryForms";
import { AdminTitle } from "@/components/admin/ui";
import { getAdminCategories, type AdminCategory } from "@/lib/admin/catalogue";

export const metadata: Metadata = { title: "Categories" };

export default function CategoriesPage() {
  return (
    <>
      <AdminTitle title="Categories" sub="The kinds of pieces shoppers browse by (Dresses, Shirts…), in the menu and in Shop by category. Put a piece in a category on its product page." />
      <Suspense fallback={<div className="h-96 animate-pulse bg-sand" aria-hidden="true" />}>
        <List />
      </Suspense>
    </>
  );
}

async function List() {
  const cats = await getAdminCategories();
  const groups: { key: string; title: string; items: AdminCategory[] }[] = [
    { key: "women", title: "Women", items: cats.filter((c) => c.department === "women") },
    { key: "men", title: "Men", items: cats.filter((c) => c.department === "men") },
    { key: "shared", title: "For everyone", items: cats.filter((c) => c.department === null || c.department === "unisex") },
  ];
  return (
    <>
      <p className="mb-8 text-base text-ink-soft">The order in each list is the order in the menu. A category’s web address stays the same when you rename it, so links keep working.</p>
      {groups.map((g) => (
        <section key={g.key} aria-labelledby={`cat-${g.key}`} className="mb-12">
          <h2 id={`cat-${g.key}`} className="font-display text-xl">
            {g.title}
          </h2>
          <ul className="mt-2 divide-y divide-ink/10 border-y border-ink/10">
            {g.items.map((c, i) => (
              <CategoryRow key={`${c.id}-${c.name}-${c.department}-${c.inMenu}`} c={c} first={i === 0} last={i === g.items.length - 1} />
            ))}
            {g.items.length === 0 && <li className="py-6 text-ink-soft">None yet.</li>}
          </ul>
        </section>
      ))}
      <section aria-labelledby="cat-new" className="border border-dashed border-ink/25 p-4 md:p-6">
        <h2 id="cat-new" className="font-display mb-4 text-xl">
          Add a category
        </h2>
        <NewCategoryForm />
      </section>
    </>
  );
}
