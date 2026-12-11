import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { IssueGiftCardForm } from "@/components/admin/GiftCardForms";
import { AdminTitle, naira } from "@/components/admin/ui";
import { getGiftCards, giftCardState } from "@/lib/admin/giftcards";

export const metadata: Metadata = { title: "Gift cards" };

const day = (iso: string) => new Date(iso).toLocaleDateString("en-NG", { timeZone: "Africa/Lagos", day: "numeric", month: "short", year: "numeric" });

export default function GiftCardsPage() {
  return (
    <>
      <AdminTitle
        title="Gift cards"
        sub="Issue a card, send its code to the customer, and they type it at checkout. The balance comes off only when an order is paid."
      />
      <section className="mb-14">
        <h2 className="font-display mb-6 text-lg">Issue a new card</h2>
        <IssueGiftCardForm />
      </section>
      <Suspense fallback={<div className="h-64 animate-pulse bg-sand" aria-hidden="true" />}>
        <List />
      </Suspense>
    </>
  );
}

async function List() {
  const cards = await getGiftCards();
  const outstanding = cards.filter((c) => c.active).reduce((s, c) => s + c.balanceNgn, 0);
  return (
    <section>
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="font-display text-lg">All cards</h2>
        {cards.length > 0 && <p className="text-ink-soft">{naira(outstanding)} still to be spent on active cards.</p>}
      </div>
      <ul className="divide-y divide-ink/10 border-y border-ink/10">
        {cards.map((c) => {
          const st = giftCardState(c);
          return (
            <li key={c.id}>
              <Link href={`/admin/gift-cards/${c.id}`} className="group flex flex-col gap-2 py-5 sm:flex-row sm:items-center sm:justify-between">
                <span className="min-w-0">
                  <span className="font-mono text-lg font-medium group-hover:underline">{c.code}</span>
                  <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-base text-ink-soft">
                    <span className={`px-2 py-0.5 text-sm font-medium ${st.cls}`}>{st.label}</span>
                    <span>Issued {day(c.createdAt)}</span>
                    {c.recipientName && <span>for {c.recipientName}</span>}
                  </span>
                </span>
                <span className="text-right tabular-nums">
                  <span className="block text-lg">{naira(c.balanceNgn)}</span>
                  <span className="block text-base text-ink-soft">of {naira(c.initialNgn)}</span>
                </span>
              </Link>
            </li>
          );
        })}
        {cards.length === 0 && <li className="py-10 text-center">No gift cards yet.</li>}
      </ul>
    </section>
  );
}
