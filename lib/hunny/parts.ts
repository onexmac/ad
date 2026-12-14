// A book comes to the reader in parts. Marcos, 4 Dec: "the books cannot be download at once, cascade load the covers
// (have leather bound plain placeholders), and the first few pages, so if the user picks the book we start
// downloading the rest in the background."
//
//   the catalogue   what the page itself carries (`ShelfBook`): each book's id, in the shelf's order, the languages
//                   it is in and where the two parts of each edition are. None of a book's words.
//   the head        an edition's binding, its imprint and its contents (every unit's title and length, and the
//                   drawings it has), with the words of its first pages: enough to put the book on the shelf and
//                   to open it.
//   the rest        the words of every unit after those. Fetched when the book is picked.
//
// Each edition is split where the site is built (load.ts names the files and says where they are served); in the
// browser the reader puts the two together again (reader.ts, "the books, in parts"). Nothing here needs node or a
// page, so both sides run it; the `.ts` on its imports is for node, as in load.ts.
import type { Block, Book, Lang, Unit } from "./book.ts";
import type { Pop } from "./popular.ts";

/** Where an edition's two parts are fetched from. */
export type Parts = { head: string; rest: string };
/** A book in the catalogue: the page's own list of the shelf, in the shelf's order. */
export type ShelfBook = { id: string; eds: Partial<Record<Lang, Parts>>; start?: true; /** its words can be changed (book.json `edit`) */ edit?: true };
/** An edition's head. `book` is the edition with only its first pages' words: every later unit is `late`, and says
 *  what drawings it has. `stamps`: the versions of the book's drawings, by name (load.ts, `pictureStamps`); none
 *  where the drawings' addresses carry no version. `pop`: the popular passages of the first pages. */
export type Head = { book: Book; stamps: Record<string, string>; pop: Pop[] };
/** The rest of an edition: each late unit's blocks, by the unit's id, and their popular passages. */
export type Rest = { units: Record<string, Block[]>; pop: Pop[] };

/** How many of a book's units are its first pages: its front matter through its first chapter (the first unit that
 *  has a kicker, "Chapter One"), four at the most; three for a book that has no chapters. */
export function firstPages(book: Book): number {
  const chapter = book.units.findIndex((u) => !!u.kicker);
  return Math.min(book.units.length, chapter < 0 ? 3 : Math.min(chapter + 1, 4));
}

/** An edition in its two parts. `pop`: its popular passages, placed (popular.ts); `stamps`: the versions of the
 *  shelf's drawings, of which the head keeps this book's. */
export function split(book: Book, pop: Pop[] = [], stamps: Record<string, string> = {}): { head: Head; rest: Rest } {
  const first = firstPages(book);
  const rest: Rest = { units: {}, pop: [] };
  const units = book.units.map((u, n): Unit => {
    if (n < first) return u;
    rest.units[u.id] = u.blocks;
    const pics = u.blocks.filter((b) => b.k === "img");
    const words = u.blocks.findIndex((b) => b.k !== "img");
    return { ...u, blocks: [], late: true, pics, lead: words < 0 ? pics.length : words };
  });
  const late = (id: string) => id in rest.units;
  rest.pop = pop.filter((q) => late(q.u));
  const own = Object.fromEntries(Object.entries(stamps).filter(([src]) => src.startsWith(`${book.id}/`)));
  return { head: { book: { ...book, units }, stamps: own, pop: pop.filter((q) => !late(q.u)) }, rest };
}

/** The rest has arrived: its words go into the book in hand, which is then whole. */
export function join(book: Book, rest: Rest) {
  for (const u of book.units) {
    const blocks = rest.units[u.id];
    if (!u.late || !blocks) continue;
    u.blocks = blocks;
    u.late = false;
  }
}

/** Is any of this book still to come? */
export const partial = (book: Book) => book.units.some((u) => u.late);
/** A unit's drawings, in order, whether or not its words are in. */
export const drawings = (u: Unit) => (u.late ? (u.pics ?? []) : u.blocks.filter((b) => b.k === "img"));
