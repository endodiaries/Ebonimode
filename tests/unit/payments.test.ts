import { createHmac } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";

// The payment functions run on Deno; give them the one Deno API they use.
const env: Record<string, string> = { PAYSTACK_SECRET_KEY: "sk_test_unit", FLUTTERWAVE_SECRET_HASH: "hash_unit", FLUTTERWAVE_SECRET_KEY: "x", FLUTTERWAVE_API_VERSION: "v3" };
beforeAll(() => {
  (globalThis as unknown as { Deno: unknown }).Deno = { env: { get: (k: string) => env[k] } };
});

describe("Paystack webhook signature", async () => {
  const { paystack } = await import("../../supabase/functions/_shared/providers/paystack.ts");
  const body = JSON.stringify({ event: "charge.success", data: { id: 1, reference: "EBM-1001-abc" } });
  const good = createHmac("sha512", env.PAYSTACK_SECRET_KEY).update(body).digest("hex");

  it("accepts a correctly signed payload", async () => {
    expect(await paystack.verifyWebhookSignature(body, new Headers({ "x-paystack-signature": good }))).toBe(true);
  });
  it("rejects a tampered payload or a missing signature", async () => {
    expect(await paystack.verifyWebhookSignature(body.replace("1001", "9999"), new Headers({ "x-paystack-signature": good }))).toBe(false);
    expect(await paystack.verifyWebhookSignature(body, new Headers())).toBe(false);
  });
  it("reads the reference and only counts successful charges", () => {
    expect(paystack.parseWebhook(body).reference).toBe("EBM-1001-abc");
    expect(paystack.isPaymentEvent("charge.success")).toBe(true);
    expect(paystack.isPaymentEvent("charge.failed")).toBe(false);
  });
});

describe("Flutterwave webhook signature", async () => {
  const { flutterwave } = await import("../../supabase/functions/_shared/providers/flutterwave.ts");
  const body = JSON.stringify({ event: "charge.completed", data: { id: 7, tx_ref: "EBM-1002-xyz" } });
  it("accepts v3 (verif-hash) and v4 (HMAC) signatures, rejects wrong ones", async () => {
    expect(await flutterwave.verifyWebhookSignature(body, new Headers({ "verif-hash": env.FLUTTERWAVE_SECRET_HASH }))).toBe(true);
    const v4 = createHmac("sha256", env.FLUTTERWAVE_SECRET_HASH).update(body).digest("base64");
    expect(await flutterwave.verifyWebhookSignature(body, new Headers({ "flutterwave-signature": v4 }))).toBe(true);
    expect(await flutterwave.verifyWebhookSignature(body, new Headers({ "verif-hash": "wrong" }))).toBe(false);
  });
});

describe("constant-time compare", async () => {
  const { safeEqual } = await import("../../supabase/functions/_shared/crypto.ts");
  it("compares exactly", () => {
    expect(safeEqual("abc", "abc")).toBe(true);
    expect(safeEqual("abc", "abd")).toBe(false);
    expect(safeEqual("abc", "abcd")).toBe(false);
  });
});
