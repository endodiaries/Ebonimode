"use client";

import { useRef, useState } from "react";
import { CldImage } from "@/components/brand/CldImage";
import type { FormResult } from "@/lib/admin/server";
import { ResultLine, sendToCloudinary, useAdminAction } from "./controls";

type Ticket = { cloudName: string; apiKey: string; timestamp: number; signature: string; folder: string; publicId: string; resourceType: "image" | "video" };

/** One photo (a story's cover, an artisan's portrait): shows it, and uploads a new one straight to Cloudinary. */
export function PhotoField({
  id,
  current,
  label,
  help,
  frame = "aspect-[4/3]",
  getTicket,
  save,
}: {
  id: string;
  current: string | null;
  label: string;
  help?: string;
  frame?: string;
  getTicket: (id: string) => Promise<Ticket | { error: string }>;
  save: (id: string, publicId: string) => Promise<FormResult>;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [run, pending] = useAdminAction();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<FormResult>({});

  const upload = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 25 * 1024 * 1024) return setResult({ error: "Please use a photo under 25 MB." });
    setBusy(true);
    setResult({ message: "Uploading…" });
    const ticket = await getTicket(id);
    if ("error" in ticket) {
      setBusy(false);
      return setResult({ error: ticket.error });
    }
    const publicId = await sendToCloudinary(ticket, file);
    setBusy(false);
    if (input.current) input.current.value = "";
    if (!publicId) return setResult({ error: "The upload did not go through. Please try again." });
    run(async () => setResult(await save(id, publicId)));
  };

  return (
    <div>
      <p className="label mb-2">{label}</p>
      {help && <p className="mb-3 text-base text-ink-soft">{help}</p>}
      <div className={`relative w-full max-w-md overflow-hidden border border-ink/10 bg-sand ${frame}`}>
        {current ? <CldImage publicId={current} alt="" sizes="28rem" className="object-cover" /> : <p className="absolute inset-0 flex items-center justify-center p-6 text-center text-ink-soft">No photo yet.</p>}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button type="button" className="btn btn-outline" disabled={busy || pending} onClick={() => input.current?.click()}>
          {busy || pending ? "Working…" : current ? "Replace the photo" : "Upload a photo"}
        </button>
        <ResultLine result={result} />
      </div>
      <input ref={input} type="file" accept="image/*" className="hidden" onChange={(e) => upload(e.target.files?.[0])} />
    </div>
  );
}
