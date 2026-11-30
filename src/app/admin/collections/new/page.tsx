import type { Metadata } from "next";
import Link from "next/link";
import { NewCollectionForm } from "@/components/admin/CollectionEditor";
import { AdminTitle } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Add a collection" };

export default function NewCollectionPage() {
  return (
    <>
      <Link href="/admin/collections" className="text-link label">
        All collections
      </Link>
      <div className="mt-6">
        <AdminTitle title="Add a collection" sub="Start with the name. Pieces, colour and banner come next." />
      </div>
      <NewCollectionForm />
    </>
  );
}
