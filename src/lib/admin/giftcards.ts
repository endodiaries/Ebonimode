import "server-only";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type GiftCard = {
  id: string;
  code: string;
  initialNgn: number;
  balanceNgn: number;
  recipientName: string | null;
  recipientEmail: string | null;
  message: string | null;
  active: boolean;
  createdAt: string;
};

export type GiftCardEntry = { id: string; amountNgn: number; note: string | null; orderId: string | null; orderNumber: number | null; createdAt: string };

const toCard = (r: Record<string, unknown>): GiftCard => ({
  id: r.id as string,
  code: r.code as string,
  initialNgn: Number(r.initial_amount_ngn),
  balanceNgn: Number(r.balance_ngn),
  recipientName: (r.recipient_name as string | null) ?? null,
  recipientEmail: (r.recipient_email as string | null) ?? null,
  message: (r.message as string | null) ?? null,
  active: Boolean(r.is_active),
  createdAt: r.created_at as string,
});

/** Every card, newest first. Admin only (row-level security also allows only admins). */
export async function getGiftCards(): Promise<GiftCard[]> {
  await requireAdmin();
  const db = await createClient();
  const { data } = await db.from("gift_cards").select("*").order("created_at", { ascending: false }).limit(500);
  return (data ?? []).map((r) => toCard(r as Record<string, unknown>));
}

/** One card with its history: issued, spent at checkout, adjusted. */
export async function getGiftCard(id: string): Promise<{ card: GiftCard; entries: GiftCardEntry[] } | null> {
  await requireAdmin();
  const db = await createClient();
  const [{ data: card }, { data: tx }] = await Promise.all([
    db.from("gift_cards").select("*").eq("id", id).maybeSingle(),
    db.from("gift_card_transactions").select("id,amount_ngn,note,order_id,created_at,orders(order_number)").eq("gift_card_id", id).order("created_at", { ascending: false }),
  ]);
  if (!card) return null;
  return {
    card: toCard(card as Record<string, unknown>),
    entries: ((tx ?? []) as unknown as { id: string; amount_ngn: number; note: string | null; order_id: string | null; created_at: string; orders: { order_number: number } | null }[]).map((t) => ({
      id: t.id,
      amountNgn: Number(t.amount_ngn),
      note: t.note,
      orderId: t.order_id,
      orderNumber: t.orders?.order_number ?? null,
      createdAt: t.created_at,
    })),
  };
}

export function giftCardState(c: GiftCard): { label: string; cls: string } {
  if (!c.active) return { label: "Switched off", cls: "bg-ink/8 text-ink-soft" };
  if (c.balanceNgn <= 0) return { label: "Used up", cls: "bg-ink/8 text-ink-soft" };
  if (c.balanceNgn < c.initialNgn) return { label: "Part used", cls: "bg-gold/15 text-ink" };
  return { label: "Unused", cls: "bg-emerald/12 text-emerald-deep" };
}
