"use client";

import { useActionState, useEffect, useId, useRef, useState } from "react";
import {
  deleteAddress,
  makeDefaultAddress,
  saveAddress,
  saveDetails,
  type FormState,
} from "@/app/account/profile-actions";

export type AddressRow = {
  id: string;
  label: string | null;
  full_name: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  country: string;
  postal_code: string | null;
  is_default: boolean;
};

const input = "field mt-2 aria-invalid:border-crimson";

/** A labelled field whose error, when it has one, sits right under it. */
function Field({
  name,
  label,
  state,
  hint,
  className = "",
  ...rest
}: {
  name: string;
  label: string;
  state: FormState;
  hint?: string;
  className?: string;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  const bad = state.field === name;
  return (
    <div className={className}>
      <label htmlFor={id} className="label">
        {label}
        {!rest.required && <span className="text-ink-soft"> (optional)</span>}
      </label>
      <input
        id={id}
        name={name}
        className={input}
        aria-invalid={bad || undefined}
        aria-describedby={bad ? `${id}-err` : hint ? `${id}-hint` : undefined}
        {...rest}
      />
      {hint && !bad && (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-ink-soft">
          {hint}
        </p>
      )}
      {bad && (
        <p id={`${id}-err`} className="mt-1.5 text-sm text-crimson">
          {state.error}
        </p>
      )}
    </div>
  );
}

/** Errors that belong to no single field, and success notes, under the form's button. */
function FormNote({ state }: { state: FormState }) {
  return (
    <p
      role="status"
      className={`min-h-6 text-sm ${state.error ? "text-crimson" : "text-emerald"}`}
    >
      {state.error && !state.field ? state.error : state.message}
    </p>
  );
}

function StateSelect({
  states,
  state,
  defaultValue,
}: {
  states: readonly string[];
  state: FormState;
  defaultValue: string;
}) {
  const id = useId();
  const bad = state.field === "state";
  return (
    <div>
      <label htmlFor={id} className="label">
        State
      </label>
      <select
        id={id}
        name="state"
        defaultValue={defaultValue}
        required
        autoComplete="address-level1"
        className={`${input} cursor-pointer`}
        aria-invalid={bad || undefined}
        aria-describedby={bad ? `${id}-err` : undefined}
      >
        <option value="" disabled>
          Choose a state
        </option>
        {states.map((s) => (
          <option key={s}>{s}</option>
        ))}
      </select>
      {bad && (
        <p id={`${id}-err`} className="mt-1.5 text-sm text-crimson">
          {state.error}
        </p>
      )}
    </div>
  );
}

export function DetailsForm({
  fullName,
  phone,
  email,
}: {
  fullName: string;
  phone: string;
  email: string;
}) {
  const [state, action, pending] = useActionState(saveDetails, {});
  return (
    <form action={action} className="grid gap-6 sm:grid-cols-2">
      <Field
        name="fullName"
        label="Name"
        state={state}
        defaultValue={fullName}
        autoComplete="name"
        required
      />
      <Field
        name="phone"
        label="Phone"
        state={state}
        defaultValue={phone}
        type="tel"
        autoComplete="tel"
        inputMode="tel"
        hint="For delivery updates only."
      />
      <div className="sm:col-span-2">
        <p className="label">Email</p>
        <p className="mt-2 flex min-h-12 items-center rounded-card bg-sand/50 px-3.5 text-base break-all text-ink-soft">
          {email}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 sm:col-span-2">
        <button type="submit" className="btn" disabled={pending}>
          {pending ? "Saving…" : "Save details"}
        </button>
        <FormNote state={state} />
      </div>
    </form>
  );
}

function AddressForm({
  address,
  states,
  onDone,
}: {
  address?: AddressRow;
  states: readonly string[];
  onDone: () => void;
}) {
  const [state, action, pending] = useActionState(saveAddress, {});
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });
  useEffect(() => {
    if (state.message) done.current();
  }, [state]);
  const a = address;
  return (
    <form
      action={action}
      className="grid gap-5 rounded-card bg-sand/50 p-5 sm:grid-cols-2 md:p-8"
    >
      {a && <input type="hidden" name="id" value={a.id} />}
      <Field
        name="label"
        label="Name this address"
        state={state}
        defaultValue={a?.label ?? ""}
        placeholder="Home, work, mum's house"
        maxLength={40}
      />
      <Field
        name="fullName"
        label="Who receives it"
        state={state}
        defaultValue={a?.full_name ?? ""}
        autoComplete="name"
        required
      />
      <Field
        name="phone"
        label="Phone for the courier"
        state={state}
        defaultValue={a?.phone ?? ""}
        type="tel"
        autoComplete="tel"
        inputMode="tel"
        required
      />
      <Field
        name="line1"
        label="Street address"
        state={state}
        defaultValue={a?.line1 ?? ""}
        autoComplete="address-line1"
        required
      />
      <Field
        name="line2"
        label="Flat, estate or landmark"
        state={state}
        defaultValue={a?.line2 ?? ""}
        autoComplete="address-line2"
      />
      <Field
        name="city"
        label="City or town"
        state={state}
        defaultValue={a?.city ?? ""}
        autoComplete="address-level2"
        required
      />
      <StateSelect
        states={states}
        state={state}
        defaultValue={a?.state ?? ""}
      />
      <Field
        name="postalCode"
        label="Postcode"
        state={state}
        defaultValue={a?.postal_code ?? ""}
        autoComplete="postal-code"
      />
      <p className="self-end pb-3 text-sm text-ink-soft sm:col-span-2">
        We deliver across Nigeria. For delivery abroad, chat with us on
        WhatsApp.
      </p>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 sm:col-span-2">
        <button type="submit" className="btn" disabled={pending}>
          {pending ? "Saving…" : a ? "Save address" : "Add address"}
        </button>
        <button type="button" onClick={onDone} className="btn btn-outline">
          Cancel
        </button>
        <FormNote state={state} />
      </div>
    </form>
  );
}

function AddressCard({ a, onEdit }: { a: AddressRow; onEdit: () => void }) {
  const [confirming, setConfirming] = useState(false);
  return (
    <li
      className="flex flex-col rounded-card border border-ink/15 p-5 md:p-6"
      data-default={a.is_default ? "" : undefined}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="font-medium">{a.label || a.city}</p>
        {a.is_default && (
          <span className="rounded-full bg-sand px-3 py-1 text-sm">
            Default
          </span>
        )}
      </div>
      <address className="mt-3 text-base leading-relaxed text-ink-soft not-italic">
        {a.full_name}
        <br />
        {a.line1}
        {a.line2 && (
          <>
            <br />
            {a.line2}
          </>
        )}
        <br />
        {[a.city, a.state, a.postal_code].filter(Boolean).join(", ")}
        <br />
        {a.country}
        <br />
        <span className="tabular-nums">{a.phone}</span>
      </address>
      <div className="mt-auto flex flex-wrap items-center gap-x-5 pt-5">
        {confirming ? (
          <>
            <span className="text-sm">Remove this address?</span>
            <form action={deleteAddress}>
              <input type="hidden" name="id" value={a.id} />
              <button
                type="submit"
                className="text-link min-h-11 cursor-pointer text-crimson"
              >
                Yes, remove
              </button>
            </form>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className="text-link min-h-11 cursor-pointer"
            >
              Keep it
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={onEdit}
              className="text-link min-h-11 cursor-pointer"
            >
              Edit
            </button>
            {!a.is_default && (
              <form action={makeDefaultAddress}>
                <input type="hidden" name="id" value={a.id} />
                <button
                  type="submit"
                  className="text-link min-h-11 cursor-pointer"
                >
                  Make default
                </button>
              </form>
            )}
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className="text-link min-h-11 cursor-pointer"
            >
              Remove
            </button>
          </>
        )}
      </div>
    </li>
  );
}

export function AddressBook({
  addresses,
  states,
}: {
  addresses: AddressRow[];
  states: readonly string[];
}) {
  // "new", an address id being edited, or nothing open.
  const [open, setOpen] = useState<string | null>(null);
  const close = () => setOpen(null);
  return (
    <div>
      {addresses.length > 0 && (
        <ul className="grid gap-4 sm:grid-cols-2">
          {addresses.map((a) =>
            open === a.id ? (
              <li key={a.id} className="sm:col-span-2">
                <AddressForm address={a} states={states} onDone={close} />
              </li>
            ) : (
              <AddressCard key={a.id} a={a} onEdit={() => setOpen(a.id)} />
            ),
          )}
        </ul>
      )}
      <div className={addresses.length > 0 ? "mt-6" : ""}>
        {open === "new" ? (
          <AddressForm states={states} onDone={close} />
        ) : addresses.length === 0 ? (
          <div className="rounded-card bg-sand/50 px-6 py-12 text-center">
            <p className="text-pretty text-ink-soft">
              Save where you would like your pieces delivered.
            </p>
            <button
              type="button"
              onClick={() => setOpen("new")}
              className="btn btn-outline mt-6"
            >
              Add an address
            </button>
          </div>
        ) : (
          addresses.length < 10 && (
            <button
              type="button"
              onClick={() => setOpen("new")}
              className="btn btn-outline"
            >
              Add another address
            </button>
          )
        )}
      </div>
    </div>
  );
}
