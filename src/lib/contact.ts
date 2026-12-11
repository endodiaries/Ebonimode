/**
 * The shop's contact details. The owner edits them in Admin → Shop details (site_settings,
 * key "contact"); these are the values she first supplied, used until then or if a field is empty.
 * Shared by server and client code, so it holds no database access.
 */
export type SiteContact = {
  email: string;
  phone: string;
  phoneHref: string;
  whatsappDigits: string;
  whatsappHref: string;
  address: string;
  social: { label: string; href: string }[];
};

/** What is stored in site_settings: only the fields the owner types. */
export type SavedContact = { email?: string; phone?: string; whatsapp?: string; address?: string; instagram?: string; tiktok?: string };

export const DEFAULT_CONTACT: Required<SavedContact> = {
  email: "talktoebonimode@gmail.com",
  phone: "+234 809 945 4494",
  whatsapp: "2348099454494",
  address: "25b Oladimeji Alo Street, Lekki Phase I, Lagos",
  instagram: process.env.NEXT_PUBLIC_INSTAGRAM_URL ?? "https://www.instagram.com/ebonimode_",
  tiktok: process.env.NEXT_PUBLIC_TIKTOK_URL ?? "https://www.tiktok.com/@ebonimode",
};

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
export const validEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
export const validUrl = (v: string) => /^https:\/\/[^\s]+$/.test(v);

/** Turns the saved JSON (or nothing) into complete, safe contact details. */
export function resolveContact(saved?: unknown): SiteContact {
  const s = (saved && typeof saved === "object" ? saved : {}) as Record<string, unknown>;
  const email = validEmail(str(s.email)) ? str(s.email) : DEFAULT_CONTACT.email;
  const phone = str(s.phone) || DEFAULT_CONTACT.phone;
  const digits = str(s.whatsapp).replace(/\D/g, "");
  const whatsappDigits = digits.length >= 8 ? digits : DEFAULT_CONTACT.whatsapp;
  // A saved link may be cleared on purpose to hide that account; only a missing field falls back.
  const link = (key: "instagram" | "tiktok") => (key in s ? (validUrl(str(s[key])) ? str(s[key]) : "") : DEFAULT_CONTACT[key]);
  return {
    email,
    phone,
    phoneHref: `tel:+${phone.replace(/\D/g, "") || DEFAULT_CONTACT.whatsapp}`,
    whatsappDigits,
    whatsappHref: `https://wa.me/${whatsappDigits}`,
    address: str(s.address) || DEFAULT_CONTACT.address,
    social: [
      { label: "Instagram", href: link("instagram") },
      { label: "TikTok", href: link("tiktok") },
    ].filter((l) => l.href),
  };
}

/** A WhatsApp link with a message already typed. */
export const whatsappWith = (c: SiteContact, text: string) => `${c.whatsappHref}?text=${encodeURIComponent(text)}`;
