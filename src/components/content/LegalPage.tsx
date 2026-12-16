import type { LegalSection } from "@/lib/content/legal";

/**
 * A policy page after neimil.com's policy pages: a centred title with the date it was last
 * updated, a contents list, then numbered sections in one reading column with thin rules between them.
 */
export function LegalPage({ title, updated, sections }: { title: string; updated: string; sections: LegalSection[] }) {
  const id = (i: number) => `section-${i + 1}`;
  return (
    <>
      <header className="gutter pt-12 pb-10 text-center md:pt-20 md:pb-14">
        <h1 className="font-display text-3xl text-balance md:text-5xl">{title}</h1>
        <p className="mt-6 text-ink-soft">Last updated {updated}</p>
      </header>
      <div className="gutter pb-20 md:pb-28">
        <div className="mx-auto max-w-[47rem] divide-y divide-ink/15 border-t border-ink/15" data-reveal-children>
          <nav aria-labelledby="legal-contents" className="py-10 md:py-12">
            <h2 id="legal-contents" className="text-base font-semibold">
              Contents
            </h2>
            <ol className="mt-5 grid gap-x-8 gap-y-3 tabular-nums sm:grid-cols-2">
              {sections.map((s, i) => (
                <li key={s.heading}>
                  <a href={`#${id(i)}`} className="text-ink-soft transition-colors hover:text-ink hover:underline">
                    {i + 1}. {s.heading}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
          {sections.map((s, i) => (
            <section key={s.heading} id={id(i)} aria-labelledby={`${id(i)}-title`} className="scroll-mt-28 py-10 md:py-12">
              <h2 id={`${id(i)}-title`} className="font-display text-xl text-balance tabular-nums md:text-2xl">
                {i + 1}. {s.heading}
              </h2>
              <div className="mt-5 space-y-4 text-pretty">
                {s.paragraphs?.map((p) => <p key={p}>{p}</p>)}
                {s.list && (
                  <ul className="list-disc space-y-2 pl-5">
                    {s.list.map((l) => (
                      <li key={l} className="pl-1">
                        {l}
                      </li>
                    ))}
                  </ul>
                )}
                {s.after?.map((p) => <p key={p}>{p}</p>)}
              </div>
            </section>
          ))}
        </div>
      </div>
    </>
  );
}
