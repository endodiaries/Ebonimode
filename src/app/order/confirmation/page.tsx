import type { Metadata } from "next";
import Link from "next/link";
import { TrackOnView } from "@/components/analytics/TrackOnView";
import { Suspense } from "react";
import { ClearBag, RecheckSoon } from "@/components/checkout/ConfirmationHelpers";
import { CheckoutPolicies, CheckoutShell } from "@/components/checkout/CheckoutShell";
import type { SiteContact } from "@/lib/contact";
import { getSiteContact } from "@/lib/data/settings";
import { supabaseKey, supabaseUrl } from "@/lib/supabase/env";

export const metadata: Metadata = { title: "Your order", robots: { index: false, follow: false } };

type Verify = { status?: string; orderNumber?: number; valueNgn?: number; error?: string };

/** Asks our server to confirm the payment with Paystack. The browser's word is never enough. */
async function verify(provider: string, reference: string): Promise<Verify> {
  try {
    const url = `${supabaseUrl}/functions/v1/payment-verify?provider=${encodeURIComponent(provider)}&reference=${encodeURIComponent(reference)}`;
    const res = await fetch(url, { headers: { apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}` }, cache: "no-store" });
    return (await res.json()) as Verify;
  } catch {
    return { error: "unreachable" };
  }
}

/**
 * After neimil.com (owner, 16 Dec 2026): the checkout's calm page, a mark and a short heading,
 * then the details in outlined boxes and one clear next step.
 */
export default function ConfirmationPage({ searchParams }: PageProps<"/order/confirmation">) {
  return (
    <CheckoutShell>
      <section className="gutter mx-auto w-full max-w-[36rem] py-12 md:py-20">
        <Suspense fallback={<p className="text-ink-soft">Checking your payment…</p>}>
          <Result searchParams={searchParams} />
        </Suspense>
        <CheckoutPolicies />
      </section>
    </CheckoutShell>
  );
}

type Tone = "done" | "wait" | "stop";

function Mark({ tone }: { tone: Tone }) {
  return (
    <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-full border ${tone === "done" ? "border-ink" : "border-ink/30"}`} aria-hidden="true">
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5">
        {tone === "done" ? <path d="M5 12.5l4.5 4.5L19 7.5" /> : tone === "wait" ? <path d="M12 7v5l3 2" /> : <path d="M12 7v6M12 16.5v.5" />}
      </svg>
    </span>
  );
}

function Head({ tone, eyebrow, title }: { tone: Tone; eyebrow: string; title: string }) {
  return (
    <div className="flex items-center gap-4">
      <Mark tone={tone} />
      <div>
        <p className="text-sm text-ink-soft tabular-nums">{eyebrow}</p>
        <h1 className="font-display text-3xl text-balance md:text-4xl">{title}</h1>
      </div>
    </div>
  );
}

function Box({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-6 rounded-card border border-ink/20 p-5 md:p-6">
      <h2 className="font-display text-xl">{title}</h2>
      <div className="mt-2 space-y-2 text-base text-pretty text-ink-soft">{children}</div>
    </div>
  );
}

function Actions({ children }: { children: React.ReactNode }) {
  return <div className="mt-8 flex flex-wrap items-center justify-between gap-x-6 gap-y-4">{children}</div>;
}

async function Result({ searchParams }: { searchParams: PageProps<"/order/confirmation">["searchParams"] }) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const provider = one(sp.provider) === "gift_card" ? "gift_card" : one(sp.provider) || "paystack";
  const reference = one(sp.reference) || one(sp.trxref);
  const attempt = Number(one(sp.attempt)) || 0;

  if (!/^EBM-[\w-]{1,40}$/.test(reference)) {
    return <Message tone="stop" contact={await getSiteContact()} title="We could not find that order" body="If you have just paid, please check your email for a receipt, or contact us." />;
  }

  const [r, contact] = await Promise.all([verify(provider, reference), getSiteContact()]);

  if (r.status === "paid" || r.status === "already_paid") {
    return (
      <>
        <ClearBag />
        <TrackOnView event="purchase" reference={reference} valueNgn={r.valueNgn} />
        <Head tone="done" eyebrow={r.orderNumber ? `Order ${r.orderNumber}` : "Order confirmed"} title="Thank you!" />
        <Box title="Your order is confirmed">
          <p>{provider === "gift_card" ? "Paid with your gift card." : "Your payment has gone through."} We will prepare your order within 1 to 3 working days and let you know when it is on its way.</p>
        </Box>
        <Box title="Order details">
          {r.orderNumber && <p>Order number: <span className="text-ink tabular-nums">{r.orderNumber}</span></p>}
          <p>
            {provider === "gift_card" ? "Reference" : "Payment reference"}: <span className="break-all text-ink">{reference}</span>
          </p>
          <p>Keep these to hand if you contact us about your order.</p>
        </Box>
        <Actions>
          <p className="text-base">
            Need help?{" "}
            <a href={contact.whatsappHref} className="text-link" target="_blank" rel="noopener">
              Contact us
            </a>
          </p>
          <Link href="/shop" className="btn">
            Continue shopping
          </Link>
        </Actions>
      </>
    );
  }

  if (r.status === "pending" || r.error) {
    return (
      <>
        {attempt < 15 && <RecheckSoon attempt={attempt} />}
        <Head tone="wait" eyebrow="One moment" title="Confirming your payment" />
        <Box title={attempt < 15 ? "Almost there" : "This is taking longer than usual"}>
          <p role="status">
            {attempt < 15
              ? "Paystack is still confirming your payment. This page will update by itself."
              : "If money has left your account, your order is safe: we will confirm it by email."}
          </p>
        </Box>
        <Contact contact={contact} reference={reference} />
      </>
    );
  }

  if (r.status === "failed" || r.status === "abandoned") {
    return (
      <>
        <Head tone="stop" eyebrow="Payment not completed" title="Your payment did not go through" />
        <Box title="Nothing has been charged">
          <p>Your bag is just as you left it, so you can try again whenever you are ready.</p>
        </Box>
        <Actions>
          <Link href="/cart" className="text-link text-base">
            Back to bag
          </Link>
          <Link href="/checkout" className="btn">
            Try again
          </Link>
        </Actions>
      </>
    );
  }

  return <Message tone="stop" contact={contact} title="We need to check this order" body="Something did not match on your payment, so we will review it and contact you. You do not need to pay again." reference={reference} />;
}

function Message({ tone, title, body, reference, contact }: { tone: Tone; title: string; body: string; reference?: string; contact: SiteContact }) {
  return (
    <>
      <Head tone={tone} eyebrow={reference ? `Reference ${reference}` : "Your order"} title={title} />
      <Box title="What happens now">
        <p>{body}</p>
      </Box>
      <Contact contact={contact} reference={reference} />
    </>
  );
}

function Contact({ reference, contact }: { reference?: string; contact: SiteContact }) {
  return (
    <p className="mt-8 text-base text-pretty text-ink-soft">
      Email{" "}
      <a href={`mailto:${contact.email}${reference ? `?subject=Order ${reference}` : ""}`} className="text-link">
        {contact.email}
      </a>{" "}
      or WhatsApp{" "}
      <a href={contact.whatsappHref} className="text-link" target="_blank" rel="noopener">
        {contact.phone}
      </a>
      {reference ? ` with reference ${reference}.` : "."}
    </p>
  );
}
