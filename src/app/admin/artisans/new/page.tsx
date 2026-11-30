import type { Metadata } from "next";
import Link from "next/link";
import { NewArtisanForm } from "@/components/admin/ArtisanEditor";
import { AdminTitle } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Add an artisan" };

export default function NewArtisanPage() {
  return (
    <>
      <Link href="/admin/artisans" className="text-link label">
        All artisans
      </Link>
      <div className="mt-6">
        <AdminTitle title="Add an artisan" sub="Start with their name. The profile stays hidden until it has a photo and their story." />
      </div>
      <NewArtisanForm />
    </>
  );
}
