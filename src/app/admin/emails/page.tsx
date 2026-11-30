import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { RetryEmail, TestEmailForm } from "@/components/admin/EmailTools";
import { AdminTitle, dateTime } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { emailConfig } from "@/lib/email/notify";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Emails" };

const KINDS: Record<string, string> = {
  order_confirmation: "Order confirmation and receipt",
  admin_new_order: "New order (to the shop)",
  admin_low_stock: "Low stock (to the shop)",
  shipped: "On its way",
  delivered: "Delivered",
  back_in_stock: "Back in stock",
  welcome: "Welcome",
};
const RETRYABLE = ["shipped", "delivered", "back_in_stock"];

export default function EmailsPage({ searchParams }: PageProps<"/admin/emails">) {
  return (
    <>
      <AdminTitle title="Emails" sub="The emails the shop sends with Resend: order confirmations and receipts, shipping and delivery updates, back-in-stock alerts, welcome emails, and alerts to you." />
      <Suspense fallback={<div className="h-96 animate-pulse bg-sand" aria-hidden="true" />}>
        <Body searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Body({ searchParams }: { searchParams: PageProps<"/admin/emails">["searchParams"] }) {
  await requireAdmin();
  const sp = await searchParams;
  const onlyFailed = sp.view === "failed";
  const c = emailConfig();
  const db = await createClient();
  let q = db.from("email_log").select("id,kind,ref,recipient,subject,status,error,created_at").order("created_at", { ascending: false }).limit(100);
  if (onlyFailed) q = q.eq("status", "failed");
  const [{ data: rows }, { count: failed }] = await Promise.all([q, db.from("email_log").select("id", { count: "exact", head: true }).eq("status", "failed")]);
  const local = /localhost|127\.0\.0\.1/.test(c.siteUrl);
  const checks = [
    { ok: Boolean(c.apiKey), label: "Resend API key (RESEND_API_KEY)", help: "Create one in Resend → API Keys, with “Sending access”." },
    { ok: Boolean(c.from), label: `Sender (EMAIL_FROM)${c.from ? `: ${c.from}` : ""}`, help: "An address on a domain you have verified in Resend, e.g. Ebonímode <orders@ebonimode.com>." },
    { ok: c.adminTo.length > 0, label: `Shop alerts go to (ADMIN_ALERT_EMAIL)${c.adminTo.length ? `: ${c.adminTo.join(", ")}` : ""}`, help: "Where new-order and low-stock alerts are sent. Several addresses can be separated by commas." },
    { ok: !local, label: `Links in emails point to ${c.siteUrl}`, help: "Set NEXT_PUBLIC_SITE_URL (and SITE_URL in Supabase) to the live web address before launch, or links will open this computer." },
  ];
  return (
    <>
      <section aria-labelledby="setup-title" className="border border-ink/15 bg-white p-4 md:p-6">
        <h2 id="setup-title" className="font-display text-xl">
          Setup
        </h2>
        <ul className="mt-4 space-y-3">
          {checks.map((k) => (
            <li key={k.label} className="flex gap-3">
              <span aria-hidden="true" className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center text-sm ${k.ok ? "bg-emerald/12 text-emerald-deep" : "bg-tangerine/15 text-chestnut"}`}>
                {k.ok ? "✓" : "!"}
              </span>
              <span>
                <span className="sr-only">{k.ok ? "Done: " : "To do: "}</span>
                {k.label}
                {!k.ok && <span className="block text-sm text-ink-soft">{k.help}</span>}
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-ink-soft">
          Order confirmations and shop alerts are sent by the payment system in Supabase, which needs the same RESEND_API_KEY, EMAIL_FROM, ADMIN_ALERT_EMAIL and SITE_URL set as Edge Function secrets.
        </p>
        <div className="mt-6 border-t border-ink/10 pt-5">
          <TestEmailForm defaultTo={c.adminTo[0] ?? ""} />
        </div>
      </section>

      <section aria-labelledby="log-title" className="mt-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="log-title" className="font-display text-xl">
            Sent emails
          </h2>
          <nav aria-label="Email views" className="flex gap-2">
            <Link href="/admin/emails" aria-current={!onlyFailed ? "page" : undefined} className={`flex h-10 items-center border px-3 text-sm ${!onlyFailed ? "border-emerald bg-emerald/10 text-emerald-deep" : "border-ink/20"}`}>
              Latest 100
            </Link>
            <Link href="/admin/emails?view=failed" aria-current={onlyFailed ? "page" : undefined} className={`flex h-10 items-center border px-3 text-sm ${onlyFailed ? "border-emerald bg-emerald/10 text-emerald-deep" : "border-ink/20"}`}>
              Failed ({failed ?? 0})
            </Link>
          </nav>
        </div>
        <div className="relative mt-4 overflow-x-auto">
          <table className="w-full min-w-[42rem] text-left text-sm">
            <thead className="border-b border-ink/15 text-ink-soft">
              <tr>
                <th scope="col" className="py-2 pr-3 font-medium">When</th>
                <th scope="col" className="py-2 pr-3 font-medium">Email</th>
                <th scope="col" className="py-2 pr-3 font-medium">To</th>
                <th scope="col" className="py-2 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10">
              {(rows ?? []).map((r) => (
                <tr key={r.id} className="align-top">
                  <td className="py-2 pr-3 whitespace-nowrap text-ink-soft">{dateTime(r.created_at)}</td>
                  <td className="py-2 pr-3">
                    {KINDS[r.kind] ?? r.kind}
                    {r.subject && <span className="block text-ink-soft">{r.subject}</span>}
                  </td>
                  <td className="py-2 pr-3 break-all">{r.recipient}</td>
                  <td className="py-2">
                    <span className={`px-2 py-0.5 font-medium ${r.status === "sent" ? "bg-emerald/12 text-emerald-deep" : r.status === "failed" ? "bg-crimson/10 text-crimson" : "bg-gold/15"}`}>
                      {r.status === "sent" ? "Sent" : r.status === "failed" ? "Failed" : "Sending"}
                    </span>
                    {r.error && <span className="mt-1 block max-w-xs text-ink-soft">{r.error}</span>}
                    {r.status === "failed" && RETRYABLE.includes(r.kind) && <RetryEmail id={r.id} />}
                  </td>
                </tr>
              ))}
              {(rows ?? []).length === 0 && (
                <tr>
                  <td colSpan={4} className="py-10 text-center text-ink-soft">
                    No emails yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
