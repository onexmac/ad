import fs from "node:fs";
import path from "node:path";
import { parseBook, withPictures, type Book, type BookMeta, type Cover, type Dedication, type Lang, type Picture } from "./book.ts";
import { shelfPopular, type Popular, type PopularQuote } from "./popular.ts";

/**
 * The shelf, read where the site is built (and by the artifact's build and the books' check, which run this file
 * in node as it is: hence the `.ts` on its imports).
 *
 * Every book is a folder in data/hunny/books, and the folder is the whole of it: `book.json` (its manifest),
 * a markdown file for each language, `pictures.json` and `popular.json` when it has them. Its drawings are in
 * public/kit/hunny/img/<id>/. Nothing here or in the reader names a book: a folder added is a book on the shelf.
 * How to add one, and what the reader needs of it: data/hunny/README.md.
 *
 * The Book of Hunny is Marcos's and lives in his private repo: its files here are a copy made with his yes (3 Dec),
 * and a new copy needs it again.
 */
export const BOOKS = path.join(process.cwd(), "data/hunny/books");

/** What a book's manifest says of one language. `file` is its markdown (`<lang>.md` when not said). `source` and
 *  `rights` are for whoever reviews the book, not for the reader: where the words came from and why they may be
 *  published here. Whatever the manifest says for the whole book, an edition may say again for itself. */
export type EditionJson = Partial<Omit<BookJson, "editions" | "order" | "cover">> & { file?: string; title?: string; titles?: Record<string, string>; subtitle?: string; source: string; rights: string };
/** A book's manifest (data/hunny/books/<id>/book.json). */
export type BookJson = {
  order: number;
  author: string;
  year: string;
  publisher: string;
  place?: string;
  note?: string;
  copyright?: string;
  dedication?: Dedication;
  cover: Cover;
  editions: Partial<Record<Lang, EditionJson>>;
};

const LANGS: Lang[] = ["en", "es"];
const json = <T>(file: string): T => JSON.parse(fs.readFileSync(file, "utf8")) as T;

/** The ids of the books on the shelf: the folders that have a manifest. */
export function bookIds(dir = BOOKS): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((id) => fs.existsSync(path.join(dir, id, "book.json")))
    .sort();
}

export const manifestOf = (id: string, dir = BOOKS) => json<BookJson>(path.join(dir, id, "book.json"));

/**
 * Every edition of every book, in the shelf's order (`order`, then the id).
 * `over` gives another markdown file for an edition, by "id:lang" (the lab reads The Book of Hunny as it stands in
 * the private repo); `only` leaves out the books it does not name.
 */
export function loadShelf(dir = BOOKS, over: Record<string, string> = {}, only?: (id: string) => boolean): Book[] {
  const books: Book[] = [];
  for (const id of bookIds(dir)) {
    if (only && !only(id)) continue;
    const at = path.join(dir, id);
    const m = manifestOf(id, dir);
    const need = (ok: unknown, what: string) => {
      if (!ok) throw new Error(`data/hunny/books/${id}/book.json: ${what}`);
    };
    need(Number.isFinite(m.order), "`order` (its place on the shelf) is missing");
    need(m.cover?.cloth && m.cover?.foil, "`cover` needs a `cloth` and a `foil`");
    need(m.editions && Object.keys(m.editions).length, "`editions` is empty");
    const picsFile = path.join(at, "pictures.json");
    const pics = fs.existsSync(picsFile) ? json<Picture[]>(picsFile) : [];
    const cover: Cover = { ...m.cover, art: m.cover.art && { ...m.cover.art, src: `${id}/${m.cover.art.src}` } };
    for (const lang of LANGS) {
      const e = m.editions[lang];
      if (!e) continue;
      const file = over[`${id}:${lang}`] ?? path.join(at, e.file ?? `${lang}.md`);
      need(fs.existsSync(file), `no text for "${lang}" (${path.basename(file)})`);
      const meta: BookMeta = {
        title: e.title,
        titles: e.titles,
        subtitle: e.subtitle ?? "",
        author: e.author ?? m.author,
        publisher: e.publisher ?? m.publisher,
        place: e.place ?? m.place,
        year: e.year ?? m.year,
        order: m.order,
        cover,
        note: e.note ?? m.note,
        copyright: e.copyright ?? m.copyright,
        dedication: e.dedication ?? m.dedication,
      };
      need(meta.author && meta.year && meta.publisher, `"${lang}" needs an author, a year and a publisher`);
      books.push(withPictures(parseBook(id, lang, fs.readFileSync(file, "utf8"), meta), pics));
    }
  }
  return books.sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
}

/** The shelf's popular quotes (popular.ts), each placed in its book: a book's are the `popular.json` in its folder. */
export function loadPopular(books: Book[], dir = BOOKS): Popular {
  const byBook: Record<string, PopularQuote[]> = {};
  for (const id of new Set(books.map((b) => b.id))) {
    const p = path.join(dir, id, "popular.json");
    if (fs.existsSync(p)) byBook[id] = json<{ quotes: PopularQuote[] }>(p).quotes;
  }
  return shelfPopular(books, byBook);
}
