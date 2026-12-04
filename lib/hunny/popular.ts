// Popular quotes: the passages most of a book's readers saved, shown under an orange wiggly line (Marcos, 3 Dec:
// "the most common highlights have an orange wiggly underline mark those most saved quotes").
//
// The Book of Hunny's first readers are ten imagined ones, each played by an agent that read the whole book and
// highlighted it as that reader would: readers.json in the book's folder (data/hunny/books/hunny) keeps who they
// are and everything each one saved, and scripts/hunny/popular.mjs counts them into the popular.json beside it,
// the passages saved by the most of them. Any book may have a popular.json of its own.
//
// A passage is kept as its words, not as positions, so the book can be edited: here it is looked up in the text it
// belongs to, and one whose words are no longer there is simply not shown.
import type { Block, Book } from "./book.ts";

/** A passage as a book's popular.json keeps it: its unit and text block (the same in both languages), how many
 *  readers saved it and who, and its words in each language. */
export type PopularQuote = { u: string; i: number; n: number; by: string[]; en: string; es: string };
/** A passage placed in one book: characters `a` to `b` of text block `i` of unit `u`, as the page counts them. */
export type Pop = { u: string; i: number; a: number; b: number; n: number };
/** The popular passages of every book on the shelf, by book and language ("hunny:es"). */
export type Popular = Record<string, Pop[]>;

/** A block's words as the page holds them: no tags, and a line break is no character (as a highlight counts). */
export const words = (b: Block) =>
  (b.html ?? "")
    .replace(/<[^>]+>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");

/** Where each passage sits in this book. It is looked for in its own block first, then in the rest of its unit
 *  (a paragraph added above it moves it down one). */
export function placePopular(book: Book, quotes: PopularQuote[]): Pop[] {
  const out: Pop[] = [];
  for (const q of quotes) {
    const want = q[book.lang];
    const unit = book.units.find((u) => u.id === q.u);
    if (!want || !unit) continue;
    const blocks = unit.blocks.filter((b) => b.i !== undefined);
    const own = blocks.find((b) => b.i === q.i);
    for (const b of own ? [own, ...blocks.filter((x) => x !== own)] : blocks) {
      const a = words(b).indexOf(want);
      if (a < 0) continue;
      out.push({ u: q.u, i: b.i!, a, b: a + want.length, n: q.n });
      break;
    }
  }
  return out;
}

/** Every book's popular passages, placed: `byBook` is the list for each book id. */
export function shelfPopular(books: Book[], byBook: Record<string, PopularQuote[]>): Popular {
  const out: Popular = {};
  for (const book of books) {
    const list = byBook[book.id];
    if (list?.length) out[`${book.id}:${book.lang}`] = placePopular(book, list);
  }
  return out;
}
