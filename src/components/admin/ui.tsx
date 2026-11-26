import type { OrderStatus } from "@/lib/admin/data";

export const naira = (n: number) => new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(n);

export const dateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-NG", { timeZone: "Africa/Lagos", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

const STATUS: Record<OrderStatus, { label: string; cls: string }> = {
  pending: { label: "Awaiting payment", cls: "bg-gold/15 text-ink" },
  paid: { label: "Paid · to pack", cls: "bg-emerald/12 text-emerald-deep" },
  processing: { label: "Packing", cls: "bg-gold/20 text-ink" },
  shipped: { label: "Shipped", cls: "bg-cobalt/12 text-indigo" },
  delivered: { label: "Delivered", cls: "bg-ink/8 text-ink" },
  cancelled: { label: "Cancelled", cls: "bg-crimson/10 text-crimson" },
  refunded: { label: "Refunded", cls: "bg-crimson/10 text-crimson" },
};

/** Coloured order status: green paid, gold packing, blue shipped, red cancelled. */
export function StatusChip({ status }: { status: OrderStatus }) {
  const s = STATUS[status];
  return <span className={`inline-flex items-center px-2.5 py-1 text-sm font-medium whitespace-nowrap ${s.cls}`}>{s.label}</span>;
}

export function AttentionChip() {
  return <span className="inline-flex items-center bg-tangerine/15 px-2.5 py-1 text-sm font-medium whitespace-nowrap text-chestnut">Needs attention</span>;
}

/** A page title with an optional line underneath. */
export function AdminTitle({ title, sub }: { title: string; sub?: string }) {
  return (
    <header className="mb-8">
      <h1 className="font-display text-2xl md:text-3xl">{title}</h1>
      {sub && <p className="mt-2 text-ink-soft">{sub}</p>}
    </header>
  );
}
