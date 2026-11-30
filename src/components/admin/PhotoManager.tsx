"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { CldImage } from "@/components/brand/CldImage";
import { attachImage, getUploadTicket, moveImage, removeImage } from "@/app/admin/products/actions";

/**
 * Photos for one piece: upload from phone or computer (each photo goes straight to Cloudinary
 * with a one-off signed permission), the background is removed automatically, and photos can
 * be reordered or removed. The first photo is the one shown in the shop.
 */
export function PhotoManager({ productId, images }: { productId: string; images: { id: string; publicId: string }[] }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [, startTransition] = useTransition();

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    const list = [...files].slice(0, 10);
    let done = 0;
    for (const file of list) {
      if (!file.type.startsWith("image/") || file.size > 25 * 1024 * 1024) {
        setStatus(`${file.name} was skipped: please use a photo under 25 MB.`);
        continue;
      }
      setStatus(`Uploading photo ${done + 1} of ${list.length}…`);
      const ticket = await getUploadTicket(productId);
      if ("error" in ticket) {
        setStatus(ticket.error);
        break;
      }
      const body = new FormData();
      body.set("file", file);
      body.set("api_key", ticket.apiKey);
      body.set("timestamp", String(ticket.timestamp));
      body.set("signature", ticket.signature);
      body.set("folder", ticket.folder);
      body.set("public_id", ticket.publicId);
      const res = await fetch(`https://api.cloudinary.com/v1_1/${ticket.cloudName}/image/upload`, { method: "POST", body });
      if (!res.ok) {
        setStatus("The upload did not go through. Please check your connection and try again.");
        break;
      }
      const json = (await res.json()) as { public_id: string };
      setStatus(`Removing the background from photo ${done + 1} of ${list.length}… (this can take up to a minute)`);
      const r = await attachImage(productId, json.public_id);
      done++;
      setStatus(r.error ?? r.message ?? "");
      router.refresh();
    }
    setBusy(false);
    if (input.current) input.current.value = "";
  };

  const act = (fn: () => Promise<void>) => startTransition(async () => {
    await fn();
    router.refresh();
  });

  return (
    <section aria-labelledby="photos-title">
      <h2 id="photos-title" className="font-display text-xl">
        Photos
      </h2>
      <p className="mt-2 text-ink-soft">The first photo is the one shown in the shop. Full-length photos on a plain background work best.</p>
      <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {images.map((img, i) => (
          <li key={img.id} className="border border-ink/10">
            <div className="card-studio relative aspect-[2/3] overflow-hidden">
              <CldImage publicId={img.publicId} alt="" sizes="12rem" className="object-contain object-bottom" />
              {i === 0 && <span className="label absolute top-2 left-2 bg-ivory px-2 py-1">Main</span>}
            </div>
            <div className="flex">
              <button type="button" className="h-11 flex-1 cursor-pointer border-r border-ink/10 disabled:opacity-30" aria-label="Move earlier" disabled={i === 0} onClick={() => act(() => moveImage(productId, img.id, -1))}>
                ←
              </button>
              <button type="button" className="h-11 flex-1 cursor-pointer border-r border-ink/10 disabled:opacity-30" aria-label="Move later" disabled={i === images.length - 1} onClick={() => act(() => moveImage(productId, img.id, 1))}>
                →
              </button>
              <button
                type="button"
                className="h-11 flex-1 cursor-pointer text-sm text-crimson"
                onClick={() => {
                  if (window.confirm("Remove this photo from the piece?")) act(() => removeImage(productId, img.id));
                }}
              >
                Remove
              </button>
            </div>
          </li>
        ))}
        <li>
          <button
            type="button"
            onClick={() => input.current?.click()}
            disabled={busy}
            className="flex aspect-[2/3] w-full cursor-pointer flex-col items-center justify-center gap-2 border-2 border-dashed border-ink/25 text-ink-soft hover:border-ink hover:text-ink disabled:cursor-progress"
          >
            <span className="text-3xl" aria-hidden="true">
              +
            </span>
            <span className="label">{busy ? "Working…" : "Add photos"}</span>
          </button>
          <input ref={input} type="file" accept="image/*" multiple className="hidden" onChange={(e) => upload(e.target.files)} />
        </li>
      </ul>
      <p role="status" aria-live="polite" className="mt-3 min-h-6 text-base">
        {status}
      </p>
    </section>
  );
}
