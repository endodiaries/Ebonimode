import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { NewSlideForm } from "@/components/admin/SlideEditor";
import { AdminTitle } from "@/components/admin/ui";
import { getSlidePieceOptions } from "@/lib/admin/merch";

export const metadata: Metadata = { title: "Add a slide" };

export default function NewSlidePage() {
  return (
    <>
      <Link href="/admin/hero" className="text-link label">
        All slides
      </Link>
      <div className="mt-6">
        <AdminTitle title="Add a slide" sub="Choose the piece. The headline, colour and dates come next. New slides start switched off." />
      </div>
      <Suspense fallback={<div className="h-40 animate-pulse bg-sand" aria-hidden="true" />}>
        <Form />
      </Suspense>
    </>
  );
}

async function Form() {
  return <NewSlideForm pieces={await getSlidePieceOptions()} />;
}
