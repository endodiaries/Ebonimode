"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { applyCounts } from "@/app/admin/stock/actions";
import { ResultLine, useAdminAction } from "@/components/admin/controls";
import type { FormResult } from "@/lib/admin/server";

export type CountPiece = {
  productId: string;
  name: string;
  sizes: { variantId: string; size: string; stock: number; codes: string[] }[];
};

type Detector = { detect: (src: HTMLVideoElement) => Promise<{ rawValue: string }[]> };
type DetectorCtor = new (opts?: { formats?: string[] }) => Detector;

const STORE = "ebonimode-stocktake";

/**
 * Stocktake: count what is on the shelf, size by size. Counts are kept on this device until
 * applied, so a phone can be put down mid-count. Barcodes (or SKUs) can be scanned with the
 * camera where the browser supports it, or typed / scanned with a barcode gun: each scan adds one.
 */
export function CountScreen({ pieces }: { pieces: CountPiece[] }) {
  const [counted, setCounted] = useState<Record<string, string>>({});
  const [loaded, setLoaded] = useState(false);
  const [q, setQ] = useState("");
  const [onlyCounted, setOnlyCounted] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [note, setNote] = useState("");
  const [code, setCode] = useState("");
  const [flash, setFlash] = useState("");
  const [result, setResult] = useState<FormResult>({});
  const [run, pending] = useAdminAction();

  // Restore a count in progress.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE) ?? "{}") as Record<string, string>;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-off restore from this device's storage
      setCounted(saved);
    } catch {
      /* storage unavailable: start fresh */
    }
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(STORE, JSON.stringify(counted));
    } catch {
      /* storage unavailable */
    }
  }, [counted, loaded]);

  const byCode = useMemo(() => {
    const m = new Map<string, { variantId: string; label: string }>();
    for (const p of pieces) for (const s of p.sizes) for (const c of s.codes) m.set(c.toLowerCase(), { variantId: s.variantId, label: `${p.name} · size ${s.size}` });
    return m;
  }, [pieces]);

  const scan = (raw: string) => {
    const hit = byCode.get(raw.trim().toLowerCase());
    if (!hit) {
      setFlash(`No piece has the code ${raw.trim()}.`);
      return;
    }
    setCounted((c) => ({ ...c, [hit.variantId]: String((Number(c[hit.variantId]) || 0) + 1) }));
    setFlash(`${hit.label}: one more counted`);
  };

  const visible = pieces.filter((p) => {
    if (q && !p.name.toLowerCase().includes(q.trim().toLowerCase())) return false;
    if (onlyCounted) return p.sizes.some((s) => counted[s.variantId] !== undefined && counted[s.variantId] !== "");
    return true;
  });

  const entries = pieces.flatMap((p) =>
    p.sizes.flatMap((s) => {
      const v = counted[s.variantId];
      return v === undefined || v === "" ? [] : [{ variantId: s.variantId, label: `${p.name} · size ${s.size}`, expected: s.stock, counted: Number(v) }];
    }),
  );
  const differences = entries.filter((e) => e.counted !== e.expected);

  const clear = () => {
    setCounted({});
    setReviewing(false);
    setResult({});
  };

  return (
    <div className="pb-28">
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-full min-w-0 sm:w-auto sm:flex-1">
          <label htmlFor="ct-code" className="label mb-1 block text-ink-soft">
            Scan or type a barcode / SKU
          </label>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (code.trim()) scan(code);
              setCode("");
            }}
            className="flex gap-2"
          >
            <input id="ct-code" value={code} onChange={(e) => setCode(e.target.value)} autoComplete="off" enterKeyHint="done" className="field h-11 min-h-0 min-w-0 flex-1" placeholder="Each scan adds one" />
            <button type="submit" className="btn btn-outline h-11 min-h-0">
              Add
            </button>
          </form>
        </div>
        <CameraScan onCode={scan} />
      </div>
      <p role="status" aria-live="polite" className="mt-2 min-h-6 text-base text-emerald-deep">
        {flash}
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-4">
        <label htmlFor="ct-q" className="sr-only">
          Find a piece
        </label>
        <input id="ct-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a piece" className="field h-11 min-h-0 w-64 max-w-full" />
        <label className="flex min-h-11 cursor-pointer items-center gap-2 text-base">
          <input type="checkbox" checked={onlyCounted} onChange={(e) => setOnlyCounted(e.target.checked)} className="h-5 w-5 accent-[var(--color-ink)]" />
          Only show what I have counted
        </label>
      </div>

      <ul className="mt-6 space-y-6">
        {visible.map((p) => (
          <li key={p.productId} className="border-b border-ink/10 pb-5">
            <h2 className="font-medium">{p.name}</h2>
            <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6 xl:grid-cols-8">
              {p.sizes.map((s) => {
                const v = counted[s.variantId] ?? "";
                const off = v !== "" && Number(v) !== s.stock;
                return (
                  <div key={s.variantId} className={`border p-2 ${v === "" ? "border-ink/15" : off ? "border-tangerine bg-tangerine/10" : "border-emerald/40 bg-emerald/5"}`}>
                    <label htmlFor={`ct-${s.variantId}`} className="flex justify-between text-base">
                      <span className="font-medium">{s.size}</span>
                      <span className="text-sm text-ink-soft">exp. {s.stock}</span>
                    </label>
                    <input
                      id={`ct-${s.variantId}`}
                      value={v}
                      onChange={(e) => setCounted((c) => ({ ...c, [s.variantId]: e.target.value.replace(/\D/g, "").slice(0, 5) }))}
                      inputMode="numeric"
                      placeholder="–"
                      className="field mt-1 h-11 min-h-0 text-center tabular-nums"
                    />
                  </div>
                );
              })}
            </div>
          </li>
        ))}
        {visible.length === 0 && <li className="text-ink-soft">Nothing matches.</li>}
      </ul>

      {/* Always-visible footer with the running total and the next step. */}
      <div className="pb-safe fixed inset-x-0 bottom-[var(--tabbar-h,0px)] z-30 border-t border-ink/15 bg-ivory md:bottom-0">
        <div className="gutter mx-auto flex max-w-[90rem] flex-wrap items-center justify-between gap-3 py-3">
          <p className="text-base">
            <strong className="tabular-nums">{entries.length}</strong> {entries.length === 1 ? "size" : "sizes"} counted · <strong className="tabular-nums">{differences.length}</strong> different
          </p>
          <div className="flex gap-3">
            {entries.length > 0 && (
              <button type="button" className="btn btn-outline h-11 min-h-0" onClick={clear}>
                Start over
              </button>
            )}
            <button type="button" className="btn h-11 min-h-0" disabled={entries.length === 0} onClick={() => setReviewing(true)}>
              Review and apply
            </button>
          </div>
        </div>
      </div>

      {reviewing && (
        <div role="dialog" aria-modal="true" aria-labelledby="review-title" className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 sm:items-center" onClick={(e) => e.target === e.currentTarget && setReviewing(false)}>
          <div className="max-h-[90dvh] w-full max-w-2xl overflow-y-auto bg-ivory p-5 md:p-8">
            <h2 id="review-title" className="font-display text-xl">
              Review the count
            </h2>
            {differences.length === 0 ? (
              <p className="mt-3">All {entries.length} counted sizes match the system. Applying records that they were checked.</p>
            ) : (
              <>
                <p className="mt-3 text-ink-soft">
                  {differences.length === 1 ? "This size will be corrected." : `These ${differences.length} sizes will be corrected.`} Sizes that match stay as they are.
                </p>
                <ul className="mt-4 divide-y divide-ink/10">
                  {differences.map((d) => (
                    <li key={d.variantId} className="flex justify-between gap-3 py-2 text-base">
                      <span>{d.label}</span>
                      <span className="whitespace-nowrap tabular-nums">
                        {d.expected} → <strong>{d.counted}</strong>{" "}
                        <span className={d.counted > d.expected ? "text-emerald-deep" : "text-crimson"}>({d.counted > d.expected ? "+" : ""}{d.counted - d.expected})</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            )}
            <label htmlFor="ct-note" className="label mt-6 mb-2 block">
              Note for the history (optional)
            </label>
            <input id="ct-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="e.g. End of month count, Lekki studio" className="field" />
            <p className="mt-3 text-base text-ink-soft">“Expected” numbers were read when you opened this page. If something sold since, recount that size before applying.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                className="btn"
                disabled={pending}
                onClick={() =>
                  run(async () => {
                    const r = await applyCounts(entries.map((e) => ({ variantId: e.variantId, counted: e.counted })), note);
                    setResult(r);
                    if (r.ok) {
                      setCounted({});
                      setReviewing(false);
                      setNote("");
                    }
                  })
                }
              >
                {pending ? "Applying…" : "Apply the count"}
              </button>
              <button type="button" className="btn btn-outline" onClick={() => setReviewing(false)}>
                Keep counting
              </button>
            </div>
            {result.error && <p className="mt-3 text-vermilion">{result.error}</p>}
          </div>
        </div>
      )}
      <div className="mt-6">
        <ResultLine result={result.ok ? result : {}} />
      </div>
    </div>
  );
}

/** Camera barcode scanning, offered only where the browser can read barcodes (most Android phones). */
function CameraScan({ onCode }: { onCode: (code: string) => void }) {
  const [supported, setSupported] = useState(false);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const video = useRef<HTMLVideoElement>(null);
  const last = useRef<{ code: string; at: number }>({ code: "", at: 0 });
  // The latest callback, so the camera does not restart every time a count changes.
  const handler = useRef(onCode);
  useEffect(() => {
    handler.current = onCode;
  }, [onCode]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- feature detection needs the browser
    setSupported(typeof window !== "undefined" && "BarcodeDetector" in window);
  }, []);

  useEffect(() => {
    if (!open) return;
    let stream: MediaStream | null = null;
    let timer = 0;
    let stopped = false;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        if (!video.current || stopped) return;
        video.current.srcObject = stream;
        await video.current.play();
        const Ctor = (window as unknown as { BarcodeDetector: DetectorCtor }).BarcodeDetector;
        const detector = new Ctor();
        const tick = async () => {
          if (stopped || !video.current) return;
          try {
            for (const b of await detector.detect(video.current)) {
              const now = Date.now();
              // The same code is ignored for 1.5 s so one scan counts once.
              if (b.rawValue && (b.rawValue !== last.current.code || now - last.current.at > 1500)) {
                last.current = { code: b.rawValue, at: now };
                handler.current(b.rawValue);
                navigator.vibrate?.(60);
              }
            }
          } catch {
            /* a frame that could not be read */
          }
          timer = window.setTimeout(tick, 250);
        };
        tick();
      } catch {
        setError("The camera could not be opened. Allow camera access, or type the codes instead.");
      }
    })();
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [open]);

  if (!supported) return null;
  return (
    <>
      <button type="button" className="btn h-11 min-h-0" onClick={() => setOpen(true)}>
        Scan with camera
      </button>
      {open && (
        <div role="dialog" aria-modal="true" aria-label="Camera scanner" className="fixed inset-0 z-50 flex flex-col bg-ink">
          {/* Camera preview only: there is no speech to caption. */}
          <video ref={video} playsInline muted className="h-full w-full flex-1 object-cover" />
          <div className="gutter flex items-center justify-between gap-3 bg-ivory py-3">
            <p className="text-base">{error || "Point at a barcode. Each scan adds one."}</p>
            <button type="button" className="btn h-11 min-h-0" onClick={() => setOpen(false)} autoFocus>
              Done
            </button>
          </div>
        </div>
      )}
    </>
  );
}
