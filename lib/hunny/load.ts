import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { parseBook, withPictures, type Book, type BookMeta, type Cover, type Dedication, type Lang, type Thanks, type Picture } from "./book.ts";
import { split, type ShelfBook } from "./parts.ts";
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
 * The reader is not handed the books whole: the page carries a catalogue, and each edition goes out in two files
 * (parts.ts; `shelfParts` below makes them, `siteShelf` is the site's).
 *
 * The Book of Hunny is Marcos's and lives in his private repo: its files here are a copy made with his yes (3 Dec),
 * and a new copy needs it again. Hobbitaciones is his too, and is kept in step with his private repo both ways
 * with his standing yes (14 Dec: "Yes both ways. I'm going to be editing it straight from hunny"): its text comes
 * from there, and what he changes here goes back (data/hunny/README.md, "A book edited in Hunny").
 */
export const BOOKS = path.join(process.cwd(), "data/hunny/books");

/** What a book's manifest says of one language. `file` is its markdown (`<lang>.md` when not said). `source` and
 *  `rights` are for whoever reviews the book, not for the reader: where the words came from and why they may be
 *  published here. Whatever the manifest says for the whole book, an edition may say again for itself. */
export type EditionJson = Partial<Omit<BookJson, "editions" | "order" | "cover" | "start" | "edit">> & {
  file?: string;
  title?: string;
  titles?: Record<string, string>;
  subtitle?: string;
  /** The line over a chapter's title, where it is not the heading's own ("Capítulo 3"): by the chapter that starts
   *  it, for that chapter and every one after it up to the next named (Hobbitaciones: `{ "c1": "Primera parte" }`). */
  kickers?: Record<string, string>;
  source: string;
  rights: string;
};
/** A book's manifest (data/hunny/books/<id>/book.json). */
export type BookJson = {
  order: number;
  /** It starts on a new reader's My bookshelf (the rest start in the library). */
  start?: boolean;
  /** Its words can be changed where they stand, in the reader, and the changes are kept in the portal's database
   *  (app/(hunny)/kit/hunny/edits). Only a book of Marcos's own that he edits from Hunny (Hobbitaciones). */
  edit?: boolean;
  author: string;
  year: string;
  publisher: string;
  place?: string;
  note?: string;
  first?: string;
  copyright?: string;
  dedication?: Dedication;
  thanks?: Thanks;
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
    const cover: Cover = { ...m.cover, art: m.cover.art && { ...m.cover.art, src: `${id}/${m.cover.art.src}` }, frontis: m.cover.frontis && { ...m.cover.frontis, src: `${id}/${m.cover.frontis.src}` } };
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
        first: e.first ?? m.first,
        thanks: e.thanks ?? m.thanks,
        copyright: e.copyright ?? m.copyright,
        dedication: e.dedication ?? m.dedication,
      };
      need(meta.author && meta.year && meta.publisher, `"${lang}" needs an author, a year and a publisher`);
      const book = withPictures(parseBook(id, lang, fs.readFileSync(file, "utf8"), meta), pics);
      if (m.start) book.start = true;
      if (m.edit) book.edit = true;
      if (e.kickers) {
        let k = "";
        for (const u of book.units) {
          if (!/^c\d+$/.test(u.id)) continue;
          k = e.kickers[u.id] ?? k;
          if (k) u.kicker = k;
        }
      }
      books.push(book);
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

/** Where the drawings are: public/kit/hunny/img/<id>/<name>.webp. */
export const PICTURES = path.join(process.cwd(), "public/kit/hunny/img");

/**
 * Each drawing's version, by its name ("pooh/c1"): the start of a hash of its file. The site asks for a drawing by
 * its address and this (`?v=`), so an address never names two drawings: the server can tell the browser to keep it
 * for good (next.config.ts) and the reader can keep it on the device (pictures.ts), and a drawing redrawn is asked
 * for anew.
 */
export function pictureStamps(books: Book[], dir = PICTURES): Record<string, string> {
  const stamps: Record<string, string> = {};
  const stamp = (src?: string) => {
    if (!src || stamps[src]) return;
    const file = path.join(dir, `${src}.webp`);
    if (fs.existsSync(file)) stamps[src] = hashOf(fs.readFileSync(file));
  };
  for (const b of books) {
    stamp(b.cover.art?.src);
    stamp(b.cover.frontis?.src);
    for (const u of b.units) for (const bl of u.blocks) if (bl.k === "img") stamp(bl.src);
  }
  return stamps;
}

/** A file of the shelf in parts: an edition's head or its rest, as JSON. */
export type PartFile = { name: string; body: string };
const hashOf = (body: string | Buffer) => crypto.createHash("sha1").update(body).digest("hex").slice(0, 10);

/**
 * The shelf in parts (parts.ts): the catalogue the page carries, and the files it names, two an edition
 * (`<id>.<lang>.head.json`, `<id>.<lang>.rest.json`). `at` is where the files are served from. `versioned`: each
 * address carries the start of a hash of its file (`?v=`), as a drawing's does, so it never names two files and
 * can be kept for good; without, the reader asks the server each time whether the file has changed.
 */
export function shelfParts(books: Book[], popular: Popular, stamps: Record<string, string>, at: string, versioned = true): { shelf: ShelfBook[]; files: PartFile[] } {
  const shelf: ShelfBook[] = [];
  const files: PartFile[] = [];
  for (const b of books) {
    let entry = shelf.find((x) => x.id === b.id);
    if (!entry) shelf.push((entry = { id: b.id, eds: {}, ...(b.start ? { start: true as const } : {}), ...(b.edit ? { edit: true as const } : {}) }));
    const { head, rest } = split(b, popular[`${b.id}:${b.lang}`], stamps);
    const file = (part: string, data: unknown) => {
      const f = { name: `${b.id}.${b.lang}.${part}.json`, body: JSON.stringify(data) };
      files.push(f);
      return `${at}${f.name}${versioned ? `?v=${hashOf(f.body)}` : ""}`;
    };
    entry.eds[b.lang] = { head: file("head", head), rest: file("rest", rest) };
  }
  return { shelf, files };
}

/** Where the site serves the parts: app/(hunny)/kit/hunny/books/[part]/route.ts, a file each, made with the site. */
export const PARTS_AT = "/kit/hunny/books/";
let site: ReturnType<typeof shelfParts> | null = null;
/** The site's shelf in parts, made once for a build: the page takes its catalogue and the route serves its files. */
export function siteShelf() {
  if (!site) {
    const books = loadShelf();
    site = shelfParts(books, loadPopular(books), pictureStamps(books), PARTS_AT);
  }
  return site;
}
