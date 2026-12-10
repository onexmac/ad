/**
 * A piece's paragraphs, as an edition writes them: most are plain text; a
 * few lines are marked, so a whole piece keeps its shape (folio's long
 * pieces, a post's full text):
 * - `## ` a subhead;
 * - `> ` a quote set apart;
 * - `-- ` a byline under what comes before it (a roundup's entries).
 */
export type Block = { t: "p" | "h" | "q" | "b"; text: string };

export function blockOf(p: string): Block {
  if (p.startsWith("## ")) return { t: "h", text: p.slice(3) };
  if (p.startsWith("> ")) return { t: "q", text: p.slice(2) };
  if (p.startsWith("-- ")) return { t: "b", text: p.slice(3) };
  return { t: "p", text: p };
}

/** A roundup: a piece made of others, each under its own subhead (Noema's top ten). */
export const isRoundup = (body: string[]) => body.filter((p) => p.startsWith("## ")).length >= 4;
