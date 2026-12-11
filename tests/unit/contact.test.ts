import { describe, expect, it } from "vitest";
import { DEFAULT_CONTACT, resolveContact, whatsappWith } from "@/lib/contact";

describe("resolveContact", () => {
  it("uses the original details when nothing is saved", () => {
    const c = resolveContact(null);
    expect(c.email).toBe(DEFAULT_CONTACT.email);
    expect(c.whatsappHref).toBe(`https://wa.me/${DEFAULT_CONTACT.whatsapp}`);
    expect(c.social.map((s) => s.label)).toEqual(["Instagram", "TikTok"]);
  });

  it("uses saved details and cleans the WhatsApp number", () => {
    const c = resolveContact({ email: "hello@shop.ng", phone: "+234 700 000 0000", whatsapp: "+234 (700) 000-0000", address: "1 New Road, Lagos" });
    expect(c.email).toBe("hello@shop.ng");
    expect(c.whatsappHref).toBe("https://wa.me/2347000000000");
    expect(c.phoneHref).toBe("tel:+2347000000000");
    expect(c.address).toBe("1 New Road, Lagos");
  });

  it("falls back when a saved value is unusable", () => {
    const c = resolveContact({ email: "not-an-email", whatsapp: "12", address: "  " });
    expect(c.email).toBe(DEFAULT_CONTACT.email);
    expect(c.whatsappDigits).toBe(DEFAULT_CONTACT.whatsapp);
    expect(c.address).toBe(DEFAULT_CONTACT.address);
  });

  it("hides a social link saved empty, and refuses non-https links", () => {
    const c = resolveContact({ instagram: "", tiktok: "javascript:alert(1)" });
    expect(c.social).toEqual([]);
  });

  it("builds a pre-filled WhatsApp link", () => {
    expect(whatsappWith(resolveContact(null), "Hi & hello")).toBe(`https://wa.me/${DEFAULT_CONTACT.whatsapp}?text=Hi%20%26%20hello`);
  });
});
