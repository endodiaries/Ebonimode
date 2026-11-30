import type { Metadata } from "next";
import Link from "next/link";
import { NewLookForm } from "@/components/admin/LookEditor";
import { AdminTitle } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Add a look" };

export default function NewLookPage() {
  return (
    <>
      <Link href="/admin/looks" className="text-link label">
        All looks
      </Link>
      <div className="mt-6">
        <AdminTitle title="Add a look" sub="Start with a title. Then upload the campaign photo and tap each piece to tag it." />
      </div>
      <NewLookForm />
    </>
  );
}
