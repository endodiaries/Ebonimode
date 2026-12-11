import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminTitle, naira } from "@/components/admin/ui";
import { getCustomers } from "@/lib/admin/shop";

export const metadata: Metadata = { title: "Customers" };

const VIEWS = [
  { key: "all", label: "Everyone" },
  { key: "buyers", label: "Have bought" },
  { key: "accounts", label: "Have an account" },
  { key: "newsletter", label: "On the newsletter" },
];
const day = (iso: string) => new Date(iso).toLocaleDateString("en-NG", { timeZone: "Africa/Lagos", day: "numeric", month: "short", year: "numeric" });

export default function CustomersPage({ searchParams }: PageProps<"/admin/customers">) {
  return (
    <>
      <AdminTitle title="Customers" sub="Everyone who has an account or has placed an order, with what they have bought." />
      <Suspense fallback={<div className="h-96 animate-pulse bg-sand" aria-hidden="true" />}>
        <List searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function List({ searchParams }: { searchParams: PageProps<"/admin/customers">["searchParams"] }) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const view = VIEWS.find((v) => v.key === one(sp.view))?.key ?? "all";
  const q = one(sp.q).trim().toLowerCase();
  const { customers, subscribers } = await getCustomers();
  const list = customers.filter((c) => {
    if (q && !c.email.toLowerCase().includes(q) && !c.name.toLowerCase().includes(q)) return false;
    if (view === "buyers") return c.orders > 0;
    if (view === "accounts") return c.hasAccount;
    if (view === "newsletter") return c.newsletter;
    return true;
  });
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <nav aria-label="Customer views" className="flex flex-wrap gap-2">
          {VIEWS.map((v) => (
            <Link
              key={v.key}
              href={`/admin/customers?view=${v.key}`}
              aria-current={v.key === view ? "page" : undefined}
              className={`flex h-11 items-center border px-4 text-base ${v.key === view ? "border-emerald bg-emerald/10 text-emerald-deep" : "border-ink/20 hover:border-ink"}`}
            >
              {v.label}
            </Link>
          ))}
        </nav>
        <form className="flex gap-2" role="search">
          <input type="hidden" name="view" value={view} />
          <label htmlFor="cu-q" className="sr-only">
            Find a customer
          </label>
          <input id="cu-q" name="q" defaultValue={q} placeholder="Name or email" className="field h-11 w-60 max-w-full" />
          <button type="submit" className="btn btn-outline h-11 min-h-0">
            Find
          </button>
        </form>
      </div>
      <p className="mt-4 text-base text-ink-soft">
        {customers.length} {customers.length === 1 ? "customer" : "customers"}, {subscribers} on the newsletter. Unpaid checkouts are not counted as orders.
      </p>
      <div className="relative mt-6 overflow-x-auto">
        <table className="w-full min-w-[44rem] text-left text-base">
          <thead className="border-b border-ink/15 text-sm text-ink-soft">
            <tr>
              <th scope="col" className="py-3 pr-4 font-medium">Customer</th>
              <th scope="col" className="py-3 pr-4 text-right font-medium">Orders</th>
              <th scope="col" className="py-3 pr-4 text-right font-medium">Spent</th>
              <th scope="col" className="py-3 pr-4 font-medium">Last order</th>
              <th scope="col" className="py-3 font-medium">Account</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink/10">
            {list.map((c) => (
              <tr key={c.key}>
                <td className="py-3 pr-4">
                  <Link href={`/admin/customers/${encodeURIComponent(c.key)}`} className="font-medium hover:underline">
                    {c.name || c.email}
                  </Link>
                  {c.name && <span className="block text-sm text-ink-soft">{c.email}</span>}
                </td>
                <td className="py-3 pr-4 text-right tabular-nums">{c.orders}</td>
                <td className="py-3 pr-4 text-right tabular-nums">{c.spentNgn ? naira(c.spentNgn) : "–"}</td>
                <td className="py-3 pr-4 text-ink-soft">{c.lastOrderAt ? day(c.lastOrderAt) : "–"}</td>
                <td className="py-3 text-ink-soft">
                  {c.hasAccount ? "Yes" : "Guest"}
                  {c.newsletter && ", on the newsletter"}
                </td>
              </tr>
            ))}
            {list.length === 0 && (
              <tr>
                <td colSpan={5} className="py-10 text-center">
                  No customers here yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
