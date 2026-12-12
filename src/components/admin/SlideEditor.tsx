"use client";

import { useActionState, useState } from "react";
import { createSlide, deleteSlide, getSlideUploadTicket, moveSlide, removeSlidePhoto, saveSlide, setSlideOn, setSlidePhoto } from "@/app/admin/hero/actions";
import { CldImage } from "@/components/brand/CldImage";
import type { EditableSlide, PieceOption, SlideFormOptions } from "@/lib/admin/merch";
import type { FormResult } from "@/lib/admin/server";
import { ColourPicker, ConfirmButton, MoveButtons, ResultLine, useAdminAction } from "./controls";
import { PhotoField } from "./PhotoField";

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
          <option value="photos">A photo slide (full-screen photos, no single piece)</option>
          {pieces.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
              {p.shown ? "" : " (hidden)"}
            </option>
          ))}
        </select>
        <p className="mt-2 text-base text-ink-soft">
          Choose “A photo slide” for the full-screen photo hero: you add up to three photos after creating it. Or choose a piece: the slide shows its cut-out in all its colours (used only when no slide has photos).
        </p>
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
  const photoSlide = slide.photos.length > 0;

  return (
    <form action={action} className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
      <input type="hidden" name="slideId" value={slide.id} />
      <input type="hidden" name="photo" value={pieceChanged ? "" : photo} />

      <div className="space-y-8">
        <div>
          <label htmlFor="sf-piece" className={label}>
            Piece
          </label>
          <select id="sf-piece" name="productId" value={productId} onChange={(e) => setProductId(e.target.value)} required={!photoSlide} className="field">
            <option value="" disabled={!photoSlide}>
              {photoSlide ? "No piece (a photo slide)" : "Choose a piece"}
            </option>
            {usable.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
                {p.shown ? "" : " (hidden)"}
              </option>
            ))}
          </select>
          <p className="mt-2 text-base text-ink-soft">
            {photoSlide
              ? "Optional for a photo slide. Its department sets where “Discover” leads when no collection is chosen."
              : "On the homepage the slide shows this piece in all its colours. A piece with one colour is joined by others from its collection."}
            {piece && !piece.shown && " This piece is hidden from the shop, so the slide will not link to it until it is shown."}
          </p>
        </div>

        {!photoSlide && !pieceChanged && options.piecePhotos.length > 1 && (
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

        {photoSlide && (
          <>
            <div>
              <label htmlFor="sf-blurb" className={label}>
                Short text (optional)
              </label>
              <textarea id="sf-blurb" name="blurb" defaultValue={slide.blurb} rows={3} maxLength={320} className="field min-h-24" />
              <p className="mt-2 text-base text-ink-soft">Two or three sentences, shown bottom right on larger screens. Left empty, the collection’s film note is used, if it has one.</p>
            </div>
            <div>
              <label htmlFor="sf-dept" className={label}>
                Department
              </label>
              <select id="sf-dept" name="department" defaultValue={slide.department ?? ""} className="field">
                <option value="">From the piece (or none)</option>
                <option value="women">Women</option>
                <option value="men">Men</option>
              </select>
              <p className="mt-2 text-base text-ink-soft">Used when no collection is chosen: the slide then says “Women” or “Men” and links there.</p>
            </div>
          </>
        )}

        <div className={photoSlide ? "hidden" : ""}>
          <label htmlFor="sf-headline" className={label}>
            Headline
          </label>
          <input id="sf-headline" name="headline" value={headline} onChange={(e) => setHeadline(e.target.value)} maxLength={80} className="field" placeholder="e.g. Lagos, told in Adire." />
          <p className="mt-2 text-base text-ink-soft">A short line, set large beside the pieces. Each sentence goes on its own line.</p>
        </div>

        <div>
          <label htmlFor="sf-collection" className={label}>
            {photoSlide ? "Collection (its name shows bottom left, with “Discover the collection”)" : "Small label above the headline"}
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

        {photoSlide ? <input type="hidden" name="bgHex" value={slide.bgHex} /> : <ColourPicker name="bgHex" value={slide.bgHex} onChange={setHex} label="Slide colour" help="Tints the backdrop behind the pieces. Change it from slide to slide so the homepage feels alive." />}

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
        {photoSlide ? (
          <div className="flex aspect-[16/9] overflow-hidden border border-ink/10 bg-ink">
            {slide.widePhoto ? (
              <span className="relative flex-1">
                <CldImage publicId={slide.widePhoto} alt="" sizes="26rem" className="object-cover" />
              </span>
            ) : (
              slide.photos.map((p) => (
                <span key={p} className="relative flex-1">
                  <CldImage publicId={p} alt="" sizes="9rem" className="object-cover object-[50%_25%]" />
                </span>
              ))
            )}
          </div>
        ) : (
        <div className="relative aspect-[4/5] overflow-hidden border border-ink/10 bg-ivory">
          {headline && <p className="font-display absolute top-5 right-5 left-5 text-xl leading-tight tracking-[0.12em] uppercase">{headline}</p>}
          <div className="absolute inset-x-0 top-[30%] bottom-0">
            <div className="absolute inset-x-[18%] top-[8%] bottom-0 rounded-t-full opacity-90" style={{ background: hex }} />
            {previewPhoto && <CldImage publicId={previewPhoto} alt="" sizes="26rem" className="object-contain object-bottom" />}
          </div>
        </div>
        )}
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

/* ─────────────────────────── Full-screen photos ─────────────────────────── */

/** Up to three portrait photos (the first fills phones) and an optional wide photo for larger screens. */
export function SlidePhotos({ id, photos, widePhoto }: { id: string; photos: string[]; widePhoto: string | null }) {
  const slots = [0, 1, 2].filter((i) => i <= photos.length);
  return (
    <section aria-labelledby="sp-title" className="border border-ink/15 bg-white p-4 md:p-6">
      <h2 id="sp-title" className="font-display text-xl">
        Full-screen photos
      </h2>
      <p className="mt-2 max-w-2xl text-base text-ink-soft">
        Upload one to three portrait photos from the same shoot. Phones show the first one full screen; larger screens show them side by side. A slide with photos uses the full-screen hero.
      </p>
      <div className="mt-6 grid gap-8 sm:grid-cols-3">
        {slots.map((i) => (
          <div key={i}>
            <PhotoField
              id={`${id}:${i}`}
              current={photos[i] ?? null}
              label={i === 0 ? "Photo 1 (also on phones)" : `Photo ${i + 1}`}
              frame="aspect-[2/3]"
              getTicket={getSlideUploadTicket}
              save={setSlidePhoto}
            />
            {photos[i] && <RemovePhoto keyId={`${id}:${i}`} />}
          </div>
        ))}
      </div>
      <div className="mt-10 max-w-xl">
        <PhotoField
          id={`${id}:wide`}
          current={widePhoto}
          label="Wide photo (optional)"
          help="A landscape photo, at least 1920 pixels wide. When there is one, larger screens show it instead of the photos side by side."
          frame="aspect-[16/9]"
          getTicket={getSlideUploadTicket}
          save={setSlidePhoto}
        />
        {widePhoto && <RemovePhoto keyId={`${id}:wide`} />}
      </div>
    </section>
  );
}

function RemovePhoto({ keyId }: { keyId: string }) {
  const [run, pending] = useAdminAction();
  return (
    <button type="button" disabled={pending} className="mt-2 h-11 cursor-pointer text-base text-crimson underline underline-offset-4" onClick={() => run(() => removeSlidePhoto(keyId))}>
      Remove this photo
    </button>
  );
}
