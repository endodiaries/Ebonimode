"use client";

/**
 * Analytics (GA4 and Meta Pixel), only after the visitor agrees in the cookie banner, and only
 * when an ID is configured. Nothing loads, and no event is sent, without both.
 */

export const GA_ID = process.env.NEXT_PUBLIC_GA4_ID ?? "";
export const PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID ?? "";
export const analyticsConfigured = Boolean(GA_ID || PIXEL_ID);

export type Consent = "granted" | "denied" | null;
const KEY = "ebonimode:consent";
const EVENT = "ebonimode:consent-change";

export function readConsent(): Consent {
  try {
    const v = window.localStorage.getItem(KEY);
    return v === "granted" || v === "denied" ? v : null;
  } catch {
    return null;
  }
}

export function setConsent(v: Consent): void {
  try {
    if (v) window.localStorage.setItem(KEY, v);
    else window.localStorage.removeItem(KEY);
  } catch {
    /* storage unavailable: the choice lasts for this visit only */
  }
  window.dispatchEvent(new Event(EVENT));
}

export function subscribeConsent(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

type Item = { item_id: string; item_name: string; item_variant?: string; price?: number; quantity?: number };
type Events = {
  view_item: { currency: "NGN"; value: number; items: Item[] };
  add_to_cart: { currency: "NGN"; value?: number; items: Item[] };
  begin_checkout: { currency: "NGN"; value?: number; items: Item[] };
  purchase: { transaction_id: string; currency: "NGN"; value?: number };
};

// The Meta Pixel's names for the same moments.
const PIXEL: Record<keyof Events, string> = { view_item: "ViewContent", add_to_cart: "AddToCart", begin_checkout: "InitiateCheckout", purchase: "Purchase" };

type Win = Window & { gtag?: (...args: unknown[]) => void; fbq?: (...args: unknown[]) => void };

/** Records a shop event in GA4 and the Meta Pixel, if the visitor agreed. */
export function track<K extends keyof Events>(name: K, params: Events[K]): void {
  if (typeof window === "undefined" || !analyticsConfigured || readConsent() !== "granted") return;
  const w = window as Win;
  w.gtag?.("event", name, params);
  const items = "items" in params ? params.items : [];
  w.fbq?.("track", PIXEL[name], {
    currency: params.currency,
    ...("value" in params && typeof params.value === "number" ? { value: params.value } : {}),
    ...(items.length ? { content_ids: items.map((i) => i.item_id), content_type: "product" } : {}),
    ...("transaction_id" in params ? { order_id: params.transaction_id } : {}),
  });
}
