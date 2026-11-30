"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { deleteReview, moderateReview, saveReply } from "@/app/admin/reviews/actions";
import { CldImage } from "@/components/brand/CldImage";
import type { AdminReview } from "@/lib/admin/shop";
import type { FormResult } from "@/lib/admin/server";
import { ConfirmButton, ResultLine, useAdminAction } from "./controls";
import { dateTime } from "./ui";

const initial: FormResult = {};

/** One review to moderate: approve or reject, reply in the shop's name, or delete. */
export function ReviewCard({ r }: { r: AdminReview }) {
  const [run, pending] = useAdminAction();
  const [result, setResult] = useState<FormResult>({});
  const [replyState, replyAction, replying] = useActionState(saveReply, initial);
  const [showReply, setShowReply] = useState(Boolean(r.reply));
  const act = (status: "approved" | "rejected" | "pending") => run(async () => setResult(await moderateReview(r.id, status)));
  return (
    <article className="grid gap-5 border-b border-ink/10 py-6 md:grid-cols-[5rem_minmax(0,1fr)_auto]">
      <Link href={r.productSlug ? `/product/${r.productSlug}` : "#"} target="_blank" className="card-studio relative hidden h-28 w-20 overflow-hidden md:block" aria-label={`Open ${r.productName}`}>
        {r.image && <CldImage publicId={r.image} alt="" sizes="5rem" className="object-contain object-bottom" />}
      </Link>
      <div className="min-w-0">
        <p className="text-base text-ink-soft">
          {r.productName}
          {!r.productShown && " (hidden from the shop)"}
        </p>
        <p className="mt-1 flex flex-wrap items-center gap-3">
          <span aria-label={`${r.rating} out of 5 stars`} className="text-lg tracking-[0.15em] text-ink">
            {"★".repeat(r.rating)}
            <span className="text-ink/25">{"★".repeat(5 - r.rating)}</span>
          </span>
          {r.verified && <span className="bg-emerald/12 px-2 py-0.5 text-sm font-medium text-emerald-deep">Verified purchase</span>}
        </p>
        {r.title && <h2 className="mt-2 font-medium">{r.title}</h2>}
        {r.body && <p className="mt-1 whitespace-pre-line">{r.body}</p>}
        {r.photos.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-2">
            {r.photos.map((p) => (
              <li key={p} className="relative h-24 w-20 overflow-hidden border border-ink/10 bg-sand">
                <CldImage publicId={p} alt="Customer photo" sizes="5rem" className="object-cover" />
              </li>
            ))}
          </ul>
        )}
        <p className="mt-2 text-sm text-ink-soft">
          {r.customer} · {dateTime(r.createdAt)}
        </p>

        {showReply ? (
          <form action={replyAction} className="mt-4 max-w-2xl">
            <input type="hidden" name="reviewId" value={r.id} />
            <label htmlFor={`reply-${r.id}`} className="label mb-2 block">
              Reply from Ebonímode (shown under the review)
            </label>
            <textarea id={`reply-${r.id}`} name="reply" defaultValue={r.reply} rows={3} maxLength={1000} className="field py-3" />
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <button type="submit" className="btn btn-outline h-11 min-h-0" disabled={replying}>
                {replying ? "Saving…" : "Save reply"}
              </button>
              <ResultLine result={replyState} />
            </div>
          </form>
        ) : (
          <button type="button" className="mt-3 h-11 cursor-pointer text-base underline underline-offset-4" onClick={() => setShowReply(true)}>
            Write a reply
          </button>
        )}
      </div>
      <div className="flex flex-wrap items-start gap-2 md:flex-col md:items-stretch">
        {r.status !== "approved" && (
          <button type="button" className="btn h-11 min-h-0" disabled={pending} onClick={() => act("approved")}>
            Approve
          </button>
        )}
        {r.status !== "rejected" && (
          <button type="button" className="btn btn-outline h-11 min-h-0" disabled={pending} onClick={() => act("rejected")}>
            {r.status === "approved" ? "Hide it" : "Reject"}
          </button>
        )}
        <ConfirmButton
          label="Delete"
          title="Delete this review?"
          body="It is removed for good, including from the piece’s star rating. To keep it out of sight but on record, reject it instead."
          confirmLabel="Delete review"
          onConfirm={() => run(() => deleteReview(r.id))}
        />
        <ResultLine result={result} />
      </div>
    </article>
  );
}
