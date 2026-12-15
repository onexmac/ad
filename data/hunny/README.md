# Hunny's books

Hunny (`/kit/hunny`) is two halves with one line between them:

- **the books**: this folder, the pictures in `public/kit/hunny/img/<id>/`, and the parser and loader that read
  them (`lib/hunny/book.ts`, `lib/hunny/load.ts`);
- **the reader**: `lib/hunny/reader.ts`, `app/(hunny)/kit/hunny/hunny.css` and the rest of `lib/hunny/`.

Nothing in the reader names a book. A folder added here is a book in the library, with its cover, its front pages,
its contents, its place kept, and both languages under the Aa key. So books and reader can be worked on at the
same time, by different sessions, without touching the same file.

What crosses the line is in `lib/hunny/book.ts` (the shape of a book) and `lib/hunny/parts.ts` (how one is sent:
"How a book reaches the reader", below).

## A book is a folder

```
data/hunny/books/<id>/
  book.json        the manifest: who, when, the binding, the editions
  en.md  es.md     the text, one file a language
  pictures.json    where its drawings go (optional)
  popular.json     its popular quotes (optional; scripts/hunny/popular.mjs writes it)
public/kit/hunny/img/<id>/
  *.webp           its drawings, and the one stamped on its cover
```

`<id>` is lower-case letters, digits and hyphens (`alice`, `wind-in-the-willows`). It is the book's name in the
address a reader's place is kept under, so it is not changed once the book is out.

## book.json

```json
{
  "order": 3,
  "author": "Lewis Carroll",
  "year": "1865",
  "publisher": "Macmillan and Co.",
  "place": "London",
  "cover": { "cloth": "navy", "foil": "gold", "art": { "src": "cover", "w": 600, "h": 540 } },
  "editions": {
    "en": {
      "title": "Alice's Adventures in Wonderland",
      "subtitle": "Illustrated by John Tenniel",
      "note": "Tenniel's drawings are from the 1865 edition.",
      "source": "Project Gutenberg #11.",
      "rights": "Public domain in the United States (published 1865)."
    },
    "es": {
      "title": "Alicia en el País de las Maravillas",
      "subtitle": "Ilustraciones de John Tenniel",
      "place": "Londres",
      "note": "Los dibujos de Tenniel son de la edición de 1865.",
      "source": "Translated for this app from the English edition here, paragraph for paragraph.",
      "rights": "Ours: a new translation of a public-domain text."
    }
  }
}
```

- `order`: its place on the shelf. One number a book, none shared.
- `start`: `true` for a book that starts on a new reader's My bookshelf, in `order`. Every other book starts in the
  library, and a reader moves books between the two as they like.
- `edit`: `true` for a book whose words can be changed where they stand, in the reader ("A book edited in Hunny",
  below). Only a book of Marcos's own that he edits from Hunny: Hobbitaciones.
- `author`, `year`, `publisher`, `place`: its imprint, as its title page gives it. An edition may say any of them
  again for itself (a translated `place`).
- `cover.cloth` and `cover.foil`: by name. Cloths: `linen`, `honey`, `crimson`, `forest`, `navy`, `plum`, `teal`,
  `slate`, `tan`, `coffee`. Foils: `cream`, `gold`, `silver`, `copper`, `ink` (for a pale cloth). Their colours are in
  `hunny.css` and nowhere else; a book that needs another asks for it in its pull request rather than adding one.
  Pick a cloth no neighbour on the shelf wears.
- `cover.art`: the drawing stamped on the cover, a file in the book's picture folder, with its size. Small and
  simple reads best: one figure, not a scene. A cover without one is only type.
- `cover.script`: the title alone, large, in a script face, three quarters of the way down; nothing else on the
  cover (Hobbitaciones).
- `cover.leather`: bound in leather of its cloth's colours: the calf's fine grain and soft shine instead of a
  weave (Hobbitaciones).
- `cover.crest`: a band of a darker cloth across the head of the board, `{ "tone": "espresso", "h": 0.14 }`: its
  colours by name (`[data-crest]` in `hunny.css`) and its depth, a share of the board's height.
- `cover.author`: the name stamped on the cover, where it is shorter than the title page's `author` (The Book of
  Hunny: "M. Navarro" on the cover, "Marcos Navarro Jiménez" inside). Without it the cover has `author`.
- `editions`: `en`, `es`, or both. For each:
  - `title`: how the title is written (otherwise the first `# ` line of the text, with only its first letter kept
    a capital). `subtitle`: the line under it on the cover and the title page.
  - `titles`: how a heading set in capitals is to be written, when the plain rule gets it wrong:
    `{ "A NOTE ON THE TEXT": "A Note on the Text" }`.
  - `note`: a line for the imprint page and the foot of the shelf (whose drawings, whose translation).
  - `copyright`: only for a book still in copyright that its owner has put here.
  - `dedication`: `{ "to": "To Her", "lines": ["…", "…"] }`, set on its own page.
  - `kickers`: the line over a chapter's title, where the heading's own is not the one to show, by the chapter that
    starts it and for every one after it up to the next named: `{ "c1": "Primera parte", "c6": "Segunda parte" }`.
  - `file`: the text's file, when it is not `<lang>.md`.
  - **`source` and `rights`: required.** Where the words came from, and why they may be published here. They are
    for whoever reviews the book; the reader does not show them.

## The text

One markdown file a language. **A paragraph is one line**; a blank line between paragraphs. (Project Gutenberg's
text is wrapped at 70 columns: join each paragraph's lines first.) Straight quotes are curled when the book is
read, so leave them straight. `*italics*`, `**bold**`.

```
# ALICE'S ADVENTURES IN WONDERLAND        the first # line: the book's title

## PREFACE                                 ## in capitals: a unit of its own (a note, an introduction)

A paragraph, all on one line.

# Chapter One                              a chapter: "Chapter" or "Capítulo", then its number as the book writes it
### *Down the Rabbit-Hole*                 its title, on the next line

A paragraph.

---                                        a break between scenes

| a line of verse                          verse: consecutive | lines are one block
| and the next

> A. A. M.                                 a sign, a signature, a notice set apart

## A Smaller Heading                       ## not in capitals: a heading inside the unit
```

What the parser does not know yet: a novel in Parts with chapters inside them, footnotes, tables, pictures set
inside a paragraph. A book that needs one of these says so in its pull request, and the change to
`lib/hunny/book.ts` goes in the same pull request with the book that needs it, so it can be read against a real
case. Every other book must still read the same afterwards (`check.mjs` prints each book's units and words:
compare before and after).

## Two languages, one book

The editions of a book run **unit for unit and text block for text block**. A reader's place, their bookmarks and
the change of language under the Aa key all go by "unit `c3`, block 14", so block 14 must be the same paragraph in
both. A translation therefore keeps the original's paragraphs: never two merged, never one split. Verse keeps its
blocks; its lines inside a block may differ.

A translation is either in the public domain itself (say which, in `source`) or made for this app (`rights`:
"Ours: a new translation of a public-domain text."). A modern published translation is somebody's property however
old the original is.

## Pictures

A drawing is a `.webp` whose **alpha is the ink**: no paper, no colour. The reader paints it in the page's ink
(dark on Paper, pale on Night) and in foil on a cover. From a scan:

```
node scripts/hunny/ink.mjs scan.png public/kit/hunny/img/<id>/tea-party.webp
```

It cuts the picture to its ink, brings its long side down to 2000 px and prints the line for `pictures.json`:

```json
[
  { "unit": "c1", "at": 0, "src": "white-rabbit", "w": 900, "h": 1240 },
  { "unit": "c7", "at": 12, "src": "tea-party", "w": 2000, "h": 1310 },
  { "unit": "c12", "at": 9999, "src": "the-end", "w": 800, "h": 420 }
]
```

A tonal plate (a halftone or a painting, whose paper is part of the picture) would stand on the page as a hard
block of another paper's colour. Fade its edges out instead, so it melts into whatever the page is (Marcos, 6 Dec:
"let's gradient out the borders"):

```
node scripts/hunny/feather.mjs public/kit/hunny/img/<id>/plate.webp      in place, after ink.mjs
```

Line drawings need nothing: their paper is already gone. Anne of Green Gables' plates are the worked case.

`unit` is the unit's id (`note` for a capitals unit that opens the book, `c1`… for chapters, in order:
`node scripts/hunny/check.mjs <id>` lists them, each with its number of text blocks); `at` is the text block the
picture comes before, counted from 0 (`0`: the chapter's head, `9999`: its end).
One list serves every language. `"map": true` marks a map, which opens large.

The reader keeps every drawing once it has it, in memory and on the device (`lib/hunny/pictures.ts`), and the
site serves it to be kept for good. It can, because a drawing is asked for by its name and a hash of its file:
redraw one under the same name and readers get the new one by themselves. Nothing to do for a book.

Only drawings whose rights are as clear as the text's: the original edition's illustrator, long in the public
domain, or made for this app. Say whose they are in `note`.

## How a book reaches the reader

Not whole, and not with the page. The page carries only the shelf's list: each book's id, in order, its languages
and where its files are. Each edition then goes out as two files (`lib/hunny/parts.ts`):

- its **head**: the binding, the imprint, the contents (every unit's title, its length and the drawings it has)
  and the words of its **first pages**: the front matter through the first chapter. The reader fetches the heads
  one after another when the shelf opens, the reader's own shelf first; until a book's head is in, it stands on
  the shelf as a plain book bound in calf.
- its **rest**: the words of every unit after those, fetched when the book is picked.

Both are made where the site is built, from this folder, and served at
`/kit/hunny/books/<id>.<lang>.head.json` and `…rest.json` with a hash of the file in the address, so they are kept
for good like the drawings and a book changed is fetched anew. Nothing is generated into the repository and there
is nothing to do for a book: a folder here is still all it takes.

What it asks of a book: its first pages are what every reader fetches with the shelf, opened or not. The first
unit with a kicker (`# Chapter One`) ends them, four units at the most; a book with no chapters gives its first
three units. `check.mjs` says how large each part is (`parts  <id>: en 26 KB + 141 KB`) and warns when a head is
heavy: a long introduction before chapter one is the usual reason.

## A book edited in Hunny

A book with `edit` takes typing where its words stand (reader.ts, "the words, changed where they stand"). A change
is kept on the device at once and, with each Save, in the portal's database (`/kit/hunny/edits`,
`lib/hunny/edits.ts`): one record a block, with the words it had in the book as shipped. Every device lays the
changes over the book as it loads, each only on a block that still has the words it replaced.

Hobbitaciones is Marcos's, written in his private repository, and is kept in step with it both ways with his
standing yes (14 Dec 2026): no new yes for each copy.

- From there to here: its build writes this folder (`node hobbitaciones/lector/build.mjs --ad`, in `onexmac/seele`),
  and it ships to `main` with a Hunny changelog entry.
- From here to there: `node hobbitaciones/lector/sync.mjs` (also in `onexmac/seele`) reads the changes from the
  portal and writes them into the diary's own files, and says which it could not place.

Always the second before the first, so nothing typed in Hunny is copied over: `build.mjs --ad` runs `sync.mjs`
itself first, and stops if the portal doesn't answer. **Every push that changes Hunny brings the edits back first**,
whether or not it touches the book (Marcos, 14 Dec: "Every new update should check back edits on the book and bring
it"): run `build.mjs --ad`, commit what `sync.mjs` wrote in `onexmac/seele`, and ship the book it wrote with the push.
Once a change is in the text, its record rests: the block no longer has the words it replaced. A change made on the
phone after that build still shows: the reader lays it on its block by number, or, when words were added above it,
on the block that still has the words it replaced.

## Before the pull request

```
node scripts/hunny/check.mjs <id>     the book is whole, its editions agree, its two parts make it again
npx tsc --noEmit -p .                 if the parser was touched
npx next build                        the site still builds
```

`check.mjs` must end with 0 errors. Then look at the book: its cover on the shelf, its title page, the first and
last chapter, a picture, and the same paragraph in both languages.

A book's pull request holds its folder and its pictures and, if it had to, the parser. It does **not** touch
`reader.ts` or `hunny.css`, bump the version or add a `CHANGELOG.md` entry: whoever merges it into the reader's
work writes the entry. Its description says where the words and drawings came from and why they may be published
(the same as `source` and `rights`), and anything the parser could not do.

This repository is public. Nothing from a private repository goes into a book's folder without its owner's yes on
the exact text.
