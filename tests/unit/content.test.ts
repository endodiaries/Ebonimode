import { describe, expect, it } from "vitest";
import { brandFor, orderConfirmation } from "@email/templates";
import { plainText } from "@/lib/content/markup";

describe("order confirmation email", () => {
  const order = {
    number: 1004, customerName: "Ada <script>", items: [{ name: "Lore <b>Set</b>", colour: "BLUE", size: "M", quantity: 2, unitNgn: 90000 }],
    subtotalNgn: 180000, discountNgn: 18000, giftCardNgn: 0, shippingNgn: 5000, totalNgn: 167000, deliveryName: "Lagos Island", address: ["12 Road"], viewUrl: "https://ebonimode.com/order",
  };
  const email = orderConfirmation(brandFor("https://ebonimode.com"), order);
  it("escapes customer-typed text", () => {
    expect(email.html).not.toContain("<script>");
    expect(email.html).toContain("&lt;b&gt;Set&lt;/b&gt;");
  });
  it("shows the receipt totals", () => {
    expect(email.text).toContain("Total paid: ₦167,000");
    expect(email.text).toContain("Discount: -₦18,000");
    expect(email.subject).toContain("#1004");
  });
});

describe("plainText", () => {
  it("drops formatting marks for meta descriptions", () => {
    expect(plainText("## Title\n\n**Bold** and [a link](https://x.com)")).toBe("Title Bold and a link");
  });
});
