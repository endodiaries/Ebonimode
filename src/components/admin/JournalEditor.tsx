"use client";

import { useActionState, useState } from "react";
import { createPost, deletePost, savePost } from "@/app/admin/journal/actions";
import type { EditablePost } from "@/lib/admin/content";
import type { FormResult } from "@/lib/admin/server";
import { Markup, MARKUP_HELP } from "@/lib/content/markup";
import { ConfirmButton, ResultLine, useAdminAction } from "./controls";

const initial: FormResult = {};
const label = "label mb-2 block";
const toDate = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("en-CA", { timeZone: "Africa/Lagos" }) : "");

export function NewPostForm() {
  const [state, action, pending] = useActionState(createPost, initial);
  return (
    <form action={action} className="max-w-xl space-y-6">
      <div>
        <label htmlFor="np-title" className={label}>
          Title
        </label>
        <input id="np-title" name="title" required maxLength={160} className="field" placeholder="e.g. How we dye Adire in Abeokuta" />
      </div>
      <button type="submit" className="btn" disabled={pending}>
        {pending ? "Creating…" : "Create and start writing"}
      </button>
      <ResultLine result={state} />
    </form>
  );
}

/** Write a story with simple formatting, preview it, add SEO words, and publish when ready. */
export function PostForm({ post }: { post: EditablePost }) {
  const [state, action, pending] = useActionState(savePost, initial);
  const [body, setBody] = useState(post.body);
  const [preview, setPreview] = useState(false);
  return (
    <form action={action} className="space-y-8">
      <input type="hidden" name="postId" value={post.id} />
      <div>
        <label htmlFor="pf-title" className={label}>
          Title
        </label>
        <input id="pf-title" name="title" defaultValue={post.title} required maxLength={160} className="field" />
        <p className="mt-2 text-sm text-ink-soft">Web address: /journal/{post.slug}</p>
      </div>
      <div>
        <label htmlFor="pf-excerpt" className={label}>
          Short summary (shown on the Journal page)
        </label>
        <textarea id="pf-excerpt" name="excerpt" defaultValue={post.excerpt} rows={2} maxLength={300} className="field py-3" />
      </div>
      <div>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
          <label htmlFor="pf-body" className="label">
            The story
          </label>
          <div className="flex gap-1" role="group" aria-label="Write or preview">
            <button type="button" onClick={() => setPreview(false)} aria-pressed={!preview} className={`h-10 border px-3 text-sm ${!preview ? "border-ink bg-ink text-ivory" : "border-ink/20"}`}>
              Write
            </button>
            <button type="button" onClick={() => setPreview(true)} aria-pressed={preview} className={`h-10 border px-3 text-sm ${preview ? "border-ink bg-ink text-ivory" : "border-ink/20"}`}>
              Preview
            </button>
          </div>
        </div>
        <textarea
          id="pf-body"
          name="body"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={18}
          maxLength={60000}
          className={`field py-3 leading-relaxed ${preview ? "sr-only" : ""}`}
        />
        {preview && <div className="min-h-64 border border-ink/15 bg-white p-6">{body.trim() ? <Markup text={body} /> : <p className="text-ink-soft">Nothing written yet.</p>}</div>}
        <p className="mt-2 text-sm text-ink-soft">{MARKUP_HELP}</p>
      </div>

      <fieldset className="grid gap-6 md:grid-cols-2">
        <legend className="label mb-2">For search engines (optional)</legend>
        <div>
          <label htmlFor="pf-seot" className="mb-1 block text-sm text-ink-soft">
            Title in search results (up to 70 letters)
          </label>
          <input id="pf-seot" name="seoTitle" defaultValue={post.seoTitle} maxLength={70} className="field" />
        </div>
        <div>
          <label htmlFor="pf-seod" className="mb-1 block text-sm text-ink-soft">
            Description in search results (up to 170 letters)
          </label>
          <textarea id="pf-seod" name="seoDescription" defaultValue={post.seoDescription} rows={2} maxLength={170} className="field py-3" />
        </div>
      </fieldset>

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor="pf-pub" className={label}>
            Status
          </label>
          <select id="pf-pub" name="published" defaultValue={post.published ? "yes" : "no"} className="field">
            <option value="no">Draft (only you can see it)</option>
            <option value="yes">Published</option>
          </select>
        </div>
        <div>
          <label htmlFor="pf-date" className={label}>
            Date shown
          </label>
          <input id="pf-date" name="publishedOn" type="date" defaultValue={toDate(post.publishedAt)} className="field" />
          <p className="mt-2 text-sm text-ink-soft">Leave empty to use the day it is first published.</p>
        </div>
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

export function DeletePost({ id, title }: { id: string; title: string }) {
  const [run] = useAdminAction();
  return (
    <ConfirmButton
      label="Delete this story"
      className="h-11 cursor-pointer text-base text-crimson underline underline-offset-4"
      title={`Delete “${title}”?`}
      body="It is removed from the Journal for good. To take it down for a while, set it back to Draft instead."
      confirmLabel="Delete story"
      onConfirm={() => run(() => deletePost(id))}
    />
  );
}
