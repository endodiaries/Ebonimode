import type { Metadata } from "next";
import Link from "next/link";
import { NewPostForm } from "@/components/admin/JournalEditor";
import { AdminTitle } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Write a story" };

export default function NewPostPage() {
  return (
    <>
      <Link href="/admin/journal" className="text-link label">
        All stories
      </Link>
      <div className="mt-6">
        <AdminTitle title="Write a story" sub="Start with a title. It stays a draft until you publish it." />
      </div>
      <NewPostForm />
    </>
  );
}
