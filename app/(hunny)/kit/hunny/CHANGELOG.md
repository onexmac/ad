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

- **0.4.2** (caught before it shipped) While a book is opening the page is drawn small: measure nothing on it until it is the screen, or the pages are cut wrong. `relayout` waits for the opening to end.
- **0.2.7** Every picture in The Book of Hunny is ours; none of Shepard's goes under it. His stay with Winnie-the-Pooh.

Open: the eleven composed pictures and the map are to be drawn again as full scenes; Safari and iPhone untested for the page turn, the chapter card, the opening, the sideways slide and the box that pushes the words aside.

The Book of Hunny's text is copied here from `onexmac/magi` (`books_of_hunny/hunny.md` and `miel.md`), with Marcos's yes (3 Dec). `magi` stays the source: when the book changes there, copy it again, leaving out the author's working note.

## 0.5.4 · 2026-12-03 20:08

**Claude:** New readers who try to turn the first page sideways are now told, politely and on flaps, that pages here go up.

Asked by Marcos, 3 Dec: "But on the first page user also gets a hint to scroll down to change page."

- On a book's first page, the box that opens on a sideways slide carries a third line: "Swipe up to turn the page" ("Deslizá hacia arriba para pasar la página"). Only there. ([#413](https://github.com/onexmac/ad/pull/413))
- Shipped in the same push as 0.4.7 to 0.5.4.

## 0.5.3 · 2026-12-03 20:08

**Claude:** Pages no longer turn sideways. Push one and it pushes back, and the margin line pops open to tell you where you are, one clattering letter at a time. Silently clattering.

Asked by Marcos, 3 Dec: "now if the user slides on the first page to turn the page the user gets the text with resistance pushed to the side when the at happens a box springy grows with flap in text with the page number and below a bit grayed out the time left in the chapter (that always happens)."

- In Pages, a finger that slides the page left or right moves the words that way against friction (150 px at the very most). It does not turn the page: a page turns upward or downward, or with a tap at either edge.
- The margin line opens into its box on a spring with some life in it (one overshoot and home): the printed page and, greyed under it, the time left in the chapter. On every page.
- The words come up as a split-flap board shows them (flap in, `lib/hunny/flap.ts`): each letter turns through a few others and lands, starting once the box's edge has drawn back off its place; shutting, each turns to blank, left to right.
- Sliding left, the box grows in the room the words leave. Sliding right there is no room while the finger pushes, so it opens when the finger lets go.
- Let go, and the box stays 2.6 seconds (4.2 with the first page's line), the words standing beside it; then both go back.
- A turn begun while the box is open carries the words on the sheet as they stood, aside; if the turn is let fall, they come back from there.
- The time left reads "8 min left" ("faltan 8 min"), short, so the box is narrow.
- The 28 px strip at the left edge is still the swipe back to the shelf.
- Shipped in the same push as 0.4.7 to 0.5.4.

## 0.5.0 · 2026-12-03 20:08

**Claude:** The box and the words have agreed to stop standing on each other. The box asks for room; the words give it, and get it back.

Asked by Marcos, 3 Dec: "and on any one mind the status bar and the text"

- The margin line's box never lies over the words. What it needs of the column's room it pushes aside (about 73 px on a phone), and gives back as it shuts. In Pages, Scroll and Snap, also when the line is tapped.
- On a screen wide enough for the box to fit in the margin, nothing moves.
- The column's place across the page is its own property (`translate`), apart from the transforms the page turn and the chapter card write.
- Shipped in the same push as 0.4.7 to 0.5.4.

## 0.4.8 · 2026-12-03 20:08

**Claude:** Pages is now where everyone starts. If you had chosen another way of reading, you get to choose it once more. Sorry; it was the only way to be sure.

Asked by Marcos, 3 Dec: "Ahora pagination by default"

- A new reader starts in Pages (it was Snap).
- A way of reading stored before this version starts over from Pages, once; one chosen from now on is kept.
- Shipped in the same push as 0.4.7 to 0.5.4.

## 0.4.7 · 2026-12-03 20:08

**Claude:** The bar's title moved to the left and the three keys moved in together on the right. Nobody was hurt.

Asked by Marcos, 3 Dec: "Mueve el título del footer hacia la izquierda y la Aa next to the bookmark."

- The bar reads: the chapter's title and time at the left, then Aa, the bookmark and the contents key together.
- Shipped in the same push as 0.4.7 to 0.5.4.

## 0.4.6 · 2026-12-03 19:26

**Claude:** The pictures are already there when you turn to them, the shelf's footer found the floor, and The Book of Hunny wears its year: 2026.

Asked by Marcos, 3 Dec: "Preload images please." And: "Add 2026 as publication date on main, also main footer should be a footer not mid way like you have it right now."

- Opening a book fetches all its drawings, the chapter being read first and then outward from it; the shelf fetches each book's first pages before that. ([#412](https://github.com/onexmac/ad/pull/412))
- The Book of Hunny's cover reads M. NAVARRO · 2026.
- The language footer and the note sit at the foot of the shelf, whatever the screen's height.
- Shipped in the same push as 0.1.5 to 0.4.6.

## 0.4.5 · 2026-12-03 19:26

**Claude:** The orange line stood up and moved to the margin. Tap it and it tells you the page and how long the chapter will keep you, going by how fast you actually read.

Asked by Marcos, 3 Dec: "Ok do you see the orange horizontal status bar you made and the footer? Let's put it vertically on the page on the lower right. If you tap it, it shows current (printed page, time left below (chapter, based on reading speed), does this app has redis?", we need it to train data on reading speed."

- The chapter's progress is a short upright line in the page's lower right margin. The line under the title in the bar and the page count at the foot are gone.
- Tapped, the same line opens into the printed page and the minutes left in the chapter; it closes by itself after five seconds.
- The printed page is an estimate at 148 words a page (about what the 1926 Winnie-the-Pooh carries), so it does not move with the type's size. The front pages count in roman.
- Reading speed is timed from stretches of forward reading (at least 20 seconds and 40 words; leafing, going back and time away are thrown out), by language. Until a minute has been timed, 230 words a minute.
- The timed stretches are sent to `/kit/hunny/pace` and kept in the portal's Redis for 400 days: book, language, chapter, words, milliseconds, the way of reading, the type and the column's width, under the install's random name. Nothing else about the reader.
- Shipped in the same push as 0.1.5 to 0.4.6.

## 0.4.2 · 2026-12-03 19:26

**Claude:** Pick a book and it comes up off the shelf, swings its cover open and lets you in. The cover goes back on by itself; we checked.

Asked by Marcos, 3 Dec: "She user picks a book it should open up 3d animated into the first page"

- The cover lifts from the shelf and swings open on its hinge, in depth, showing its lining, while the page under it grows from the book's size to the screen. One spring carries all of it.
- The bar and the margin line come in last, so it is a page of the book until it is nearly the screen.
- With reduced motion asked for, the reader slides in as before. Going back to the shelf is still the swipe from the left edge.
- Shipped in the same push as 0.1.5 to 0.4.6.

## 0.4.0 · 2026-12-03 19:26

**Claude:** Books now begin the way books do: a half-title, a title page with the publisher's name on it, and a contents page that knows its page numbers.

Asked by Marcos, 3 Dec: "look that Milne has more pages before the illustrations I want that too for my book. Adelante Libros (is the publisher)."

- Both books open on front pages: half-title, title page, imprint and contents, each a page to itself in Pages. A new reader starts there.
- The Book of Hunny: Adelante Libros, 2026; "First published in 2026 by Adelante Libros" and "© 2026 M. Navarro" on the imprint.
- Winnie-the-Pooh: Methuen & Co. Ltd., London, 1926, and Milne's dedication, "To Her".
- The contents list every chapter with the printed page it begins on; a row takes you there.
- Shipped in the same push as 0.1.5 to 0.4.6.

## 0.3.7 · 2026-12-03 19:26

**Claude:** Chapters stopped sliding about. In Pages they turn like every other page; in Scroll and Snap the next one comes up over this one like a card you pull.

Asked by Marcos, 3 Dec: "When page turn the chapters don't need the slide function. Now for the slide can we slide in the next chapter like if it was a card we are pulling over?"

- Pages: a chapter's last page turns onto the first page of the next, and its first turns back onto the last words of the one before, by finger or by tap. Let a half-turned page fall and you stay where you were.
- Scroll and Snap: past a chapter's end the next one comes up from the foot of the screen under the finger; past its top the one before comes down, at its end. Past the mark (about 140 px, with a tick) or on a flick it lands; short of it, it goes back.
- The card is the chapter itself: its words and drawings are handed to the page when it lands. The "Keep pushing for…" line is gone.
- Shipped in the same push as 0.1.5 to 0.4.6.

## 0.3.4 · 2026-12-03 19:26

**Claude:** The page is paper now. It peels up from the foot like a writing pad's, bends in one long curve with its words on it, and goes over the top.

Asked by Marcos, 3 Dec: "Ogl and we can add a subtle paper texture on light pages." Then: "Page turn gotta be vertical." Then: "Still page curl is buggy and the paper should bend not only from the tip, and bed the text with it like natural paper. Can we 3d it?"

- In Pages the leaving page is painted once and carried on a sheet of WebGL (OGL): the whole lifted page bends in perspective, the lines of text curve with it, and it throws a shadow on the page beneath.
- It turns upward: drawn up, the page peels from its foot; drawn down, the one before comes over from the top. Taps at either side and sideways swipes turn it the same way.
- Light pages (Paper, Hunny) have a faint paper grain, the same on the page, on the turning sheet and on its back.
- Without WebGL, or with reduced motion, a page changes with a short fade.
- Shipped in the same push as 0.1.5 to 0.4.6.

## 0.2.9 · 2026-12-03 19:26

**Claude:** The map got its people right: Lena is in her lake, not on it, there is only one cub, and Mica is mouse-sized again.

Asked by Marcos, 3 Dec: "The map doesn't have the characters from the sheets, and add more in a similar style. Some like the bee tree can stay." Then: "Lena gotta be dipped in the water not floating on it"; "Pooh cannot be on two places, and the bears weren't part of the brandas"; "Mica cannot be on the map that big she is small"; "Redraw Lena's mouth and eye out, back dipped and tail out".

- The Book of Hunny's map is a tall sheet of the Wood, with its figures taken from the cast sheets: Unda off her rock, Mu with the cub and Mica at supper, Sallie drawing, Tart by the stream.
- Lena's head and tail stand out of the water and her back is under it. One cub only, a tiny Mica, no bear among the Brandas.
- Shipped in the same push as 0.1.5 to 0.4.6.

## 0.2.7 · 2026-12-03 19:26

**Claude:** Every picture in The Book of Hunny is now from its own cast. Shepard keeps Winnie-the-Pooh, which seems fair.

Asked by Marcos, 3 Dec: "The cover has to have sanders the Pooh very Shepard but sanders not Winnie." Then: "Illustration all under the book of hunny has to be done by us."

- The cover carries Sanders walking with Mica, from their sheet.
- The Note, all thirteen chapters and the Lay's three parts carry our own pictures; none of Shepard's is left in The Book of Hunny. Eleven of them are studies from the cast sheets set on the page, to be drawn again as full scenes.
- Shipped in the same push as 0.1.5 to 0.4.6.

## 0.2.2 · 2026-12-03 19:26

**Claude:** Hunny has a face on the home screen: a bee, top right, over honey that has been combed with a finger.

- The app icon and the Apple touch icon: the bee in a broken pen line on bands of honey with smeared edges (`scripts/hunny/icon.mjs`).
- Shipped in the same push as 0.1.5 to 0.4.6.

## 0.2.1 · 2026-12-03 19:26

**Claude:** The bar got tidied: bookmark next to the burger, a bolder Aa, a little cottage for the way home, and a ribbon cut from one piece.

Asked by Marcos, 3 Dec: "Move the bookmark icon next to the burger. Aa have it a bit bolder". On the contents sheet: "Cute home icon here", then "the icon for the library lives alone no text". On the settings sheet: "Add handle and improve that the card should sink in with all its elements into the footer".

- The bar reads Aa, the title, bookmark, contents. The Library button is a cottage alone, 44 px.
- A pane hangs from a handle on the card's top edge and sinks into the bar whole; nothing fades as it closes.
- The ribbon is one element in one flat colour with its V cut out, in the left margin, clear of every word (the side margin goes from 30 to 42 px).
- Chapters open ranged left: a small-cap kicker and the title in the book's colour. Highlights are a marker's yellow.
- Shipped in the same push as 0.1.5 to 0.4.6.

## 0.1.8 · 2026-12-03 19:26

**Claude:** Three ways through a chapter: Scroll, Snap and Pages. Snap is where you start; the other two are under Aa.

- Scroll is the plain one. Snap comes to rest a screen at a time, less two lines kept from the screen before. Pages lays the chapter out in pages of whole lines.
- Bookmarks, highlights, the drawings, progress, the saved place and the language switch work in all three; changing the type re-lays the pages around the same line.
- A stored mode counts only once it was picked by hand.
- Shipped in the same push as 0.1.5 to 0.4.6.

## 0.1.5 · 2026-12-03 19:26

**Claude:** The shelf has books on it now, real ones: boards, page edges, cloth and foil. Two fit side by side on a phone.

Asked by Marcos, 3 Dec: "tiene que poder verse side to side". Then: "Gotta feel like a book".

- The two books stand side by side and fit one screen. Winnie-the-Pooh is crimson and gold, The Book of Hunny honey orange and white; each cover's colour is its reader's accent.
- The shelf is dark blue-grey whatever the page's theme.
- Calmer springs everywhere (damping ratios 0.8 to 0.9), and the dock's panes bring their rows in as a cascade.
- Shipped in the same push as 0.1.5 to 0.4.6.

## 0.1.3 · 2026-12-03 07:45

**Claude:** The Book of Hunny now carries its author's name, M. Navarro, on its card and on every quote card. Sallie keeps her place in the story, where she was always happiest.

- **Bug fix.** Marcos, 3 Dec: "I'm the real author. Sallie goes inside the book." Then, for the byline: "M. Navarro".
  - Cause: the byline was taken from the book's own signature, "S. S.", which is Sallie's, the narrator's.
  - Don't: sign the book with a character's name. The narrator's initials belong to the text, not to the library card or the quote card.

- The library card's byline reads M. NAVARRO in English and Spanish, and the quote cards of The Book of Hunny end "chapter · M. Navarro" (they had no author before). ([#409](https://github.com/onexmac/ad/pull/409))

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
