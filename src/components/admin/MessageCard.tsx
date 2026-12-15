"use client";

import { deleteMessage, setMessageHandled } from "@/app/admin/messages/actions";
import { ConfirmButton, useAdminAction } from "./controls";
import { dateTime } from "./ui";

export type AdminMessage = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  replyBy: string[];
  message: string;
  handled: boolean;
  createdAt: string;
};

const REPLY_LABEL: Record<string, string> = { email: "Email", phone: "Phone call", whatsapp: "WhatsApp" };

/** One message from the Contact page, with quick ways to reply. */
export function MessageCard({ m }: { m: AdminMessage }) {
  const [run, pending] = useAdminAction();
  const digits = m.phone?.replace(/\D/g, "") ?? "";
  const wa = digits ? `https://wa.me/${digits.startsWith("0") ? `234${digits.slice(1)}` : digits}` : null;
  return (
    <article className="grid gap-5 border-b border-ink/10 py-6 md:grid-cols-[minmax(0,1fr)_auto]">
      <div className="min-w-0">
        <p className="text-base text-ink-soft tabular-nums">{dateTime(m.createdAt)}</p>
        <h2 className="mt-1 text-lg font-semibold">{m.name}</h2>
        <p className="mt-1 flex flex-wrap gap-x-5 gap-y-1 text-base">
          <a href={`mailto:${m.email}`} className="underline underline-offset-4">
            {m.email}
          </a>
          {m.phone && (
            <a href={`tel:${m.phone}`} className="underline underline-offset-4">
              {m.phone}
            </a>
          )}
          {wa && m.replyBy.includes("whatsapp") && (
            <a href={wa} target="_blank" rel="noopener" className="underline underline-offset-4">
              Open in WhatsApp
            </a>
          )}
        </p>
        {m.replyBy.length > 0 && <p className="mt-1 text-base text-ink-soft">Prefers: {m.replyBy.map((r) => REPLY_LABEL[r] ?? r).join(", ")}</p>}
        <p className="mt-4 whitespace-pre-line text-pretty">{m.message}</p>
      </div>
      <div className="flex flex-wrap items-start gap-2 md:flex-col md:items-stretch">
        <button type="button" className={`btn h-11 min-h-0 ${m.handled ? "btn-outline" : ""}`} disabled={pending} onClick={() => run(() => setMessageHandled(m.id, !m.handled))}>
          {m.handled ? "Move back to new" : "Mark as answered"}
        </button>
        <ConfirmButton
          label="Delete"
          title="Delete this message?"
          body="It is removed for good. To keep it on record, mark it as answered instead."
          confirmLabel="Delete message"
          onConfirm={() => run(() => deleteMessage(m.id))}
        />
      </div>
    </article>
  );
}
