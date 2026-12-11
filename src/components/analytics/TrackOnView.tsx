"use client";

import { useEffect } from "react";
import { track } from "@/lib/analytics";

type Props =
  | { event: "view_item"; id: string; name: string; priceNgn: number }
  | { event: "begin_checkout"; valueNgn?: number; items: { id: string; name: string; size: string; qty: number; priceNgn?: number }[] }
  | { event: "purchase"; reference: string; valueNgn?: number };

/** Sends one analytics event when the page is shown (only if the visitor agreed to analytics). */
export function TrackOnView(props: Props) {
  const key = JSON.stringify(props);
  useEffect(() => {
    const p = JSON.parse(key) as Props;
    if (p.event === "view_item") track("view_item", { currency: "NGN", value: p.priceNgn, items: [{ item_id: p.id, item_name: p.name, price: p.priceNgn }] });
    if (p.event === "begin_checkout")
      track("begin_checkout", {
        currency: "NGN",
        ...(typeof p.valueNgn === "number" ? { value: p.valueNgn } : {}),
        items: p.items.map((i) => ({ item_id: i.id, item_name: i.name, item_variant: i.size, quantity: i.qty, ...(typeof i.priceNgn === "number" ? { price: i.priceNgn } : {}) })),
      });
    if (p.event === "purchase") track("purchase", { transaction_id: p.reference, currency: "NGN", ...(typeof p.valueNgn === "number" ? { value: p.valueNgn } : {}) });
  }, [key]);
  return null;
}
