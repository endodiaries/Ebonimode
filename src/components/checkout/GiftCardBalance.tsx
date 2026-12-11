"use client";

import { useState, useTransition } from "react";
import { checkGiftCard } from "@/app/checkout/actions";

const naira = (n: number) => new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 }).format(n);

/** Looks up a gift card's balance on the server (rate limited). */
export function GiftCardBalance() {
  const [code, setCode] = useState("");
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!code.trim()) return;
        start(async () => {
          const r = await checkGiftCard(code);
          setResult(r.balanceNgn === undefined ? { ok: false, text: r.error ?? "That gift card code is not valid." } : { ok: true, text: `${naira(r.balanceNgn)} left on this card.` });
        });
      }}
    >
      <label htmlFor="gc-code" className="label mb-2 block">
        Gift card code
      </label>
      <div className="flex gap-2">
        <input
          id="gc-code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          className="field min-w-0 flex-1 font-mono uppercase"
          autoComplete="off"
          spellCheck={false}
          maxLength={40}
          placeholder="EBO-XXXX-XXXX-XXXX"
        />
        <button type="submit" className="btn btn-outline min-h-0 px-5" disabled={pending || !code.trim()}>
          {pending ? "Checking…" : "Check"}
        </button>
      </div>
      <p role="status" className={`mt-3 min-h-7 text-base ${result?.ok ? "text-ink" : "text-vermilion"}`}>
        {result?.text}
      </p>
    </form>
  );
}
