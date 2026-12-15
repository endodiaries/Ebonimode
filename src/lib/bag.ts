"use client";

import { useSyncExternalStore } from "react";
import { track } from "@/lib/analytics";

/**
 * Guest shopping bag kept in local storage. It stores what was chosen, never a price:
 * the server reprices every line from the database at checkout (Phase 6).
 * The bag page and account merge arrive in Phase 5.
 */
export type BagLine = { productId: string; slug: string; name: string; size: string; qty: number; image: string | null };

const KEY = "ebonimode:bag";
const EVENT = "ebonimode:bag-change";
/** Fired after a shopper adds to the bag (not on quantity changes or Undo): the bag drawer opens. */
export const BAG_ADDED = "ebonimode:bag-added";
/** Asks the bag drawer to open (the header's bag icon). */
export const BAG_OPEN = "ebonimode:bag-open";

/** Opens the bag drawer; returns false if no drawer is listening (then follow the link to /cart). */
export function openBag(): boolean {
  // dispatchEvent returns false when a listener called preventDefault, which the drawer does to say "handled".
  return !window.dispatchEvent(new Event(BAG_OPEN, { cancelable: true }));
}
const EMPTY: readonly BagLine[] = [];
let cache: { raw: string | null; lines: readonly BagLine[] } = { raw: null, lines: EMPTY };

function read(): readonly BagLine[] {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {
    return EMPTY;
  }
  if (raw === cache.raw) return cache.lines;
  let lines: readonly BagLine[] = EMPTY;
  try {
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed)) {
      lines = parsed.filter(
        (v): v is BagLine =>
          typeof v === "object" && v !== null && typeof v.productId === "string" && typeof v.size === "string" && typeof v.qty === "number",
      );
    }
  } catch {
    lines = EMPTY;
  }
  cache = { raw, lines };
  return lines;
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/**
 * Adds one of a size, up to `max` (the stock for that size). Returns false if the limit is reached.
 * `priceNgn` (when the price is real) is sent with the analytics event.
 */
/** Adds `qty` (default 1) of a piece in a size, never more than `max` in stock. False if none could be added. */
export function addToBag(line: Omit<BagLine, "qty">, max: number, priceNgn?: number, qty = 1): boolean {
  const lines = [...read()];
  const i = lines.findIndex((l) => l.productId === line.productId && l.size === line.size);
  const had = i >= 0 ? lines[i].qty : 0;
  const added = Math.min(Math.max(1, Math.floor(qty)), max - had);
  if (added < 1) return false;
  if (i >= 0) lines[i] = { ...lines[i], qty: had + added };
  else lines.push({ ...line, qty: added });
  try {
    window.localStorage.setItem(KEY, JSON.stringify(lines));
  } catch {
    return false;
  }
  window.dispatchEvent(new Event(EVENT));
  window.dispatchEvent(new CustomEvent(BAG_ADDED, { detail: { productId: line.productId, size: line.size, name: line.name, qty: added } }));
  track("add_to_cart", {
    currency: "NGN",
    ...(priceNgn !== undefined ? { value: priceNgn * added } : {}),
    items: [{ item_id: line.productId, item_name: line.name, item_variant: line.size, quantity: added, ...(priceNgn !== undefined ? { price: priceNgn } : {}) }],
  });
  return true;
}

function write(lines: BagLine[]): boolean {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(lines));
  } catch {
    return false;
  }
  window.dispatchEvent(new Event(EVENT));
  return true;
}

/** Sets the quantity of one line; 0 removes it. */
export function setBagQty(productId: string, size: string, qty: number): void {
  write(read().flatMap((l) => (l.productId === productId && l.size === size ? (qty > 0 ? [{ ...l, qty }] : []) : [l])));
}

/** Puts a removed line back where it was (the bag's "Undo"); not counted as a new add. */
export function restoreBagLine(line: BagLine, index: number): void {
  const lines = read().filter((l) => !(l.productId === line.productId && l.size === line.size));
  lines.splice(Math.min(Math.max(index, 0), lines.length), 0, line);
  write(lines);
}

/** Empties the bag (after a confirmed payment). */
export function clearBag(): void {
  write([]);
  writeOrderNote("");
}

/*
 * The bag page's "Order note", kept on this device only until checkout, where it fills the
 * "Note for us" box (the server only ever sees it as part of the order).
 */
const NOTE_KEY = "ebonimode:order-note";
export function readOrderNote(): string {
  try {
    return window.localStorage.getItem(NOTE_KEY) ?? "";
  } catch {
    return "";
  }
}
export function writeOrderNote(note: string): void {
  try {
    if (note.trim()) window.localStorage.setItem(NOTE_KEY, note.slice(0, 500));
    else window.localStorage.removeItem(NOTE_KEY);
  } catch {}
}

export function useBag(): readonly BagLine[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export function useBagCount(): number {
  return useBag().reduce((n, l) => n + l.qty, 0);
}
