import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { MessageCard, type AdminMessage } from "@/components/admin/MessageCard";
import { AdminTitle } from "@/components/admin/ui";
import { adminDb } from "@/lib/admin/server";

export const metadata: Metadata = { title: "Messages" };

const TABS = [
  { key: "new", label: "New" },
  { key: "answered", label: "Answered" },
] as const;

export default function MessagesPage({ searchParams }: PageProps<"/admin/messages">) {
  return (
    <>
      <AdminTitle title="Messages" sub="Messages sent from the Contact page. Reply by email, phone or WhatsApp, then mark each one as answered." />
      <Suspense fallback={<div className="h-96 animate-pulse bg-sand" aria-hidden="true" />}>
        <List searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function List({ searchParams }: { searchParams: PageProps<"/admin/messages">["searchParams"] }) {
  const sp = await searchParams;
  const tab = sp.tab === "answered" ? "answered" : "new";
  const db = await adminDb();
  const [{ data, error }, newCount, answeredCount] = await Promise.all([
    db.from("contact_messages").select("id,first_name,last_name,email,phone,reply_by,message,handled,created_at").eq("handled", tab === "answered").order("created_at", { ascending: false }).limit(200),
    db.from("contact_messages").select("id", { count: "exact", head: true }).eq("handled", false),
    db.from("contact_messages").select("id", { count: "exact", head: true }).eq("handled", true),
  ]);
  const counts = { new: newCount.count ?? 0, answered: answeredCount.count ?? 0 };
  const messages: AdminMessage[] = (data ?? []).map((r) => ({
    id: r.id as string,
    name: [r.first_name, r.last_name].filter(Boolean).join(" "),
    email: r.email as string,
    phone: (r.phone as string | null) ?? null,
    replyBy: (r.reply_by as string[] | null) ?? [],
    message: r.message as string,
    handled: Boolean(r.handled),
    createdAt: r.created_at as string,
  }));
  return (
    <>
      <nav aria-label="Message status" className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={`/admin/messages?tab=${t.key}`}
            aria-current={t.key === tab ? "page" : undefined}
            className={`flex h-11 items-center gap-2 border px-4 text-base ${t.key === tab ? "border-emerald bg-emerald/10 text-emerald-deep" : "border-ink/20 hover:border-ink"}`}
          >
            {t.label} <span className="tabular-nums text-ink-soft">{counts[t.key]}</span>
          </Link>
        ))}
      </nav>
      {error ? (
        <p role="alert" className="mt-10 text-vermilion">
          Messages could not be loaded. Please refresh the page.
        </p>
      ) : messages.length === 0 ? (
        <p className="mt-10 text-ink-soft">{tab === "new" ? "No new messages. Messages from the Contact page will appear here." : "Nothing here yet."}</p>
      ) : (
        <div className="mt-4 border-t border-ink/10">
          {messages.map((m) => (
            <MessageCard key={`${m.id}-${m.handled}`} m={m} />
          ))}
        </div>
      )}
    </>
  );
}
