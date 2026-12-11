"use client";

import { useActionState, useState } from "react";
import { adjustGiftCard, issueGiftCard, setGiftCardActive } from "@/app/admin/gift-cards/actions";
import type { FormResult } from "@/lib/admin/server";
import { ConfirmButton, ResultLine, useAdminAction } from "./controls";

const initial: FormResult = {};
const label = "label mb-2 block";

/** Issue a new card: the value, and who it is for (optional, for your records). */
export function IssueGiftCardForm() {
  const [state, action, pending] = useActionState(issueGiftCard, initial);
  return (
    <form action={action} className="max-w-2xl space-y-6">
      <div>
        <label htmlFor="gc-amount" className={label}>
          Value in naira
        </label>
        <input id="gc-amount" name="amount" inputMode="numeric" required placeholder="50000" className="field max-w-xs tabular-nums" />
      </div>
      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor="gc-name" className={label}>
            For (optional)
          </label>
          <input id="gc-name" name="recipientName" maxLength={120} autoComplete="off" className="field" />
        </div>
        <div>
          <label htmlFor="gc-email" className={label}>
            Their email (optional)
          </label>
          <input id="gc-email" name="recipientEmail" type="email" maxLength={254} autoComplete="off" className="field" />
        </div>
      </div>
      <div>
        <label htmlFor="gc-message" className={label}>
          Message (optional)
        </label>
        <textarea id="gc-message" name="message" rows={3} maxLength={500} className="field min-h-24" />
        <p className="mt-2 text-base text-ink-soft">For your records. Send the code to the customer yourself, for example by WhatsApp or email.</p>
      </div>
      <button type="submit" className="btn" disabled={pending}>
        {pending ? "Issuing…" : "Issue the card"}
      </button>
      <ResultLine result={state} />
    </form>
  );
}

/** Copy the code in one tap, to paste into WhatsApp or an email. */
export function CopyCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="btn btn-outline h-11 min-h-0"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(code);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        } catch {
          /* clipboard blocked: the code is on screen to copy by hand */
        }
      }}
    >
      {copied ? "Copied" : "Copy code"}
    </button>
  );
}

/** Add to or take from the balance, with a reason kept in the history. */
export function AdjustGiftCardForm({ id }: { id: string }) {
  const [state, action, pending] = useActionState(adjustGiftCard, initial);
  return (
    <form action={action} className="max-w-2xl space-y-5">
      <input type="hidden" name="cardId" value={id} />
      <fieldset>
        <legend className={label}>Change the balance</legend>
        <div className="flex flex-wrap gap-6">
          <label className="flex min-h-11 cursor-pointer items-center gap-2">
            <input type="radio" name="direction" value="add" defaultChecked className="h-4 w-4 accent-[var(--color-ink)]" /> Add
          </label>
          <label className="flex min-h-11 cursor-pointer items-center gap-2">
            <input type="radio" name="direction" value="remove" className="h-4 w-4 accent-[var(--color-ink)]" /> Take off
          </label>
        </div>
      </fieldset>
      <div className="grid gap-5 sm:grid-cols-[12rem_minmax(0,1fr)]">
        <div>
          <label htmlFor="adj-amount" className={label}>
            Amount in naira
          </label>
          <input id="adj-amount" name="amount" inputMode="numeric" required className="field tabular-nums" />
        </div>
        <div>
          <label htmlFor="adj-note" className={label}>
            Reason
          </label>
          <input id="adj-note" name="note" required maxLength={200} placeholder="Refund for order 1042" className="field" />
        </div>
      </div>
      <button type="submit" className="btn btn-outline" disabled={pending}>
        {pending ? "Saving…" : "Save the change"}
      </button>
      <ResultLine result={state} />
    </form>
  );
}

/** Switch a card off (stops working at checkout at once) or back on. */
export function GiftCardActiveToggle({ id, active, code }: { id: string; active: boolean; code: string }) {
  const [run, pending] = useAdminAction();
  if (!active) {
    return (
      <button type="button" className="btn btn-outline h-11 min-h-0" disabled={pending} onClick={() => run(() => setGiftCardActive(id, true))}>
        Switch back on
      </button>
    );
  }
  return (
    <ConfirmButton
      label="Switch off"
      title={`Switch off ${code}?`}
      body="It will stop working at checkout straight away. The balance is kept, and you can switch it back on."
      confirmLabel="Switch off"
      onConfirm={() => run(() => setGiftCardActive(id, false))}
    />
  );
}
