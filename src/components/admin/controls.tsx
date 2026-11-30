"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState, useTransition, type ReactNode } from "react";
import { INK, IVORY, contrastRatio, readableOn } from "@/lib/colour";
import { STORY_PALETTE } from "@/lib/palette";

/** Runs a server action, then refreshes the page's data. Returns [run, pending]. */
export function useAdminAction() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<unknown>) =>
    start(async () => {
      await fn();
      router.refresh();
    });
  return [run, pending] as const;
}

/**
 * A button that asks first, in a proper dialog (keyboard and screen-reader friendly), before
 * doing something that cannot be undone.
 */
export function ConfirmButton({
  label,
  title,
  body,
  confirmLabel,
  onConfirm,
  className = "h-11 cursor-pointer px-3 text-base text-crimson hover:underline",
}: {
  label: ReactNode;
  title: string;
  body: string;
  confirmLabel: string;
  onConfirm: () => void;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  return (
    <>
      <button type="button" className={className} onClick={() => ref.current?.showModal()}>
        {label}
      </button>
      <dialog
        ref={ref}
        aria-labelledby={titleId}
        className="m-auto w-[min(28rem,calc(100vw-2rem))] bg-ivory p-6 text-ink backdrop:bg-ink/40"
        onClick={(e) => e.target === e.currentTarget && ref.current?.close()}
      >
        <h2 id={titleId} className="font-display text-xl">
          {title}
        </h2>
        <p className="mt-3 text-ink-soft">{body}</p>
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <button type="button" className="btn btn-outline" onClick={() => ref.current?.close()} autoFocus>
            Keep it
          </button>
          <button
            type="button"
            className="btn border-crimson bg-crimson hover:border-crimson hover:bg-crimson/85"
            onClick={() => {
              ref.current?.close();
              onConfirm();
            }}
          >
            {confirmLabel}
          </button>
        </div>
      </dialog>
    </>
  );
}

/** Earlier / later arrows for ordered lists (collections, homepage slides). */
export function MoveButtons({ name, first, last, onMove, disabled }: { name: string; first: boolean; last: boolean; onMove: (dir: -1 | 1) => void; disabled?: boolean }) {
  const cls = "flex h-11 w-11 cursor-pointer items-center justify-center border border-ink/20 hover:border-ink disabled:cursor-default disabled:opacity-30";
  return (
    <span className="flex gap-1">
      <button type="button" className={cls} aria-label={`Move ${name} earlier`} disabled={first || disabled} onClick={() => onMove(-1)}>
        ↑
      </button>
      <button type="button" className={cls} aria-label={`Move ${name} later`} disabled={last || disabled} onClick={() => onMove(1)}>
        ↓
      </button>
    </span>
  );
}

/**
 * Colour chooser: the brand palette as swatches, plus any other colour. Shows whether
 * ink or ivory text reads on it, so the admin can see what the site will do.
 */
export function ColourPicker({ name, value, label, help, onChange }: { name: string; value: string; label: string; help?: string; onChange?: (hex: string) => void }) {
  const [hex, setHexState] = useState(value.toUpperCase());
  const setHex = (v: string) => {
    setHexState(v);
    onChange?.(v);
  };
  const valid = /^#[0-9A-F]{6}$/.test(hex);
  const id = useId();
  const inPalette = STORY_PALETTE.some((c) => c.hex === hex);
  const text = valid ? readableOn(hex) : "ink";
  const ratio = valid ? contrastRatio(hex, text === "ink" ? INK : IVORY) : 0;
  return (
    <fieldset>
      <legend className="label mb-2">{label}</legend>
      {help && <p className="mb-3 text-base text-ink-soft">{help}</p>}
      <input type="hidden" name={name} value={hex} />
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={label}>
        {STORY_PALETTE.map((c) => (
          <button
            key={c.hex}
            type="button"
            role="radio"
            aria-checked={hex === c.hex}
            aria-label={c.name}
            title={c.name}
            onClick={() => setHex(c.hex)}
            className={`h-11 w-11 cursor-pointer border ${hex === c.hex ? "outline-2 outline-offset-2 outline-ink" : "border-ink/15"}`}
            style={{ background: c.hex }}
          />
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <label htmlFor={`${id}-custom`} className="text-base text-ink-soft">
          {inPalette ? "Or another colour:" : "Custom colour:"}
        </label>
        <input
          id={`${id}-custom`}
          type="color"
          value={valid ? hex.toLowerCase() : STORY_PALETTE[1].hex.toLowerCase()}
          onChange={(e) => setHex(e.target.value.toUpperCase())}
          className="h-11 w-14 cursor-pointer border border-ink/20 bg-white p-1"
        />
        <input
          aria-label="Colour code"
          value={hex}
          onChange={(e) => setHex(e.target.value.trim().toUpperCase())}
          maxLength={7}
          className="field h-11 min-h-0 w-32 font-mono uppercase"
        />
      </div>
      {valid ? (
        <p className="mt-3 flex items-center gap-3 text-base">
          <span className="inline-flex h-11 items-center px-4" style={{ background: hex, color: text === "ink" ? "var(--color-ink)" : "var(--color-ivory)" }}>
            Sample text
          </span>
          <span className="text-ink-soft">{ratio >= 4.5 ? "Text on this colour is easy to read." : "Text is hard to read on this colour; the site will keep words off it."}</span>
        </p>
      ) : (
        <p className="mt-3 text-vermilion">Type a colour code like #F2C21B.</p>
      )}
    </fieldset>
  );
}

/** Shows a result line from a server action (green for done, red for a problem). */
export function ResultLine({ result }: { result: { error?: string; message?: string } }) {
  if (!result.error && !result.message) return <p role="status" aria-live="polite" className="min-h-6" />;
  return (
    <p role={result.error ? "alert" : "status"} aria-live="polite" className={`min-h-6 text-base ${result.error ? "text-vermilion" : "text-emerald"}`}>
      {result.error ?? result.message}
    </p>
  );
}

/** Uploads one file to Cloudinary with a signed ticket from the server. Returns the new public id. */
export async function sendToCloudinary(
  ticket: { cloudName: string; apiKey: string; timestamp: number; signature: string; folder: string; publicId: string; resourceType: "image" | "video" },
  file: File,
): Promise<string | null> {
  const body = new FormData();
  body.set("file", file);
  body.set("api_key", ticket.apiKey);
  body.set("timestamp", String(ticket.timestamp));
  body.set("signature", ticket.signature);
  body.set("folder", ticket.folder);
  body.set("public_id", ticket.publicId);
  const endpoint = ticket.resourceType === "video" ? "video" : "image";
  // Large films go up in 20 MB pieces so a weak connection does not lose the whole upload.
  if (ticket.resourceType === "video" && file.size > 20 * 1024 * 1024) return sendInChunks(ticket, file);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${ticket.cloudName}/${endpoint}/upload`, { method: "POST", body });
  if (!res.ok) return null;
  return ((await res.json()) as { public_id?: string }).public_id ?? null;
}

async function sendInChunks(
  ticket: { cloudName: string; apiKey: string; timestamp: number; signature: string; folder: string; publicId: string },
  file: File,
): Promise<string | null> {
  const size = 20 * 1024 * 1024;
  const uploadId = `${ticket.publicId}-${Date.now()}`;
  let last: { public_id?: string } = {};
  for (let start = 0; start < file.size; start += size) {
    const end = Math.min(start + size, file.size);
    const body = new FormData();
    body.set("file", file.slice(start, end));
    body.set("api_key", ticket.apiKey);
    body.set("timestamp", String(ticket.timestamp));
    body.set("signature", ticket.signature);
    body.set("folder", ticket.folder);
    body.set("public_id", ticket.publicId);
    const res = await fetch(`https://api.cloudinary.com/v1_1/${ticket.cloudName}/video/upload`, {
      method: "POST",
      body,
      headers: { "X-Unique-Upload-Id": uploadId, "Content-Range": `bytes ${start}-${end - 1}/${file.size}` },
    });
    if (!res.ok) return null;
    last = (await res.json()) as { public_id?: string };
  }
  return last.public_id ?? null;
}
