"use client";

import { useActionState, useState } from "react";
import { retryEmail, sendTestEmail } from "@/app/admin/emails/actions";
import type { FormResult } from "@/lib/admin/server";
import { ResultLine, useAdminAction } from "./controls";

const initial: FormResult = {};

export function TestEmailForm({ defaultTo }: { defaultTo: string }) {
  const [state, action, pending] = useActionState(sendTestEmail, initial);
  return (
    <form action={action} className="flex flex-wrap items-end gap-3">
      <div className="w-full sm:w-80">
        <label htmlFor="te-to" className="label mb-1 block text-ink-soft">
          Send a test to
        </label>
        <input id="te-to" name="to" type="email" defaultValue={defaultTo} placeholder="you@example.com" className="field" />
      </div>
      <button type="submit" className="btn" disabled={pending}>
        {pending ? "Sending…" : "Send test email"}
      </button>
      <div className="basis-full">
        <ResultLine result={state} />
      </div>
    </form>
  );
}

export function RetryEmail({ id }: { id: string }) {
  const [run, pending] = useAdminAction();
  const [result, setResult] = useState<FormResult>({});
  return (
    <span className="inline-flex flex-col items-start">
      <button type="button" className="h-9 cursor-pointer text-sm underline underline-offset-4" disabled={pending} onClick={() => run(async () => setResult(await retryEmail(id)))}>
        {pending ? "Trying…" : "Try again"}
      </button>
      {(result.error || result.message) && <span className={`text-sm ${result.error ? "text-vermilion" : "text-emerald"}`}>{result.error ?? result.message}</span>}
    </span>
  );
}
