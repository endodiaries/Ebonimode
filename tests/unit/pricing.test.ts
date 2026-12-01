import { describe, expect, it } from "vitest";
import { convert, formatIn } from "@/lib/currency";
import { formatPrice, PRICE_PLACEHOLDER } from "@/lib/price";

const NGN = { code: "NGN", symbol: "₦", decimals: 0, ratePerNgn: 1, roundingStep: 1 };
// Owner's display rates: 1 USD = 1,400 naira, 1 GBP = 1,800 naira.
const USD = { code: "USD", symbol: "$", decimals: 2, ratePerNgn: 1 / 1400, roundingStep: 1 };
const GBP = { code: "GBP", symbol: "£", decimals: 2, ratePerNgn: 1 / 1800, roundingStep: 0.5 };

describe("formatPrice", () => {
  it("formats naira with no decimals", () => {
    expect(formatPrice(185000)).toBe("₦185,000");
  });
  it("never shows a test or missing price", () => {
    expect(formatPrice(1, ["sample"])).toBe(PRICE_PLACEHOLDER);
    expect(formatPrice(0, ["price-pending"])).toBe(PRICE_PLACEHOLDER);
  });
});

describe("convert", () => {
  it("leaves naira untouched", () => {
    expect(convert(185000, NGN)).toBe(185000);
  });
  it("converts and rounds to the currency's step", () => {
    expect(convert(140000, USD)).toBe(100);
    expect(convert(150000, USD)).toBe(107); // 107.14 rounds to whole dollars
    expect(convert(185000, GBP)).toBe(103); // 102.78 rounds to the nearest 0.50
    expect(convert(184500, GBP)).toBe(102.5);
  });
  it("is never negative for a positive price", () => {
    for (const n of [1, 999, 10_000, 1_000_000]) expect(convert(n, USD)).toBeGreaterThanOrEqual(0);
  });
});

describe("formatIn", () => {
  it("shows the currency's own decimals", () => {
    expect(formatIn(140000, USD)).toMatch(/100\.00/);
    expect(formatIn(185000, NGN)).toMatch(/185,000$/);
  });
});
