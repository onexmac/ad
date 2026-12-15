// Hunny's books, from their markdown into units (a note, a chapter, a part) and blocks. The types here are what the
// reader is given, and so the line between the two halves of the app: the books (data/hunny/books, this parser,
// load.ts) and the reader (reader.ts, hunny.css). How a book is added: data/hunny/README.md. The same shape for every book:
// `# Chapter One` + `### *subtitle*`, `## A NOTE`, `# Part One`, `## I. Of …` inside a part, `---` between scenes,
// `| ` verse lines, `> ` signs, `*(…)*` a page's own aside. Runs where the site is built (and in the artifact's build),
// never in the browser. No imports, so node can run it as it is.

export type Lang = "en" | "es";
export type BlockKind = "p" | "v" | "q" | "n" | "h" | "hr" | "img";
/** A block. `i` counts the text blocks of its unit (everything but hr and img), the same in both languages. */
export type Block = { k: BlockKind; i?: number; html?: string; src?: string; w?: number; h?: number; map?: boolean; orn?: boolean };
export type Unit = {
  id: string;
  group: "book" | "lay";
  kicker: string;
  title: string;
  blocks: Block[];
  words: number;
  /** Only on the reader's side, where a book comes in two parts (parts.ts): the unit's words have not arrived.
   *  Until they do `blocks` is empty, `pics` are its drawings in order, and the first `lead` of them stand before
   *  its first words (a map before the heading, the picture over it). */
  late?: boolean;
  pics?: Block[];
  lead?: number;
};
/** A book's binding: the name of its cloth and of its foil (the reader's stylesheet has the colours, and tunes the
 *  reader's accent to the cloth), the drawing stamped on it, if it has one (`size`: how tall it stands on the cover, in
 *  hundredths of the cover's width, for a drawing that is the cover rather than its device), and the name stamped on it where that is
 *  shorter than the one on the title page (The Book of Hunny: "M. Navarro" outside, Marcos Navarro Jiménez inside).
 *  `fill`: the drawing takes all the plate the words leave it, up to its rules (Cuentos cortos; Marcos, 9 Dec: "the
 *  illustration bigger almost touching the frame"). `words`: a second foil the words are stamped in, where they are
 *  not in the cover's own (Cuentos cortos: the drawing bronze, the title black, as his mockup has it). `year`: the
 *  year stamped under the name, where it is not the edition's (Cuentos cortos: its stories' 2002, in a 2026 edition).
 *  `frontis`: a drawing that is the book's frontispiece, a page to itself before the title page, in the colour its file is drawn in (Marcos, 9
 *  Dec: "have the collage in black as a whole page"). `by`: a foil for the author and year alone, the title keeping the
 *  cover's (Marcos, 9 Dec: the Book of Hunny's in dark chocolate); `words`, when given too, wins. `art.baked`: the drawing comes finished, its foil already as it is to be struck (made outside the app, Marcos,
 *  9 Dec: "feed the finished illustration into Hunny, don't run anything to change it in app"): struck once, as it is.
 *  `art.fade`: how much foil the drawing takes (1, all), less
 *  where words lie on it, so they stay clear (Marcos, 9 Dec: "bring down a bit the bronze"). `script`: the title
 *  alone, in a script face (`--script`), and nothing else on the cover: no frame, no ornament, no line under it, no
 *  name (Hobbitaciones; Marcos, 14 Dec: "solo con la letra en itálica bastante script que diga Hobbitaciones, sin
 *  autor sin nada más que eso"). The page that hosts it loads the face. `crest`: a band of a darker cloth across the
 *  head of the board, `h` of its height, the cloth of the binding at the head come down onto it, as a quarter
 *  binding's (a `[data-crest]` in hunny.css names its colours; Hobbitaciones, Marcos, 14 Dec: "a darker brown as a
 *  thicker crest on top"). `leather`: bound in leather of its cloth's colours, the
 *  calf's fine pebble and its soft shine in place of a weave (Hobbitaciones; Marcos, 14 Dec: "Hobbitaciones cover
 *  lacks the leather texture"). */
export type Cover = { cloth: string; foil: string; script?: boolean; crest?: { tone: string; h: number }; leather?: boolean; words?: string; by?: string; author?: string; year?: string; frontis?: { src: string; w: number; h: number }; art?: { src: string; w: number; h: number; size?: number; fill?: boolean; fade?: number; baked?: boolean } };
/** A dedication page: who it is to, and its lines. */
export type Dedication = { to: string; lines: string[] };
/** A line of thanks, set in the front pages before the contents, and who signs it. */
export type Thanks = { text: string; sign: string };
/** One edition of a book: the book in one language. `order` is its place on the shelf. `publisher`, `place` and
 *  `year` are its imprint, set on its title page; `note` is a line for the imprint page (whose drawings, whose
 *  translation); `copyright`, when the book is still in it, is set there too. `first`: where a book was first
 *  published, in words, when that was not this edition (Cuentos cortos, privately in Panama, now Adelante Libros). */
export type Book = {
  id: string;
  lang: Lang;
  order: number;
  /** It starts on a new reader's My bookshelf (book.json `start`). */
  start?: true;
  /** Its words can be changed where they stand (book.json `edit`). */
  edit?: true;
  title: string;
  subtitle: string;
  author: string;
  publisher: string;
  place: string;
  year: string;
  cover: Cover;
  note?: string;
  first?: string;
  copyright?: string;
  dedication?: Dedication;
  thanks?: Thanks;
  units: Unit[];
};
/** What a book's manifest says of an edition (data/hunny/books/<id>/book.json). `title` is for a book whose
 *  markdown has none worth keeping (the first `# ` line is the title otherwise). `titles` says how a heading set
 *  in capitals is to be written ("A NOTE ON THE TEXT": "A Note on the Text"): without it, its first letter stays
 *  a capital and the rest are lowered. */
export type BookMeta = {
  title?: string;
  titles?: Record<string, string>;
  subtitle: string;
  author: string;
  publisher: string;
  place?: string;
  year: string;
  order?: number;
  cover?: Cover;
  note?: string;
  first?: string;
  copyright?: string;
  dedication?: Dedication;
  thanks?: Thanks;
};
/** The unit that is a book's front pages (half-title, title page, imprint, contents): it has no text of its own, the
 *  reader sets it from the book's title and imprint. */
export const FRONT = "title";
/** A picture's place in a book (data/hunny/books/<id>/pictures.json): before text block `at` of `unit`. `src` is
 *  its file's name in the book's own folder of pictures, without the folder or the `.webp`. */
/** `orn`: a small drawing set as an ornament, with room about it (Cuentos cortos' swallow over its preface). */
export type Picture = { unit: string; at: number; src: string; w: number; h: number; map?: boolean; orn?: boolean };

const KNOWN: Record<string, string> = {
  "THE BOOK OF HUNNY": "The Book of Hunny",
  "LOS LIBROS DE LA MIEL": "Los Libros de la Miel",
  "A NOTE BEFORE BEGINNING": "A Note Before Beginning",
  "UNA NOTA ANTES DE EMPEZAR": "Una nota antes de empezar",
  "THE LAY OF FANGORN": "The Lay of Fangorn",
  "EL CANTAR DE FANGORN": "El Cantar de Fangorn",
  "WINNIE-THE-POOH": "Winnie-the-Pooh",
  INTRODUCTION: "Introduction",
  INTRODUCCIÓN: "Introducción",
};
const known = (s: string) => KNOWN[s] ?? s.charAt(0) + s.slice(1).toLowerCase();

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Straight quotes to curly ones, the way a typesetter would. */
function curl(s: string): string {
  return s
    .replace(/(^|[\s([{—–-])"/g, "$1“")
    .replace(/"/g, "”")
    .replace(/(^|[\s([{—–-])'/g, "$1‘")
    .replace(/'/g, "’");
}

/** One line of the book's markdown to HTML: bold, italics, words struck through (`~~`, a diary's list), curly quotes. */
export function inline(s: string): string {
  return curl(esc(s.trim()))
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>")
    .replace(/~~([^~]+)~~/g, "<s>$1</s>");
}

const plain = (html: string) => html.replace(/<[^>]+>/g, "");
const wordsIn = (html: string) => plain(html).split(/\s+/).filter(Boolean).length;

export function parseBook(id: string, lang: Lang, md: string, meta: BookMeta): Book {
  const lines = md.replace(/\r/g, "").split("\n");
  const book: Book = {
    id,
    lang,
    order: meta.order ?? 0,
    title: "",
    subtitle: meta.subtitle,
    author: meta.author,
    publisher: meta.publisher,
    place: meta.place ?? "",
    year: meta.year,
    // a book that names no binding is bound in plain linen, stamped in cream
    cover: meta.cover ?? { cloth: "linen", foil: "cream" },
    note: meta.note,
    first: meta.first,
    copyright: meta.copyright,
    dedication: meta.dedication,
    thanks: meta.thanks,
    units: [],
  };
  const titleOf = (s: string) => meta.titles?.[s] ?? known(s);
  let unit: Unit | null = null;
  let group: Unit["group"] = "book";
  let chapters = 0;
  let parts = 0;
  let verse: string[] = [];

  const open = (u: Omit<Unit, "blocks" | "words">) => {
    flushVerse();
    unit = { ...u, blocks: [], words: 0 };
    book.units.push(unit);
  };
  const push = (b: Block) => {
    if (!unit) open({ id: "front", group, kicker: "", title: book.title });
    unit!.blocks.push(b);
  };
  function flushVerse() {
    if (!verse.length || !unit) return (verse = []);
    push({ k: "v", html: verse.map(inline).join("<br>") });
    verse = [];
  }

  for (let n = 0; n < lines.length; n++) {
    const line = lines[n];
    const t = line.trim();
    if (t.startsWith("| ") || t === "|") {
      verse.push(t.slice(2));
      continue;
    }
    flushVerse();
    if (!t) continue;
    const sub = () => {
      // the `### *subtitle*` under a chapter or part heading
      const next = lines[n + 1]?.trim() ?? "";
      if (next.startsWith("### ")) {
        n++;
        return next.slice(4).replace(/^\*|\*$/g, "").trim();
      }
      return "";
    };
    let m: RegExpExecArray | null;
    if (!book.title && (m = /^# (.+)$/.exec(t))) {
      book.title = titleOf(m[1].trim());
      continue;
    }
    if ((m = /^# (Chapter|Capítulo) (.+)$/.exec(t))) {
      chapters++;
      open({ id: `c${chapters}`, group: "book", kicker: `${m[1]} ${m[2]}`, title: sub() });
      continue;
    }
    if ((m = /^# (Part|.+ Parte)$/.exec(t)) || (m = /^# (Part \w+)$/.exec(t))) {
      parts++;
      open({ id: `p${parts}`, group: "lay", kicker: t.slice(2), title: sub() });
      continue;
    }
    if ((m = /^# (.+)$/.exec(t))) {
      // a second book bound in (the Lay)
      group = "lay";
      open({ id: "lay", group, kicker: "", title: titleOf(m[1].trim()) });
      continue;
    }
    if ((m = /^## (.+)$/.exec(t))) {
      const s = m[1].trim();
      if (s === s.toUpperCase() && !/^[IVXL]+\./.test(s)) {
        open({ id: unit ? `s${book.units.length}` : "note", group, kicker: "", title: titleOf(s) });
      } else push({ k: "h", html: inline(s) });
      continue;
    }
    if (t === "---") {
      const cur = unit as Unit | null; // set inside open(), which narrowing can't see
      const last = cur?.blocks[cur.blocks.length - 1];
      if (cur && cur.blocks.length && last?.k !== "hr") push({ k: "hr" });
      continue;
    }
    if (t.startsWith("> ")) {
      push({ k: "q", html: inline(t.slice(2)) });
      continue;
    }
    if (/^\*\(.*\)\*$/.test(t)) {
      if (/Nota de la Autora/.test(t)) continue; // a working note, not the book
      push({ k: "n", html: inline(t.slice(2, -2)) });
      continue;
    }
    push({ k: "p", html: inline(t) });
  }
  flushVerse();

  for (const u of book.units) {
    while (u.blocks.length && u.blocks[u.blocks.length - 1].k === "hr") u.blocks.pop();
    while (u.blocks.length && u.blocks[0].k === "hr") u.blocks.shift();
    let i = 0;
    for (const b of u.blocks) {
      if (b.k === "hr") continue;
      b.i = i++;
      u.words += wordsIn(b.html ?? "");
    }
  }
  if (meta.title) book.title = meta.title;
  // the pages a book has before its words begin
  book.units.unshift({ id: FRONT, group: "book", kicker: "", title: book.title, blocks: [], words: 0 });
  return book;
}

/** Lays a book's pictures in, before the text block they belong to (or at the end of the unit, when `at` runs past
 *  it). A block's `src` is the picture's path under the app's pictures: the book's folder, then its name. */
export function withPictures(book: Book, pictures: Picture[]): Book {
  for (const pic of pictures) {
    const u = book.units.find((x) => x.id === pic.unit);
    if (!u) continue;
    const idx = u.blocks.findIndex((b) => b.i === pic.at);
    const block: Block = { k: "img", src: `${book.id}/${pic.src}`, w: pic.w, h: pic.h, map: pic.map, ...(pic.orn ? { orn: true } : {}) };
    if (idx < 0) u.blocks.push(block);
    else u.blocks.splice(idx, 0, block);
  }
  return book;
}

/** The text of a unit's text block, as plain words (for anchoring pictures and for quotes). */
export const blockText = (b: Block) => plain(b.html ?? "").replace(/<br>/g, " ");
