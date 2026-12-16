import Link from "next/link";

/** After neimil.com's 404: a calm centred message and one clear way back. */
export default function NotFound() {
  return (
    <section className="gutter mx-auto flex min-h-[70svh] max-w-2xl flex-col items-center justify-center py-24 text-center">
      <h1 className="font-display text-4xl text-balance md:text-5xl">
        This page has moved on
      </h1>
      <p className="mt-6 max-w-[34rem] text-pretty text-ink-soft">
        We could not find what you were looking for. Let us take you somewhere
        beautiful instead.
      </p>
      <p className="mt-10">
        <Link href="/" className="btn btn-outline">
          Back to home
        </Link>
      </p>
      <p className="mt-8 flex flex-wrap justify-center gap-8">
        <Link href="/women" className="text-link">
          Shop women
        </Link>
        <Link href="/men" className="text-link">
          Shop men
        </Link>
      </p>
    </section>
  );
}
