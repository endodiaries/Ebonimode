import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdjustGiftCardForm, CopyCode, GiftCardActiveToggle } from "@/components/admin/GiftCardForms";
import { dateTime, naira } from "@/components/admin/ui";
import { getGiftCard, giftCardState } from "@/lib/admin/giftcards";

export const metadata: Metadata = { title: "Gift card" };

export default function GiftCardPage({ params, searchParams }: PageProps<"/admin/gift-cards/[id]">) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse bg-sand" aria-hidden="true" />}>
      <Card params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Card({ params, searchParams }: PageProps<"/admin/gift-cards/[id]">) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const data = await getGiftCard(id);
  if (!data) notFound();
  const { card, entries } = data;
  const st = giftCardState(card);
  return (
    <>
      <Link href="/admin/gift-cards" className="text-link label">
        All gift cards
      </Link>
      {sp.issued && (
        <p role="status" className="mt-6 border border-emerald/30 bg-emerald/5 p-4">
          Card issued. Copy the code below and send it to the customer.
        </p>
      )}
      <header className="mt-6 mb-10 space-y-4">
        <div className="flex flex-wrap items-center gap-4">
          <h1 className="font-mono text-2xl md:text-3xl">{card.code}</h1>
          <span className={`px-2.5 py-1 text-sm font-medium ${st.cls}`}>{st.label}</span>
        </div>
        <p className="text-lg tabular-nums">
          {naira(card.balanceNgn)} left of {naira(card.initialNgn)}
        </p>
        <div className="flex flex-wrap gap-3">
          <CopyCode code={card.code} />
          <GiftCardActiveToggle id={card.id} active={card.active} code={card.code} />
        </div>
      </header>

      {(card.recipientName || card.recipientEmail || card.message) && (
        <dl className="mb-12 grid max-w-2xl gap-4 sm:grid-cols-[8rem_minmax(0,1fr)]">
          {card.recipientName && (
            <>
              <dt className="text-ink-soft">For</dt>
              <dd>{card.recipientName}</dd>
            </>
          )}
          {card.recipientEmail && (
            <>
              <dt className="text-ink-soft">Email</dt>
              <dd>{card.recipientEmail}</dd>
            </>
          )}
          {card.message && (
            <>
              <dt className="text-ink-soft">Message</dt>
              <dd className="whitespace-pre-line">{card.message}</dd>
            </>
          )}
        </dl>
      )}

      <section className="mb-14">
        <AdjustGiftCardForm id={card.id} />
      </section>

      <section>
        <h2 className="font-display mb-4 text-lg">History</h2>
        <ul className="divide-y divide-ink/10 border-y border-ink/10">
          {entries.map((e) => (
            <li key={e.id} className="flex flex-wrap items-baseline justify-between gap-3 py-4">
              <span>
                <span className="block">
                  {e.note ?? (e.amountNgn < 0 ? "Spent" : "Added")}
                  {e.orderId && e.orderNumber && (
                    <>
                      {" "}
                      on{" "}
                      <Link href={`/admin/orders/${e.orderId}`} className="text-link">
                        order {e.orderNumber}
                      </Link>
                    </>
                  )}
                </span>
                <span className="block text-base text-ink-soft">{dateTime(e.createdAt)}</span>
              </span>
              <span className={`tabular-nums ${e.amountNgn < 0 ? "" : "text-emerald-deep"}`}>
                {e.amountNgn < 0 ? `−${naira(-e.amountNgn)}` : `+${naira(e.amountNgn)}`}
              </span>
            </li>
          ))}
          {entries.length === 0 && <li className="py-8 text-center text-ink-soft">No history yet.</li>}
        </ul>
      </section>
    </>
  );
}
