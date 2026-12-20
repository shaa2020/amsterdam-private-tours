import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

/** Inline: [text](/internal-path) becomes a link, **text** becomes bold. */
function inline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1]) {
      const href = m[2];
      out.push(
        href.startsWith("/") ? (
          <Link key={k++} to={href as never} className="text-gold font-medium underline underline-offset-4 hover:text-ink">
            {m[1]}
          </Link>
        ) : (
          <a key={k++} href={href} target="_blank" rel="noreferrer" className="text-gold font-medium underline underline-offset-4 hover:text-ink">
            {m[1]}
          </a>
        ),
      );
    } else {
      out.push(<strong key={k++} className="text-ink font-semibold">{m[3]}</strong>);
    }
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/**
 * Renders article paragraphs. A paragraph starting with "## " is a heading;
 * one whose lines all start with "- " is a bullet list.
 */
export function ArticleBody({ paragraphs }: { paragraphs: string[] }) {
  return (
    <div className="space-y-6 text-base leading-8 text-body">
      {paragraphs.map((p, i) => {
        const t = p.trim();
        if (t.startsWith("## ")) {
          return (
            <h2 key={i} className="font-display text-2xl md:text-[28px] font-semibold text-ink leading-tight pt-4">
              {t.slice(3)}
            </h2>
          );
        }
        const lines = t.split("\n").map((l) => l.trim()).filter(Boolean);
        if (lines.length && lines.every((l) => l.startsWith("- "))) {
          return (
            <ul key={i} className="space-y-2 pl-1">
              {lines.map((l, j) => (
                <li key={j} className="flex gap-3">
                  <span className="mt-[13px] h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />
                  <span>{inline(l.slice(2))}</span>
                </li>
              ))}
            </ul>
          );
        }
        return <p key={i}>{inline(t)}</p>;
      })}
    </div>
  );
}
