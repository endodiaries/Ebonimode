"use client";

import { useActionState, useMemo, useState } from "react";
import { createArtisan, deleteArtisan, moveArtisan, saveArtisan } from "@/app/admin/artisans/actions";
import type { ArtisanPiece, EditableArtisan } from "@/lib/admin/content";
import type { FormResult } from "@/lib/admin/server";
import { MARKUP_HELP } from "@/lib/content/markup";
import { ConfirmButton, MoveButtons, ResultLine, useAdminAction } from "./controls";

const initial: FormResult = {};
const label = "label mb-2 block";

export function NewArtisanForm() {
  const [state, action, pending] = useActionState(createArtisan, initial);
  return (
    <form action={action} className="max-w-xl space-y-6">
      <div>
        <label htmlFor="na-name" className={label}>
          Name
        </label>
        <input id="na-name" name="name" required maxLength={120} className="field" />
        <p className="mt-2 text-sm text-ink-soft">Use the name they are happy to be known by, and ask before sharing their story and photo.</p>
      </div>
      <button type="submit" className="btn" disabled={pending}>
        {pending ? "Adding…" : "Add and write their profile"}
      </button>
      <ResultLine result={state} />
    </form>
  );
}

export function ArtisanRowControls({ id, name, first, last }: { id: string; name: string; first: boolean; last: boolean }) {
  const [run, pending] = useAdminAction();
  return <MoveButtons name={name} first={first} last={last} disabled={pending} onMove={(dir) => run(() => moveArtisan(id, dir))} />;
}

export function ArtisanForm({ artisan: a, pieces }: { artisan: EditableArtisan; pieces: ArtisanPiece[] }) {
  const [state, action, pending] = useActionState(saveArtisan, initial);
  const [q, setQ] = useState("");
  const [ticked, setTicked] = useState<Set<string>>(new Set(a.pieceIds));
  const visible = useMemo(() => pieces.filter((p) => ticked.has(p.id) || p.name.toLowerCase().includes(q.trim().toLowerCase())), [pieces, q, ticked]);
  return (
    <form action={action} className="space-y-8">
      <input type="hidden" name="artisanId" value={a.id} />
      <div className="grid gap-6 md:grid-cols-3">
        <div>
          <label htmlFor="af-name" className={label}>
            Name
          </label>
          <input id="af-name" name="name" defaultValue={a.name} required maxLength={120} className="field" />
        </div>
        <div>
          <label htmlFor="af-craft" className={label}>
            Craft
          </label>
          <input id="af-craft" name="craft" defaultValue={a.craft} maxLength={120} className="field" placeholder="e.g. Adire dyer, tailor, embroiderer" />
        </div>
        <div>
          <label htmlFor="af-loc" className={label}>
            Where they work
          </label>
          <input id="af-loc" name="location" defaultValue={a.location} maxLength={120} className="field" placeholder="e.g. Abeokuta" />
        </div>
      </div>
      <div>
        <label htmlFor="af-story" className={label}>
          Their story
        </label>
        <textarea id="af-story" name="story" defaultValue={a.story} rows={8} maxLength={6000} className="field py-3 leading-relaxed" />
        <p className="mt-2 text-sm text-ink-soft">{MARKUP_HELP}</p>
      </div>
      <fieldset>
        <legend className={label}>Pieces they made ({ticked.size})</legend>
        <p className="mb-3 text-sm text-ink-soft">Ticked pieces show “Made by {a.name}” in Fabric &amp; care, and appear on their profile.</p>
        <input aria-label="Find a piece" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a piece" className="field mb-2 h-11 min-h-0 w-72 max-w-full" />
        <ul className="grid max-h-72 gap-1 overflow-y-auto border border-ink/10 bg-white p-2 sm:grid-cols-2">
          {visible.map((p) => (
            <li key={p.id}>
              <label className="flex min-h-11 cursor-pointer items-center gap-3 px-2 hover:bg-sand/60">
                <input
                  type="checkbox"
                  name="pieces"
                  value={p.id}
                  checked={ticked.has(p.id)}
                  onChange={(e) =>
                    setTicked((s) => {
                      const n = new Set(s);
                      if (e.target.checked) n.add(p.id);
                      else n.delete(p.id);
                      return n;
                    })
                  }
                  className="h-4 w-4 accent-[var(--color-ink)]"
                />
                <span className="text-base">
                  {p.name}
                  {!p.shown && <span className="text-ink-soft"> (hidden)</span>}
                  {p.otherArtisan && !ticked.has(p.id) && <span className="block text-sm text-ink-soft">Made by {p.otherArtisan}</span>}
                </span>
              </label>
            </li>
          ))}
        </ul>
        {/* Ticked pieces that the search hides are still sent. */}
        {[...ticked].filter((id) => !visible.some((p) => p.id === id)).map((id) => (
          <input key={id} type="hidden" name="pieces" value={id} />
        ))}
      </fieldset>
      <div>
        <label htmlFor="af-shown" className={label}>
          On the Artisans page
        </label>
        <select id="af-shown" name="shown" defaultValue={a.shown ? "yes" : "no"} className="field w-full max-w-xs">
          <option value="no">Hidden</option>
          <option value="yes">Shown</option>
        </select>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" className="btn" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </button>
        <ResultLine result={state} />
      </div>
    </form>
  );
}

export function DeleteArtisan({ id, name }: { id: string; name: string }) {
  const [run] = useAdminAction();
  return (
    <ConfirmButton
      label="Delete this profile"
      className="h-11 cursor-pointer text-base text-crimson underline underline-offset-4"
      title={`Delete ${name}’s profile?`}
      body="Their profile is removed and their pieces no longer show “Made by”. The pieces stay in the shop."
      confirmLabel="Delete profile"
      onConfirm={() => run(() => deleteArtisan(id))}
    />
  );
}
