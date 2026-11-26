"use client";

import { useActionState, useRef } from "react";
import { resolveAttention, updateOrderStatus, type ActionResult } from "@/app/admin/actions";
import type { OrderStatus } from "@/lib/admin/data";

const initial: ActionResult = {};

/** The one obvious next step for an order, plus cancel (with a confirmation). */
export function OrderActions({ orderId, status, needsAttention }: { orderId: string; status: OrderStatus; needsAttention: boolean }) {
  const [state, action, pending] = useActionState(updateOrderStatus, initial);
  const [attState, attAction, attPending] = useActionState(resolveAttention, initial);
  const dialog = useRef<HTMLDialogElement>(null);
  const canCancel = ["pending", "paid", "processing"].includes(status);

  return (
    <div className="space-y-6">
      {status === "paid" && (
        <form action={action}>
          <input type="hidden" name="orderId" value={orderId} />
          <input type="hidden" name="to" value="processing" />
          <button type="submit" className="btn w-full" disabled={pending}>
            {pending ? "Saving…" : "Start packing"}
          </button>
          <p className="mt-2 text-base text-ink-soft">Marks the order as being packed.</p>
        </form>
      )}
      {status === "processing" && (
        <form action={action} className="space-y-3">
          <input type="hidden" name="orderId" value={orderId} />
          <input type="hidden" name="to" value="shipped" />
          <div>
            <label htmlFor="tracking" className="label mb-2 block">
              Tracking number (optional)
            </label>
            <input id="tracking" name="tracking" className="field" maxLength={80} placeholder="e.g. DHL 1234567890" />
          </div>
          <button type="submit" className="btn w-full" disabled={pending}>
            {pending ? "Saving…" : "Mark as shipped"}
          </button>
        </form>
      )}
      {status === "shipped" && (
        <form action={action}>
          <input type="hidden" name="orderId" value={orderId} />
          <input type="hidden" name="to" value="delivered" />
          <button type="submit" className="btn w-full" disabled={pending}>
            {pending ? "Saving…" : "Mark as delivered"}
          </button>
        </form>
      )}
      {(status === "delivered" || status === "cancelled" || status === "refunded") && (
        <p className="text-ink-soft">This order is complete. Nothing more to do.</p>
      )}

      {needsAttention && (
        <form action={attAction} className="border border-tangerine/40 bg-tangerine/5 p-4">
          <input type="hidden" name="orderId" value={orderId} />
          <p className="text-base">Once you have checked the payment and stock for this order, clear the flag.</p>
          <button type="submit" className="btn btn-outline mt-3 w-full" disabled={attPending}>
            {attPending ? "Saving…" : "Mark as checked"}
          </button>
          {attState.error && <p className="mt-2 text-vermilion">{attState.error}</p>}
        </form>
      )}

      {canCancel && (
        <>
          <button type="button" className="text-link label cursor-pointer text-crimson" onClick={() => dialog.current?.showModal()}>
            Cancel this order
          </button>
          <dialog ref={dialog} className="m-auto w-[min(92vw,28rem)] p-6 backdrop:bg-ink/40" aria-labelledby="cancel-title">
            <form action={action} onSubmit={() => dialog.current?.close()}>
              <input type="hidden" name="orderId" value={orderId} />
              <input type="hidden" name="to" value="cancelled" />
              <h2 id="cancel-title" className="font-display text-xl">
                Cancel this order?
              </h2>
              <p className="mt-3 text-ink-soft">This cannot be undone. Remember to contact the customer about their payment.</p>
              {status !== "pending" && (
                <label className="mt-5 flex items-center gap-3">
                  <input type="checkbox" name="restock" defaultChecked className="h-5 w-5 accent-[var(--color-ink)]" />
                  Put the pieces back in stock
                </label>
              )}
              <div className="mt-6 flex gap-3">
                <button type="button" className="btn btn-outline flex-1" onClick={() => dialog.current?.close()}>
                  Keep order
                </button>
                <button type="submit" className="btn flex-1 border-crimson bg-crimson hover:border-crimson hover:bg-crimson/90">
                  Cancel order
                </button>
              </div>
            </form>
          </dialog>
        </>
      )}

      <p role="status" className={state.error ? "text-vermilion" : "text-emerald"}>
        {state.error ?? state.message ?? attState.message}
      </p>
    </div>
  );
}
