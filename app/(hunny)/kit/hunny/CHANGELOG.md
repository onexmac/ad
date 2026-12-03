# Hunny: changelog

Hunny is an e-reader for The Book of Hunny and Winnie-the-Pooh, in English and Spanish, with Shepard's drawings. It lives at [/kit/hunny](https://magi0s.vercel.app/kit/hunny).

## How versions are numbered

Every push to Vercel that changes the app gets an entry here. The first push was 0.1.0, and each version after it jumps by how big its push was:

| Jump | When |
| :--- | :--- |
| +0.0.1 | a small change |
| +0.0.2 or +0.0.3 | a bigger one |
| +0.0.5 | a big one |
| +0.1.0 | one too big for that (the last number goes back to 0) |
| +0.5.0 | only something massive |
| 1.0.0 | a milestone Marcos may name; without one, the count rolls on through it |

The second and third numbers are single digits and roll over like an odometer (1.0.9, then 1.1.0). Only the first can pass 9.

## Bugs Marcos reported

- **0.1.3** The Book of Hunny is by M. Navarro. Sallie (S. S.) is its narrator and lives inside the book; never sign the book, a card or a quote with her name.

Open: none.

The Book of Hunny's text is copied here from `onexmac/magi` (`books_of_hunny/hunny.md` and `miel.md`), with Marcos's yes (3 Dec). `magi` stays the source: when the book changes there, copy it again, leaving out the author's working note.

## 0.1.3 · 2026-12-03 07:45

**Claude:** The Book of Hunny now carries its author's name, M. Navarro, on its card and on every quote card. Sallie keeps her place in the story, where she was always happiest.

- **Bug fix.** Marcos, 3 Dec: "I'm the real author. Sallie goes inside the book." Then, for the byline: "M. Navarro".
  - Cause: the byline was taken from the book's own signature, "S. S.", which is Sallie's, the narrator's.
  - Don't: sign the book with a character's name. The narrator's initials belong to the text, not to the library card or the quote card.

- The library card's byline reads M. NAVARRO in English and Spanish, and the quote cards of The Book of Hunny end "chapter · M. Navarro" (they had no author before). ([#408](https://github.com/onexmac/ad/pull/408))

## 0.1.2 · 2026-12-03 07:06

**Claude:** The Book of Hunny is on the shelf. Book I, in English and in Spanish, with the Lay of Fangorn bound after it; Pooh moves over to Book II, which he says is fine as long as there is hunny.

Asked by Marcos, 3 Dec: "And my book?" Then: "Publish"

- The Book of Hunny and Los Libros de la Miel join the site: 13 chapters, the note before beginning and the Lay of Fangorn in three parts, with the 18 Shepard drawings chosen for them and the map first. ([#407](https://github.com/onexmac/ad/pull/407))
- The text is copied as it stands in `magi`, less one line: the author's working note under the first heading.
- Until now the site had Pooh alone; the lab had both.

## 0.1.0 · 2026-12-03 06:17

**Claude:** First light. Pick a book, start at the map, and read: the ribbon drops where you stop, the type follows the slider without losing your line, and any passage turns into a card to share. Pooh now speaks Spanish too.

Asked by Marcos, 3 Dec: "We are going to make an ereader specifically for the book of hunny, serif titles, with plenty of padding. All expected functions of an ereader, bookmarks, ability to share quotes (we pre-render an image with the quote, minimal ui with our rounded approach, springy on the right places, tiny high polish micro interactions everywhere, from how the bookmark subtly folds like a real one on a paper yet not being skeuomorphic, from how smooth the typography changes while the view settings are being edited. English and Spanish." Then: "since the Pooh book is public domain we can add it as well. If it isn't in Spanish for you to use, let's translate it", and "The map definitely, like talking said always start with a map."

- Library: one card per book, with a Shepard drawing, its progress and Begin or Continue; English or Español at its foot; this version beside the note, which opens this list. ([#406](https://github.com/onexmac/ad/pull/406))
- Reading: one chapter at a time, a serif title over a kicker, a Bodoni drop cap, a 34em measure with 30 px sides. Both books open on the map; tap it to fly it open, pinch or double-tap to zoom (up to 5×), pull down or slide right to put it back.
- Shepard's 113 drawings sit where they fall in the 1926 text, drawn in each page theme's ink.
- Pull past a chapter's end (112 px, against friction) for the next; past its top for the one before. Slide from the left edge to go back to the library.
- The dock: contents (with the map, bookmarks and highlights), the Aa settings, and the bookmark key. The bar grows into each pane on a spring; every pane closes by pulling down or sliding right. It hides as you read down and comes back as you scroll up.
- The bookmark: a ribbon drops from the top edge and its tip folds flat (about 170° to 0). It shows whenever a marked paragraph is on screen; tap it to take the mark off.
- Settings: size on a slider that keeps the line you are reading in place, four faces (Newsreader, EB Garamond, Literata, Inter), three spacings, four pages (Paper, Hunny, Wood, Night) whose colours cross-fade, and the language.
- Highlights and quotes: select words for Highlight, Quote or Copy. Quote renders a card, square (1080 × 1080) or wide (1600 × 900): the page as a rounded panel on black, the words in your face, the book and chapter under a hairline. Share sends the picture; Save keeps it.
- Winnie-the-Pooh in English (Project Gutenberg #67098) and a new Spanish translation, paragraph for paragraph with the English, so a bookmark holds across languages.
