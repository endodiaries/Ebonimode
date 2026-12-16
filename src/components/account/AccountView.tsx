import Link from "next/link";
import { CldImage } from "@/components/brand/CldImage";
import {
  AddressBook,
  DetailsForm,
  type AddressRow,
} from "@/components/account/AccountForms";
import { ProductCard } from "@/components/product/ProductCard";
import { cloudinaryEnabled } from "@/lib/cloudinary";
import { NIGERIAN_STATES } from "@/lib/data/checkout";
import type { ProductCardData } from "@/lib/data/home";

const STATUS: Record<string, string> = {
  pending: "Awaiting payment",
  paid: "Paid",
  processing: "Being prepared",
  shipped: "On its way",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
};
/** The journey every order takes; cancelled and refunded orders show their status instead. */
const STEPS = [
  { status: "paid", label: "Paid" },
  { status: "processing", label: "Being prepared" },
  { status: "shipped", label: "On its way" },
  { status: "delivered", label: "Delivered" },
];
const ACTIVE = new Set(["paid", "processing", "shipped"]);

const naira = (n: number) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(n);
const day = (d: string) =>
  new Date(d).toLocaleDateString("en-NG", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

export type OrderItem = {
  product_name: string;
  colour: string | null;
  size: string | null;
  quantity: number;
  unit_price_ngn: number;
  image_public_id: string | null;
};
export type Order = {
  id: string;
  order_number: number;
  status: string;
  total_ngn: number;
  shipping_ngn: number;
  created_at: string;
  tracking_number: string | null;
  shipping_rate_name: string | null;
  shipping_address: {
    full_name?: string;
    line1?: string;
    line2?: string | null;
    city?: string;
    state?: string;
  } | null;
  order_items: OrderItem[] | null;
};

/**
 * The signed-in shopper's account, after neimil.com's pages (owner, 16 Dec 2026): centred
 * breadcrumbs and greeting with pills to each part, then Orders, Saved pieces, Addresses and
 * Your details as rows with the heading and count on the left, and the studio on a night panel.
 * Everything shown is their own data; nothing invented.
 */
export function AccountView({
  fullName,
  phone,
  email,
  since,
  orders: orderList,
  saved: savedCards,
  addresses: addressList,
  admin,
  whatsappHref,
  signOut,
}: {
  fullName: string;
  phone: string;
  email: string;
  since: string | null;
  orders: Order[];
  saved: ProductCardData[];
  addresses: AddressRow[];
  admin: boolean;
  whatsappHref: string;
  signOut: () => Promise<void>;
}) {
  const firstName = fullName.split(" ")[0];
  const sinceLabel = since
    ? new Date(since).toLocaleDateString("en-GB", {
        month: "long",
        year: "numeric",
      })
    : null;
  const latest = orderList.find((o) => ACTIVE.has(o.status));
  const nav = [
    { href: "#orders", label: "Orders" },
    { href: "#saved", label: "Saved pieces" },
    { href: "#addresses", label: "Addresses" },
    { href: "#details", label: "Your details" },
  ];

  return (
    <div className="pt-10 pb-20 md:pt-16 md:pb-28">
      <nav aria-label="Breadcrumb" className="gutter">
        <ol className="label flex justify-center gap-2 text-ink-soft">
          <li>
            <Link href="/" className="tap hover:text-ink">
              Home
            </Link>
            <span aria-hidden="true"> /</span>
          </li>
          <li aria-current="page" className="text-ink">
            Account
          </li>
        </ol>
      </nav>

      <header className="gutter pt-8 pb-12 text-center md:pt-12 md:pb-16">
        <h1 className="font-display text-3xl text-balance md:text-5xl">
          {firstName ? `Hello, ${firstName}` : "Hello"}
        </h1>
        {sinceLabel && (
          <p className="mt-5 text-ink-soft">
            With Ebonímode since {sinceLabel}.
          </p>
        )}
        <nav aria-label="Account" className="mt-8">
          <ul className="flex flex-wrap justify-center gap-3">
            {nav.map((n) => (
              <li key={n.href}>
                <a href={n.href} className="btn btn-outline">
                  {n.label}
                </a>
              </li>
            ))}
          </ul>
          <ul className="mt-6 flex flex-wrap items-center justify-center gap-x-8">
            <li>
              <Link
                href="/wishlist"
                className="text-link inline-flex min-h-11 items-center"
              >
                Wishlist
              </Link>
            </li>
            {admin && (
              <li>
                <Link
                  href="/admin"
                  className="text-link inline-flex min-h-11 items-center"
                >
                  Open admin
                </Link>
              </li>
            )}
            <li>
              <form action={signOut}>
                <button
                  type="submit"
                  className="text-link inline-flex min-h-11 cursor-pointer items-center"
                >
                  Sign out
                </button>
              </form>
            </li>
          </ul>
        </nav>
      </header>

      <div className="gutter">
        <div className="mx-auto max-w-[90rem]">
          <Row
            id="orders"
            title="Orders"
            count={orderList.length}
            note="From the studio to your door."
          >
            {latest && <LatestOrder order={latest} />}
            {orderList.length === 0 ? (
              <Empty
                text="Your orders will appear here, with their progress from the studio to your door."
                href="/shop"
                action="Start shopping"
              />
            ) : (
              <>
                {latest && (
                  <h3 className="mt-12 text-base font-semibold">All orders</h3>
                )}
                <ul
                  className={`border-t border-ink/15 ${latest ? "mt-4" : ""}`}
                >
                  {orderList.map((o) => (
                    <OrderRow key={o.id} order={o} />
                  ))}
                </ul>
              </>
            )}
          </Row>

          <Row
            id="saved"
            title="Saved pieces"
            count={savedCards.length}
            note="Your wishlist, on every device."
          >
            {savedCards.length === 0 ? (
              <Empty
                text="Tap the heart on any piece and it waits for you here, on every device."
                href="/shop"
                action="Browse the shop"
              />
            ) : (
              <>
                <ul className="grid grid-cols-2 gap-x-3 gap-y-10 xl:grid-cols-4">
                  {savedCards.slice(0, 4).map((p, i) => (
                    <li key={p.id}>
                      <ProductCard
                        product={p}
                        index={i}
                        layout="grid"
                        reveal={false}
                      />
                    </li>
                  ))}
                </ul>
                {savedCards.length > 4 && (
                  <p className="mt-8">
                    <Link href="/wishlist" className="btn btn-outline">
                      See all {savedCards.length}
                    </Link>
                  </p>
                )}
              </>
            )}
          </Row>

          <Row
            id="addresses"
            title="Addresses"
            count={addressList.length}
            note="Where we deliver your pieces."
          >
            <AddressBook addresses={addressList} states={NIGERIAN_STATES} />
          </Row>

          <Row
            id="details"
            title="Your details"
            note="How we greet you and reach you about deliveries."
          >
            <div className="max-w-2xl">
              <DetailsForm fullName={fullName} phone={phone} email={email} />
              <p className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-ink/15 pt-6">
                <span className="text-ink-soft">Password</span>
                <Link
                  href="/account/update-password"
                  className="text-link inline-flex min-h-11 items-center"
                >
                  Change your password
                </Link>
              </p>
            </div>
          </Row>

          <section
            aria-labelledby="studio-title"
            className="mt-4 rounded-card bg-night px-6 py-12 text-center text-ivory md:py-16"
          >
            <h2
              id="studio-title"
              className="font-display text-2xl text-balance md:text-3xl"
            >
              Made to order, made for you
            </h2>
            <p className="mx-auto mt-4 max-w-[34rem] text-pretty text-ivory/80">
              Need a piece in your measurements, a different colour, or help
              with an order? The studio answers on WhatsApp.
            </p>
            <p className="mt-8">
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-outline border-ivory text-ivory hover:border-ivory hover:bg-ivory hover:text-ink"
              >
                Chat with the studio
              </a>
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}

/** One part of the account: the heading and count on the left, its content on the right. */
function Row({
  id,
  title,
  count,
  note,
  children,
}: {
  id: string;
  title: string;
  count?: number;
  note: string;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="grid scroll-mt-24 gap-8 border-t border-ink/15 py-12 md:py-16 lg:grid-cols-[18rem_minmax(0,1fr)] lg:gap-16"
      data-reveal
    >
      <div>
        <h2
          id={`${id}-title`}
          className="font-display text-2xl text-balance md:text-3xl"
        >
          {title}
          {count !== undefined && (
            <sup className="ml-1 align-super font-sans text-base tracking-normal tabular-nums">
              {count}
            </sup>
          )}
        </h2>
        <p className="mt-3 text-pretty text-ink-soft">{note}</p>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

function Empty({
  text,
  href,
  action,
}: {
  text: string;
  href: string;
  action: string;
}) {
  return (
    <div className="rounded-card bg-sand/50 px-6 py-12 text-center">
      <p className="mx-auto max-w-md text-pretty text-ink-soft">{text}</p>
      <Link href={href} className="btn btn-outline mt-6">
        {action}
      </Link>
    </div>
  );
}

function Thumb({
  item,
  className = "w-14",
}: {
  item: OrderItem;
  className?: string;
}) {
  return (
    <span
      className={`card-studio relative block aspect-[3/4] shrink-0 overflow-hidden rounded-[6px] ${className}`}
    >
      {item.image_public_id && cloudinaryEnabled && (
        <CldImage
          publicId={item.image_public_id}
          alt=""
          sizes="6rem"
          className="object-contain object-bottom"
        />
      )}
    </span>
  );
}

/** The newest order still on its way, with where it has got to. */
function LatestOrder({ order: o }: { order: Order }) {
  const at = STEPS.findIndex((s) => s.status === o.status);
  const items = o.order_items ?? [];
  return (
    <article
      aria-label={`Latest order, ${o.order_number}`}
      className="rounded-card border border-ink/15 p-5 md:p-8"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <p className="font-medium">
          Order <span className="tabular-nums">{o.order_number}</span>
        </p>
        <p className="text-sm text-ink-soft">Placed {day(o.created_at)}</p>
      </div>

      <ol className="order-track mt-8" aria-label="Progress">
        {STEPS.map((s, i) => (
          <li
            key={s.status}
            data-done={i <= at ? "" : undefined}
            aria-current={i === at ? "step" : undefined}
          >
            <span className="order-track-dot" aria-hidden="true" />
            <span className="order-track-label">
              {s.label}
              {i < at && <span className="sr-only"> (done)</span>}
            </span>
          </li>
        ))}
      </ol>

      <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-4">
        {items.map((it, i) => (
          <li key={i} className="flex items-center gap-4">
            <Thumb item={it} className="w-16" />
            <span className="text-base">
              <span className="block font-medium">{it.product_name}</span>
              <span className="block text-sm text-ink-soft">
                {[
                  it.colour,
                  it.size && `Size ${it.size}`,
                  it.quantity > 1 && `× ${it.quantity}`,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            </span>
          </li>
        ))}
      </ul>
      {o.tracking_number && (
        <p className="mt-6 text-base">
          Tracking number{" "}
          <span className="font-medium tabular-nums">{o.tracking_number}</span>
        </p>
      )}
    </article>
  );
}

function OrderRow({ order: o }: { order: Order }) {
  const items = o.order_items ?? [];
  const a = o.shipping_address;
  return (
    <li className="border-b border-ink/10">
      <details className="group">
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-4 py-5 md:gap-6">
          <span className="flex w-[4.75rem] shrink-0 -space-x-3">
            {items.slice(0, 3).map((it, i) => (
              <Thumb key={i} item={it} className="w-11 ring-2 ring-white" />
            ))}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-medium">
              Order <span className="tabular-nums">{o.order_number}</span>
            </span>
            <span className="block text-sm text-ink-soft">
              {day(o.created_at)}
              <span className="md:hidden">
                {" "}
                · {STATUS[o.status] ?? o.status}
              </span>
            </span>
          </span>
          <span className="hidden text-sm md:block">
            {STATUS[o.status] ?? o.status}
          </span>
          <span className="shrink-0 text-right tabular-nums md:w-28">
            {naira(Number(o.total_ngn))}
          </span>
          <svg
            viewBox="0 0 24 24"
            className="h-4 w-4 shrink-0 transition-transform duration-[var(--dur-ui)] group-open:rotate-180"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden="true"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </summary>
        <div className="grid gap-8 pb-8 md:grid-cols-[minmax(0,1fr)_16rem]">
          <ul className="space-y-4">
            {items.map((it, i) => (
              <li key={i} className="flex items-center gap-4">
                <Thumb item={it} />
                <span className="min-w-0 flex-1">
                  <span className="block">{it.product_name}</span>
                  <span className="block text-sm text-ink-soft">
                    {[
                      it.colour,
                      it.size && `Size ${it.size}`,
                      `× ${it.quantity}`,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </span>
                <span className="tabular-nums">
                  {naira(Number(it.unit_price_ngn) * it.quantity)}
                </span>
              </li>
            ))}
            <li className="flex justify-between border-t border-ink/10 pt-4 text-sm text-ink-soft">
              <span>
                Delivery
                {o.shipping_rate_name ? `, ${o.shipping_rate_name}` : ""}
              </span>
              <span className="tabular-nums">
                {naira(Number(o.shipping_ngn))}
              </span>
            </li>
          </ul>
          <div className="text-sm text-ink-soft">
            {a && (
              <>
                <p className="font-semibold text-ink">Delivered to</p>
                <address className="mt-2 leading-relaxed not-italic">
                  {[
                    a.full_name,
                    a.line1,
                    a.line2,
                    [a.city, a.state].filter(Boolean).join(", "),
                  ]
                    .filter(Boolean)
                    .map((l, i) => (
                      <span key={i} className="block">
                        {l}
                      </span>
                    ))}
                </address>
              </>
            )}
            {o.tracking_number && (
              <p className="mt-4">
                Tracking number{" "}
                <span className="text-ink tabular-nums">
                  {o.tracking_number}
                </span>
              </p>
            )}
          </div>
        </div>
      </details>
    </li>
  );
}
