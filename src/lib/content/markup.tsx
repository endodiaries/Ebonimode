import Link from "next/link";
import type { ReactNode } from "react";

/**
 * Turns the plain text the owner types in the admin into tidy reading text, without ever
 * accepting HTML. A blank line starts a new paragraph. Also understood:
 *   ## Heading      ### Smaller heading      > A quote
 *   - list item     1. numbered item
 *   **bold**        *italic*                 [link text](https://… or /page)
 */

export const MARKUP_HELP = "Blank line = new paragraph · ## Heading · - list · 1. numbered · > quote · **bold** · *italic* · [link](https://…)";

function inline(text: string, key: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\*\*([^*]+)\*\*|\*([^*]+)\*|\[([^\]]+)\]\(((?:https?:\/\/|\/)[^\s)]+)\)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let n = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const k = `${key}-${n++}`;
    if (m[1]) out.push(<strong key={k}>{m[1]}</strong>);
    else if (m[2]) out.push(<em key={k}>{m[2]}</em>);
    else if (m[3] && m[4]) {
      const href = m[4];
      out.push(
        href.startsWith("/") ? (
          <Link key={k} href={href} className="text-link">
            {m[3]}
          </Link>
        ) : (
          <a key={k} href={href} className="text-link" rel="noopener noreferrer" target="_blank">
            {m[3]}
          </a>
        ),
      );
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/** Single line breaks inside a paragraph are kept. */
const withBreaks = (text: string, key: string) =>
  text.split("\n").flatMap((line, i) => (i === 0 ? inline(line, `${key}-${i}`) : [<br key={`${key}-br${i}`} />, ...inline(line, `${key}-${i}`)]));

export function Markup({ text, className = "" }: { text: string; className?: string }) {
  const blocks = text.replace(/\r/g, "").split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  return (
    <div className={`space-y-5 text-pretty ${className}`}>
      {blocks.map((b, i) => {
        const k = `b${i}`;
        if (b.startsWith("### ")) return <h3 key={k} className="font-display pt-2 text-lg md:text-xl">{inline(b.slice(4), k)}</h3>;
        if (b.startsWith("## ")) return <h2 key={k} className="font-display pt-4 text-xl md:text-2xl">{inline(b.slice(3), k)}</h2>;
        const lines = b.split("\n");
        if (lines.every((l) => /^[-•*]\s+/.test(l)))
          return (
            <ul key={k} className="list-disc space-y-2 pl-5">
              {lines.map((l, j) => <li key={j}>{inline(l.replace(/^[-•*]\s+/, ""), `${k}-${j}`)}</li>)}
            </ul>
          );
        if (lines.every((l) => /^\d+[.)]\s+/.test(l)))
          return (
            <ol key={k} className="list-decimal space-y-2 pl-5">
              {lines.map((l, j) => <li key={j}>{inline(l.replace(/^\d+[.)]\s+/, ""), `${k}-${j}`)}</li>)}
            </ol>
          );
        if (lines.every((l) => l.startsWith(">")))
          return (
            <blockquote key={k} className="font-editorial border-l-2 border-ink/30 pl-5 text-xl leading-snug italic">
              {withBreaks(lines.map((l) => l.replace(/^>\s?/, "")).join("\n"), k)}
            </blockquote>
          );
        return <p key={k}>{withBreaks(b, k)}</p>;
      })}
    </div>
  );
}

/** Plain text for meta descriptions and JSON-LD: the formatting marks removed. */
export const plainText = (text: string) =>
  text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\*\*|\*|^#+\s|^>\s?|^[-•]\s+|^\d+[.)]\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim();
