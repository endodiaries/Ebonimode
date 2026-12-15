"use client";

import { useActionState, useMemo, useRef, useState } from "react";
import {
  addPieces,
  clearCollectionMedia,
  createCollection,
  deleteCollection,
  getCollectionUploadTicket,
  moveCollection,
  removePiece,
  saveCollection,
  setBannerFromPiece,
  setBannerFromUpload,
  setFilm,
} from "@/app/admin/collections/actions";
import { CldImage } from "@/components/brand/CldImage";
import type { EditableCollection, PieceOption } from "@/lib/admin/merch";
import type { FormResult } from "@/lib/admin/server";
import { ColourPicker, ConfirmButton, MoveButtons, ResultLine, sendToCloudinary, useAdminAction } from "./controls";

const initial: FormResult = {};
const videoBase = `https://res.cloudinary.com/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/video/upload`;
const label = "label mb-2 block";

/* ─────────────────────────── New collection ─────────────────────────── */

export function NewCollectionForm() {
  const [state, action, pending] = useActionState(createCollection, initial);
  return (
    <form action={action} className="max-w-xl space-y-6">
      <div>
        <label htmlFor="nc-name" className={label}>
          Name of the collection
        </label>
        <input id="nc-name" name="name" required maxLength={80} className="field" placeholder="e.g. Eid Luxe" />
        <p className="mt-2 text-base text-ink-soft">Use the collection’s real name. Its web address is made from this name and stays the same afterwards, so links keep working.</p>
      </div>
      <button type="submit" className="btn" disabled={pending}>
        {pending ? "Creating…" : "Create and add pieces"}
      </button>
      <ResultLine result={state} />
    </form>
  );
}

/* ─────────────────────────── List row controls ─────────────────────────── */

export function CollectionRowControls({ id, name, first, last }: { id: string; name: string; first: boolean; last: boolean }) {
  const [run, pending] = useAdminAction();
  return <MoveButtons name={name} first={first} last={last} disabled={pending} onMove={(dir) => run(() => moveCollection(id, dir))} />;
}

/* ─────────────────────────── Details ─────────────────────────── */

export function CollectionDetailsForm({ c }: { c: EditableCollection }) {
  const [state, action, pending] = useActionState(saveCollection, initial);
  return (
    <form action={action} className="space-y-8">
      <input type="hidden" name="collectionId" value={c.id} />
      <div className="grid gap-6 md:grid-cols-2">
        <div>
          <label htmlFor="cd-name" className={label}>
            Name
          </label>
          <input id="cd-name" name="name" defaultValue={c.name} required maxLength={80} className="field" />
          <p className="mt-2 text-base text-ink-soft">Web address: /collections/{c.slug}</p>
        </div>
        <div>
          <label htmlFor="cd-shown" className={label}>
            On the site
          </label>
          <select id="cd-shown" name="shown" defaultValue={c.shown ? "yes" : "no"} className="field">
            <option value="no">Hidden (not ready yet)</option>
            <option value="yes">Shown</option>
          </select>
          <p className="mt-2 text-base text-ink-soft">Shown collections appear on the homepage, in the menu and on the Collections page.</p>
        </div>
        <div className="md:col-span-2">
          <label htmlFor="cd-desc" className={label}>
            A few words about it
          </label>
          <textarea id="cd-desc" name="description" defaultValue={c.description} maxLength={400} rows={3} className="field py-3" placeholder="One or two short sentences, shown on the banner and the collection page." />
        </div>
        <div className="md:col-span-2">
          <label htmlFor="cd-story" className={label}>
            The story (for the Journal)
          </label>
          <textarea id="cd-story" name="story" defaultValue={c.story} maxLength={8000} rows={8} className="field py-3" aria-describedby="cd-story-help" placeholder="Where the collection comes from, what inspired it and how it is made." />
          <p id="cd-story-help" className="mt-2 text-base text-ink-soft">Every shown collection has a story in the Journal. Leave a blank line between paragraphs. Until you write one, the Journal shows the few words above.</p>
        </div>
        <div className="md:col-span-2">
          <label htmlFor="cd-film" className={label}>
            Extra line over the film (optional)
          </label>
          <textarea id="cd-film" name="filmNote" defaultValue={c.filmNote} maxLength={300} rows={2} className="field py-3" placeholder="Only used when the collection has a film." />
        </div>
      </div>
      <ColourPicker name="themeHex" value={c.themeHex} label="Collection colour" help="The colour field behind the banner photo, and the collection’s accent across the site." />
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" className="btn" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </button>
        <ResultLine result={state} />
      </div>
    </form>
  );
}

/* ─────────────────────────── Banner photo and film ─────────────────────────── */

export function CollectionMedia({ c, piecePhotos }: { c: EditableCollection; piecePhotos: { publicId: string; name: string }[] }) {
  const [run, pending] = useAdminAction();
  const [result, setResult] = useState<FormResult>({});
  const [busy, setBusy] = useState(false);
  const [removeBg, setRemoveBg] = useState(true);
  const [choosing, setChoosing] = useState(false);
  const photoInput = useRef<HTMLInputElement>(null);
  const filmInput = useRef<HTMLInputElement>(null);

  const upload = async (file: File | undefined, kind: "photo" | "film") => {
    if (!file) return;
    if (kind === "photo" && (!file.type.startsWith("image/") || file.size > 25 * 1024 * 1024)) return setResult({ error: "Please use a photo under 25 MB." });
    if (kind === "film" && (!file.type.startsWith("video/") || file.size > 100 * 1024 * 1024)) return setResult({ error: "Please use a video under 100 MB (a short loop of 15 seconds or less is best)." });
    setBusy(true);
    setResult({ message: kind === "film" ? "Uploading the film… keep this page open." : "Uploading the photo…" });
    const ticket = await getCollectionUploadTicket(c.id, kind);
    if ("error" in ticket) {
      setBusy(false);
      return setResult({ error: ticket.error });
    }
    const publicId = await sendToCloudinary(ticket, file);
    if (!publicId) {
      setBusy(false);
      return setResult({ error: "The upload did not go through. Please check your connection and try again." });
    }
    if (kind === "photo" && removeBg) setResult({ message: "Removing the background… (this can take up to a minute)" });
    run(async () => setResult(kind === "film" ? await setFilm(c.id, publicId) : await setBannerFromUpload(c.id, publicId, removeBg)));
    setBusy(false);
    if (photoInput.current) photoInput.current.value = "";
    if (filmInput.current) filmInput.current.value = "";
  };

  const working = busy || pending;
  return (
    <div className="grid gap-10 lg:grid-cols-2">
      <section aria-labelledby="banner-title">
        <h3 id="banner-title" className="font-display text-lg">
          Banner photo
        </h3>
        <p className="mt-2 text-base text-ink-soft">Shown on the homepage and the collection page, standing on the collection colour.</p>
        <div className="relative mt-4 aspect-[4/3] overflow-hidden border border-ink/10" style={{ background: c.themeHex }}>
          {c.banner ? (
            <CldImage publicId={c.banner} alt="" sizes="(min-width: 1024px) 40rem, 90vw" className="object-contain object-bottom" />
          ) : (
            <p className="absolute inset-0 flex items-center justify-center p-6 text-center">No banner photo yet.</p>
          )}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button type="button" className="btn" disabled={working} onClick={() => photoInput.current?.click()}>
            Upload a photo
          </button>
          {piecePhotos.length > 0 && (
            <button type="button" className="btn btn-outline" disabled={working} aria-expanded={choosing} onClick={() => setChoosing((v) => !v)}>
              Use a piece’s photo
            </button>
          )}
          {c.banner && (
            <ConfirmButton
              label="Remove"
              title="Remove the banner photo?"
              body="The collection will show its colour without a photo until you add another. The file stays safely in Cloudinary."
              confirmLabel="Remove photo"
              onConfirm={() => run(() => clearCollectionMedia(c.id, "photo"))}
            />
          )}
        </div>
        <label className="mt-3 flex min-h-11 cursor-pointer items-center gap-3 text-base">
          <input type="checkbox" checked={removeBg} onChange={(e) => setRemoveBg(e.target.checked)} className="h-5 w-5 accent-[var(--color-ink)]" />
          Remove the background from uploaded photos (best for a model on the colour)
        </label>
        <input ref={photoInput} type="file" accept="image/*" className="hidden" onChange={(e) => upload(e.target.files?.[0], "photo")} />
        {choosing && (
          <ul className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4">
            {piecePhotos.map((p) => (
              <li key={p.publicId}>
                <button
                  type="button"
                  disabled={working}
                  aria-label={`Use the photo of ${p.name}`}
                  aria-pressed={c.banner === p.publicId}
                  onClick={() => {
                    setChoosing(false);
                    run(async () => setResult(await setBannerFromPiece(c.id, p.publicId)));
                  }}
                  className={`card-studio relative block aspect-[2/3] w-full cursor-pointer overflow-hidden border ${c.banner === p.publicId ? "border-ink outline-2 outline-ink" : "border-ink/10 hover:border-ink"}`}
                >
                  <CldImage publicId={p.publicId} alt="" sizes="8rem" className="object-contain object-bottom" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="film-title">
        <h3 id="film-title" className="font-display text-lg">
          Campaign film (optional)
        </h3>
        <p className="mt-2 text-base text-ink-soft">When a collection has a film, it plays on the homepage instead of the banner photo: muted, only while on screen, and never on slow connections.</p>
        <div className="relative mt-4 aspect-[4/3] overflow-hidden border border-ink/10 bg-sand">
          {c.film ? (
            // Admin preview only: a light poster frame, the film plays on click.
            <video
              key={c.film}
              controls
              muted
              playsInline
              preload="none"
              poster={`${videoBase}/so_2,w_800,q_auto,f_auto/${c.film}.jpg`}
              className="absolute inset-0 h-full w-full object-cover"
            >
              <source src={`${videoBase}/w_720,q_auto,vc_auto/${c.film}.mp4`} type="video/mp4" />
            </video>
          ) : (
            <p className="absolute inset-0 flex items-center justify-center p-6 text-center">No film. The banner photo is used.</p>
          )}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button type="button" className="btn" disabled={working} onClick={() => filmInput.current?.click()}>
            {c.film ? "Replace the film" : "Upload a film"}
          </button>
          {c.film && (
            <ConfirmButton
              label="Remove"
              title="Remove the film?"
              body="The homepage will show the banner photo for this collection instead. The file stays safely in Cloudinary."
              confirmLabel="Remove film"
              onConfirm={() => run(() => clearCollectionMedia(c.id, "film"))}
            />
          )}
        </div>
        <p className="mt-3 text-base text-ink-soft">A short loop (15 seconds or less) with no talking works best. Up to 100 MB.</p>
        <input ref={filmInput} type="file" accept="video/*" className="hidden" onChange={(e) => upload(e.target.files?.[0], "film")} />
      </section>

      <div className="lg:col-span-2">
        <ResultLine result={result} />
      </div>
    </div>
  );
}

/* ─────────────────────────── Pieces ─────────────────────────── */

export function CollectionPieces({ collectionId, inCollection, others }: { collectionId: string; inCollection: PieceOption[]; others: PieceOption[] }) {
  const [run, pending] = useAdminAction();
  const [result, setResult] = useState<FormResult>({});
  const [q, setQ] = useState("");
  const [ticked, setTicked] = useState<Set<string>>(new Set());
  const [adding, setAdding] = useState(false);
  const visible = useMemo(() => others.filter((p) => p.name.toLowerCase().includes(q.trim().toLowerCase())), [others, q]);

  return (
    <div>
      {inCollection.length === 0 ? (
        <p className="border border-dashed border-ink/25 p-6 text-center">No pieces yet. Add the pieces that belong to this collection.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {inCollection.map((p) => (
            <li key={p.id} className="border border-ink/10">
              <div className="card-studio relative aspect-[2/3] overflow-hidden">
                {p.image && <CldImage publicId={p.image} alt="" sizes="10rem" className="object-contain object-bottom" />}
                {!p.shown && <span className="label absolute top-2 left-2 bg-ivory px-2 py-1">Hidden</span>}
              </div>
              <p className="min-h-12 px-3 pt-2 text-base leading-snug">{p.name}</p>
              <ConfirmButton
                label="Remove"
                className="h-11 w-full cursor-pointer border-t border-ink/10 text-base text-crimson hover:underline"
                title={`Remove ${p.name}?`}
                body="It leaves this collection only. The piece stays in the shop and in any other collections."
                confirmLabel="Remove from collection"
                onConfirm={() => run(() => removePiece(collectionId, p.id))}
              />
            </li>
          ))}
        </ul>
      )}

      <div className="mt-6">
        {!adding ? (
          <button type="button" className="btn" onClick={() => setAdding(true)} disabled={others.length === 0}>
            Add pieces
          </button>
        ) : (
          <div className="border border-ink/15 bg-white p-4 md:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label htmlFor="add-q" className="sr-only">
                Find a piece
              </label>
              <input id="add-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a piece" className="field h-11 min-h-0 w-72 max-w-full" />
              <span className="text-base text-ink-soft">{ticked.size === 1 ? "1 piece ticked" : `${ticked.size} pieces ticked`}</span>
            </div>
            <ul className="mt-4 grid max-h-[28rem] gap-1 overflow-y-auto sm:grid-cols-2">
              {visible.map((p) => (
                <li key={p.id}>
                  <label className="flex min-h-14 cursor-pointer items-center gap-3 px-2 hover:bg-sand/60 has-[:checked]:bg-sand">
                    <input
                      type="checkbox"
                      className="h-5 w-5 shrink-0 accent-[var(--color-ink)]"
                      checked={ticked.has(p.id)}
                      onChange={(e) =>
                        setTicked((s) => {
                          const n = new Set(s);
                          if (e.target.checked) n.add(p.id);
                          else n.delete(p.id);
                          return n;
                        })
                      }
                    />
                    <span className="card-studio relative block h-12 w-8 shrink-0 overflow-hidden">
                      {p.image && <CldImage publicId={p.image} alt="" sizes="2rem" className="object-contain object-bottom" />}
                    </span>
                    <span className="text-base">
                      {p.name}
                      {!p.shown && <span className="text-ink-soft"> (hidden)</span>}
                    </span>
                  </label>
                </li>
              ))}
              {visible.length === 0 && <li className="p-3 text-ink-soft">No pieces match.</li>}
            </ul>
            <div className="mt-4 flex flex-wrap gap-3">
              <button
                type="button"
                className="btn"
                disabled={pending || ticked.size === 0}
                onClick={() =>
                  run(async () => {
                    const r = await addPieces(collectionId, [...ticked]);
                    setResult(r);
                    if (r.ok) {
                      setTicked(new Set());
                      setAdding(false);
                    }
                  })
                }
              >
                {pending ? "Adding…" : "Add ticked pieces"}
              </button>
              <button type="button" className="btn btn-outline" onClick={() => setAdding(false)}>
                Cancel
              </button>
            </div>
          </div>
        )}
        <div className="mt-3">
          <ResultLine result={result} />
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────── Delete ─────────────────────────── */

export function DeleteCollection({ id, name }: { id: string; name: string }) {
  const [run] = useAdminAction();
  return (
    <ConfirmButton
      label="Delete this collection"
      className="h-11 cursor-pointer text-base text-crimson underline underline-offset-4"
      title={`Delete ${name}?`}
      body="The collection disappears from the site. Its pieces stay in the shop, and any homepage slide linked to it simply loses the link."
      confirmLabel="Delete collection"
      onConfirm={() => run(() => deleteCollection(id))}
    />
  );
}
