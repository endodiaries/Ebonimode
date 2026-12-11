// Called by the order-confirmation page after the shopper returns from the provider.
// GET/POST ?provider=paystack&reference=EBM-1001-ab12cd34
// Gives instant feedback without waiting for the webhook; both paths share settlePayment() so it is safe.
import { adminClient, corsHeaders, json } from "../_shared/supabase.ts";
import { getProvider } from "../_shared/providers/index.ts";
import { settlePayment } from "../_shared/settle.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const url = new URL(req.url);
  const reference = url.searchParams.get("reference");

  // Orders paid in full by gift card were settled by create-order; there is no provider to ask.
  if (url.searchParams.get("provider") === "gift_card" && reference) {
    const { data: o } = await adminClient()
      .from("orders")
      .select("status,order_number,payment_provider,total_ngn")
      .eq("payment_reference", reference)
      .maybeSingle();
    if (!o || o.payment_provider !== "gift_card") return json({ status: "not_found" });
    return json({ status: o.status === "pending" ? "pending" : "already_paid", orderNumber: o.order_number, valueNgn: Number(o.total_ngn) });
  }

  const provider = getProvider(url.searchParams.get("provider"));
  if (!provider || !reference) return json({ error: "provider and reference are required" }, 400);

  try {
    const admin = adminClient();
    const result = await settlePayment(admin, provider, reference);
    // Minimal response on purpose: no personal data leaves this endpoint. The order value is
    // returned once paid, for the purchase event in analytics.
    let valueNgn: number | undefined;
    if (result.status === "paid" || result.status === "already_paid") {
      const { data: o } = await admin.from("orders").select("total_ngn").eq("payment_reference", reference).maybeSingle();
      valueNgn = o ? Number(o.total_ngn) : undefined;
    }
    return json({ status: result.status, orderNumber: "orderNumber" in result ? result.orderNumber : undefined, valueNgn });
  } catch (err) {
    console.error("payment-verify failed", err);
    return json({ error: "verification_failed" }, 500);
  }
});
