import Link from "next/link";
import type { ReactNode } from "react";
import type { SizeGuide } from "@/lib/data/product";
import { SHIPPING_POLICY } from "@/lib/content/brand";

/** One folding section, after neimil.com's product page: an icon, the name, and a plus that turns to a minus. */
export function Fold({ title, icon, id, open, children }: { title: ReactNode; icon?: ReactNode; id?: string; open?: boolean; children: ReactNode }) {
  return (
    <details id={id} open={open} className="group scroll-mt-28 border-b border-ink/15">
      <summary className="flex min-h-16 cursor-pointer list-none items-center gap-3 text-lg [&::-webkit-details-marker]:hidden">
        {icon && (
          <span className="shrink-0" aria-hidden="true">
            {icon}
          </span>
        )}
        <span className="flex-1">{title}</span>
        <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden="true">
          <path d="M5 12h14" />
          <path d="M12 5v14" className="origin-center transition-transform duration-[var(--dur-ui)] group-open:scale-y-0" />
        </svg>
      </summary>
      <div className="pb-6 leading-relaxed text-pretty">{children}</div>
    </details>
  );
}

const icon = (d: ReactNode) => (
  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round">
    {d}
  </svg>
);
const TRUCK = icon(
  <>
    <path d="M2.5 6.5h11v9h-11z" />
    <path d="M13.5 9.5h4l3 3v3h-7z" />
    <circle cx="6.5" cy="17" r="1.6" fill="white" />
    <circle cx="17" cy="17" r="1.6" fill="white" />
  </>,
);
const CHAT = icon(
  <>
    <path d="M4 5.5h16v10H9l-5 4z" />
    <path d="M8.5 10.5h.01M12 10.5h.01M15.5 10.5h.01" strokeWidth="2" strokeLinecap="round" />
  </>,
);
const THREAD = icon(
  <>
    <path d="M7 4h10M7 20h10" />
    <path d="M8.5 4v16M15.5 4v16" />
    <path d="M8.5 8l7 3-7 3 7 3" />
  </>,
);
const RULER = icon(
  <>
    <path d="M3 9h18v6H3z" />
    <path d="M7 9v3M11 9v3M15 9v3M19 9v3" />
  </>,
);

type Props = {
  details: string[];
  occasions: string[];
  fabric: string | null;
  weight: string | null;
  lining: string | null;
  care: string[];
  /** Older free-text care note, shown when no structured care lines exist. */
  careNote: string | null;
  artisan?: { name: string; slug: string; craft: string | null } | null;
  sizeGuide: SizeGuide | null;
  whatsappHref: string;
  productName: string;
};

/**
 * Everything under the description, as folding sections (owner, 14 Dec 2026, after neimil.com):
 * Details, Fabric & care, Size guide, Delivery and Help. Delivery repeats only the published
 * shipping policy.
 */
export function ProductSections({ details, occasions, fabric, weight, lining, care, careNote, artisan, sizeGuide, whatsappHref, productName }: Props) {
  const facts = [
    { label: "Fabric", value: fabric },
    { label: "Weight", value: weight },
    { label: "Lining", value: lining },
  ].filter((c) => c.value);
  const hasFabric = facts.length > 0 || care.length > 0 || Boolean(careNote) || Boolean(artisan);
  const waText = encodeURIComponent(`Hello Ebonímode, I have a question about the ${productName}.`);

  return (
    <div className="border-t border-ink/15">
      {(details.length > 0 || occasions.length > 0) && (
        <Fold title="Details" open>
          <ul className="list-disc space-y-1 pl-5">
            {details.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
          {occasions.length > 0 && <p className="mt-4 text-ink-soft">Where to wear: {occasions.join(", ")}.</p>}
        </Fold>
      )}

      {hasFabric && (
        <Fold title="Fabric & care" icon={THREAD}>
          {facts.length > 0 && (
            <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1">
              {facts.map((f) => (
                <div key={f.label} className="contents">
                  <dt className="text-ink-soft">{f.label}</dt>
                  <dd>{f.value}</dd>
                </div>
              ))}
            </dl>
          )}
          {care.length > 0 ? (
            <ul className={`list-disc space-y-1 pl-5 ${facts.length ? "mt-4" : ""}`}>
              {care.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          ) : (
            careNote && <p className={facts.length ? "mt-4" : ""}>{careNote}</p>
          )}
          {artisan && (
            <p className="mt-4">
              Made by{" "}
              <Link href={`/artisans#${artisan.slug}`} className="text-link">
                {artisan.name}
              </Link>
              {artisan.craft ? `, ${artisan.craft.charAt(0).toLowerCase()}${artisan.craft.slice(1)}` : ""}.
            </p>
          )}
        </Fold>
      )}

      {sizeGuide && (
        <Fold title="Size guide" icon={RULER}>
          <p className="text-ink-soft">Measurements in {sizeGuide.unit === "in" ? "inches" : sizeGuide.unit}.</p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr>
                  {sizeGuide.columns.map((c) => (
                    <th key={c} scope="col" className="border-b border-ink py-2.5 pr-4 font-semibold whitespace-nowrap">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sizeGuide.rows.map((row, r) => (
                  <tr key={r}>
                    {row.map((cell, c) =>
                      c === 0 ? (
                        <th key={c} scope="row" className="border-b border-ink/10 py-2.5 pr-4 font-semibold whitespace-nowrap">
                          {cell}
                        </th>
                      ) : (
                        <td key={c} className="border-b border-ink/10 py-2.5 pr-4 tabular-nums whitespace-nowrap">
                          {cell ?? "–"}
                        </td>
                      ),
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Fold>
      )}

      <Fold title="Delivery" icon={TRUCK}>
        <p>{SHIPPING_POLICY.processing[0]}</p>
        <ul className="mt-3 space-y-1">
          {SHIPPING_POLICY.timelines.map((t) => (
            <li key={t.where}>
              <span className="font-semibold">{t.where}:</span> {t.when}
            </li>
          ))}
        </ul>
        <p className="mt-3">International orders are delivered by DHL Express. {SHIPPING_POLICY.feesNote}</p>
        <p className="mt-3">
          <Link href="/shipping-returns" className="text-link">
            Shipping & returns
          </Link>
        </p>
      </Fold>

      <Fold title="Help" icon={CHAT}>
        <p>Not sure about a size or colour? We are happy to help before you order.</p>
        <ul className="mt-3 space-y-2">
          <li>
            <a href={`${whatsappHref}?text=${waText}`} target="_blank" rel="noopener noreferrer" className="text-link">
              Ask us on WhatsApp
            </a>
          </li>
          <li>
            <Link href="/contact" className="text-link">
              Contact us
            </Link>
          </li>
          <li>
            <Link href="/faqs" className="text-link">
              Questions and answers
            </Link>
          </li>
        </ul>
      </Fold>
    </div>
  );
}
