import type { SizeGuide } from "@/lib/data/product";

/**
 * One size chart, after neimil.com's size guide (owner, 15 Dec 2026): a centred title, the
 * header row as a dark band, each measurement's name in a dark box and the figures in thin
 * outlined boxes. Women's charts use night, men's chestnut (ivory text passes AA on both).
 * Scrolls sideways on narrow screens with the first column kept in view.
 */
export function SizeChart({ guide, tone = "women", headingLevel = "h3", id }: { guide: SizeGuide; tone?: "women" | "men"; headingLevel?: "h2" | "h3"; id?: string }) {
  const H = headingLevel;
  const band = tone === "men" ? "bg-chestnut" : "bg-night";
  const titleId = id ? `${id}-title` : undefined;
  return (
    <section aria-labelledby={titleId} id={id} className="scroll-mt-28">
      <H id={titleId} className="text-center text-sm font-semibold">
        {guide.name}
      </H>
      <p className="mt-1 text-center text-sm text-ink-soft">Measurements in {guide.unit === "in" ? "inches" : guide.unit}</p>
      <div className="mt-4 overflow-x-auto" tabIndex={0} role="region" aria-label={`${guide.name} chart`}>
        <table className="w-full min-w-max border-separate border-spacing-[3px] text-center text-xs tabular-nums">
          <thead>
            <tr>
              {guide.columns.map((c, i) => (
                <th
                  key={c}
                  scope="col"
                  className={`${band} px-2 py-1.5 font-semibold whitespace-nowrap text-ivory ${i === 0 ? "sticky left-0 text-left" : ""}`}
                >
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {guide.rows.map((row, r) => (
              <tr key={r}>
                {row.map((cell, c) =>
                  c === 0 ? (
                    <th key={c} scope="row" className={`${band} sticky left-0 px-2 py-1.5 text-left font-medium whitespace-nowrap text-ivory`}>
                      {cell}
                    </th>
                  ) : (
                    <td key={c} className="border border-ink/25 bg-white px-2 py-1.5 whitespace-nowrap">
                      {cell ?? "–"}
                    </td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {guide.notes && <p className="mt-3 text-center text-sm text-pretty text-ink-soft">{guide.notes}</p>}
    </section>
  );
}
