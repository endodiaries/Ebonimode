"use client";

import { useActionState, useState } from "react";
import { createSlide, deleteSlide, moveSlide, saveSlide, setSlideOn } from "@/app/admin/hero/actions";
import { CldImage } from "@/components/brand/CldImage";
import type { EditableSlide, PieceOption, SlideFormOptions } from "@/lib/admin/merch";
import type { FormResult } from "@/lib/admin/server";
import { ColourPicker, ConfirmButton, MoveButtons, ResultLine, useAdminAction } from "./controls";

const initial: FormResult = {};
const label = "label mb-2 block";

/** ISO timestamp → the yyyy-mm-dd a date input expects, in Lagos time. */
const toDateInput = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("en-CA", { timeZone: "Africa/Lagos" }) : "");

/* ─────────────────────────── New slide ─────────────────────────── */

export function NewSlideForm({ pieces }: { pieces: PieceOption[] }) {
  const [state, action, pending] = useActionState(createSlide, initial);
  return (
    <form action={action} className="max-w-xl space-y-6">
      <div>
        <label htmlFor="ns-piece" className={label}>
          Which piece is this slide about?
        </label>
        <select id="ns-piece" name="productId" required defaultValue="" className="field">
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
        <p className="mt-2 text-base text-ink-soft">The slide shows this piece in all its colours, with links to them. Only pieces with a photo are listed.</p>
      </div>
      <button type="submit" className="btn" disabled={pending}>
        {pending ? "Creating…" : "Create the slide"}
      </button>
      <ResultLine result={state} />
    </form>
  );
}

/* ─────────────────────────── List row controls ─────────────────────────── */

export function SlideRowControls({ id, name, on, first, last }: { id: string; name: string; on: boolean; first: boolean; last: boolean }) {
  const [run, pending] = useAdminAction();
  return (
    <div className="flex flex-wrap items-center gap-3">
      <MoveButtons name={name} first={first} last={last} disabled={pending} onMove={(dir) => run(() => moveSlide(id, dir))} />
      <button type="button" disabled={pending} onClick={() => run(() => setSlideOn(id, !on))} className="btn btn-outline h-11 min-h-0 w-32" aria-label={`${on ? "Switch off" : "Switch on"} ${name}`}>
        {on ? "Switch off" : "Switch on"}
      </button>
    </div>
  );
}

/* ─────────────────────────── Editor ─────────────────────────── */

export function SlideForm({ slide, options }: { slide: EditableSlide; options: SlideFormOptions }) {
  const [state, action, pending] = useActionState(saveSlide, initial);
  const [productId, setProductId] = useState(slide.productId ?? "");
  const [photo, setPhoto] = useState(slide.image);
  const [headline, setHeadline] = useState(slide.headline);
  const [hex, setHex] = useState(slide.bgHex);
  const pieceChanged = productId !== (slide.productId ?? "");
  const piece = options.pieces.find((p) => p.id === productId);
  // When the piece changes, its own photos are not loaded yet: preview its main photo.
  const previewPhoto = pieceChanged ? piece?.image ?? null : photo;
  const usable = options.pieces.filter((p) => p.image || p.id === slide.productId);

  return (
    <form action={action} className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
      <input type="hidden" name="slideId" value={slide.id} />
      <input type="hidden" name="photo" value={pieceChanged ? "" : photo} />

      <div className="space-y-8">
        <div>
          <label htmlFor="sf-piece" className={label}>
            Piece
          </label>
          <select id="sf-piece" name="productId" value={productId} onChange={(e) => setProductId(e.target.value)} required className="field">
            <option value="" disabled>
              Choose a piece
            </option>
            {usable.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
                {p.shown ? "" : " (hidden)"}
              </option>
            ))}
          </select>
          <p className="mt-2 text-base text-ink-soft">
            On the homepage the slide shows this piece in all its colours. A piece with one colour is joined by others from its collection.
            {piece && !piece.shown && " This piece is hidden from the shop, so the slide will not link to it until it is shown."}
          </p>
        </div>

        {!pieceChanged && options.piecePhotos.length > 1 && (
          <fieldset>
            <legend className="label mb-2">Photo (used when the piece stands alone)</legend>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
              {options.piecePhotos.map((p) => (
                <label key={p} className={`card-studio relative block aspect-[2/3] cursor-pointer overflow-hidden border ${photo === p ? "border-ink outline-2 outline-ink" : "border-ink/10 hover:border-ink"}`}>
                  <input type="radio" name="photoChoice" value={p} checked={photo === p} onChange={() => setPhoto(p)} className="sr-only" />
                  <CldImage publicId={p} alt="" sizes="6rem" className="object-contain object-bottom" />
                  <span className="sr-only">Photo {options.piecePhotos.indexOf(p) + 1}</span>
                </label>
              ))}
            </div>
          </fieldset>
        )}
        {pieceChanged && <p className="border border-gold/40 bg-gold/10 p-3 text-base">Save to use the new piece. Its main photo is used; you can pick another of its photos after saving.</p>}

        <div>
          <label htmlFor="sf-headline" className={label}>
            Headline
          </label>
          <input id="sf-headline" name="headline" value={headline} onChange={(e) => setHeadline(e.target.value)} maxLength={80} className="field" placeholder="e.g. Lagos, told in Adire." />
          <p className="mt-2 text-base text-ink-soft">A short line, set large beside the pieces. Each sentence goes on its own line.</p>
        </div>

        <div>
          <label htmlFor="sf-collection" className={label}>
            Small label above the headline
          </label>
          <select id="sf-collection" name="collectionId" defaultValue={slide.collectionId ?? ""} className="field">
            <option value="">Automatic (the piece’s collection, or Women / Men)</option>
            {options.collections.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
                {c.shown ? "" : " (hidden: not shown)"}
              </option>
            ))}
          </select>
        </div>

        <ColourPicker name="bgHex" value={slide.bgHex} onChange={setHex} label="Slide colour" help="Tints the backdrop behind the pieces. Change it from slide to slide so the homepage feels alive." />

        <fieldset className="grid gap-6 sm:grid-cols-3">
          <legend className="label mb-2 sm:col-span-3">When it shows</legend>
          <div>
            <label htmlFor="sf-on" className="mb-2 block text-base">
              Slide
            </label>
            <select id="sf-on" name="on" defaultValue={slide.on ? "yes" : "no"} className="field">
              <option value="yes">On</option>
              <option value="no">Off</option>
            </select>
          </div>
          <div>
            <label htmlFor="sf-start" className="mb-2 block text-base">
              From (optional)
            </label>
            <input id="sf-start" type="date" name="startsAt" defaultValue={toDateInput(slide.startsAt)} className="field" />
          </div>
          <div>
            <label htmlFor="sf-end" className="mb-2 block text-base">
              Until (optional)
            </label>
            <input id="sf-end" type="date" name="endsAt" defaultValue={toDateInput(slide.endsAt)} className="field" />
          </div>
          <p className="text-base text-ink-soft sm:col-span-3">Leave the dates empty to show it until you switch it off. Dates are Lagos time; useful for Eid or a launch.</p>
        </fieldset>

        <div className="flex flex-wrap items-center gap-4">
          <button type="submit" className="btn" disabled={pending}>
            {pending ? "Saving…" : "Save"}
          </button>
          <ResultLine result={state} />
        </div>
      </div>

      {/* A simple preview: the real slide adds the piece's other colours and the gentle motion. */}
      <aside aria-label="Preview" className="lg:sticky lg:top-24 lg:self-start">
        <p className="label mb-2 text-ink-soft">Preview</p>
        <div className="relative aspect-[4/5] overflow-hidden border border-ink/10 bg-ivory">
          {headline && <p className="font-display absolute top-5 right-5 left-5 text-xl leading-tight tracking-[0.12em] uppercase">{headline}</p>}
          <div className="absolute inset-x-0 top-[30%] bottom-0">
            <div className="absolute inset-x-[18%] top-[8%] bottom-0 rounded-t-full opacity-90" style={{ background: hex }} />
            {previewPhoto && <CldImage publicId={previewPhoto} alt="" sizes="26rem" className="object-contain object-bottom" />}
          </div>
        </div>
      </aside>
    </form>
  );
}

export function DeleteSlide({ id }: { id: string }) {
  const [run] = useAdminAction();
  return (
    <ConfirmButton
      label="Delete this slide"
      className="h-11 cursor-pointer text-base text-crimson underline underline-offset-4"
      title="Delete this slide?"
      body="It is removed from the homepage for good. To hide it for a while instead, switch it off."
      confirmLabel="Delete slide"
      onConfirm={() => run(() => deleteSlide(id))}
    />
  );
}
