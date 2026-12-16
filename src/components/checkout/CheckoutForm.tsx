"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { CldImage } from "@/components/brand/CldImage";
import { CheckoutPolicies } from "@/components/checkout/CheckoutShell";
import { checkGiftCard, placeOrder, type CheckoutResult } from "@/app/checkout/actions";
import { TrackOnView } from "@/components/analytics/TrackOnView";
import { readOrderNote, useBag } from "@/lib/bag";
import { formatIn, useCurrency } from "@/lib/currency";
import { cloudinaryEnabled } from "@/lib/cloudinary";
import { prefersReducedMotion } from "@/lib/motion";
import type { ShippingRate } from "@/lib/data/checkout";
import type { ProductCardData } from "@/lib/data/home";
import type { SiteContact } from "@/lib/contact";

const naira = (n: number) =>
  new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(n);

const REASONS: Record<string, string> = {
  unavailable: "No longer available",
  size_unavailable: "This size is no longer available",
  sold_out: "This size has just sold out",
  low_stock: "Fewer left than you chose",
  no_price: "Not available to order yet",
};

/** Which delivery options fit the chosen state (owner's fees: Lagos Mainland/Island, Abuja, rest of Nigeria). */
function ratesFor(state: string, rates: ShippingRate[]) {
  const ng = rates.filter((r) => r.countries.includes("NG"));
  const pick = state === "Lagos" ? ng.filter((r) => /lagos/i.test(r.name))
    : state.startsWith("FCT") ? ng.filter((r) => /abuja/i.test(r.name))
    : state ? ng.filter((r) => /rest/i.test(r.name)) : [];
  return pick.length ? pick : state ? ng : [];
}

const FIELD_ERRORS: Record<string, string> = {
  email: "Enter your email address, like name@example.com.",
  phone: "Enter a phone number we can call about delivery.",
  full_name: "Enter the name for delivery.",
  line1: "Enter your street address.",
  city: "Enter your town or city.",
  state: "Choose your state.",
  shipping_rate_id: "Choose a delivery option.",
};
const FIELD_ORDER = ["email", "phone", "full_name", "line1", "city", "state", "shipping_rate_id"];
const FIELD_ID: Record<string, string> = { full_name: "fullName" };

const priced = (p: ProductCardData) => p.priceNgn > 0 && !p.tags.includes("price-pending") && !p.tags.includes("sample");

export function CheckoutForm({
  products,
  rates,
  states,
  defaultEmail,
  defaultName,
  contact,
}: {
  products: ProductCardData[];
  rates: ShippingRate[];
  states: string[];
  defaultEmail: string;
  defaultName: string;
  contact: SiteContact;
}) {
  const lines = useBag();
  const currency = useCurrency();
  const [state, setState] = useState("");
  const [rateId, setRateId] = useState("");
  const [result, setResult] = useState<CheckoutResult | null>(null);
  const [pending, startTransition] = useTransition();
  // Gift card: checked on the server; the amount is worked out again when the order is placed.
  const [giftCode, setGiftCode] = useState("");
  const [gift, setGift] = useState<{ code: string; balanceNgn: number } | null>(null);
  const [giftError, setGiftError] = useState("");
  const [checkingGift, startGiftCheck] = useTransition();
  // Details to fix, by the server's field names (checked here first, then again by the server).
  const [errors, setErrors] = useState<Set<string>>(() => new Set());

  const rows = useMemo(
    () =>
      lines.flatMap((l) => {
        const product = products.find((p) => p.id === l.productId);
        return product ? [{ line: l, product }] : [];
      }),
    [lines, products],
  );
  const options = ratesFor(state, rates);
  const rate = options.find((r) => r.id === rateId) ?? (options.length === 1 ? options[0] : undefined);
  const subtotal = rows.reduce((s, r) => s + (priced(r.product) ? r.product.priceNgn * r.line.qty : 0), 0);
  const blocked = rows.some((r) => !priced(r.product));
  const total = subtotal + (rate?.priceNgn ?? 0);
  const giftUsed = gift ? Math.min(gift.balanceNgn, total) : 0;
  const due = total - giftUsed;

  const applyGift = () => {
    setGiftError("");
    startGiftCheck(async () => {
      const r = await checkGiftCard(giftCode);
      if (r.balanceNgn === undefined) {
        setGift(null);
        setGiftError(r.error ?? "That gift card code is not valid.");
      } else if (r.balanceNgn <= 0) {
        setGift(null);
        setGiftError("That gift card has no balance left.");
      } else {
        setGift({ code: giftCode.trim(), balanceNgn: r.balanceNgn });
      }
    });
  };

  if (rows.length === 0) {
    return (
      <div className="gutter py-20 text-center md:py-28">
        <p className="font-display text-xl text-balance md:text-2xl">Your bag is empty</p>
        <p className="mx-auto mt-4 max-w-md text-base text-pretty text-ink-soft">Find something you love, then come back here to check out.</p>
        <p className="mt-8">
          <Link href="/shop" className="btn">
            Continue shopping
          </Link>
        </p>
      </div>
    );
  }

  const clearError = (key: string) =>
    setErrors((prev) => {
      if (!prev.has(key)) return prev;
      const next = new Set(prev);
      next.delete(key);
      return next;
    });

  /** Points the shopper at the first detail to fix (form order), without a jump for reduced motion. */
  const focusFirst = (missing: Set<string>) => {
    const key = FIELD_ORDER.find((k) => missing.has(k));
    const el = key ? document.getElementById(key === "shipping_rate_id" ? (options.length ? "rate-0" : "state") : FIELD_ID[key] ?? key) : null;
    if (!el) return;
    el.focus({ preventScroll: true });
    el.scrollIntoView({ block: "center", behavior: prefersReducedMotion() ? "auto" : "smooth" });
  };

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    // Handled here (not a form action) so the details the shopper typed stay put if anything needs fixing.
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const get = (k: string) => String(form.get(k) ?? "").trim();
    // The same checks the server makes, so mistakes show at once beside their field.
    const missing = new Set<string>(
      [
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(get("email")) && "email",
        get("phone").replace(/\D/g, "").length < 7 && "phone",
        !get("fullName") && "full_name",
        !get("line1") && "line1",
        !get("city") && "city",
        !state && "state",
        !rate && "shipping_rate_id",
      ].filter((k): k is string => Boolean(k)),
    );
    setResult(null);
    setErrors(missing);
    if (missing.size) {
      focusFirst(missing);
      return;
    }
    startTransition(async () => {
      const r = await placeOrder({
        lines: rows.map(({ line }) => ({ productId: line.productId, size: line.size, qty: line.qty })),
        email: get("email"),
        fullName: get("fullName"),
        phone: get("phone"),
        line1: get("line1"),
        line2: get("line2"),
        city: get("city"),
        state,
        country: "NG",
        shippingRateId: rate?.id ?? "",
        promoCode: get("promoCode"),
        giftCardCode: gift?.code ?? "",
        notes: get("notes"),
      });
      // placeOrder redirects to Paystack on success, so a value here is always an error.
      if (r) {
        setResult(r);
        if (r.fields?.length) {
          const fromServer = new Set(r.fields);
          setErrors(fromServer);
          focusFirst(fromServer);
        }
      }
    });
  };

  const errorFor = (key: string, id: string) =>
    errors.has(key) && (
      <p id={`${id}-error`} className="mt-2 text-base text-vermilion">
        {FIELD_ERRORS[key]}
      </p>
    );

  const field = (name: string, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => {
    const key = name === "fullName" ? "full_name" : name;
    const invalid = errors.has(key);
    return (
      <div>
        <label htmlFor={name} className="label mb-2 block">
          {label}
        </label>
        <input
          id={name}
          name={name}
          className="field aria-invalid:border-vermilion"
          aria-invalid={invalid || undefined}
          aria-describedby={invalid ? `${name}-error` : undefined}
          onChange={() => clearError(key)}
          {...props}
        />
        {errorFor(key, name)}
      </div>
    );
  };

  const count = rows.reduce((n, r) => n + r.line.qty, 0);
  const pieces = `${count} ${count === 1 ? "piece" : "pieces"}`;
  const coveredByGift = Boolean(rate && gift && due <= 0);

  // After neimil.com: a small photo with the quantity on a badge, the name and size, then the price.
  const lineList = (
    <ul className="space-y-4">
      {rows.map(({ line, product }) => {
        const problem = result?.problems?.find((p) => p.product_id === line.productId && p.size === line.size);
        return (
          <li key={`${line.productId}-${line.size}`} className="flex items-center gap-4">
            <span className="relative shrink-0">
              <Link href={`/product/${line.slug}`} tabIndex={-1} aria-hidden="true" className="card-studio relative block h-20 w-16 overflow-hidden rounded-card border border-ink/10">
                {product.image && cloudinaryEnabled && <CldImage publicId={product.image.publicId} alt="" sizes="4rem" className="object-contain object-bottom" />}
              </Link>
              <span className="absolute -top-2 -right-2 grid h-6 min-w-6 place-items-center rounded-full bg-night px-1.5 text-xs text-ivory tabular-nums" aria-hidden="true">
                {line.qty}
              </span>
            </span>
            <span className="min-w-0 flex-1 text-base">
              <Link href={`/product/${line.slug}`} className="block leading-snug text-pretty hover:underline">
                {product.name}
              </Link>
              <span className="mt-0.5 block text-sm text-ink-soft">
                Size {line.size}
                <span className="sr-only">, quantity {line.qty}</span>
                {line.qty > 1 && priced(product) && <span className="tabular-nums"> · {naira(product.priceNgn)} each</span>}
              </span>
              {problem && <span className="mt-1 block text-vermilion">{REASONS[problem.reason] ?? "Please check this piece"}</span>}
            </span>
            <span className="text-base tabular-nums">{priced(product) ? naira(product.priceNgn * line.qty) : "—"}</span>
          </li>
        );
      })}
    </ul>
  );

  const heading = (title: string) => <legend className="font-display mb-5 text-xl">{title}</legend>;

  const totals = (
    <dl className="space-y-2 text-base">
      <div className="flex justify-between gap-4">
        <dt>Subtotal · {pieces}</dt>
        <dd className="tabular-nums">{naira(subtotal)}</dd>
      </div>
      <div className="flex justify-between gap-4">
        <dt>Delivery</dt>
        <dd className={rate ? "tabular-nums" : "text-ink-soft"}>{rate ? naira(rate.priceNgn) : state ? "Choose an option" : "Enter your state"}</dd>
      </div>
      {giftUsed > 0 && (
        <div className="flex justify-between gap-4">
          <dt>Gift card</dt>
          <dd className="tabular-nums">−{naira(giftUsed)}</dd>
        </div>
      )}
      <div className="flex items-baseline justify-between gap-4 pt-3">
        <dt className="font-display text-xl">{giftUsed > 0 ? "To pay" : "Total"}</dt>
        <dd className="text-xl tabular-nums">
          <span className="mr-2 text-sm text-ink-soft">NGN</span>
          {naira(due)}
        </dd>
      </div>
    </dl>
  );

  return (
    <form
      onSubmit={submit}
      noValidate
      // Phones: one column (form, then the order, then Pay). Larger screens: the form and Pay on the
      // left, the order on a pale panel that runs to the right edge (as on neimil.com).
      className="grid lg:min-h-[calc(100dvh-5rem)] lg:grid-cols-2 lg:grid-rows-[auto_1fr]"
    >
      {rows.length > 0 && (
        <TrackOnView
          event="begin_checkout"
          valueNgn={blocked ? undefined : subtotal}
          items={rows.map((r) => ({ id: r.line.productId, name: r.line.name, size: r.line.size, qty: r.line.qty, priceNgn: priced(r.product) ? r.product.priceNgn : undefined }))}
        />
      )}

      <div className="gutter min-w-0 pt-6 lg:col-start-1 lg:row-start-1 lg:pt-12 lg:pr-12 xl:pr-16">
        <div className="w-full lg:ml-auto lg:max-w-[32rem]">
          {/* Phones: the order folds away at the top so the form comes first. */}
          <details key={result?.problems?.length ? "problems" : "ok"} open={Boolean(result?.problems?.length) || undefined} className="group mb-8 border-b border-ink/15 lg:hidden">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 [&::-webkit-details-marker]:hidden">
              <span className="flex items-center gap-2">
                <span className="group-open:hidden">Show your order</span>
                <span className="hidden group-open:inline">Hide your order</span>
                <span className="text-ink-soft">({pieces})</span>
                <svg viewBox="0 0 12 12" className="h-3 w-3 transition-transform duration-[250ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-open:rotate-180" aria-hidden="true">
                  <path d="M2 4.5 6 8.5 10 4.5" fill="none" stroke="currentColor" strokeWidth="1.25" />
                </svg>
              </span>
              <span className="font-medium tabular-nums">{naira(subtotal)}</span>
            </summary>
            <div className="pt-3 pb-6">
              {lineList}
              <Link href="/cart" className="text-link label tap mt-5 inline-block">
                Edit bag
              </Link>
            </div>
          </details>

          <div className="space-y-10">
            <fieldset>
              <div className="flex items-baseline justify-between gap-4">
                {heading("Contact")}
                {!defaultEmail && (
                  <Link href="/account/sign-in?next=/checkout" className="text-link mb-5 text-base">
                    Sign in
                  </Link>
                )}
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                {field("email", "Email", { type: "email", autoComplete: "email", inputMode: "email", required: true, defaultValue: defaultEmail })}
                {field("phone", "Phone number", { type: "tel", autoComplete: "tel", inputMode: "tel", required: true, placeholder: "080…" })}
              </div>
              <p className="mt-3 text-sm text-pretty text-ink-soft">We use these only for your order: the receipt and delivery updates.</p>
            </fieldset>

            <fieldset>
              {heading("Delivery")}
              <div className="space-y-4">
                {field("fullName", "Full name", { autoComplete: "name", required: true, defaultValue: defaultName })}
                {field("line1", "Street address", { autoComplete: "address-line1", required: true })}
                {field("line2", "Apartment, landmark (optional)", { autoComplete: "address-line2" })}
                <div className="grid gap-4 sm:grid-cols-2">
                  {field("city", "Town or city", { autoComplete: "address-level2", required: true })}
                  <div>
                    <label htmlFor="state" className="label mb-2 block">
                      State
                    </label>
                    <select
                      id="state"
                      className="field aria-invalid:border-vermilion"
                      value={state}
                      required
                      autoComplete="address-level1"
                      aria-invalid={errors.has("state") || undefined}
                      aria-describedby={errors.has("state") ? "state-error" : undefined}
                      onChange={(e) => {
                        setState(e.target.value);
                        setRateId("");
                        clearError("state");
                      }}
                    >
                      <option value="">Choose a state</option>
                      {states.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                    {errorFor("state", "state")}
                  </div>
                </div>
              </div>
              <p className="mt-3 text-sm text-pretty text-ink-soft">
                We deliver across Nigeria. Ordering from abroad?{" "}
                <a href={contact.whatsappHref} className="text-link" target="_blank" rel="noopener">
                  Message us on WhatsApp
                </a>{" "}
                and we will arrange international delivery with you.
              </p>
            </fieldset>

            <fieldset aria-describedby={errors.has("shipping_rate_id") ? "rate-error" : undefined}>
              {heading("Delivery method")}
              {options.length === 0 ? (
                <p className="rounded-card bg-sand/60 px-4 py-5 text-center text-base text-ink-soft">Choose your state to see delivery options and prices.</p>
              ) : (
                <ul className="overflow-hidden rounded-card border border-ink/20">
                  {options.map((r, i) => (
                    <li key={r.id} className="border-ink/20 not-first:border-t">
                      <label className="flex min-h-16 cursor-pointer items-center gap-4 px-4 py-3 transition-colors duration-150 has-[:checked]:bg-sand/60 has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-2 has-[:focus-visible]:outline-emerald">
                        <input
                          id={`rate-${i}`}
                          type="radio"
                          name="rate"
                          value={r.id}
                          checked={rate?.id === r.id}
                          onChange={() => {
                            setRateId(r.id);
                            clearError("shipping_rate_id");
                          }}
                          className="h-4 w-4 shrink-0 accent-[var(--color-ink)]"
                          style={{ outline: "none" }}
                        />
                        <span className="flex-1">
                          {r.name}
                          {r.minDays && r.maxDays && (
                            <span className="block text-sm text-ink-soft">
                              {r.minDays} to {r.maxDays} working days after dispatch
                            </span>
                          )}
                        </span>
                        <span className="tabular-nums">{naira(r.priceNgn)}</span>
                      </label>
                    </li>
                  ))}
                </ul>
              )}
              {errors.has("shipping_rate_id") && options.length > 0 && errorFor("shipping_rate_id", "rate")}
              <p className="mt-3 text-sm text-ink-soft">Orders are prepared within 1 to 3 working days.</p>
            </fieldset>

            <div>
              <label htmlFor="notes" className="font-display mb-5 block text-xl">
                Note for us <span className="font-sans text-base tracking-normal text-ink-soft">(optional)</span>
              </label>
              <textarea
                id="notes"
                name="notes"
                rows={3}
                maxLength={500}
                className="field min-h-24"
                placeholder="A gift message, or anything we should know about delivery"
                // The note written on the bag page, if any.
                ref={(el) => {
                  if (el && !el.value) el.value = readOrderNote();
                }}
              />
            </div>
          </div>
        </div>
      </div>

      <aside
        aria-labelledby="summary-title"
        className="gutter bg-sand/50 py-8 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:border-l lg:border-ink/10 lg:pt-12 lg:pl-12 xl:pl-16"
      >
        <div className="w-full lg:sticky lg:top-12 lg:max-w-[28rem]">
          <h2 id="summary-title" className="sr-only">
            Your order
          </h2>
          <div className="hidden lg:block">{lineList}</div>

          <div className="space-y-4 lg:mt-6">
            <div>
              <label htmlFor="giftCardCode" className="sr-only">
                Gift card
              </label>
              {gift ? (
                <p className="flex min-h-12 flex-wrap items-center justify-between gap-3 rounded-card border border-ink/20 bg-white px-4 py-2">
                  <span>
                    <span className="font-mono">{gift.code.toUpperCase()}</span>
                    <span className="block text-sm text-ink-soft">{naira(gift.balanceNgn)} on the card</span>
                  </span>
                  <button
                    type="button"
                    className="text-link label min-h-11 cursor-pointer"
                    onClick={() => {
                      setGift(null);
                      setGiftCode("");
                    }}
                  >
                    Remove
                  </button>
                </p>
              ) : (
                <div className="flex gap-2">
                  <input
                    id="giftCardCode"
                    value={giftCode}
                    onChange={(e) => setGiftCode(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        if (giftCode.trim()) applyGift();
                      }
                    }}
                    className="field min-w-0 flex-1 bg-white font-mono uppercase placeholder:font-sans placeholder:normal-case aria-invalid:border-vermilion"
                    autoComplete="off"
                    spellCheck={false}
                    maxLength={40}
                    placeholder="Gift card"
                    aria-invalid={giftError ? true : undefined}
                    aria-describedby={giftError ? "gift-error" : undefined}
                  />
                  <button type="button" className="btn btn-outline min-h-0 px-5" disabled={checkingGift || !giftCode.trim()} onClick={applyGift}>
                    {checkingGift ? "Checking…" : "Apply"}
                  </button>
                </div>
              )}
              {giftError && (
                <p id="gift-error" role="alert" className="mt-2 text-base text-vermilion">
                  {giftError}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="promoCode" className="sr-only">
                Promo code
              </label>
              <input id="promoCode" name="promoCode" className="field bg-white uppercase placeholder:normal-case" autoComplete="off" maxLength={40} placeholder="Promo code (optional)" aria-describedby="promo-note" />
              <p id="promo-note" className="mt-2 text-sm text-ink-soft">
                Taken off the total on the payment page.
              </p>
            </div>
          </div>

          <div className="mt-6">{totals}</div>
          {!rate && <p className="mt-1 text-sm text-ink-soft">Delivery is added once you choose it.</p>}
          {currency.code !== "NGN" && due > 0 && (
            <p className="mt-3 text-sm">
              You will be charged {naira(due)}, about {formatIn(due, currency)}. Your bank sets the exact conversion.
            </p>
          )}
        </div>
      </aside>

      <div className="gutter pt-10 pb-16 lg:col-start-1 lg:row-start-2 lg:pt-10 lg:pr-12 xl:pr-16">
        <div className="w-full lg:ml-auto lg:max-w-[32rem]">
          <fieldset>
            {heading("Payment")}
            <p className="-mt-3 mb-4 text-sm text-ink-soft">Every payment is secure and encrypted.</p>
            <div className="overflow-hidden rounded-card border border-ink">
              <p className="flex min-h-14 items-center gap-4 bg-sand/60 px-4 py-3">
                <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full border border-ink" aria-hidden="true">
                  <span className="h-2 w-2 rounded-full bg-ink" />
                </span>
                <span className="flex-1">{coveredByGift ? "Gift card" : "Paystack"}</span>
                {!coveredByGift && <span className="text-sm text-ink-soft">Card · bank transfer · USSD</span>}
              </p>
              <p className="border-t border-ink/15 px-4 py-4 text-center text-sm text-pretty">
                {coveredByGift ? "Your gift card covers the whole order." : "You will be taken to Paystack to pay securely, then brought back here."}
              </p>
            </div>
          </fieldset>

          {result?.error && (
            <p role="alert" className="mt-5 text-vermilion">
              {result.error}
            </p>
          )}
          {blocked && <p className="mt-5 text-vermilion">One of these pieces cannot be ordered yet. Please remove it from your bag.</p>}

          <button type="submit" className="btn mt-6 w-full" disabled={pending || blocked} aria-describedby="pay-note">
            {coveredByGift ? (pending ? "Placing your order…" : "Place order") : pending ? "Taking you to payment…" : rate ? `Pay ${naira(due)}` : "Pay now"}
          </button>
          <p id="pay-note" className="mt-4 text-sm text-pretty text-ink-soft">
            Prices are checked again when you pay. By placing your order you agree to our terms of sale, delivery and returns policy and privacy policy.
          </p>
          <p className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-base">
            <Link href="/cart" className="text-link tap">
              Back to bag
            </Link>
            <a href={contact.whatsappHref} className="text-link tap" target="_blank" rel="noopener">
              Questions? Ask us on WhatsApp
            </a>
          </p>
          <CheckoutPolicies />
        </div>
      </div>
    </form>
  );
}
