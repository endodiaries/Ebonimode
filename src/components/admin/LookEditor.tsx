"use client";

import { useActionState, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { addHotspot, createLook, deleteLook, getLookUploadTicket, moveLook, removeHotspot, saveLookDetails, setLookPhoto, updateHotspot } from "@/app/admin/looks/actions";
import { CldImage } from "@/components/brand/CldImage";
import type { EditableLook, LookHotspot, LookPiece } from "@/lib/admin/catalogue";
import type { FormResult } from "@/lib/admin/server";
import { ConfirmButton, MoveButtons, ResultLine, sendToCloudinary, useAdminAction } from "./controls";

const initial: FormResult = {};
const label = "label mb-2 block";

export function NewLookForm() {
  const [state, action, pending] = useActionState(createLook, initial);
  return (
    <form action={action} className="max-w-xl space-y-6">
      <div>
        <label htmlFor="nl-title" className={label}>
          Title
        </label>
        <input id="nl-title" name="title" required maxLength={120} className="field" placeholder="e.g. NUR Linen Shirt with Josh Asooke Pants" />
      </div>
      <button type="submit" className="btn" disabled={pending}>
        {pending ? "Creating…" : "Create and add the photo"}
      </button>
      <ResultLine result={state} />
    </form>
  );
}

export function LookRowControls({ id, title, first, last }: { id: string; title: string; first: boolean; last: boolean }) {
  const [run, pending] = useAdminAction();
  return <MoveButtons name={title} first={first} last={last} disabled={pending} onMove={(dir) => run(() => moveLook(id, dir))} />;
}

/**
 * The photo with its tags. Tap the photo to tag a piece there; drag a dot to move it (or focus it
 * and use the arrow keys). The photo is framed exactly as on the homepage (4:5, cropped by
 * Cloudinary), so dots land in the same place for shoppers.
 */
export function HotspotEditor({ look, pieces }: { look: EditableLook; pieces: LookPiece[] }) {
  const [run, pending] = useAdminAction();
  const [spots, setSpots] = useState<LookHotspot[]>(look.hotspots);
  const [draft, setDraft] = useState<{ x: number; y: number } | null>(null);
  const [draftPiece, setDraftPiece] = useState("");
  const [result, setResult] = useState<FormResult>({});
  const [busy, setBusy] = useState(false);
  const frame = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: string; moved: boolean } | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const hasPhoto = !look.image.startsWith("placeholder/");
  const nameOf = (id: string) => pieces.find((p) => p.id === id)?.name ?? "Piece";

  const pointPct = (e: { clientX: number; clientY: number }) => {
    const r = frame.current!.getBoundingClientRect();
    return { x: Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100)), y: Math.min(100, Math.max(0, ((e.clientY - r.top) / r.height) * 100)) };
  };

  const upload = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 25 * 1024 * 1024) return setResult({ error: "Please use a photo under 25 MB." });
    setBusy(true);
    setResult({ message: "Uploading the photo…" });
    const ticket = await getLookUploadTicket(look.id);
    if ("error" in ticket) {
      setBusy(false);
      return setResult({ error: ticket.error });
    }
    const id = await sendToCloudinary(ticket, file);
    setBusy(false);
    if (!id) return setResult({ error: "The upload did not go through. Please try again." });
    run(async () => setResult(await setLookPhoto(look.id, id)));
    if (input.current) input.current.value = "";
  };

  const onDotDown = (e: ReactPointerEvent<HTMLButtonElement>, id: string) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id, moved: false };
  };
  const onDotMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (!drag.current) return;
    drag.current.moved = true;
    const p = pointPct(e);
    setSpots((s) => s.map((h) => (h.id === drag.current!.id ? { ...h, ...p } : h)));
  };
  const onDotUp = (id: string) => {
    const d = drag.current;
    drag.current = null;
    if (!d?.moved) return;
    const h = spots.find((s) => s.id === id);
    if (h) run(async () => setResult(await updateHotspot(id, look.id, { x: h.x, y: h.y })));
  };
  const nudge = (id: string, dx: number, dy: number) => {
    const h = spots.find((s) => s.id === id);
    if (!h) return;
    const next = { x: Math.min(100, Math.max(0, h.x + dx)), y: Math.min(100, Math.max(0, h.y + dy)) };
    setSpots((s) => s.map((x) => (x.id === id ? { ...x, ...next } : x)));
    run(async () => setResult(await updateHotspot(id, look.id, next)));
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,32rem)_minmax(0,1fr)]">
      <div>
        <div
          ref={frame}
          className={`relative mx-auto aspect-[4/5] w-full max-w-[36rem] overflow-hidden bg-sand ${hasPhoto ? "cursor-crosshair" : ""}`}
          onClick={(e) => {
            if (!hasPhoto || (e.target as HTMLElement).closest("button")) return;
            setDraft(pointPct(e));
            setDraftPiece("");
          }}
        >
          {hasPhoto ? (
            <CldImage publicId={look.image} alt={look.title} sizes="36rem" crop={{ ratio: 5 / 4, gravity: "auto" }} className="pointer-events-none object-cover select-none" />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center">
              <p>No photo yet. Upload the campaign photo, then tap each piece to tag it.</p>
              <button type="button" className="btn" disabled={busy || pending} onClick={() => input.current?.click()}>
                Upload the photo
              </button>
            </div>
          )}
          {spots.map((h, i) => (
            <button
              key={h.id}
              type="button"
              aria-label={`Tag ${i + 1}: ${nameOf(h.productId)}. Use the arrow keys to move it.`}
              className="group absolute flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 cursor-grab touch-none items-center justify-center active:cursor-grabbing"
              style={{ left: `${h.x}%`, top: `${h.y}%` }}
              onPointerDown={(e) => onDotDown(e, h.id)}
              onPointerMove={onDotMove}
              onPointerUp={() => onDotUp(h.id)}
              onKeyDown={(e) => {
                const step = e.shiftKey ? 5 : 1;
                const map: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
                if (map[e.key]) {
                  e.preventDefault();
                  nudge(h.id, ...map[e.key]);
                }
              }}
            >
              {/* Same marker as on the homepage. */}
              <span className="flex h-8 w-8 items-center justify-center border border-ink bg-ivory text-sm font-semibold text-ink group-focus-visible:bg-ink group-focus-visible:text-ivory">{i + 1}</span>
            </button>
          ))}
          {draft && (
            <span aria-hidden="true" className="pointer-events-none absolute h-8 w-8 -translate-x-1/2 -translate-y-1/2 border-2 border-dashed border-ink bg-ivory/70" style={{ left: `${draft.x}%`, top: `${draft.y}%` }} />
          )}
        </div>
        {hasPhoto && (
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button type="button" className="btn btn-outline h-11 min-h-0" disabled={busy || pending} onClick={() => input.current?.click()}>
              Replace the photo
            </button>
            <span className="text-base text-ink-soft">Tap the photo to tag a piece. Drag a dot to move it.</span>
          </div>
        )}
        <input ref={input} type="file" accept="image/*" className="hidden" onChange={(e) => upload(e.target.files?.[0])} />
      </div>

      <div>
        {draft && (
          <div className="mb-6 border border-emerald/30 bg-emerald/5 p-4">
            <label htmlFor="hs-new" className={label}>
              Which piece is here?
            </label>
            <select id="hs-new" value={draftPiece} onChange={(e) => setDraftPiece(e.target.value)} className="field" autoFocus>
              <option value="" disabled>
                Choose a piece
              </option>
              {pieces.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                  {p.shown ? "" : " (hidden)"}
                </option>
              ))}
            </select>
            <div className="mt-3 flex gap-3">
              <button
                type="button"
                className="btn h-11 min-h-0"
                disabled={!draftPiece || pending}
                onClick={() =>
                  run(async () => {
                    const r = await addHotspot(look.id, draftPiece, draft.x, draft.y);
                    setResult(r);
                    if (r.ok) setDraft(null);
                  })
                }
              >
                Tag it
              </button>
              <button type="button" className="btn btn-outline h-11 min-h-0" onClick={() => setDraft(null)}>
                Cancel
              </button>
            </div>
          </div>
        )}

        <h3 className="font-display text-lg">Tagged pieces</h3>
        {spots.length === 0 ? (
          <p className="mt-2 text-ink-soft">None yet.</p>
        ) : (
          <ol className="mt-3 divide-y divide-ink/10 border-y border-ink/10">
            {spots.map((h, i) => {
              const piece = pieces.find((p) => p.id === h.productId);
              return (
                <li key={h.id} className="flex flex-wrap items-center gap-3 py-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center border border-ink bg-ivory text-sm font-semibold" aria-hidden="true">
                    {i + 1}
                  </span>
                  <label htmlFor={`hs-${h.id}`} className="sr-only">
                    Piece for tag {i + 1}
                  </label>
                  <select
                    id={`hs-${h.id}`}
                    value={h.productId}
                    onChange={(e) => {
                      const productId = e.target.value;
                      setSpots((s) => s.map((x) => (x.id === h.id ? { ...x, productId } : x)));
                      run(async () => setResult(await updateHotspot(h.id, look.id, { productId })));
                    }}
                    className="field h-11 min-h-0 min-w-0 flex-1"
                  >
                    {pieces.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                        {p.shown ? "" : " (hidden)"}
                      </option>
                    ))}
                  </select>
                  {piece && !piece.shown && <span className="basis-full text-sm text-chestnut">Hidden from the shop: shoppers will not see this tag.</span>}
                  <ConfirmButton
                    label="Remove"
                    title={`Remove tag ${i + 1}?`}
                    body={`${nameOf(h.productId)} will no longer be tagged in this photo.`}
                    confirmLabel="Remove tag"
                    onConfirm={() => {
                      setSpots((s) => s.filter((x) => x.id !== h.id));
                      run(() => removeHotspot(h.id, look.id));
                    }}
                  />
                </li>
              );
            })}
          </ol>
        )}
        <div className="mt-3">
          <ResultLine result={result} />
        </div>
      </div>
    </div>
  );
}

export function LookDetailsForm({ look, collections }: { look: EditableLook; collections: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState(saveLookDetails, initial);
  return (
    <form action={action} className="grid max-w-3xl gap-6 md:grid-cols-2">
      <input type="hidden" name="lookId" value={look.id} />
      <div className="md:col-span-2">
        <label htmlFor="ld-title" className={label}>
          Title (also the photo’s description for screen readers)
        </label>
        <input id="ld-title" name="title" defaultValue={look.title} required maxLength={120} className="field" />
      </div>
      <div className="md:col-span-2">
        <label htmlFor="ld-desc" className={label}>
          A line about the look (optional)
        </label>
        <textarea id="ld-desc" name="description" defaultValue={look.description} rows={2} maxLength={500} className="field py-3" />
      </div>
      <div>
        <label htmlFor="ld-col" className={label}>
          Collection (sets the colour behind the photo)
        </label>
        <select id="ld-col" name="collectionId" defaultValue={look.collectionId ?? ""} className="field">
          <option value="">None</option>
          {collections.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="ld-dept" className={label}>
          For
        </label>
        <select id="ld-dept" name="department" defaultValue={look.department ?? ""} className="field">
          <option value="">Everyone</option>
          <option value="women">Women</option>
          <option value="men">Men</option>
        </select>
      </div>
      <div>
        <label htmlFor="ld-shown" className={label}>
          On the site
        </label>
        <select id="ld-shown" name="shown" defaultValue={look.shown ? "yes" : "no"} className="field">
          <option value="no">Hidden</option>
          <option value="yes">Shown</option>
        </select>
      </div>
      <div className="flex flex-wrap items-center gap-4 md:col-span-2">
        <button type="submit" className="btn" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </button>
        <ResultLine result={state} />
      </div>
    </form>
  );
}

export function DeleteLook({ id, title }: { id: string; title: string }) {
  const [run] = useAdminAction();
  return (
    <ConfirmButton
      label="Delete this look"
      className="h-11 cursor-pointer text-base text-crimson underline underline-offset-4"
      title={`Delete ${title}?`}
      body="The look and its tags are removed. The pieces stay in the shop, and the photo stays safely in Cloudinary."
      confirmLabel="Delete look"
      onConfirm={() => run(() => deleteLook(id))}
    />
  );
}
