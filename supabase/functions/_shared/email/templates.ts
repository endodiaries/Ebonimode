// EBONIMODE email templates. Plain TypeScript with no imports and no runtime APIs, so the same
// file is used by the Supabase payment functions (Deno) and the Next.js app (Node).
// Email clients ignore stylesheets and CSS variables, so styles are inline and colours are
// written out here (they mirror the brand tokens in src/app/globals.css).

export type Email = { subject: string; html: string; text: string };

export type Brand = { siteUrl: string; email: string; phone: string; whatsapp: string; instagram: string };

/**
 * The shop's contact details in every email footer. `saved` is the admin's Shop details
 * (site_settings "contact"); anything missing or malformed falls back to the original details.
 */
export const brandFor = (siteUrl: string, saved?: unknown): Brand => {
  const s = (saved && typeof saved === "object" ? saved : {}) as Record<string, unknown>;
  const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  const digits = str(s.whatsapp).replace(/\D/g, "");
  return {
    siteUrl: siteUrl.replace(/\/$/, ""),
    email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(str(s.email)) ? str(s.email) : "talktoebonimode@gmail.com",
    phone: str(s.phone) || "+234 809 945 4494",
    whatsapp: `https://wa.me/${digits.length >= 8 ? digits : "2348099454494"}`,
    instagram: /^https:\/\//.test(str(s.instagram)) ? str(s.instagram) : "https://www.instagram.com/ebonimode_",
  };
};

export type OrderLine = { name: string; colour: string | null; size: string | null; quantity: number; unitNgn: number };

export type OrderSummary = {
  number: number;
  customerName: string;
  items: OrderLine[];
  subtotalNgn: number;
  discountNgn: number;
  giftCardNgn: number;
  shippingNgn: number;
  totalNgn: number;
  deliveryName: string | null;
  address: string[];
  viewUrl: string;
};

const INK = "#2b1f19";
const SOFT = "#66544a";
const SAND = "#ebe3d9";
const EMERALD = "#0b6b4f";
const SERIF = "Marcellus, Georgia, 'Times New Roman', serif";
const SANS = "Jost, 'Helvetica Neue', Helvetica, Arial, sans-serif";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export const naira = (n: number) => `₦${Math.round(n).toLocaleString("en-NG")}`;
const firstName = (name: string) => name.trim().split(/\s+/)[0] || "there";

/**
 * The logo kit's email header once the site is live (images need a public address); the
 * wordmark in text before that, and as the image's alt text so it reads with images off.
 */
function masthead(brand: Brand): string {
  const live = /^https:\/\//.test(brand.siteUrl) && !/localhost|127\.0\.0\.1/.test(brand.siteUrl);
  if (live) {
    return `<a href="${brand.siteUrl}" style="text-decoration:none;"><img src="${brand.siteUrl}/brand/email-header.png" width="600" height="150" alt="Ebonímode" style="display:block;width:100%;max-width:600px;height:auto;border:0;font-family:${SERIF};font-size:22px;letter-spacing:6px;color:${INK};"></a>`;
  }
  return `<a href="${brand.siteUrl}" style="font-family:${SERIF};font-size:22px;letter-spacing:6px;color:${INK};text-decoration:none;">EBONÍMODE</a>`;
}

/** The shared frame: wordmark, content, contact footer. Readable without images. */
function frame(brand: Brand, preheader: string, body: string, footnote: string): string {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>Ebonímode</title></head>
<body style="margin:0;padding:0;background:#ffffff;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;">
<tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;">
<tr><td align="center" style="padding:0 0 28px;border-bottom:1px solid ${SAND};">
${masthead(brand)}
</td></tr>
<tr><td style="padding:32px 0;font-family:${SANS};font-size:16px;line-height:1.6;color:${INK};">${body}</td></tr>
<tr><td style="padding:24px 0 0;border-top:1px solid ${SAND};font-family:${SANS};font-size:13px;line-height:1.6;color:${SOFT};">
Questions? Write to <a href="mailto:${brand.email}" style="color:${INK};">${brand.email}</a>, or message us on <a href="${brand.whatsapp}" style="color:${INK};">WhatsApp</a> (${brand.phone}).<br>
<a href="${brand.instagram}" style="color:${INK};">Instagram</a> · <a href="${brand.siteUrl}" style="color:${INK};">ebonimode</a><br><br>
${footnote}
</td></tr>
</table></td></tr></table></body></html>`;
}

const h1 = (t: string) => `<h1 style="margin:0 0 16px;font-family:${SERIF};font-weight:400;font-size:26px;line-height:1.25;letter-spacing:2px;text-transform:uppercase;color:${INK};">${esc(t)}</h1>`;
const p = (t: string) => `<p style="margin:0 0 16px;">${t}</p>`;
const button = (href: string, label: string) =>
  `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 24px;"><tr><td style="background:${INK};"><a href="${href}" style="display:inline-block;padding:14px 28px;font-family:${SANS};font-size:13px;letter-spacing:2px;text-transform:uppercase;color:#ffffff;text-decoration:none;">${esc(label)}</a></td></tr></table>`;

function itemsTable(o: OrderSummary): string {
  const rows = o.items
    .map(
      (i) => `<tr>
<td style="padding:10px 0;border-bottom:1px solid ${SAND};">${esc(i.name)}<br><span style="font-size:13px;color:${SOFT};">${[i.size ? `Size ${esc(i.size)}` : "", i.colour && !i.name.toLowerCase().includes(i.colour.toLowerCase()) ? esc(i.colour) : "", `Qty ${i.quantity}`].filter(Boolean).join(" · ")}</span></td>
<td align="right" style="padding:10px 0;border-bottom:1px solid ${SAND};white-space:nowrap;">${naira(i.unitNgn * i.quantity)}</td></tr>`,
    )
    .join("");
  const line = (label: string, value: string, strong = false) =>
    `<tr><td style="padding:4px 0;${strong ? "font-weight:600;" : `color:${SOFT};`}">${label}</td><td align="right" style="padding:4px 0;white-space:nowrap;${strong ? "font-weight:600;" : ""}">${value}</td></tr>`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 24px;font-size:15px;">${rows}
${line("Subtotal", naira(o.subtotalNgn))}
${o.discountNgn > 0 ? line("Discount", `−${naira(o.discountNgn)}`) : ""}
${o.giftCardNgn > 0 ? line("Gift card", `−${naira(o.giftCardNgn)}`) : ""}
${line(o.deliveryName ? `Delivery (${esc(o.deliveryName)})` : "Delivery", naira(o.shippingNgn))}
${line("Total paid", naira(o.totalNgn), true)}
</table>`;
}

const itemsText = (o: OrderSummary) =>
  o.items.map((i) => `- ${i.name}${i.size ? `, size ${i.size}` : ""} x${i.quantity}: ${naira(i.unitNgn * i.quantity)}`).join("\n") +
  `\nSubtotal: ${naira(o.subtotalNgn)}${o.discountNgn ? `\nDiscount: -${naira(o.discountNgn)}` : ""}${o.giftCardNgn ? `\nGift card: -${naira(o.giftCardNgn)}` : ""}\nDelivery: ${naira(o.shippingNgn)}\nTotal paid: ${naira(o.totalNgn)}`;

const textFooter = (b: Brand) => `\n\nQuestions? Write to ${b.email} or WhatsApp ${b.phone}.\nEbonímode · ${b.siteUrl}`;

/* ─────────────────────────── Customer emails ─────────────────────────── */

export function orderConfirmation(b: Brand, o: OrderSummary): Email {
  const subject = `Your Ebonímode order #${o.number} is confirmed`;
  const address = o.address.length ? `<p style="margin:0 0 16px;"><strong>Delivering to</strong><br>${o.address.map(esc).join("<br>")}</p>` : "";
  const html = frame(
    b,
    `Thank you, ${firstName(o.customerName)}. We have your payment and are preparing your pieces.`,
    h1("Thank you for your order") +
      p(`Dear ${esc(firstName(o.customerName))}, we have received your payment for order <strong>#${o.number}</strong>. Each piece is made with care; we will email you again when it is on its way.`) +
      itemsTable(o) +
      address +
      button(o.viewUrl, "View your order") +
      p(`<em style="color:${SOFT};">Made with care, by hand.</em>`),
    "This is your receipt. Please keep it for your records.",
  );
  const text = `Thank you for your order\n\nDear ${firstName(o.customerName)}, we have received your payment for order #${o.number}. We will email you again when it is on its way.\n\n${itemsText(o)}\n\n${o.address.length ? `Delivering to:\n${o.address.join("\n")}\n\n` : ""}View your order: ${o.viewUrl}${textFooter(b)}`;
  return { subject, html, text };
}

export function orderShipped(b: Brand, o: { number: number; customerName: string; tracking: string | null; deliveryName: string | null; viewUrl: string }): Email {
  const subject = `Your Ebonímode order #${o.number} is on its way`;
  const tracking = o.tracking ? p(`Tracking number: <strong>${esc(o.tracking)}</strong>`) : "";
  const html = frame(
    b,
    `Order #${o.number} has left our studio.`,
    h1("Your order is on its way") +
      p(`Dear ${esc(firstName(o.customerName))}, order <strong>#${o.number}</strong> has left our studio${o.deliveryName ? ` by ${esc(o.deliveryName)}` : ""}.`) +
      tracking +
      button(o.viewUrl, "View your order"),
    "You are receiving this because you placed an order with Ebonímode.",
  );
  const text = `Your order is on its way\n\nOrder #${o.number} has left our studio${o.deliveryName ? ` by ${o.deliveryName}` : ""}.${o.tracking ? `\nTracking number: ${o.tracking}` : ""}\n\nView your order: ${o.viewUrl}${textFooter(b)}`;
  return { subject, html, text };
}

export function orderDelivered(b: Brand, o: { number: number; customerName: string; reviewUrl: string }): Email {
  const subject = `Your Ebonímode order #${o.number} has arrived`;
  const html = frame(
    b,
    "We hope you love your pieces.",
    h1("Your order has arrived") +
      p(`Dear ${esc(firstName(o.customerName))}, order <strong>#${o.number}</strong> has been delivered. We hope you love wearing it as much as we loved making it.`) +
      p("If you have a moment, a short review helps other customers choose with confidence.") +
      button(o.reviewUrl, "Write a review"),
    "You are receiving this because you placed an order with Ebonímode.",
  );
  const text = `Your order has arrived\n\nOrder #${o.number} has been delivered. We hope you love it.\nWrite a review: ${o.reviewUrl}${textFooter(b)}`;
  return { subject, html, text };
}

export function backInStock(b: Brand, x: { productName: string; size: string; url: string }): Email {
  const subject = `Back in stock: ${x.productName}, size ${x.size}`;
  const html = frame(
    b,
    `${x.productName} in size ${x.size} is available again.`,
    h1("It is back") +
      p(`You asked us to tell you when <strong>${esc(x.productName)}</strong> in size <strong>${esc(x.size)}</strong> was available again. It is, while it lasts.`) +
      button(x.url, "Shop it now"),
    "You are receiving this because you asked to be told when this size was back. We will not email you about it again.",
  );
  const text = `It is back\n\n${x.productName} in size ${x.size} is available again, while it lasts.\nShop it now: ${x.url}${textFooter(b)}`;
  return { subject, html, text };
}

export function welcome(b: Brand, x: { name: string }): Email {
  const subject = "Welcome to Ebonímode";
  const html = frame(
    b,
    "Your account is ready.",
    h1("Welcome to Ebonímode") +
      p(`Dear ${esc(firstName(x.name))}, your account is ready. Save pieces to your wishlist, check out faster, and follow your orders in one place.`) +
      p("Every Ebonímode piece blends timeless Afrocentric design with ethical, careful making.") +
      button(`${b.siteUrl}/shop`, "Explore the collection"),
    "You are receiving this because you created an Ebonímode account.",
  );
  const text = `Welcome to Ebonímode\n\nYour account is ready. Save pieces to your wishlist, check out faster and follow your orders.\nExplore: ${b.siteUrl}/shop${textFooter(b)}`;
  return { subject, html, text };
}

/* ─────────────────────────── Emails to the shop ─────────────────────────── */

export function adminNewOrder(b: Brand, o: OrderSummary & { adminUrl: string; needsAttention: boolean; attentionReason: string | null }): Email {
  const subject = `${o.needsAttention ? "Check: " : ""}New order #${o.number} · ${naira(o.totalNgn)}`;
  const warn = o.needsAttention
    ? `<p style="margin:0 0 16px;padding:12px 14px;background:#fdf0e3;color:#782503;"><strong>Needs attention:</strong> ${esc(o.attentionReason ?? "please check this order before packing")}.</p>`
    : "";
  const html = frame(
    b,
    `${o.customerName} paid ${naira(o.totalNgn)}.`,
    h1(`New order #${o.number}`) + warn + p(`${esc(o.customerName)} has paid. Ready to pack.`) + itemsTable(o) + (o.address.length ? p(o.address.map(esc).join("<br>")) : "") + button(o.adminUrl, "Open the order"),
    "Sent to the shop when an order is paid.",
  );
  const text = `New order #${o.number}${o.needsAttention ? `\nNEEDS ATTENTION: ${o.attentionReason ?? "check before packing"}` : ""}\n${o.customerName} has paid.\n\n${itemsText(o)}\n\n${o.address.join("\n")}\n\nOpen the order: ${o.adminUrl}`;
  return { subject, html, text };
}

export function adminLowStock(b: Brand, x: { orderNumber: number; sizes: { name: string; size: string; stock: number }[]; reorderUrl: string }): Email {
  const subject = `Low stock after order #${x.orderNumber}: ${x.sizes.length} ${x.sizes.length === 1 ? "size" : "sizes"}`;
  const rows = x.sizes
    .map((s) => `<tr><td style="padding:6px 0;border-bottom:1px solid ${SAND};">${esc(s.name)} · size ${esc(s.size)}</td><td align="right" style="padding:6px 0;border-bottom:1px solid ${SAND};${s.stock < 1 ? "color:#8e161f;font-weight:600;" : ""}">${s.stock < 1 ? "Sold out" : `${s.stock} left`}</td></tr>`)
    .join("");
  const html = frame(
    b,
    "Some sizes are at or below their reorder level.",
    h1("Time to reorder") + p(`After order #${x.orderNumber}, these sizes are at or below their reorder level:`) + `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 24px;font-size:15px;">${rows}</table>` + button(x.reorderUrl, "Open the reorder list"),
    "Sent to the shop when a sale takes a size to its reorder level.",
  );
  const text = `Time to reorder\nAfter order #${x.orderNumber}:\n${x.sizes.map((s) => `- ${s.name}, size ${s.size}: ${s.stock < 1 ? "sold out" : `${s.stock} left`}`).join("\n")}\n\n${x.reorderUrl}`;
  return { subject, html, text };
}

export function testEmail(b: Brand): Email {
  const subject = "Ebonímode test email";
  const html = frame(b, "Emails are working.", h1("Emails are working") + p("This is a test from your Ebonímode admin. Order confirmations, shipping updates and restock emails will look like this.") + p(`<span style="color:${EMERALD};">Everything is set up.</span>`), "Sent from Admin → Emails.");
  return { subject, html, text: `Emails are working.\nThis is a test from your Ebonímode admin.${textFooter(b)}` };
}
