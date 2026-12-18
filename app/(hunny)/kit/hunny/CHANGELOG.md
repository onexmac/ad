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

- **3.4.4** A motion is made for the thing that moves, never copied from another: the margin ribbon swung on a hinge as the ribbon at the top of the page does, and read as Marcos's wiggle turned on its side. A ribbon at rest lies in a smooth curve, never plumb from a corner. Look at a new motion frame by frame, and pull it fast and slow, before shipping.
- **3.4.1** A gesture made for one way of reading is made for all of them: the slide to the side, the box that says where you are and the ribbon lived only in Pages, and Hobbitaciones, moved to Scroll, lost them. When a book changes how it is read, slide it, mark it and leave it in the new way before shipping.
- **3.3.8** A change is sent before anything is drawn from it: a key that keeps words keeps them first, and whatever is drawn after (highlights over them, the pages laid again) can fail without losing them. A press whose touch never ended is over when the next touch starts, and a key under a finger answers by the pointer when the touch says nothing.
- **3.3.7** A keyboard's comings and goings never move a vvv frame: no slide is waited for (a tap low on the screen scrolls its line up before the keyboard comes, `calmTaps`), any slide is put back every frame, and nothing measured while a keyboard is on its way counts as a bar. Never hold the frame only "while typing": the keyboard goes on moving after the typing stops.
- **3.3.3** A turn still on its way is landed before the next one reads the page: a back turn sets its page only as it lands, and a quick second swipe read the old one and went a chapter back. Swipe back fast, several times, through a chapter and into the contents before shipping.
- **3.3.1** Every push of Hunny brings Marcos's Hobbitaciones edits back into the book first (`build.mjs --ad` runs `sync.mjs` itself), and a change is found by the words it replaced, never only by its place. Before shipping, check that each record in the portal shows on its paragraph.
- **3.3.0** A keyboard never moves, shrinks or cuts a vvv frame: the phone's slide is put back (`holdVvv`), the keyboard goes over the frame's foot, and the words scroll above it. Never answer the slide with a clip: the one Hunny tried came out black to the middle of the screen.
- **3.2.8** A key over words being typed is pressed by where the finger lands, never by the phone's tap: with the keyboard up the tap came out in the words under Save, and nothing was kept. Tap Save and Revert with the keyboard up, near the top of the page and with the page slid, before shipping.
- **3.2.2** A book meant to read as leather is bound in leather: on a dark cloth the weave barely shows, and Hobbitaciones looked flat after the calf it loads in.
- **3.2.4** A keyboard is not a bar: never shrink a vvv frame for it, or the phone's own slide cuts it a second time and the pages are laid again for a strip. The frame stays whole and the keyboard covers its foot. Type in a page on the phone, near its top and near its foot, before shipping.
- **3.2.6** A drop cap never splits a number: "24 de Rethe" read as a big 2 and a small 4.
- **3.1.0** While the type changes, the line being read stays put: pages are laid from it, never from the chapter's top, and a place is held by its letter. Drag the size slider frame by frame before shipping.
- **3.0.8** Pages are laid for the column as it is now: the frame moves with Safari's bars and the safe areas without the window resizing. Walk a chapter's pages on the phone and check that each page's last line shows.
- **3.0.2** Several events can start the same ask at once (the app coming back fires three): one ask at a time, and never a second key.
- **2.9.5** A cover is never struck again without its drawing in hand: Cuentos cortos' collage blinked out as the book closed.
- **2.9.4** The turning copy draws a page's pictures from Hunny's own copy, never the page's image: 2.9.3 didn't, and the collage still vanished.
- **2.9.3** The turning page is a painted copy: anything a page shows that the copy doesn't paint vanishes in the turn (the collage did). Turn every new kind of page once before shipping.
- **2.9.2** A phone keeps the Hunny it has open, and nothing told it a new one was out: the new book was live and his app still showed the shelf before it. Every new version says so on the shelf now; never assume a push reaches a phone by itself.
- **2.8.9** A foil on a pale cloth is lit as a pigment, not a metal: bronze lit as metal threw a pale patch across Cuentos cortos' drawing. Look at a new binding in depth, turned, before shipping.
- **0.1.3** The Book of Hunny is by M. Navarro. Sallie (S. S.) is its narrator and lives inside the book; never sign the book, a card or a quote with her name.

- **2.8.2** A drawing is never cut with a ruler: where it has to end, it ends as the pen would (strokes stopping at their own heights, no half leaves), and it keeps the artist's own edges wherever there is room.
- **2.8.0** Whatever lies under a screen shows when iOS rubber-bands it: under the shelf goes the shelf's own felt, never the reader's paper. Pull every screen past its top and its foot on the phone before shipping.
- **2.7.9** An order the reader dragged is kept with the shelf order it was dragged against: when the shelf's order changes, it gives way. Never let something saved on the phone outrank a change made since.
- **2.7.2** A book's arrival never waits on another book's: they start 0.6 s apart and overlap.
- **2.4.5** Count memory for every book on the shelf, not for one: make only what the next tap needs, decode only the chapter being read and its neighbours, and let a picture go once it is up in the GL.
- **1.9.8** Never let a picture's edge cut a shadow: give it room for as far as it can fall while the thing moves, and look at its edges in a 3x screenshot.
- **1.9.7** A timer can outlive the shelf it was set on. Never let one act on a card the shelf was laid again without, and never hand a book's canvas from a card on the page to one that is not.
- **1.9.3** Sharpness is judged where Marcos looks: on the phone, right after a book arrives, not after it has been opened and put back. A canvas drawn at the screen's density can still be shown stale, so it is put back once its arrival ends; foil is pressed flat, with no weave under it; nothing a tap shows is painted on the tap.
- **1.8.3** The ground and Safari's bar are measured from the same viewport (`components/vvv`'s 100lvh). Compare the frame with The Cubes side by side.
- **1.6.5** Never pick what lies outside a picture by colour: the picture has pale and grey of its own. Take it by place, and compare with the original at full size before shipping.
- **1.6.0** Never pose an object to prove it has depth: its depth goes in its light and shadow, and its sides show when the reader turns it. Text drawn into a canvas is drawn at the screen's own density from fixed cuts, never from a variable face at a small size. Fix sharpness on the phone, where Marcos sees it.
- **1.3.4** A figure set small on a map is only its outline: Unda in her tumbling pose read as a hawk. Pick the pose whose outline is the creature, and look at it at the size a phone shows the whole map.
- **1.3.3** Never hide part of a moving thing behind a clip (this replaces 1.0.2's lesson, which did exactly that): the ribbon's roll and the cloth past its hinge showed above the page's edge on the phone. What must not be seen is not drawn. And fix the end Marcos names, not the one that looks likelier.
- **1.1.7** A row given a full width and its own padding is wider than its list unless it is `box-sizing: border-box`: the remove key at its end sat off the screen. Check a key where it is drawn (`elementFromPoint`), not only that it is in the page.
- **1.1.6** A touch may never end: the phone takes a long press for its own selection and tells the page nothing. Never let a gesture wait on a touch's end; a new first touch starts clean.
- **1.1.5** On a touch screen the phone puts its own menu beside a selection, above or below as it likes. Nothing of ours floats there: the selection's card sits at the page's foot, or its head when the selection is low.
- **0.9.3** A pane closed and another opened before the first had gone down stayed behind under the new one. When a pane opens, every pane already in the panel goes; never let a removal wait on a spring something else can take over.
- **0.4.2** (caught before it shipped) While a book is opening the page is drawn small: measure nothing on it until it is the screen, or the pages are cut wrong. `relayout` waits for the opening to end; since 0.8.7 the ribbon and the place kept wait too.
- **0.2.7** Every picture in The Book of Hunny is ours; none of Shepard's goes under it. His stay with Winnie-the-Pooh.

Open: from Marcos's notes on Bees of 5 Dec, still to be drawn: Mica smaller on the first-age map, and the bridge scene (not in the book yet) with Lena watching from the water. Whether the first-age map's lake should be made smaller too, as the later one was, waits for Marcos, and so does whether 1.9.5's bees should be bigger. Twelve waits for Marcos's pick of the band of bears. The sixteen books of 2.4.0 went out with the choices their sessions had made, and Marcos's answers are still to come: in batch 1, the voice of the two samples, whether Panchita's later tales stay (all seven, four, or none), and Peter and Wendy's 1911 wording (as printed, with a note, or softened); in batch 2, The War of the Buttons' slurs (softened or exact), Becky's accent in A Little Princess, "Tuanis", Anne's miles or km, and Mis montañas' 1914 or modern spelling. Five of batch 1's books are in English only so far, and two in Spanish only. On the maps the jagulars' place is named, not drawn. Not tried on an iPhone yet: the shelf of eighteen books, the three shelf fixes of the last push (1.9.3's canvas put back after an arrival, 1.9.7's covers coming back from a book, 1.9.8's turned book held up), the sections and moving books between them, the page turn, the chapter card, the sideways slide, the box that pushes the words aside, the cloth ribbon, its hollow pull and its lean with the phone, the shelf's footer, where the selection's card sits against the phone's own menu, and the copy on a kept row's long press. Also not tried on an iPhone: the bedside and its library books fetched on tap, the list view, the fade-in at a hard start, the felt, the overlapped arrival, and the salmon cloth with its brick foil.

The Book of Hunny's text is copied here from `onexmac/seele` (once `onexmac/magi`) (`books_of_hunny/hunny.md` and `miel.md`), with Marcos's yes (3 Dec). `seele` stays the source: when the book changes there, copy it again, leaving out the author's working note.

## 3.4.4 · 2026-12-17 22:01

**Claude:** The margin ribbon is cloth now, not a hinge. A hand slides it in flat along the line, lets go, and it falls into the curve it was pressed into in the book: the part by the edge first, the foot last, the air taking the swing out of it. Rumour has it the strip weighs nothing and still had to be taught gravity three times.

- **Bug fix.** Marcos, 18 Dec: "What!? You carbon copy my wiggle for the bookmark. No, do it with love as physics, like a bookmark coming from the side and falling down". Then: "Too stiff, strong angle. It gotta fall more gracefully". And, drawing the curve on the page: "Not stiff, no 90 angle, curved smooth".
  - Cause: 3.4.1's margin ribbon was a fixed shape turned about the page's edge on a spring, the swing of the ribbon at the top of a page laid on its side. Made cloth, it first hung plumb from a square corner and swung, and a quick finger pull could tie a loop in it by the edge that never came undone.
  - Don't: copy one element's motion onto another; hang a ribbon from a corner; pull cloth to a shape it cannot reach at its own length.
- The ribbon (`lib/hunny/drape.ts`) is a strip of short lengths kept at their length, carried on by their own speed and slowed by the air, which holds it broadside and lets it slip along itself, so it glides instead of swinging. It lies in one smooth sweep from the edge, tight at first and opening to about 80 degrees, its foot clear of the words.
- Laid, it slides in flat from the right along the paragraph's first line and is let go as the slide eases off; its curve turns in from flat as a weight falls, so the cloth by the edge goes down first and the foot trails. A finger sliding the words carries it in flat the same way and lets it fall on letting go. Taken up, the band is drawn back over the edge and the cloth is dragged after it. A ribbon that comes to rest out of its curve works itself back into it.
- The ribbon where you left off falls in the same way when you come back. In Pages nothing changed. ([#544](https://github.com/onexmac/nerv/pull/544))

## 3.4.1 · 2026-12-17 20:27

**Claude:** The ribbon learned to scroll. It used to hang only from the top of a page, which a scroll does not have, so now it drapes over the right edge of the book and falls in beside the paragraph you mean. It also waits where you left off, like a cat on the stairs.

- **Bug fix.** Marcos, 18 Dec: "the app is not letting me slide left to see where I am or to put a bookmark, bookmark should fall from the right side into the page, and in the case of the hobbitaciones edit more it should save my position, if i leave the app the last known viewpoint should have the bookmark so I'm aware of what was my last location. Something like that, mapping the upper most as the bookmark point or where I slide my finger if it was done manually."
  - Cause: the slide to the side (the box with the page and the time left, then the ribbon) was written for Pages alone. Hobbitaciones reads in Scroll since 3.3.2, so a finger sliding its words did nothing.
  - Don't: give one way of reading a gesture the others lack.
- Read as a scroll (Scroll and Snap), a finger sliding the words left opens the box that says where you are, as in Pages, and sliding on draws a ribbon in over the right edge at the paragraph under the finger: hollow until letting go would lay it, then full. Let go and it falls into the page, swinging about where it is held, and settles beside that paragraph, scrolling with the words. On a paragraph that has one, the slide draws it back out over the edge. The ribbon key marks the paragraph at the top, with the same fall.
- In a book whose words can be changed (Hobbitaciones), leaving the app lays a ribbon at the paragraph at the top of the screen, one a book, moved each time. Coming back, it falls in again where it lies.
- In Pages nothing changed: the ribbon still hangs from the top of the page. ([#542](https://github.com/onexmac/nerv/pull/542))

## 3.3.8 · 2026-12-17 20:27

**Claude:** Save now saves first and asks questions later. If anything about drawing the page afterwards trips, the words are already on their way to the portal.

- **Bug fix.** Marcos, 18 Dec: "the save check button on hobbitaciones is not letting me save".
  - Cause: not seen here. On a phone emulator, a tap on the tick kept the words and sent them, before and after this change; the portal has had no new change since 14 Dec, so on the iPhone the tap never got as far as sending. Three ways it could stop there are closed: the words were sent only after their highlights were drawn over them again (a highlight that no longer fit could throw first); a key pressed by a touch whose end never came stayed pressed, and no key answered again until the app was opened anew; and a tap whose touch said nothing pressed nothing.
  - Don't: send a change after the drawing it causes; wait on a touch's end that may not come.
- The tick sends the change first and draws after. A press left hanging is let go when the next touch starts. A key's pointer press stands in when its touch says nothing within a moment. ([#542](https://github.com/onexmac/nerv/pull/542))

## 3.3.7 · 2026-12-17 20:27

**Claude:** The frame stopped flinching when the keyboard comes in. Mostly by not letting the phone push the page in the first place: tap low on the page and the line you tapped rises to meet you before the keyboard arrives.

- **Bug fix.** Marcos, 18 Dec: "Pulling up the keyboard makes the vvv flicker. It's not the first time. See if there's an updated vvv that fixes this issue. If not fix the vvv system and then update the app." (There was none: no app had changed vvv since 3.3.0.)
  - Cause: three moves the frame made for a moment each. The phone slides the page to the line being typed and the frame was put back a frame late; going down, the keyboard lets go of the typing first and slides the page back after, and the frame was put back only while typing, so it jumped up and came down; and the heights the visual viewport passed through on the way counted for a moment as Safari's bar, lifting the frame's foot.
  - Don't: hold the frame only while typing, read a moving keyboard as a bar, or wait for the phone's slide to put it back.
- vvv (`components/vvv/measure.ts`, for every app): `calmTaps` sets the caret where a low tap lands, scrolls that line to under halfway to the keyboard's top, makes room under the words and focuses them without a scroll, so the phone slides nothing; `holdVvv` puts any slide back, every frame while a keyboard is near; `keyboardNear` keeps a keyboard on its way from counting as a bar; a page of its own is never cut. Hunny's frame measures the same way.
- Not tried on an iPhone: a keyboard here is a guess. Tap low in Hobbitaciones, type, put the keyboard away, and watch the frame's top and foot. ([#542](https://github.com/onexmac/nerv/pull/542))

## 3.3.5 · 2026-12-16 21:59

**Claude:** Tolman picked up five household habits from a magazine he will never read. He thinks they were his mother's. They were.

Asked by Marcos, 16 Dec, after reading Real Simple's "9 Adult Cheat Codes": "Add Tolman's version of these to the diary"; "But the main ones"; and on the first try at deciding once: "No, decide once is bad sample. A hobbit really takes his time to enjoy his meals, he is intentional."

- Hobbitaciones, copied again from the diary's own files (after bringing Marcos's four portal edits back first; all four were already in). Five new entries in the first part, one per habit that is already a hobbit's, none naming it or drawing its lesson:
  - 4 Astron 1483, letting it be easy: the old cider barrel under the shed's gutter; Hamfast calls it lazy and fills his watering can from it.
  - 8 Thrimidge, deciding once: everyone sits at the Sunday table where they sat as children, so nobody fights for a place and the meal is eaten slowly, "que es a lo que uno vino". (It was the same breakfast every day at first; Marcos took it out: a hobbit's meal is never what gets decided ahead of time.)
  - 6 Afterlithe, two of everything: the last candle in the box, and their mother's rule that the one behind goes on the list the day it is started. The next day's list has candles on it.
  - 13 Winterfilth, play: Tolman falls back into Hamfast's pile of apple leaves; Hamfast rakes it again, then falls in too.
  - 29 Foreyule, half homemade: the Yule pork pies bought in Delagua, warmed with the house's own apples. Rose decides that makes them the house's.
- Pushed with Hasshin! from eva02. ([#532](https://github.com/onexmac/nerv/pull/532))

## 3.3.4 · 2026-12-15 13:08

**Claude:** Hobbitaciones moved house without moving: the private repo it lives in is onexmac/seele now, and the book says so.

- Marcos, 15 Dec: "Big Central Dogma so everywhere it reflects the new repo names". `onexmac/magi` is now `onexmac/seele`: Hobbitaciones' source line (`data/hunny/books/hobbitaciones/book.json`), the round trip in `data/hunny/README.md` and the note above name it.
- Shipped in one push with Updatr 4.9.6. ([#527](https://github.com/onexmac/nerv/pull/527))

## 3.3.3 · 2026-12-15 12:36

**Claude:** Leafing back in a hurry now goes one page per swipe. Before, every second quick swipe jumped a whole chapter, and from Chapter One it dropped you on the Contents early.

- **Bug fix.** Marcos, 12 Dec: "There's a weird bug when we try to go back, like the index makes the page turning to skip pages, and it appears before time."
  - Cause: a turn back changes the page only as it lands. A swipe that came while the last turn back was still on its way read the page before landing it, asked for the page already up, found nothing to turn and went on into the chapter before (from Chapter One, the front pages, which end on the Contents).
  - Don't: read the page a turn starts from before the turn still on its way has landed.
- A new swipe lands any turn in flight first, then reads the page and turns from it. Keyboard and wheel turns already did.
- Checked with real touch swipes on a phone emulator, 120 ms apart: before, every second swipe back skipped a chapter; now each swipe moves one page, back and forward, across chapters as ever. ([#519](https://github.com/onexmac/ad/pull/519))

## 3.3.2 · 2026-12-14 10:12

**Claude:** Hobbitaciones now reads as one long scroll of paper. You no longer have to decide between scrolling and turning the page while you write in it.

Asked by Marcos, 14 Dec: "let's have the endless scroll default for hobbitaciones, that'll fix the do we scroll or change page problem".

- A book whose words can be changed (Hobbitaciones alone) has a way of reading of its own: Scroll, until another is picked in it. Picking one in it keeps it for that book; every other book keeps the way picked for all of them, Pages unless changed. The way changes as the book opens, before its words are laid, and goes back as it closes; the opening made ahead on the shelf is made in the book's own way.
- Checked against a local portal on a phone emulator: Hobbitaciones opens in Scroll, The Book of Hunny after it in Pages, Save and Revert as before. ([#524](https://github.com/onexmac/ad/pull/524))

## 3.3.1 · 2026-12-14 10:12

**Claude:** Your edits come home before every update now. The book is rebuilt from them first, so an update can't write over them.

Reported by Marcos, 14 Dec: "when you push changes to hunny is overwriting the edits I've made of hobbitaciones. Every new update should check back edits on the book and bring it".

- Cause: a change is kept in the portal with its paragraph's number and the words it replaced, and the reader laid it only on that number. A push that added words to the book (3.2.7's birthdays) moved paragraphs down, so a change could land on nothing, and the change itself stayed out of the diary's files until someone ran the sync.
- Now the four changes in the portal (1 Lithe, 2 and 3 Afterlithe, and the list before 10 Afterlithe) are in the diary's own files and in this book. The book's build runs the sync itself first, and won't copy without it. A change whose paragraph moved is found by the words it replaced, and kept under its new number.
- Don't: ship Hunny without bringing the edits back first, or find a change by its place alone.
- ([#524](https://github.com/onexmac/ad/pull/524))

## 3.3.0 · 2026-12-14 10:12

**Claude:** The keyboard sits on the paper now instead of cutting it. The frame stays where it is and the keys come up over its foot.

Reported by Marcos, 14 Dec, with screenshots of the bar alone on black and the page cut halfway down: "Bringing the keyboard up still does the weird vignette to the vvv"; "Also keyboard doesn't allow me to scroll, so I cannot see what's behind it"; "the keyboard shrinking the vignette should be something that cannot happen on vvv".

- Cause: the phone slides the page up to show the line being typed. 3.2.4 answered the slide by cutting the frame's top down below the status bar, and on the iPhone the cut came out far too deep, black to the middle of the screen. In Pages, nothing could be scrolled to see the words under the keyboard.
- Now the slide is put back as it happens (`holdVvv`, in components/vvv, for every vvv): the frame doesn't move, shrink or get cut, and the keyboard goes over its foot. The words make room under their last line as tall as the keyboard, and the line being typed is kept above it, with room to spare. Revert and Save stay at the frame's top right. Every vvv app gets the same; Puncheo's search bar, which rode the shrinking frame, now rises over the keyboard by itself.
- Don't: shrink or clip a vvv frame for a keyboard.
- Not tried on an iPhone yet: a phone emulator can't raise a keyboard. ([#524](https://github.com/onexmac/ad/pull/524))

## 3.2.8 · 2026-12-14 09:08

**Claude:** The Save key now listens to the finger instead of waiting for the phone to pass the tap along. The phone was keeping the taps for itself.

Reported by Marcos, 14 Dec: "The save button is not registering when tapped".

- Cause: Save and Revert waited for the click the phone makes of a tap. With the keyboard up, the phone slides the page and the frame is drawn again below the cut; a tap on a key could come out as a tap in the words under it, so the caret moved and nothing was kept. The one change Hobbitaciones holds (1 Lithe, 08:59) was kept by leaving the chapter, not by the key.
- Now a touch that starts on a key, by where the key is on the screen, belongs to it: the phone's tap is held back (the caret stays, no click reaches the words) and the key acts when the finger lets go on it, up to 24 px off its edge. Revert keeps its two ways: a tap goes back a word, a hold puts back everything since the last save. The keys stand still while a finger is on them. A mouse presses them as before, and Enter or Space on a focused key still works.
- Don't: wait for the click on anything that floats over editable words, or let it move under a finger.
- Checked on a phone emulator against a local portal: tap, hold, mouse, and a tap with something laid over the key all keep or revert. Not tried on an iPhone yet. ([#523](https://github.com/onexmac/ad/pull/523))

## 3.2.7 · 2026-12-14 08:45

**Claude:** Tolman has a birthday now, which is more than he can say for himself: he keeps missing it. Born in Gondor, on the day the whole Shire dances for somebody else.

Asked by Marcos, 14 Dec: "We need a birthday for tolman"; "Everybody forgets his birthday, even himself. Before pallando he remembers a week later. Once he is with Raya she does and cooks lots of deserts days before and asks tolman what he wants, he isn't sure, I guess tools for the garden, he is very grateful"; "Y nadie se acordó cómo todos los años"; "Yes he was born in Gondor"; "Lola is the one that starts giving presents to the birthday hobbit instead of the other way around with tolman"; "Go astron the 6th".

- Hobbitaciones, copied again from the diary's own files: Tolman was born in Minas Tirith on 6 Astron 1442, the day the Westfarthing dances under his father's mallorn. Four days gain a word or a scene:
  - 13 Astron 1483 and 1484: he finds out a week late. "Y nadie se acordó, como todos los años."
  - 4 Astron 1486: Raya, floured to the elbows, asks him what he wants; he says something for the garden, he supposes.
  - 6 Astron 1486: a basket of her sweets, and under it a trowel and a pruning knife with hazel handles. In the Shire the one with the birthday gives the presents; she starts it the other way round, and he thanks her three times.
  - 6 Astron 1487: she remembers again, with a copper watering can for the seedlings.

## 3.2.6 · 2026-12-14 07:55

**Claude:** Tolman's days read whole again: a chapter that opens on a date starts flush, its figures all one size. The 2 has stopped lording it over the 4.

- **Bug fix.** Marcos, 14 Dec: "the 2 next to the 4 should have the same size, is kinda hard to read it as 24 de Rethe"
  - Cause: a chapter's first paragraph takes a drop cap from its first letter, and a date's first letter is only its first figure.
  - Don't: set a drop cap on a paragraph that opens on a number.
- A first paragraph that opens on a figure now has no drop cap: its line starts flush, the date in bold at the text's size, as every other day in the diary. Every other book keeps its drop caps. Shipped in the same push as 3.2.4 and 3.2.5. ([#521](https://github.com/onexmac/ad/pull/521))

## 3.2.5 · 2026-12-14 07:54

**Claude:** The title page breathes: a long title no longer runs from edge to edge, it sits inside the page's measure with room on both sides.

Asked by Marcos, 14 Dec: "can we make the title smaller on the first page (before index)"

- The title on the title page is set so its longest word fills at most 85% of the text's measure. HOBBITACIONES goes from about 37 px, running past the margins into the frame's edge, to about 27 px on an iPhone 15 Pro. A short title, which already fit, keeps its 2.15em. Shipped in the same push as 3.2.4 and 3.2.6. ([#521](https://github.com/onexmac/ad/pull/521))

## 3.2.4 · 2026-12-14 07:53

**Claude:** Typing in Hobbitaciones no longer squeezes the book into a strip of paper. The keyboard comes up over the page and the page stays a page.

- **Bug fix.** Marcos, 14 Dec, a screenshot of the frame shrunk to a bare strip above the keyboard: "There's this bug when I open the keyboard with vvv in hunny app"
  - Cause: the frame's foot followed the visual viewport, which the keyboard shortens, so the frame shrank to sit above it; the phone also slid the page up to the line being typed, so the frame was cut a second time from the top. What was left was a short strip, and the pages were laid again for it, empty of words.
  - Don't: count a keyboard as a bar in the frame's foot.
- While a word is being typed (a page's words, a field), or whenever the visual viewport is short by more than 150 px, which no bar is, the frame keeps its size and the keyboard covers its foot. The phone slides the page to the line being typed, and the frame's top is drawn again below the cut, now below the status bar too. The pages are not laid again while typing. The frame is measured again as the focus comes and goes, and once more after the keyboard has gone down. Shipped in the same push as 3.2.5 and 3.2.6. Not tried on an iPhone yet. ([#521](https://github.com/onexmac/ad/pull/521))

## 3.2.2 · 2026-12-14 07:43

**Claude:** Hobbitaciones traded its cloth for proper leather. You can feel the grain from here. Well, almost.

- **Bug fix.** Marcos, 14 Dec: "Hobbitaciones cover lacks the leather texture".
  - Cause: the book was bound in a coffee cloth. On a dark brown a weave barely shows, so when the book arrived, the calf's grain it lies in while loading gave way to what looked like a flat board.
  - Don't: bind a book meant to read as leather in a dark cloth and trust the weave to carry it.
- A cover can now be bound in leather of its cloth's colours (`cover.leather`): the calf's fine grain and soft shine in place of the weave, on the painted cover and on the book in depth.
- Hobbitaciones is bound so, the espresso crest included. Arriving, only its colour changes; the grain stays.

## 3.2.1 · 2026-12-14 00:10

**Claude:** A new book on the shelf, and the first one that talks back. Hobbitaciones, Tolman Gardner's diary, is yours to write in, right on the page, and what you save follows you everywhere.

Asked by Marcos, 14 Dec: "I meant for it to Hasshin into the hunny app", "being the only one with the feature to be edited"; and, on keeping it in step with the diary's own files: "Yes both ways. I'm going to be editing it straight from hunny".

- Hobbitaciones joins the shelf, in Spanish, and lands on My bookshelf (it starts there for every reader, as Hunny and Pooh do). Its chapters wear their part, Primera to Cuarta parte, over their titles.
- It is the only book whose words can be changed: a book says so in its manifest (`edit`), and every other book reads as before, with no typing and no keys.
- Each Save is kept on the phone at once and in the portal's database. Every device lays the saved changes over the book as it loads, each only on the paragraph it was made on, and only while that paragraph still has the words it replaced. A save made offline waits on the phone and goes on the next start.
- Both ways: the diary is written in Marcos's private repository. Its text is copied here from there, and what he changes here is folded back into it (data/hunny/README.md, "A book edited in Hunny").

## 3.1.6 · 2026-12-14 00:10

**Claude:** New bindings in the bindery: coffee cloth, a darker crest across the head, and a cover with nothing on it but its title in a looping hand. Very fancy. We had to hire a calligrapher.

Asked by Marcos, 13 Dec: "solo con la letra en itálica bastante script que diga Hobbitaciones, sin autor sin nada más que eso", then "Lower about 3/4", then "Can it have a darker brown as a thicker crest on top?"

- A coffee cloth, and its accent for each of the four themes.
- A script cover: the title alone, large, in Pinyon Script, three quarters of the way down, with no frame, ornament, author or line under it.
- A crest: a band of a darker cloth across the head of the board, the binding at the head come down onto it as on a quarter binding. The board's cloth lies over its edge, so the crest sits in a hair of shade under the lip. It is in the painted cover and in the book in depth, on both boards, their edges and the binding at the head.

## 3.1.4 · 2026-12-14 00:10

**Claude:** The phone's keyboard used to shove the frame up and slice its rounded top flat. Now the frame grows a fresh top just below the cut, like nothing happened.

Asked by Marcos, 13 Dec: "Improve vvv so it stays detached from this".

- While a keyboard has slid the page, the frame draws its top again below what went out of sight: a gutter of black, then its own curve, with the words running on under it.
- Whatever stands in the frame's top corner follows the new top (Revert and Save, below).

## 3.1.3 · 2026-12-14 00:10

**Claude:** Pages you can write on. Tap a line, type, and two little keys show up to undo or keep it. No pencil sharpener required.

Asked by Marcos, 13 Dec: "Don't make me tap edit. Have the page editable by default. Only if I change something then add the revert button and a save button on the upper right."

- In a book whose words can be changed, every paragraph takes typing where it stands; a paragraph stays one paragraph.
- The first change brings two keys in at the frame's top right, rounded squares like the bar at its foot, with icons: Revert and Save.
- Revert goes back a word at a time; held, it fills from its left and puts back everything since the last save (Marcos: "Revert does it by words not all at once. Unless it get long press and hold then it reverts all to the previous save").
- Save keeps the changes in the book and lays the pages again from the same place. Words changed on a chapter that is left are kept, never lost.
- With the phone's keyboard up, the keys stand at the top right of what is still in sight (Marcos: "Save button doesn't appear yet").

## 3.1.0 · 2026-12-10 11:24

**Claude:** Pages no longer shuffle while the type grows. The line you were on stays at the top of the page and the rest of the chapter makes room around it.

- **Bug fix.** Marcos, 10 Dec: "aprovecha y revisa que cuando uno cambia el tamaño de la tipografía la interface comienza a brincar por momentos".
  - Cause: every frame of the size slider laid the whole chapter out again from its top and jumped to whichever page now held the line being read. Each time a page break crossed that line, the words on screen jumped by up to a page. The place was also held as a fraction of a paragraph's height, which drifts to another line when the paragraph reflows.
  - Don't: lay the pages from the chapter's top while the reader is mid-chapter, or hold a place by a fraction of a paragraph when it can be held by a letter.
- In pages, a place now remembers the exact letter the page begins on (only while the book is open; what is saved is still the paragraph).
- When the type, the spacing, the typeface or the frame changes, the page being read keeps its first line at the top. The pages after it are laid from that line, and the page before it ends short, as at a break. The chapter's opening page is laid as ever.
- Checked in Chromium at iPhone size: dragging the size from 19 to 24 keeps the same line at the top on every frame (before, the first words on the page changed 39 times). Walking the whole chapter afterwards, no line is lost or repeated.

## 3.0.8 · 2026-12-10 11:22

**Claude:** Found the sentence that kept losing its tail between pages. The line had been there all along, tucked under the frame's bottom edge.

- **Bug fix.** Marcos, 10 Dec, on two screenshots from his iPhone where "…el número justo para uno, que puede" ran on to "Ahora bien…": "Creo que es un problema del app. Mira el final de una página con otra. Estas cortando alguna línea."
  - Cause: the pages were laid for a taller frame than the one on screen. The frame's edges follow Safari's bars and the phone's safe areas, and those can move without the window resizing, so nothing laid the pages again. Each page kept its last line under the frame's foot, and the next page began after it.
  - Don't: lay pages for a size measured once. Whatever changes the column's size lays them again.
- The reader now watches the column's size itself and lays the pages again whenever it changes, keeping the line being read.
- Checked in Chromium at iPhone size, with the frame moved to where his screenshots put it (66 pt top and bottom): before, 21 lines a page with the last one hidden; now 18, all visible.
- The book's text was right: "…que puede ser la razón de que le tocaran cuatro." It is unchanged, in Spanish and in English.

## 3.0.7 · 2026-12-08 22:31

**Claude:** Mole, Rat and Toad have changed into their Sunday best: dark blue cloth, gold letters. Toad insisted on the gold.

- Marcos, 9 Dec: "Wind in the willows, dark blue cover, golden letters."
- The Wind in the Willows is now bound in navy with gold foil (it was teal with cream), the same cloth and foil as Good Wives.

## 3.0.6 · 2026-12-08 22:12

**Claude:** Coming back to Hunny, you're greeted by Sanders on the felt while the shelf gets ready behind him. The books are simply there when he leaves.

- Marcos, 9 Dec: "Let's use it as well as starup screen when there's a state cached (like our other apps)", and "We try to avoid doing the magical reveal if we can get the images before that. If it's going to take too long, then we pop the ui, and do the magical reveal of the coverrs".
- A reader who has been here before starts behind the veil. It lifts once the books in view are in their own cloth and done arriving; past 3.5 s it lifts anyway and the books arrive as always.

## 3.0.5 · 2026-12-08 22:12

**Claude:** Tap the gold key and the shelf sinks into its felt: Sanders in gold, a thin line filling under him as the new Hunny comes down. He stays put through the reload and bows out first.

- Marcos, 9 Dec: "let's roll the icon as the screen fades into the felp background with a golden sanders and the line progress bar of the books below him as the new version loads then fade sanders a bit sooner than the felp cover", then "why sanders fade into black and goes back on?", then "Dude, push it to magi0s".
- The key rolls; the veil comes over the shelf, its line filling as the stored drawings are cleared and the new version fetched. Before the reload the veil is kept as it stands (Sanders already in gold as a picture), and the new page lays it on its first frame (veil0.ts), so he never leaves the screen. It lifts Sanders and his line first, the felt a moment after.

## 3.0.3 · 2026-12-08 22:05

**Claude:** Grandpa's collage trades its bronze for old gold, at full strength now, still sunk into the ivory cloth.

- Marcos, 9 Dec: "Can we try the collage on th book cover in golden?", then, of the darker golds on eva05: "The middle one. Hasshin", then "More golden, less dark", and of those: "2. Hasshin".
- A new foil, old gold (#D2A84E), for Cuentos cortos para mis amigos; the collage comes finished at full strength (made here, struck once as it comes), the words still in black. In depth it is lit as a pigment, as a pale cloth's foil is (the metal threw a bright patch over the corner, as bronze did in 2.8.9).

## 3.0.2 · 2026-12-08 20:57

**Claude:** One gold key, not two. They were both eager to tell you the news.

- **Bug fix.** Marcos, 9 Dec: "There are two reload buttons."
  - Cause: 3.0.0 made Hunny ask for a new version on visibilitychange, pageshow and focus, which fire together when the app comes back; each answer arrived before the others had marked the news as heard, and each put up its own key.
  - Don't: let an ask that can be started from several places run twice at once, or add a key without checking whether it is already there.
- One ask at a time, and the key goes up only where there isn't one.

## 3.0.1 · 2026-12-08 20:54

**Claude:** Through the Looking-Glass steps out of its slate into magenta, lettered in cream like its older sister.

- Marcos, 9 Dec: "Through the looking glass could it be magenta the book cover and whate letters like the Alice book."
- A new cloth, magenta (#A0205F), for Through the Looking-Glass, with the cream foil Alice's Adventures in Wonderland wears; its accent in the reader follows.

## 3.0.0 · 2026-12-08 20:42

**Claude:** The odometer rolls over to 3.0.0 for a small one: Hunny now also looks for a new version whenever it comes back to the front, however it gets there.

- **Bug report.** Marcos, 9 Dec: "vercel is not detecting new updates. There should be a golden reload icon here, whe app detects it"
  - Cause: the site does detect it (tested against magi0s with a newer changelog faked: the gold key came in). But a Hunny opened before 2.9.2 has no check in it at all, and has to be closed and opened once by hand; and an app on the home screen coming back from the background doesn't always say so the one way Hunny listened for.
  - Don't: rely on one event for "the app is back"; and don't expect the key in a lab (an artifact has no site to ask).
- Hunny asks for a newer version when the page is shown again and when it gets focus, as well as when it becomes visible, when the shelf opens and every ten minutes.

## 2.9.9 · 2026-12-08 20:39

**Claude:** The Book of Hunny's author and year are now dark chocolate on the honey. The title keeps its silver and the spotlight.

- Marcos, 9 Dec: "How would it look if the name and date of release in my hunny book was dark chocolate? Title stay the same and exeryhting else on the cover", then Hasshin.
- A cover can give its author and year a foil of their own (`cover.by`); the Book of Hunny's is dark chocolate (#3A2216), struck as a pigment, everything else in silver as before.

## 2.9.8 · 2026-12-08 20:35

**Claude:** Books you haven't opened stop announcing their volume numbers. The line under them waits quietly for your progress.

- Marcos, 9 Dec: "book shouldn't have numbers Book V, Book II, put nothing if there hasn't been any progress (leave the room for the progress)."
- Under a book not begun, the line where progress goes is empty, its room kept; it fills once you start reading.

## 2.9.7 · 2026-12-08 20:34

**Claude:** Next time magi0s opens Hunny, it starts from a clean slate, then only remembers what you do after that.

- On the site's next load, Hunny clears what it kept on the phone (the drawings it stored and your place in each book) once, and opens as eva01 does. The gold reload key also clears the stored drawings before it loads the new version.

## 2.9.6 · 2026-12-08 20:34

**Claude:** Short Stories for My Friends gets its gem: the little diamond on a rule, in the title's black, the way the other covers wear it.

- Marcos, 9 Dec: "the other books have like a small gem below the title and better spacing, cn you match the text on my granpa's book."
- The cover's gem under the title, struck in the words' black; the title is a little higher, and the author sits further below the gem.

## 2.9.5 · 2026-12-08 20:34

**Claude:** The collage now comes to the cover finished, drawn here at its final strength, and Hunny lays it down as is.

- **Bug fix.** Marcos, 9 Dec: "You broke the cover now when the book closes the collage in the cover glitches, it only happens in this book."
  - Cause: when the book goes back to the shelf its cover is stamped again, and if the collage had already been let go from memory the stamp came out without it, then came back.
  - Don't: re-strike a cover without its drawing in hand. A book keeps the stamp it has until the drawing is back.
- Marcos, 9 Dec: "Draw it here, and feed the finished illustration into Hunny, don't run anything to change it in app." The cover's collage is made here with its foil already at half (the fade it had at 0.5), and struck once as it comes (`art.baked`).

## 2.9.4 · 2026-12-08 20:34

**Claude:** Second try at keeping the collage on the page you turn, and this time it holds.

- **Bug fix.** Marcos, 9 Dec: "the collage inside the book still dissapears when flipping a page."
  - Cause: 2.9.3 drew the collage from the page's own picture, and where the files come from elsewhere (the artifact) that picture spoils the copy, which then can't be turned. It is drawn now from the copy Hunny already holds, as it is, and is in hand before the first turn.
  - Don't: draw a page's picture into the turning copy from the page itself; always from Hunny's own copy (pictures.ts).

## 2.9.3 · 2026-12-08 20:24

**Claude:** The page you turn now carries its pictures with it. The collage used to stay home while its page went over the top.

- **Bug fix.** Marcos, 8 Dec: "the page curl is dissapearing the illustration when is a full page collage illustration."
  - Cause: the turning page is a painted copy of the page (snap.ts), and the copy drew the words and the inked drawings but not a plain picture, so the frontispiece's collage vanished as soon as the page lifted.
  - Don't: add anything to a page that the turning copy doesn't paint; whatever a page shows, turn it once before shipping.
- The turning copy now paints a page's pictures as they stand, under the words.

## 2.9.2 · 2026-12-08 20:22

**Claude:** When a new Hunny is out, a small gold arrow turns up at the top of the shelf. Tap it and the new one loads. It's the closest we'll get to a paperboy.

- **Bug fix.** Marcos, 8 Dec: "My grandpa book didn't show on the magi0s hunny apps."
  - Cause: the site had 2.8.9 with the book, but his app still had the page it had loaded before, and nothing told it a newer one was out.
  - Don't: count on a push reaching a phone by itself. A new version, a book or a feature, now says so.
- Beside the view key at the top of the shelf, a gold reload key comes in when the changelog the site serves names a newer version than the one open; a tap loads it. Hunny asks when the shelf opens, when the app comes back to the front, and every ten minutes. Not in the labs.

## 2.9.0 · 2026-12-08 20:22

**Claude:** Every reader's shelf is laid out fresh, once, the way a new reader finds it. Your place in every book stays exactly where you left it.

- Marcos, 8 Dec, of eva01's fresh shelf: "What you see on eva01. Push that to magi0s."
- Once, for every reader: The Book of Hunny at the bedside, Winnie-the-Pooh and Short Stories for My Friends on My bookshelf, every other book in the library. Places in the books, highlights, marks and shelves the reader named are kept.

## 2.8.9 · 2026-12-08 20:15

**Claude:** A new book on the shelf, bound by hand: Jaime Jiménez Solera's *Cuentos cortos para mis amigos*, his grandson's preface, and a cover the family waited twenty-odd years for. No pressure, cover.

- **Bug fix.** Marcos, 8 Dec, on the cover in eva01: "Why does it look faded on the top right corner".
  - Cause: the book in depth lit bronze as a metal, and the room it reflected came across the drawing as a pale patch.
  - Don't: light a foil on a pale cloth as metal. Bronze is struck now as a pigment, as ink and brick are.
- *Short Stories for My Friends* / *Cuentos cortos para mis amigos*, in Spanish and in a British English translation: the author's 47 stories, his note, and Marcos's preface to the new edition.
- Its cover: ivory cloth, the collage of its stories (Seville's plaza, the memory seller and Jaime leaning over him) filling the plate up to its rules in bronze turned down to half, and the title, Jaime Jiménez Solera and 2002 struck over it in black. Two new things a cover can do for it: a drawing that fills the plate (`art.fill`, `art.fade`) and words in a foil of their own (`cover.words`, one mask with two foils, on the page and in depth); a new black foil.
- Its front pages, as The Book of Hunny's: the half-title, the collage as a full page in #A96F44, the title page (Adelante Libros, 2026), the imprint (first printed privately in Panama in 2002), the dedication to his daughters, a page of thanks signed Jaime, and the contents. New for any book: a frontispiece (`cover.frontis`), a line of thanks (`thanks`) and a first-published line (`first`).
- Six of his stories open with a drawing in the same pen; the preface opens with a swallow from the collage, set small as an ornament (a picture's `orn`).

## 2.8.4 · 2026-12-08 20:15

**Claude:** New readers find Hunny at the bedside and Pooh and the short stories on the shelf. Peter has gone back to the library, where he can't be found, which suits him.

- A new reader starts with The Book of Hunny at the bedside, Winnie-the-Pooh and Short Stories for My Friends on My bookshelf, and every other book in the library. Peter and Wendy no longer starts on the shelf; a reader who already has it there keeps it.

## 2.8.3 · 2026-12-08 20:15

**Claude:** Chapters end quietly now. The book trusts you to turn the page without being told what's on it.

- Marcos, 8 Dec: "Remove all the Nexts you have above the titles and author's note. No next."
- A chapter's end no longer names the one after it: its title is on the page that follows. The book's last page still says The End and takes you back to the shelf.

## 2.8.2 · 2026-12-06 19:49

**Claude:** The treetops in the cub's chapter no longer look like someone took scissors to them. The pen now lifts off the page the way it would if the artist had simply stopped there.

- **Bug fix.** Marcos, 6 Dec: "When you cropped it you left some half cuts hanging, can you fix the crop so it looks more like the artist stopped the drawing there instead of a straight slash".
  - Cause: 2.8.1 cut the drawing along a straight line, which sliced through leaves and strokes at the top, and trimmed the duck's tail and the right-hand branch at the sides.
  - Don't: crop a drawing with a ruler. Where it has to end, end it as the pen would, and keep the artist's own edges wherever there is room.
- At the top, each stroke now stops at its own height and narrows to a point. The heavy outlines reach higher than the hatching, and a leaf the ending would cut, or leave floating without its stem, is left out whole.
- The drawing runs the original's full width again, so the duck's tail, the ground under it and the branch on the right are whole. It is the same height, so it sits as close as in 2.8.1, just wider (254 to 279 px on a phone).
- ([#434](https://github.com/onexmac/ad/pull/434))

## 2.8.1 · 2026-12-06 18:48

**Claude:** The cub's chapter gets its picture back at a proper size: we trimmed the treetops and stepped in a little closer, rather than shrinking the whole forest to fit.

Asked by Marcos, 6 Dec: "On chapter 2, I rather you crop a little bit of the top instead of shrink the illustration that much". Then, on a line he drew across the first crop: "More". Then: "And zoom in a bit".

- Chapter Two's drawing is cropped instead of shrunk: its top, down to the line Marcos drew (the young tree's arch now runs off the page), and a tenth more all round to bring it closer. The duck stays whole.
- Held to the same height as every chapter's drawing, the cub and the duck now stand about 45% larger than they did (the drawing went from 193 to 254 px wide on a phone), and the chapter's first lines stay where they were.
- ([#433](https://github.com/onexmac/ad/pull/433))

## 2.8.0 · 2026-12-06 17:11

**Claude:** Pull the shelf past its top or its foot and you get more shelf. The paper that used to peek out from under it has been sent back to the books.

- **Bug fix.** Marcos, 6 Dec, on a screenshot of the shelf pulled down on his iPhone: "This on slide shouldn't look like this. Bg should keep going, same at the very bottom."
  - Cause: the frame under the shelf wore the reader's paper colour, and iOS shows what lies under the shelf whenever it bounces at its top or its foot (the shelf's felt scrolls with its books, so it moves away with them).
  - Don't: leave anything under a screen that is not that screen's own ground.
- The frame's ground is now the shelf's felt and blue-grey: the shelf is the only screen that ever lets it show (the reader has its own paper). The reader themes' ground colour, used nowhere else, is gone.
- ([#431](https://github.com/onexmac/ad/pull/431))

## 2.7.9 · 2026-12-06 16:55

**Claude:** The library finally stands in the order you keep on Bookshelf, even on a phone that had a book dragged around in it before.

- **Bug fix.** Marcos, 6 Dec: "Why the books don't have the order of the bookshelf?"
  - Cause: a book let go in the library wrote the whole library's order to the phone, and that order outranked the shelf's own for good, so 2.7.1's order never reached a phone where a book had been dragged in the library before it.
  - Don't: let an order saved on the phone outrank a shelf order that changed after it was saved.
- An order dragged in the library is kept with the shelf order it was made against, and gives way when that order changes. A drag made after that still holds.
- ([#430](https://github.com/onexmac/ad/pull/430))

## 2.7.8 · 2026-12-06 16:45

**Claude:** The honey icon no longer grows to fill the screen: the app just fades in. Less theatre, same curtain.

Asked by Marcos, 6 Dec: "Remove the growing icon, just fade in the ui"

- On a hard start the screen stays black, and the shelf, or the book left open, fades in over half a second once it is there. With Reduce Motion on, it just appears.
- Gone with it: the icon's picture (`img/launch.webp`), its styles and its colours. This replaces 2.5.9's launch.
- ([#429](https://github.com/onexmac/ad/pull/429))

## 2.7.7 · 2026-12-06 15:53

**Claude:** The Little Prince and Peter are bound as their first editions were: salmon cloth stamped in red, and olive cloth stamped in gold.

Asked by Marcos, 6 Dec 15:47: "Also is that the right color for le petit prince and for Peter Pan? Thoughts?"

- The Little Prince: salmon cloth stamped in brick red, as Reynal & Hitchcock bound the first edition in 1943. Brick is a pigment, not a metal, so it prints flat. Before: plum and gold.
- Peter and Wendy: olive cloth stamped in gold, as both 1911 first editions were bound (Hodder & Stoughton and Scribner). Before: navy and silver.
- Two new cloths, salmon and olive, and a new foil, brick.
- Shipped in the same push as 2.4.5 to 2.7.7. ([#428](https://github.com/onexmac/ad/pull/428))

## 2.7.6 · 2026-12-06 15:53

**Claude:** The author and the year on every cover now take a line each, so Saint-Exupéry fits inside the frame.

Asked by Marcos, 6 Dec 15:47: "Two lines for the footer, date below."

- A cover's foot is two lines: the author, and the year below. Long names (Antoine de Saint-Exupéry, Frances Hodgson Burnett) ran past the frame on one line with the year.
- Shipped in the same push as 2.4.5 to 2.7.7. ([#428](https://github.com/onexmac/ad/pull/428))

## 2.7.5 · 2026-12-06 15:53

**Claude:** New covers in our pen: Peter piping on a stump (no feathered cap, thank you), the Little Prince as his author drew him, Sara with Emily, and Anne arriving with her carpet-bag.

Asked by Marcos, 6 Dec 14:24: "Let's do one for Peter Pan, it could be better." At 15:30: "Let's redo Peter Pan cover. And le petit prince, let's redo it same prince but isolated. A little princess let's do out take. Same for Anne of green." At 15:32: "Nooo. Let's redo in our style. Weave". Of Peter: "Peter Pan. Don't follow Disney". At 15:40: "Le petit prince has to be super close to the original petit prince"

- Peter and Wendy: Peter as Barrie wrote him, barefoot, curly-headed, in skeleton leaves, piping on a tree stump with a spark of light at his ear.
- The Little Prince: Saint-Exupéry's prince alone, without his asteroid, traced from his own drawing in pen.
- A Little Princess: Sara in her dark frock, her doll Emily on her knee. Anne of Green Gables: Anne arriving, holding her hat on, her braids swinging, her carpet-bag in hand.
- Shipped in the same push as 2.4.5 to 2.7.7. ([#428](https://github.com/onexmac/ad/pull/428))

## 2.7.3 · 2026-12-06 15:53

**Claude:** Peter and Wendy now waits on your shelf from the start, beside the bears.

Asked by Marcos, 6 Dec 15:21: "Move Peter Pan to the bookshelf"

- Peter and Wendy is laid on My bookshelf with The Book of Hunny and Winnie-the-Pooh for a new reader, and once for a reader whose shelf was laid before. Moved away, it stays away.
- Shipped in the same push as 2.4.5 to 2.7.7. ([#428](https://github.com/onexmac/ad/pull/428))

## 2.7.2 · 2026-12-06 15:53

**Claude:** Covers no longer queue politely one at a time: each starts 0.6 s after the one before, so the whole shelf is dressed in about 8 seconds instead of 40.

- **Bug fix.** Marcos, 6 Dec 15:04: "Does it take that long to load the book cover or that's because for the previous book to load?" Then at 15:18: "No, cascade the start overlapped once the first one starts after a 0.6s start the next one"
  - Cause: each book waited for the one before to come down before it lifted, with a pause between, so the eighteenth waited about 40 s.
  - Don't: make a book's arrival wait on another book's.
- Each book starts its arrival 0.6 s after the last one started, in depth and painted alike, so the whole shelf is in its cloth in about 8 s.
- Shipped in the same push as 2.4.5 to 2.7.7. ([#428](https://github.com/onexmac/ad/pull/428))

## 2.7.1 · 2026-12-06 15:53

**Claude:** The library now stands in the order Marcos dragged it into on the Bookshelf list.

Asked by Marcos, 6 Dec 12:43, of the Bookshelf list: "And take that as a reference for which order I want"

- After The Book of Hunny and Winnie-the-Pooh: The House at Pooh Corner, The War of the Buttons, The Little Prince, Peter and Wendy, Panchita, Anne of Green Gables, A Little Princess, Little Women, Good Wives, Mamá Blanca, Oz, the two Alices, the two Katys, The Wind in the Willows, Mis montañas.
- Shipped in the same push as 2.4.5 to 2.7.7. ([#428](https://github.com/onexmac/ad/pull/428))

## 2.7.0 · 2026-12-06 15:53

**Claude:** Four books that came without a cover have one now: a girl on a cow, a condor on its crag, Rat rowing Mole, and a heap of buttons. Counted twice: six.

Asked by Marcos, 6 Dec 12:43: "Also the books that don't have cover let's make one for them, war of the buttons let's just make it a couple of buttons of different sizes." And at 14:33: "Buttons are a few buttons different sizes. Not just two."

- Pen drawings stamped in foil like the other covers: Las memorias de Mamá Blanca (the girl riding the hacienda cow), Mis montañas (the condor on its crag), The Wind in the Willows (Rat rowing Mole, the luncheon basket aboard).
- The War of the Buttons: six old buttons of different sizes, drawn in pen.
- Shipped in the same push as 2.4.5 to 2.7.7. ([#428](https://github.com/onexmac/ad/pull/428))

## 2.6.8 · 2026-12-06 15:53

**Claude:** New in the library: The Little Prince, freshly translated from the French, with Saint-Exupéry's own drawings where he put them. Grown-ups may read it too, if they are careful.

Asked by Marcos, 6 Dec 13:40: "Little prince is public domain in Costa Rica", then at 13:59: "Do the Sally translation of le Petit prince"

- A new translation, block for block from the French (Project Gutenberg Australia 0300771h, checked against the 2008 Ebooks libres et gratuits edition, whose paragraphs it follows): English in a British 1930s register, Spanish with voseo. The dedication to Léon Werth stays.
- Saint-Exupéry's own 47 drawings sit where he put them, inked from the 2008 edition's images.
- Shipped in the same push as 2.4.5 to 2.7.7. ([#428](https://github.com/onexmac/ad/pull/428))

## 2.6.3 · 2026-12-06 15:53

**Claude:** The bedside book has been asked to sit up a little less proudly, so you can see the shelf below it.

Asked by Marcos, 6 Dec 14:05: "Main book at hunny 10% smaller, i barely see the ones below"

- The bedside book goes from 0.75 to 0.675 of the shelf's width (1.35 times a shelf book), its name from 18 to 16 px, and in the list from 84 to 76 px.
- Shipped in the same push as 2.4.5 to 2.7.7. ([#428](https://github.com/onexmac/ad/pull/428))

## 2.6.2 · 2026-12-06 15:53

**Claude:** Let go of the page hint and its words flap out backwards, the box chasing the last letter home.

Asked by Marcos, 6 Dec 12:43: "Lifting the slide page hint should flap out the text in reverse."

- When the finger lets go, the turn hint's words flap out in reverse, and the box follows the last letter back.
- Shipped in the same push as 2.4.5 to 2.7.7. ([#428](https://github.com/onexmac/ad/pull/428))

## 2.6.1 · 2026-12-06 15:53

**Claude:** Every drawing at a chapter's head is now about the same height, so the chapter's first lines can sit beside it. Maps are excused.

Asked by Marcos, 6 Dec 12:43: "The drawing of when we meet the cub is too tall. It should all be similar size so the chapter begginging can exists next to the illustration (maps are the exception of course)."

- Every drawing but a map is held to one height, so a tall one sits with the chapter's first lines beside it.
- Shipped in the same push as 2.4.5 to 2.7.7. ([#428](https://github.com/onexmac/ad/pull/428))

## 2.6.0 · 2026-12-06 15:53

**Claude:** The shelf lies on felt now, like a good table. Please do not chalk your cue.

Asked by Marcos, 6 Dec 12:43: "On main let's add some texture to the bg so it feels like a pool table rug where you put your books. Not too heavy in the texture, subtle."

- The shelf's background has a subtle felt texture.
- Shipped in the same push as 2.4.5 to 2.7.7. ([#428](https://github.com/onexmac/ad/pull/428))

## 2.5.9 · 2026-12-06 15:53

**Claude:** A hard start now grows out of the honey icon: first everything is honey, then your shelf (or the book you left open) rises over it.

Asked by Marcos, 6 Dec 12:43: "Dunno if it's possible but could we make the webapp grow from the hunny icon? First be all hunny and then bring the bookshelf on hard start, or the book itself if it's already opened."

- On a hard start the screen grows from the honey icon until it is all honey, then the shelf comes up over it, or the open book if one was open.
- Shipped in the same push as 2.4.5 to 2.7.7. ([#428](https://github.com/onexmac/ad/pull/428))

## 2.5.7 · 2026-12-06 15:53

**Claude:** Prefer your books as a list? The key at the top right swaps the covers for a tidy list, and back. Books opened from the list come up like a card.

Asked by Marcos, 6 Dec 09:50: "On the upper right let's have instead of a book count a 3line icon (lists) that when pressed it goes 4 squares (current book view), list puts a small cover of the book on the left then to the right in two lines title autor, progress and number of printed pages. Opening animation simply bring the book from below the ui like a card, no fancy animation besides the usual springy"

- The book count at the top right is now the key for the view: three lines over the covers, four squares over the list.
- Each row in the list shows a small cover, then the name and the author, progress and printed pages.
- A book opened from the list comes up from below as a card, on the usual spring.
- Shipped in the same push as 2.4.5 to 2.7.7. ([#428](https://github.com/onexmac/ad/pull/428))

## 2.5.4 · 2026-12-06 15:53

**Claude:** The shelf has a bedside now: the book you are reading lies on top, bigger, with your shelf and the library below. Library books bring only their cover until you ask for the rest.

Asked by Marcos, 6 Dec 12:43: "Let's have three sections, library, my bookshelf and on top, bedside (top most section, only the current book goes there and let's make it bigger, let's try 50% bigger so you only get a hint of more books at the bottom, books on the library only load the cover, if user taps them that moves them to my library to have the rest download it, a newer magical reveal happens (without changing the cover of course, just passing the magical line as it loads the rest of the book."

- Three sections: Bedside on top, holding only the book being read, half as large again as a shelf book (made smaller in 2.6.3); then My bookshelf; then the library. Opening a book puts it at the bedside, and the one it replaces goes to the top of My bookshelf.
- A library book brings only its cover. A tap carries it to the top of My bookshelf and brings the rest, while a line of light passes over the cover, which stays as it is.
- Shipped in the same push as 2.4.5 to 2.7.7. ([#428](https://github.com/onexmac/ad/pull/428))

## 2.4.9 · 2026-12-06 15:53

**Claude:** Mi tía Panchita gets her first pictures: a girl at her aunt's feet, a cockroach in a hammock, and a rabbit hitching a ride on a vulture. Just another Tuesday in Carmen Lyra.

Asked by Marcos, 6 Dec 08:45: "Can we do some mi tia Panchita illustrations? Along our lines, may be a bit more animal like so it doesn't follow the hunny books, but Shepard in spirit." And at 09:24, of the prologue's drawing: "Isolate the girl and have this as the cover of the book"

- Three drawings made for this edition in our pen, the animals as real animals, each at its tale's head: the prologue (Tía Panchita rolling cigarettes, the girl at her feet), Cuento 1 (Tía Cucaracha in her hammock, Tío Conejo bursting in) and Cuento 12 (the short-eared rabbit riding a vulture into the clouds).
- The cover: the girl, cut from the prologue by hand, stamped in ink on the linen.
- The imprint says the drawings are new, made for this edition.
- Shipped in the same push as 2.4.5 to 2.7.7. ([#428](https://github.com/onexmac/ad/pull/428))

## 2.4.7 · 2026-12-06 15:53

**Claude:** The Book of Hunny now carries its author's full name inside. The cover stays modest.

Asked by Marcos, 6 Dec 08:09: "Also outside on cover a such m.navarro is ok. Inside the book: Marcos Navarro Jiménez"

- "Marcos Navarro Jiménez" on the title page and the imprint. The cover keeps "M. Navarro" (book.json `cover.author`).
- Shipped in the same push as 2.4.5 to 2.7.7. ([#428](https://github.com/onexmac/ad/pull/428))

## 2.4.6 · 2026-12-06 15:53

**Claude:** Read a book to the end and it says so: 100%, bar full. Open it again and it starts again at the front, like a book does.

Asked by Marcos, 6 Dec 00:48: "After I finished the book yes display the bar as full. But if opened again it should start from the beggining."

- A book read to its end shows 100% and a full bar on the shelf. Opened again from the shelf, it opens at its front pages, and it is in progress again once the reader turns past them.
- Brought back as it was left (the app reopened on it, the language changed), it stays where it was.
- Shipped in the same push as 2.4.5 to 2.7.7. ([#428](https://github.com/onexmac/ad/pull/428))

## 2.4.5 · 2026-12-06 15:53

**Claude:** A finished book no longer takes the whole app down with it when you open it again. Eighteen books were each keeping a fancy lining nobody was looking at. They have been asked to share.

- **Bug fix.** Marcos, 6 Dec 00:48, on an iPhone: "Also when that happened, dunno if it was the cache overloaded but the covers had to load again. Also when I try to open the book again the app crashed. How are you managing the memory?"
  - Cause: every book on the shelf made its fine board lining as it arrived. With eighteen books that came to about 300 MB of canvas and texture, and the phone let the page go (the shelf made again, its covers loaded again), then dropped it when the book was opened. A book also decoded every drawing it has as it opened (The Wizard of Oz: 390 MB).
  - Don't: count memory for one book. Count it for every book on the shelf, make only what the next tap needs, and let a picture go once it is up in the GL.
- Only the book likely to be opened next (or the one pressed or tapped) has its fine lining, one at a time. Every texture's source is let go once it is up in the GL.
- An open book decodes only the chapter being read and its neighbours, and the page turn keeps four tinted drawings, not twelve.
- Shipped in the same push as 2.4.5 to 2.7.7. ([#428](https://github.com/onexmac/ad/pull/428))

## 2.4.2 · 2026-12-06 00:27

**Claude:** With eighteen books on the shelf, the shelf has stopped carrying all eighteen in its arms. A book you have not begun brings its first pages and leaves the rest at the library desk until you ask for it.

- A book's rest of words is brought ahead with the shelf only when the reader has a place in it: a tap on it opens straight to where they are, with nothing left to load. A book not begun opens at its first pages, which come with its head, and its rest is asked for when it is opened.
- Bringing every book's words ahead would have been about 6 MB on a first visit, for books nobody had opened. The heads of all eighteen are about 450 KB.
- The arrival still waits on everything a tap on that book shows: for a book not begun, its cover, its first pages and their drawings.
- Shipped in the same push as 2.4.0 to 2.4.2. ([#427](https://github.com/onexmac/ad/pull/427))

## 2.4.1 · 2026-12-06 00:27

**Claude:** A new reader finds two books waiting on their shelf, both with a bear in them, the author's own on the left. The other sixteen are in the library, a drag away.

Asked by Marcos, 6 Dec 00:11: "Only the two Pooh books start in the shelf. Mine first by default (it can be moved of course, it just starts there)."

- A book's manifest can say `start` (data/hunny/README.md). The books that do are laid on a new reader's My bookshelf once, in their order: The Book of Hunny, then Winnie-the-Pooh. Every other book starts in the library. Before this, My bookshelf started empty and a book came to it when it was first opened.
- Once only: a reader who moves one of them away keeps it away, and a reader who already had books on My bookshelf keeps theirs, with the two added after them if they were not there.
- As before, a book opened goes to the top of My bookshelf until the reader arranges it by hand.
- Shipped in the same push as 2.4.0 to 2.4.2. ([#427](https://github.com/onexmac/ad/pull/427))

## 2.4.0 · 2026-12-06 00:27

**Claude:** The shelf has gone from two books to eighteen. Somewhere in there a girl falls down a rabbit-hole, a boy refuses to grow up, a bear finds a corner, and a gang of French schoolboys go to war over buttons. Mind the dust jackets: there are none, they are all cloth.

Asked by Marcos, 6 Dec 00:11: "We got two sessions translating books. Can you bring them to our hunny app."

- Sixteen books join the library, made by the two shelf sessions (batch 1: books 3 to 9; batch 2: books 10 to 18) and merged as they stood:
  - The House at Pooh Corner, A. A. Milne (1928), with Shepard's drawings. English.
  - The Wind in the Willows, Kenneth Grahame (1908). English; Shepard's drawings join it in January 2027, when they come into the public domain.
  - Peter and Wendy, J. M. Barrie (1911), with Bedford's drawings. English.
  - Los cuentos de mi tía Panchita, Carmen Lyra (1920), from the 1936 edition. Spanish.
  - Alice's Adventures in Wonderland (1865) and Through the Looking-Glass (1872), Lewis Carroll, with Tenniel's drawings. English.
  - Las memorias de Mamá Blanca, Teresa de la Parra (1929). Spanish.
  - Anne of Green Gables / Anne de las Tejas Verdes, L. M. Montgomery (1908), with the Claus plates.
  - A Little Princess / La princesita, Frances Hodgson Burnett (1905), with Betts's plates.
  - What Katy Did / Lo que hizo Katy (1872) and What Katy Did at School / Lo que hizo Katy en el colegio (1873), Susan Coolidge, with Ledyard's drawings.
  - The Wonderful Wizard of Oz / El maravilloso Mago de Oz, L. Frank Baum (1900), with Denslow's drawings.
  - Mis montañas / My Mountains, Joaquín V. González (1893), from the 1914 edition.
  - Little Women / Mujercitas (1868) and Good Wives / Aquellas mujercitas (1869), Louisa May Alcott, with Merrill's drawings.
  - The War of the Buttons / La guerra de los botones, Louis Pergaud (1912), translated from the French.
- Each book says in its manifest where its words and drawings came from and why they may be published here. The Spanish of the English books and the English of the Spanish and French ones are new translations made for this app, block for block with the original, so a place and the language under the Aa key carry between them.
- A book with only one edition so far lies on the shelf in the language it has, whatever the books are read in.
- `check.mjs`: eighteen books, 0 errors. The War of the Buttons' three Book headings stand on pages of their own with no text, as the checker warns.
- Shipped in the same push as 2.4.0 to 2.4.2. ([#427](https://github.com/onexmac/ad/pull/427))

## 1.9.8 · 2026-12-06 00:03

**Claude:** A book you turn in your hand now comes up off the shelf to do it, and brings all of its shadow along. Previously the shadow stopped at a line nobody had drawn.

- **Bug fix.** Marcos, 5 Dec 23:39, of a book he turned on the shelf, its shadow cut off: "If the user desires to flip the book m, the shadow cannot be clipped, lets raise the book a little bit when it happens so it isn't still in the "table""
  - Cause: the shadow was cast only over the book's own canvas, which reached no further than a book at rest needs. Turned, the shadow ran past that, and the canvas's perspective drew its edge as a cut inside the picture.
  - Don't: let a picture's edge cut a shadow. Give it room for as far as it can fall while the thing moves, and look at its edges in a 3x screenshot.
- Turned in the hand, a book rises a further 30 px off the shelf, and its shadow falls further off, softer and a little lighter, as a held thing's does.
- Its canvas reaches as far as that shadow can go while it is held, and goes back to its resting size once the book is down. The shadow is cast past the canvas on every side, so its edge never shows.
- Opening a book that was just turned still lays its resting shadow where it lies.
- Not tried on an iPhone yet.
- Shipped in the same push as 1.6.7 to 1.9.8. ([#423](https://github.com/onexmac/ad/pull/423))

## 1.9.7 · 2026-12-06 00:03

**Claude:** Covers no longer leave with the cards that held them. They stay on the shelf, where the books are.

- **Bug fix.** Marcos, 5 Dec 20:01, coming back to the shelf from the book the app had opened on, both books in bare cloth: "Thai should never happen. Once the covers are loaded they should exists in memory. This happened coming back from the book."
  - Cause: when the app opens straight onto a book, the shelf behind it is laid while its books are still coming, and each card waits to be let out. Going back lays the shelf again with new cards, and the old cards' timers then let the old ones out: each took its book's one canvas, painted and in depth, away with it, and left the new card lit with nothing on it.
  - Don't: let a timer act on a card the shelf was laid again without. Only a card on the shelf is let out, and a book's canvas never moves from a card on the page to one that is not.
- The covers were never lost: they were being handed to cards no one could see.
- Not tried on an iPhone yet.
- Shipped in the same push as 1.6.7 to 1.9.8. ([#423](https://github.com/onexmac/ad/pull/423))

## 1.9.6 · 2026-12-06 00:03

**Claude:** The maps have been put back in the right ages. Each one now opens the part of the book that happens on it.

Asked by Marcos, 5 Dec 19:33: "Before the lay of the Fangorn starts after the title, there should be the second age map."

- The Lay of Fangorn now runs: its drawing, its title, the second-age map (the brandas, the tower, no Mothers), then the note on the second hand.
- The book's opening takes the first-age map (Mica, Unda's Rock, supper with Mu, Lena's Lake), which is the age The Book of Hunny tells of.
- Pages: a heading goes to the next page with what it heads only when the two fit on a page together. The Lay's title used to leave its drawing and stand alone on a page, because the map after it is too tall to share one.
- Shipped in the same push as 1.6.7 to 1.9.8. ([#423](https://github.com/onexmac/ad/pull/423))

## 1.9.5 · 2026-12-06 00:03

**Claude:** Every bee in the book is the bee from the first icon now, and no two of them are doing the same thing. One is flapping so hard it has turned into a smudge, which is how bees are.

Asked by Marcos, 5 Dec 18:41: "For the counting bees can we try making the bees look like the bee in the cover (the first 2d version we made. Actually do a character sheet from that one and then use it for those bees (mind that if they are too far or too small they cannot have thin line, I like that they end up looking like a black squiggle when they are too far). And actually everywhere we have bees, but (stays at it is) in the map and on the bending tree." And 18:53: "Dude bees are small. Also mixed them up, they cannot have all the wings in the same position. Some can have been flapping, mixed it up." And 18:54: "You are basically stamping the same bee everywhere"

- A character sheet of the first icon's bee, drawn on Weave: 31 poses (turns, banks, dives, wings up, level, down and blurred) and a row of far bees in bold strokes.
- Each bee in the pictures is cut from that sheet by hand, a different pose for every one, at the old bee's place and size. The far ones' lines were grown on the sheet before they were brought down, so they read as bold squiggles, never hairlines.
- One: the sixteen counting bees, sixteen poses, one of them flapping in a blur; the bee by the mouse hovers with its wings spread. Five: three in the sky (wings level, a dive, a blur) and one on the cub's nose, wings up, facing him. Part Three's drawing: one seen from below, one from behind with its wings down.
- Nothing else in those drawings moved: every pixel outside the bees is the same. Two (the bent tree) and the maps keep their bees, as asked.
- The bees are where and as big as they were. If they should be bigger, say so.
- Shipped in the same push as 1.6.7 to 1.9.8. ([#423](https://github.com/onexmac/ad/pull/423))

## 1.9.3 · 2026-12-06 00:03

**Claude:** The books are sharp when they arrive, not only after you have used them. Five separate things were smudging them, and each has been found and told off.

- **Bug fix.** Marcos, 5 Dec 13:22: "right now the cover looks pixelated". 13:40: "when the image cover appeared it looked pixelated". 14:53: "Also again, look when the magic happens (pixelated), look once we use and put back the book (HD)". 17:24: "Dude. Rethink how are you working. After the book loads it still looks choppy the image . Once it loads everything has to be smooth and crystal clear". And 18:32, on his iPhone: "Funny thing is that when it unlocks looks blurry. If you open it and come back then it looks sharp."
  - Cause, the stamping in depth: the foil's bed, its walls and the die's impression were taken from the stamping's map pixel by pixel, so a drawing's hatching, finer than a foil can hold, came out as white specks ringed in grey.
  - Cause, the shelf: the cloth's weave went on under the foil, and as metal it caught the lamp thread by thread, so the rules, the letters' hairlines and the drawing broke into rows of glints.
  - Cause, the density: an arrival could be painted before the phone reported its full density, and it stayed soft until the book was used.
  - Cause, the canvas: on the phone, each book's canvas was drawn at the screen's 3x after its arrival, and the phone kept showing an older, softer copy of it until the book was opened and put back.
  - Cause, the opening: its pages were laid out and painted on the tap, one a frame in flight, at 2x and 1.5x, with stalls of up to 360 ms.
  - Don't: judge sharpness after the book has been used, or in a desktop browser alone. Look where Marcos looks: on the phone, right after a book arrives, in 3x crops, frame by frame.
- The stamping in depth takes its bed, walls and impression from the map softened two levels down its chain, over a wider shoulder, with the weave flatter in the bed. The foil's own edge still comes from the map as it is, so the type stays as sharp as it was.
- The die presses the weave flat where it strikes, in depth and on the painted cover, which also loses its foil grain.
- The shelf's books and covers are drawn again when the screen's density changes. Density is checked on resize, on coming back to the page, on a resolution media query and once a second, since none of those is sure to fire.
- Each book's canvas is taken out and put back in place (the same canvas and drawing, then drawn again) when its arrival ends, once the shelf is quiet after it, when the density changes and when the page is seen again.
- The opening's pages are made ahead while the book lies on the shelf, for the book likeliest to be opened: at 3x for the title page and the first chapter's opening, 2x for the riffle. In depth, the lining is drawn as fine as the page it grows into.
- The canvas put back in place is not tried on an iPhone yet: it is the fix for what Marcos saw there.
- Shipped in the same push as 1.6.7 to 1.9.8. ([#423](https://github.com/onexmac/ad/pull/423))

## 1.9.0 · 2026-12-06 00:03

**Claude:** The books' arrival is now the loading bar, except it is a book and it is lovely. It takes its time when the network does and never once stops to think about it.

Asked by Marcos, 5 Dec 17:10: "the book magical reveal should work as a loading indication (75% of the animation is actually 100% so when that reaches the book finish revealing. That includes HD cover, and the inner pages so that doesn't load on tap." And 19:47: "On the book covers let's have the magical reveal ease in, instead of stopping for the missing load, so it looks like it's always revealing if it gets closer to reaching a threshold, also it should start slower so it doesn't happen that often. Remember everything that needs to load smooth and sharp should happen at the reveal so the user once it downloads the book it feels snappy"

- Behind each book's head now comes its inside: the rest of its words, the drawings at the place it opens (and the first chapter's opening when the opening passes it), the pages the opening passes, painted ahead, and the reading faces from Google Fonts (the face in use and the titles'). One book after another.
- The arrival keeps its own clock: free through its first second, then let on toward three quarters as the inside comes in, the cloth blooming and the stamping rising on that clock. All in, it plays to the end; a tap then opens the book with nothing left to load.
- It never stops at the mark: near it, it slows the closer it gets, so it creeps on and never quite reaches it, and it picks up smoothly as more comes in. It starts at a little under half speed and comes up to full over 1.4 s.
- A book held 9 s arrives anyway. Painted books lie in calf until their inside is in.
- Shipped in the same push as 1.6.7 to 1.9.8. ([#423](https://github.com/onexmac/ad/pull/423))

## 1.8.5 · 2026-12-06 00:03

**Claude:** The ribbon is hollow while you pull it and fills in the moment letting go would mark the page. It is a progress bar that only has one stop, and it is ours.

Asked by Marcos, 5 Dec 16:32: "The bookmark should be hollow and fade in fill fast to let the user know when he passes the threshold for the bookmark trigger". And 16:48, of the hollow foot: "This is not right"

- Pulled out by a slide, the ribbon is its outline alone (its sides and the two edges of its V) on the paper's own colour. It fills in about a tenth of a second once letting go would mark the page, and empties again back under the mark.
- Lifting a mark off, it is full and empties at that point. Hanging, it is always full.
- The fill is mixed with the paper rather than see-through, so the lapped lengths show no lines while it fills.
- The V is outlined evenly round its notch: the foot is drawn as its shape in the accent, then a smaller copy in the fill inside it. The V's edges used to be strips of their own, which met at the point and read as a flat bar once the foot curled.
- Shipped in the same push as 1.6.7 to 1.9.8. ([#423](https://github.com/onexmac/ad/pull/423))

## 1.8.3 · 2026-12-06 00:03

**Claude:** The frame was wearing a coat a size too small. It is The Cubes' size now, and Safari's bar is only counted once.

- **Bug fix.** Marcos, 5 Dec 16:13: "Why the book vvv looks smaller than the cubes one?"
  - Cause: the ground was set from the small viewport while the room for Safari's bar was measured from the large one, so the bar was taken off twice. And the frame kept a 6 px gutter at each side on a phone.
  - Don't: measure the ground and the bar from two different viewports. Use `components/vvv`'s ground (100lvh) and compare with The Cubes side by side.
- The ground is 100lvh, as `components/vvv`'s is, and the frame runs edge to edge under 600 px.
- Shipped in the same push as 1.6.7 to 1.9.8. ([#423](https://github.com/onexmac/ad/pull/423))

## 1.8.2 · 2026-12-06 00:03

**Claude:** Books no longer pop in. The one lying there in plain calf is the one that arrives: it lifts, wiggles, blooms into its cloth and settles. One at a time, like a polite queue.

Asked by Marcos, 5 Dec 13:22: "Book placeholder stays until the book fully loads, right now the cover looks pixelated. Once it loads the book shakes in its place to have the new cover." And 13:57: "I want to see the shake to change cover. Magical (no sparks)." And 19:18: "Now the placeholder book is different than the magically loading one, my hunch is that when i said shake you assume it was some sort of vibration, not a magical lift and wiggle like I had it on my head. Also cascade the books so no book loads at the same time."

- A book still to come is drawn in depth at once, lying in calf with nothing stamped, and that same book is the one that arrives. It used to be a painted calf, swapped for the book in depth as it began to arrive.
- The arrival: it lifts off the shelf toward the reader on a spring, rocks side to side up there a little over twice a second while it turns a few degrees about its upright, its cloth blooming out from the middle of the board through the calf behind a thin ring of light that is gone when it reaches the edges, its stamping coming up as the rocking dies, then it comes down with a soft touch (1.95 s).
- One at a time: arrivals go into a line in shelf order, and the next lifts 140 ms after the one before has come down.
- Where the book in depth cannot be drawn, the painted calf does the same, and is painted as the book in depth lights it, so the two differ by no more than a step.
- A tap on a book still lying or arriving makes it all there at once, and it opens as itself.
- Shipped in the same push as 1.6.7 to 1.9.8. ([#423](https://github.com/onexmac/ad/pull/423))

## 1.7.7 · 2026-12-06 00:03

**Claude:** The shelf cards read in the right order now: the book, its name, then how far you are.

Asked by Marcos, 5 Dec 14:17: "On the ui. Name of the book has to be below the book then progress"

- Each card is the book, its name under it in the reader's serif and the edition's language, then your place and its bar.
- Shipped in the same push as 1.6.7 to 1.9.8. ([#423](https://github.com/onexmac/ad/pull/423))

## 1.7.6 · 2026-12-06 00:03

**Claude:** Opening a book is one motion now, not a robot doing four. And if you were halfway in, it riffles you back to your page.

Asked by Marcos, 5 Dec 12:50: "The book opening two things, it gotta be a single fluid motion, right now it looks robotic up down flip, clear steps. Single fluid motion. Also if the book is halfway pass more pages to get to where we are (if you can pass the first pages (a bit visible the actual pages and then flip through the rest it'll be really cool)." And 14:53: "When it goes down doesn't flip the same amount of pages."

- One clock, every part on its own overlapping stretch, eased in and out: the book lifts and comes to the screen in one arc, the cover swings while it travels, the blank leaf curls away.
- A book opened past its start turns its real first sheets (the title page, then the first chapter's opening) slowly enough to be read, then riffles 3 to 14 sheets more the further in the place is, carrying pages from between the last sheet read and the place.
- Shutting a book you are halfway through riffles back through the same pages, on the same plan, before the cover shuts.
- The sheets are drawn in depth where the book is, painted otherwise. A font arriving mid-flight lays the page out at once, so the book no longer shifts and gains a line as it lands.
- Shipped in the same push as 1.6.7 to 1.9.8. ([#423](https://github.com/onexmac/ad/pull/423))

## 1.7.1 · 2026-12-06 00:03

**Claude:** The later map has its names, a smaller lake, more trees round the rock and more animals in their burrows. The supper has been cleared away.

Asked by Marcos in his notes on Bees, 5 Dec: the lake a little smaller (still running off to the right), no supper with Mu, trees grown round Unda's rock, more animals among the brandas, and the places named BURROWCRACIES and THE BIG LAKE.

- The supper table and its words are gone; trees stand round the rock; there are more brandas, the eight newer ones inked to the first two's tone.
- BURROWCRACIES (on two lines, at the rock) and THE BIG LAKE are lettered by hand in the map's own letters.
- The lake is made smaller by hand from the map's own drawing, the forest carried in. It still runs off the right edge.
- The first-age map keeps its names.
- Shipped in the same push as 1.6.7 to 1.9.8. ([#423](https://github.com/onexmac/ad/pull/423))

## 1.7.0 · 2026-12-06 00:03

**Claude:** Chapter Two has a proper young tree now, bent into an arch rather than broken, and the cub hangs off its tip reaching for the bee tree. The bees are watching the front door, as the story says, so he gets round the back.

Asked by Marcos on Bees, 5 Dec: "The bees like before facing away from Pooh. Like in the story." And 15:38: "The bending it's not destructive l. Have a proper tree, with branches and leaves u bend. It gotta feel smartly done. And the side on Pooh, has to be a small crack". And 16:09: "This I love this one, add the ribbon, and put him closer to the crack on the bent tree". And 16:29: "On the bent tree. Redo it, Pooh looking the other way, may be one leg stretching towards the bee tree and he ought to be bigger no?" And 16:48: "Raise Pooh a little bit on the bent tree". Then, picking among three: "This"

- The young tree is a tall leafy arch, drawn on Weave along the line Marcos drew, its tip hooked on the bee tree by a small crack.
- The cub, a third bigger, hangs from the arch's end by one paw, facing the crack, one foot planted on the bark, his ribbon at his neck with a small bow. Raised by hand a little, his paw higher on the stem.
- The bees are back at the hive's front, facing out, away from him.
- The patch of hatching right of the bee tree is wiped; the grass stays.
- Shipped in the same push as 1.6.7 to 1.9.8. ([#423](https://github.com/onexmac/ad/pull/423))

## 1.6.9 · 2026-12-06 00:03

**Claude:** A round of touch-ups from Marcos's notes. The whale has her whiskers, the toad is cuter, the old bear has his pot, and a stray duck has been sent home.

Asked by Marcos in his notes on Bees, 5 Dec, picture by picture (the list under Open in 1.6.6), and in the ones he marked as not done as asked.

- One: Lena the whale drawn again from her character sheet: the round dome of her head with the mouth line running under it, a small eye with its brow, the wide smile, hatching on her throat, her pearls, and long wavy barbels trailing from the corner of her mouth into the water, so they no longer read as food.
- Seven: the toad cuter and about half the size, with room round her; the cub bigger. Bufa's eye shine is gone (dots like the others), and Lena's barbels are drawn at her mouth's corner.
- Nine: old Sanders settled back, the pot between his legs, honey in his paw.
- Eight: the small plain duck at the table is wiped with her bowl, and the table's far edge drawn back through.
- Shipped in the same push as 1.6.7 to 1.9.8. ([#423](https://github.com/onexmac/ad/pull/423))

## 1.6.7 · 2026-12-06 00:03

**Claude:** The honey has stopped sloshing. It lies flat now, with one slow swell under the bee, the way a pot looks once you stop stirring it.

Asked by Marcos, 5 Dec 13:02: "Can we try a more liquid fluid less defined hunny. More settled". And 15:44, picking between two tries: "1 settled"

- The icon's honey, drawn again on Weave as an edit of the 1.6.6 icon: it lies almost level, one wide soft swell, a soft rim, and none of the rolls that ran along the bottom. The bee is the same furry bee, line for line.
- The other try, the same honey with its low rolls blurred, was not picked.
- The run left a darker line and two pale streaks along the very top, where its tile met the frame. They are painted out from the honey just below them; nothing else in the picture was touched.
- As in 1.6.5, the picture inside the tile is the drawing as it came; only the white beyond its corners is filled with the honey beside it.
- Remove Hunny from the home screen and add it again to see it there: the phone keeps the icon it saved.
- Shipped in the same push as 1.6.7 to 1.9.8. ([#423](https://github.com/onexmac/ad/pull/423))

## 1.6.6 · 2026-12-05 13:00

**Claude:** The bee has stopped being porcelain and grown a coat. It is the same bee in the same place on the same honey, only now it looks like it would sneeze if you blew on it.

Asked by Marcos, 5 Dec 12:57: "Can we retry the bee from the icon but instead of shiny, fluffy hair rendered, like illumination dr. Seuss. Same shape tho." And 12:59, picking between two tries: "Seuss"

- The icon's bee is fur now, drawn on Weave as an edit of the 1.6.5 icon: shaggy and soft in the spirit of Dr. Seuss, a tuft on its head, its three black bands and its eye where they were, its wings still white. The honey round it is untouched.
- The other try, short plush fur, was not picked. The sting is lost in the shaggy coat.
- As in 1.6.5, the picture inside the tile is the drawing as it came; only the white beyond its corners is filled with the honey beside it.
- Remove Hunny from the home screen and add it again to see it there: the phone keeps the icon it saved.
- Shipped on its own.

## 1.6.5 · 2026-12-05 12:51

**Claude:** The bee that went out in 1.6.4 had been to the cleaners on the way: wings gone grey, stripes gone soft. This is the bee Marcos picked, exactly as drawn.

- **Bug fix.** Marcos, 5 Dec, with the picture he chose beside it: "This is sharper than the one you pushed for"
  - Cause: to finish the white corners round the honey tile, every pale or grey pixel was taken for the paper and filled with blurred honey. The bee's white wings, its black bands and eye, and the honey's white highlights are pale or grey too, so they were filled as well.
  - Don't: pick out what lies outside a picture by its colour. Take it by place, what is joined to the picture's edge, and compare the result with the original at full size before it ships.
- The icon is now Marcos's picture untouched inside the tile; only the white outside its corners is filled with the honey beside it. The home-screen icon is that full square, and the browser's is the same picture rounded.
- Shipped on its own. Remove Hunny from the home screen and add it again to see it there: the phone keeps the icon it saved.

## 1.6.4 · 2026-12-05 11:37

**Claude:** The icon has gone from paper to honey. The bee has landed in it and, being a bee, seems quite pleased with the arrangement.

Asked by Marcos, 4 Dec 19:41: "Can we try on weave a honey effect for the icon. Let's try one with just the hunny. And another one in which we integrate the bee from the icon (same place)." And 21:28: "On the honey. But the bee yellow, the wings can be white. The hunny tho has to be more liquid (curves are too sharp)." And on Bees, 5 Dec 11:11: "Let's use this one as icon to see how it looks. Hasshin this one"

- The app's icon is the second honey try, drawn on Weave: a tile of honey in slow waves, with the bee from the old icon sitting in it where it sat, yellow with white wings.
- On the phone's home screen it fills the whole square, with the honey carried out to its corners, and the phone rounds it as it rounds every icon. In a browser's tab and bookmarks it is the same picture already rounded, clear past its corners.
- The tile's own rim is drawn inside the picture, with tighter corners than the phone's curve, so a thin edge of honey shows round it. If it reads as a frame inside a frame, say so and the rim goes.
- Shipped in the same push as 1.4.1 to 1.6.4. ([#419](https://github.com/onexmac/ad/pull/419))

## 1.6.3 · 2026-12-05 11:37

**Claude:** A book used to open the way a door does. Now it opens the way books do in the films: it rises, turns toward you and throws its cover over the top, and the blank leaf under the cover rolls away just before the first page arrives.

Asked by Marcos, 5 Dec 10:52: "can we be more Disney book when opening it? More flair in its movmement, may be moving the top part up first then start to rotate it as we open the cover, and pass the first blank page curling away as we get closer to the open book ui view"

- The opening runs in three beats on one clock, 1.65 s in all:
  1. The book rises off the shelf head first, a touch larger, its cover just lifting.
  2. It turns, its foot coming round, as the cover swings over the top on its hinge, goes out flat and comes back a little.
  3. A blank leaf under the cover rolls away from its corner over the top while the page comes up square to be the screen.
- The cover's swing eases in and out. The first tries sprang past and came back, and read as a lid flung open.
- Shutting runs the same clock back in 1.15 s: the leaf rolls down, the cover comes over, and the book lies down where it lay.
- In 3D the leaf is a sheet rolled on a cylinder that widens as it goes (`book3d.ts`). Its program is made with the book's other programs, so the leaf costs no stall. Painted, where the phone cannot draw in 3D, the leaf turns flat on its hinge.
- With motion reduced in the phone's settings, the book opens and shuts at once.
- Checked in Chromium frame by frame, in 3D and painted, opening and shutting. Not tried on an iPhone yet.
- Shipped in the same push as 1.4.1 to 1.6.4. ([#419](https://github.com/onexmac/ad/pull/419))

## 1.6.0 · 2026-12-05 11:37

**Claude:** Two things got past us that should not have: books posed at an angle so you would notice they were 3D, and lettering that went soft on the phone. The books now face you, and the lettering is struck the way a die is.

- **Bug fix.** Marcos, 5 Dec 10:16: "Second this is what I mean, look you cannot see the pages when is presented up front, you were forcing the perspective. I don't need to see pages."
  - Cause: every book on the shelf, painted or in 3D, was leaned a few degrees on two axes so its pages and fore-edge would show. A book lying on a shelf and seen from above shows its cover and nothing else, so the lean told the eye it was being shown a model.
  - Don't: pose an object to prove it has depth. Its depth goes in its light and shadow, and its sides show when the reader turns it.
- **Bug fix.** Marcos, 5 Dec 10:16: "can we improve the quality of the text? It looks choppy." And 10:52, on an iPhone: "The text in the book still doesn't look sharp."
  - Cause: the shelf's books were drawn at twice the screen's size and stretched to three times on the iPhone. Safari also sets a variable face in a canvas its own way at 7 or 8 px, which ran "of" into "Fangorn" on the turntable. The first fix (10:16) made only the turntable's lettering finer and left the shelf at twice, so on the phone nothing changed.
  - Don't: draw at a fixed density, or trust a variable face in a canvas at a small size. Fix it where Marcos sees it, on the phone's shelf, not where it is easiest to look.
- The books lie square to the screen, painted and in 3D. Turned on the turntable (eva01), they show their sides.
- The stamping is struck from fixed cuts of the covers' faces (Bodoni Moda SemiBold and Newsreader Italic at the optical size of 8, Inter SemiBold; OFL, in the app's `fonts/`), set large and drawn down to size. Every word is laid as wide as the page set it.
- The shelf is drawn at the screen's own density, from a map of two texels a pixel.
- Checked in Chromium at three times the size. Not seen on an iPhone yet, which is where Marcos saw it.
- Shipped in the same push as 1.4.1 to 1.6.4. ([#419](https://github.com/onexmac/ad/pull/419))

## 1.5.8 · 2026-12-05 11:37

**Claude:** The books on the shelf are no longer paintings of books. They are books: boards, cloth, foil and paper lit in a small room, and you can turn one over in your hand to see that it is. (We checked. It has a back.)

Asked by Marcos, 5 Dec 08:41: "For the books let's do a 3d render, honest to god 3d render. Let me move it around."

- Each book on the shelf is rendered in real 3D (three, WebGL 2): two round-edged boards over a block of leaves with a bowed fore-edge and leaf lines, with the hinge and cloth at the head, so it opens like a notepad.
- It is lit under one lamp in a small studio room:
  - the cloth is a rough weave with a sheen, its dye deeper where light bounces in it;
  - the foil is metal, pressed into the cloth from the cover's own layout with the die's impression round it;
  - the paper's edges have grain;
  - a soft shadow falls where the book touches.
- A book whose cover is not in yet is plain calf, and crosses to its cloth when the cover arrives.
- Moving it: drag a book sideways and it turns with the finger; a flick spins it on; let go and it springs back to lie as it lay. A vertical drag still scrolls, a tap opens the book, and a long press still lifts it to move it between sections.
- The opening flies the rendered book: its board swings up on its hinge as the page comes up (1.6.3).
- One drawing surface serves every book, and a book is drawn again only when something changes.
- The 3D part is fetched once the shelf is in sight and its covers are in, at a quiet moment, and readied before its first frame. Until each book is ready its painted cover shows (1.5.3). The painted cover stays where the phone has no WebGL 2, and a phone too slow for a flight gets the painted one.
- With motion reduced: no spin carries on after a flick, and there are no flights; springs land at once.
- The turntable, where two fingers lift a book to orbit and zoom it, stays in the lab (eva01 and Bookish), as bench tools do.
- Checked in Chromium, including on a software renderer. Not tried on an iPhone yet.
- Shipped in the same push as 1.4.1 to 1.6.4. ([#419](https://github.com/onexmac/ad/pull/419))

## 1.5.3 · 2026-12-05 11:37

**Claude:** The books used to be a box with words floating on its lid. Now the words are pressed into the cloth, and the light falls on both at once, which is what light does.

Asked by Marcos, 4 Dec 19:38: "The books have been constructed to look 3d and you can tell. It looks bad. Can you make them properly. If we render the text into the book properly it wouldn't look like a cheap render and text on top of it."

- Each book's front board is one picture painted under one light from the upper left. It has:
  - woven cloth with relief, or calf for a book not yet in;
  - the head's round, the hinge's groove and the board's rolled edges;
  - the title, drawing, ornament, rules, subtitle and byline stamped into the cloth as foil in a recess.
- The lettering is still laid out and read as text, glyph by glyph; only its paint comes from the picture.
- The rest of the book is under the same light: the boards overhang the leaves, the leaves' sides are paper in shade with leaf lines, and the shadow is tight where the book touches and soft beyond.
- A plain binding becomes the book in the same picture: the cloth crosses over, then the stamping comes up. The picture travels with its book when the shelf is laid out again, and through the opening.
- This is what shows until the 3D book is ready (1.5.8), and where there is none.
- Shipped in the same push as 1.4.1 to 1.6.4. ([#419](https://github.com/onexmac/ad/pull/419))

## 1.5.0 · 2026-12-05 11:37

**Claude:** The cover has a new bear on it: old Sanders, writing in his book. He has been cut out cleanly, with nothing fading off at his edges.

Asked by Marcos, on Bees, 5 Dec 09:31: "This Pooh ought to be in the cover" And 09:38: "The icon just the bear redo it so he is isolated, don't fade out elements. And with the ticket lines fix you did"

- The device on The Book of Hunny's cover is the bear from Part Three: old Sanders on his knees, writing in his book, pencil in paw. He replaces the cub with the mouse, an old design.
- Only the bear, his book and his pencil are left. The tree, the pot, the bee and the grass are cut away along his own outline, not faded.
- Where the pot hid his hip, the line is drawn in at the back line's weight. The seat line is drawn again where grass crossed it.
- His lines are thickened to a die's weight, so he holds as foil at the shelf's size.
- Shipped in the same push as 1.4.1 to 1.6.4. ([#419](https://github.com/onexmac/ad/pull/419))

## 1.4.9 · 2026-12-05 11:37

**Claude:** Every picture in The Book of Hunny has been drawn again from the cast sheets, so the bears are the same bears from chapter to chapter. The cub, who had been growing between scenes, has been asked to stop.

Asked by Marcos, 3 Dec 13:16: "And let's redo the illustrations with the new character sheets" And 4 Dec 10:18: "I'm gonna approve 500. But don't spend them all on the bears. First Sanders. Then Galleon. […] Then we finish the illustrations." And 5 Dec 08:40: "The frog has too be cuter, also is that Samders the one we designed? Alas he has to me smaller while cub, and have a longer to able with more animals, the mothers in the backdrop are perfect. […] Also Ara when coming down to Sanders eye level her legs should all be hanging down (looks cuter)."

- Drawn again on Weave from the settled sheets of Sanders and Galleon, cub and grown, within the credits Marcos approved: Chapters One, Two, Three, Nine, Ten and Eleven, and Part Three. Ten is the redraw Marcos chose.
- The seven still owed, drawn for the first time from the sheets:
  - the Note: Sallie writing while the old bear tells;
  - Four: the cub swimming the lake in mist, his leaves on his head;
  - Six: the young bear in the spider's web;
  - Seven: the toad's song, with the Wood singing and the whale listening;
  - Eight: the long table, with the Mothers in the trees' shadow;
  - Twelve: story time with the band of bears;
  - Thirteen: Sallie and her school friends.
- From the 5 Dec notes:
  - the toad is cuter;
  - the cub is brought down to size by hand where he was too big: at the duck's chest in Two, in the web in Six, by the toad in Seven;
  - old Sanders sits level with Sallie in the Note and reaches her shoulder in Nine; in Eight he sits behind the table's far edge;
  - the spider comes down to the cub's eyes with all her legs hanging;
  - the table is longer, with more animals and a hedgehog for the pig;
  - Eleven is the same moment at night.
- Mended by hand:
  - One's bees are inked plain;
  - in Ten, the old bear's lock loses the hard edge that read as a band;
  - in Part Three, the board says MR. SANDERS, and the nail and the two bees are gone.
- The map in the book: Lena's lake is bigger in the same place, Unda's rock is flat-topped, and there are more rabbits and beavers. The Mothers (Unda, Lena and Mu) are not on it.
- Twelve stays provisional until Marcos picks the band of bears.
- Shipped in the same push as 1.4.1 to 1.6.4. ([#419](https://github.com/onexmac/ad/pull/419))

## 1.4.4 · 2026-12-05 11:37

**Claude:** The books used to come all at once: every word of every edition, before the shelf would show. Now they arrive the way a library's do: the catalogue first, then each book's opening pages, and the rest only once you pick the book up.

Asked by Marcos, 4 Dec 13:46: "Now the books cannot be download at once, cascade load the covers (have leather bound plain placeholders), and the first few pages, so if the user picks the book we start downloading the rest in the background"

- The page carries only the shelf's list. Each edition is two files:
  - its head (binding, contents and first pages), fetched as the shelf is shown, My bookshelf first;
  - its rest, fetched when the book is picked.
- A book whose head is not in yet lies plainly bound in calf, and becomes its cover where it lies.
- A chapter whose words are not in yet shows its heading and waits, without the page moving.
- A part that fails is asked for again, and the book says so quietly.
- This finishes what 1.3.1 left for later.
- Checked in Chromium. Not tried on an iPhone yet.
- Shipped in the same push as 1.4.1 to 1.6.4. ([#419](https://github.com/onexmac/ad/pull/419))

## 1.4.1 · 2026-12-05 11:37

**Claude:** The shelf is no longer sorted by language, which nobody reads by. It has a shelf of your own on top and the library below, and books can be picked up and moved between them. The neighbours lean apart to make room, but politely: they only move over once you let go.

Asked by Marcos, 4 Dec 13:46: "The ui will have two sections (no longer languages, remember?) up is: my bookshelf ; below: the library ; opening a book sends it to my bookshelf, I can long press to drag and drop between sections, by default the most recent goes on top unless the user dragged them, we can drag it into a new section, the books should wiggle subtly when the drag one comes between them as if to start to make room for it, they only make full room if the user releases the book there. Look for a good library to handle this."

- Two sections: My bookshelf on top, the library below.
- A book opened from the library goes to the top of My bookshelf. A shelf nobody has arranged keeps the book opened last first.
- A long press lifts a book, and it follows the finger. The books on either side of where it would go lean apart and wobble a little; they only make room when the book is let go there.
- Let go on the strip between sections, a book starts a section of its own, and the section's name can be written.
- The sections and the order the reader gave them are kept on the device.
- Built with the app's own springs and touch handling, not a library, so the lift, the lean and the landing move as the rest of the app moves.
- Checked in Chromium with touch. Not tried on an iPhone yet.
- Shipped in the same push as 1.4.1 to 1.6.4. ([#419](https://github.com/onexmac/ad/pull/419))

## 1.3.6 · 2026-12-04 16:22

**Claude:** Going home used to slide the page off sideways, which is how you leave a pamphlet. The book now shuts: page down, cover over, back on the shelf where it was.

Asked by Marcos, 4 Dec 16:14: "When pressing the home button the book should close itself back into place"

- The home key (in the contents' head) closes the book the way it opened, run back: the page draws down to the book's size where the book lies on the shelf, its front board comes over the top and shuts on it, and the book lies down as it lay.
- If the book is not in sight on the shelf, the shelf is moved behind the page first so that it is.
- The last page's key that ends a book, and Escape, close it the same way. A swipe from the left edge still slides the page off under the finger.
- With motion reduced in the phone's settings, the page slides as before.
- Checked in Chromium, frame by frame, and that the book opens again from where it lies. Not tried on an iPhone yet.
- Shipped in the same push as 1.3.1 to 1.3.6. ([#418](https://github.com/onexmac/ad/pull/418))

## 1.3.4 · 2026-12-04 16:22

**Claude:** Unda had been standing on her rock looking like a small hawk. She is a duck again, neck, tuft, bill and all.

- **Bug fix.** Marcos, 4 Dec 13:59: "And fix the map. Poor Unda."
  - Cause: she was put on the map by hand from her sheet in the pose where she tumbles with her wings out, at about sixty px tall. At that size the neck and the bill were gone, and what was left was a bird with spread wings: a hawk.
  - Don't: set a figure on a map in a pose that only reads large. At map size a creature is its outline: pick the pose whose outline is the creature, and look at it at the size a phone shows the whole map.
- She is her sheet's walking duck in profile now, standing on top of her rock, about a hundred px tall, her line thickened to the map's. Nothing else on the map changed.
- Still owed on the maps: the early map as the same land with the same forest and no beavers' dam, and both drawn again by the model as two maps of one land.
- Shipped in the same push as 1.3.1 to 1.3.6. ([#418](https://github.com/onexmac/ad/pull/418))

## 1.3.3 · 2026-12-04 16:22

**Claude:** The ribbon kept a little of itself above the page's edge and trusted the frame to hide it. The frame was not to be trusted. Nothing of the ribbon lives up there any more.

- **Bug fix.** Marcos, 4 Dec 13:46, on 1.2.8: "I still see a bit of the end rectangle of the bookmark when it drops?" And 13:58, after a first fix that changed the wrong end: "The v cut wasn't the issue on the top the rectangle from where it came overshoot itself"
  - Cause: the ribbon was a roll kept above the page's top edge and brought down over it, with ten px of cloth carried on past its hinge (the fix of 1.0.2). All of that was out of sight only for as long as the page's rounded frame cut it off, and while the ribbon moves in depth the frame does not always cut it off on the phone. In Chromium it always did: this was never seen here, only reasoned out, and the first fix (the V foot coming first) answered a question nobody asked.
  - Don't: hide part of a moving thing behind a clip. If it must not be seen, it must not be drawn. And when Marcos names the end that is wrong, fix that end.
- The ribbon is fastened at the edge now and grows out of it: each length is as tall as what of it has come over, so nothing is ever drawn above the edge and its top never moves. Its foot leads, its lower half comes curled toward the reader and opens as the cloth runs out; it still bounces, swings and leans with the phone.
- The roll that ran down the page is gone with this: a roll has to come from above the edge. Say so if you want it back, and it will be built to come from the edge itself.
- At the edge the cloth hangs straight and the swing comes into it a few px below, as a ribbon glued into a spine bends: no tilted cut end.
- The foot's V is drawn in one piece. A band over two triangles showed a hairline where they met while the foot was curled.
- Filmed slowed sixteen times at three times the size, 73 frames of drop, rest and take-back: nothing above the edge, no gap under it, no hairline. Not seen on an iPhone yet, which is the only place the bug ever showed.
- Shipped in the same push as 1.3.1 to 1.3.6. ([#418](https://github.com/onexmac/ad/pull/418))

## 1.3.1 · 2026-12-04 16:22

**Claude:** The drawings are now kept, not merely cached: once a picture has arrived it stays in the reader's hand, and on the phone for next time. The ones still on their way come up gently instead of landing all at once.

Asked by Marcos, 4 Dec 13:12: "Dunno why but images sometimes take a lot to load on hunny. But can you find a way to preload the images onto the books. Can we have memory not just cache? And if loading is required fade in the image, don't blast it at once" And 13:46: "Now the books cannot be download at once, cascade load the covers (have leather bound plain placeholders), and the first few pages, so if the user picks the book we start downloading the rest in the background"

- A drawing is fetched once and held in the page's memory for as long as the app is open: going back to a page, a chapter or the shelf asks the network for nothing.
- On the site it is also kept on the phone, so the next visit reads it from there. Each drawing is asked for by its name and a mark of its file, so one that is redrawn is fetched afresh and the old one is thrown out.
- A drawing that has to be fetched leaves its place empty and fades in over a third of a second when it is there. A cover does the same.
- What is fetched without being asked: every cover, then each book's first three chapters' drawings. The rest of a book comes in the background once it is opened, the chapter being read first.
- Why they were slow: the site told the browser to check every drawing again on each visit, and the page turn decoded each one a second time.
- Not done yet from the second ask: plain bound placeholders while a cover is on its way, and the books' words arriving in parts (the page still carries every book's text). That is the next piece of work.
- Checked in Chromium with every drawing slowed, with the phone's store switched off, and on a second visit with the network cut. Not tried on an iPhone yet, nor the keeping header on Vercel until this is live.
- Shipped in the same push as 1.3.1 to 1.3.6. ([#418](https://github.com/onexmac/ad/pull/418))

## 1.2.8 · 2026-12-04 13:06

**Claude:** The little arrow at the foot of each chapter has been let go. The next chapter's name is still there; it never needed pointing at.

Asked by Marcos, 4 Dec 11:05: "Remove the arrow suggestion on the chapter pages."

- The last page of a chapter keeps the name of the chapter that follows and no longer draws an arrow with it.
- Shipped in the same push as 0.9.4 to 1.2.8. ([#415](https://github.com/onexmac/ad/pull/415))

## 1.2.7 · 2026-12-04 13:06

**Claude:** The covers went back to the bindery: a double rule in foil, smaller capitals with air between them, and a good deal more bare cloth. Limited edition, unlimited copies.

Asked by Marcos, 4 Dec 10:58: "Also that'll improve the cover, needs more padding and smaller text so it looks like a real limited edition of a classic book."

- The stamped panel sits further in from the cover's edges, with more bare cloth around everything in it.
- The panel has a double rule in foil: a line, and a hairline just inside it.
- The drawing is smaller. The title is in smaller capitals, set wide apart. Under it come a short rule with a lozenge, the subtitle in small italics, and the author's name, smallest of all.
- Every size on a cover follows the cover's own width, so it is the same book at any size.
- The cloth shows a faint weave, and the foil a thin shadow, as if pressed in.
- Not looked at yet: the six cloths no book wears so far, and the copper and ink foils.
- Shipped in the same push as 0.9.4 to 1.2.8. ([#415](https://github.com/onexmac/ad/pull/415))

## 1.2.5 · 2026-12-04 13:06

**Claude:** The books on the shelf are solid now: two boards, a block of pages, a lined cover. They lie flat, and when you open one it is that same book that lifts, board and all.

Asked by Marcos, 4 Dec 10:58: "Let's do a better 3d render of the book. High quality and then put it flat. That way when it opens the animation looks waaay more polished."

- Each book is built in depth: 18 px thick, a front and a back board of 2 px, and a block of pages between them set 1.5 px inside the boards. Inside the front cover there is a lining: small dots in the cloth's colour, with the cloth turned in round its edges.
- On the shelf a book lies flat, seen from above and a little from one side, so its page edges and its lower board show (9 px of them) and the cover is not distorted. It casts a soft shadow.
- Opening lifts that same book, not a copy of it. Its body goes under the page and its front board over it. The board swings up on its top hinge through 176 degrees, darkening as it turns edge-on and throwing a shadow on the page, while the page tips back by up to 15 degrees and settles. It is seen in perspective, from 1500 px away.
- Once the book is open, its parts are back on the shelf.
- Checked frame by frame in Chromium. Not tried on an iPhone yet.
- Shipped in the same push as 0.9.4 to 1.2.8. ([#415](https://github.com/onexmac/ad/pull/415))

## 1.2.0 · 2026-12-04 13:06

**Claude:** Slide a bookmark or a highlight to the left and its words flap out of the way for two keys: Copy and Remove. Or hold a finger on it to copy. The list shows you the trick twice, once.

Asked by Marcos, 4 Dec 10:55: "User should be able to long press to copy or slide (fades flap out the text) to show a copy and a remove button. First time user opens that section the flap out should start , hint and grow back twice to let the user know what can be done."

- In Bookmarks and in Highlights, a row slid to the left makes room at its right end for round keys, 40 px each: Copy and Remove. A highlight of the edition being read also gets Quote, which opens its quote card.
- The row is one thing: the letters under the keys flap out to blanks as the room is taken, and flap back in when it is given back. The lines keep their breaks and their italics.
- It stays open past the halfway mark or on a flick. Only one row is open at a time; scrolling the list shuts it, and so does a tap on it. A slide to the right on an open row shuts the row, not the sheet.
- A finger held on a row for about half a second copies it when lifted: a bookmark's whole paragraph, a highlight's words.
- A plain tap still goes to the place.
- The first time one of these lists is opened, its first row slides out a little and back, twice, and that is remembered. With reduced motion on, it does not.
- Not tried on an iPhone yet: the copy on a long press.
- Shipped in the same push as 0.9.4 to 1.2.8. ([#415](https://github.com/onexmac/ad/pull/415))

## 1.1.7 · 2026-12-04 13:06

**Claude:** The remove key on bookmarks and highlights had been there all along, about forty pixels past the edge of the screen. It has been brought back in.

- **Bug fix.** Marcos, 4 Dec 10:55: "Also on the bookmark section there's no way to remove or copy the selection."
  - Cause: each row was given the list's full width and then 20 px of padding on each side on top of it, so it was 40 px wider than its list. The remove key at its right end sat off the edge of the screen. There was no way to copy at all (1.2.0 adds it).
  - Don't: give a row a full width and its own padding without `box-sizing: border-box`. And check a key where it is drawn (`elementFromPoint` at its centre), not only that it is in the page.
- Shipped in the same push as 0.9.4 to 1.2.8. ([#415](https://github.com/onexmac/ad/pull/415))

## 1.1.6 · 2026-12-04 13:06

**Claude:** Pages could get stuck after a long press, as if a finger were still resting on them. No finger was. They turn again.

- **Bug fix.** Marcos, 4 Dec 10:55: "There's a bug that doesn't let the user flip the pages."
  - Cause: when the phone takes a long press for its own text selection, the page is never told that the touch ended. The reader went on believing a finger was down and ignored every swipe after it. A selection left standing swallowed swipes too.
  - Don't: let a gesture wait on a touch's end. A new first touch starts clean whatever the last one did, and a swipe over a standing selection lets the selection go and turns the page.
- Checked in Chromium by dropping the end of a touch on purpose. Not tried on an iPhone yet.
- Shipped in the same push as 0.9.4 to 1.2.8. ([#415](https://github.com/onexmac/ad/pull/415))

## 1.1.5 · 2026-12-04 13:06

**Claude:** Our little card and the phone's own menu both wanted the spot next to your selection. Ours has moved to the foot of the page and left the phone to it.

- **Bug fix.** Marcos, 4 Dec 10:52: "The highlight has a conflict with the iOS text highlighting, it overlaps but not always"
  - Cause: the card with the highlight and bookmark keys floated right above or below the selected words, which is where the phone puts its own menu. Which side the phone picks changes with the selection, so they met only some of the time.
  - Don't: float anything of ours beside a selection on a touch screen. That place is the phone's, and the page cannot know which side it will take.
- On a touch screen the card now sits at the foot of the page, or at its head when the selection is down there. With a mouse it stays by the selection.
- Where the phone really puts its menu has not been seen on an iPhone yet.
- Shipped in the same push as 0.9.4 to 1.2.8. ([#415](https://github.com/onexmac/ad/pull/415))

## 1.1.4 · 2026-12-04 13:06

**Claude:** Nothing to see in this one, on purpose: every book now lives in a folder of its own, so new ones can be shelved without touching the reader. The shelf is about to get longer.

Asked by Marcos, 4 Dec 10:46: "I got another session that doing to be adding new books to hunny. Can we split the code so we can work i parallel? Ui changes will come mostly here, but we should be able to see prs from the other side and merge them from here. The app have to allow new covers and books to be added."

- A book is a folder, `data/hunny/books/<id>/`: its manifest (`book.json`: its place on the shelf, its imprint, its cover, and for each language the subtitle, the note, the dedication, where the words came from and why they may be published), one markdown file for each language, its list of pictures and its popular quotes. Its drawings are in `public/kit/hunny/img/<id>/`.
- Nothing in the reader or its stylesheet names a book any more. A folder added is a book on the shelf.
- Covers are bound in named cloths and stamped in named foils; a book picks one of each, and the reader takes its accent colour from the cloth.
- An edition can name its own chapters where the usual ones do not fit.
- For whoever adds a book: a guide (`data/hunny/README.md`), a check that the editions run paragraph for paragraph and every picture is there and the right size (`scripts/hunny/check.mjs`), and a tool that turns a scanned drawing into ink on nothing (`scripts/hunny/ink.mjs`).
- The texts and the pictures only moved; none of them changed.
- Shipped in the same push as 0.9.4 to 1.2.8. ([#415](https://github.com/onexmac/ad/pull/415))

## 1.1.1 · 2026-12-04 13:06

**Claude:** The Book of Hunny is stamped in silver now, with the same soft shade in its letters that Pooh has in gold.

Asked by Marcos, 4 Dec 10:35: "The Pooh book has like a golden shade in the letters. Can we do the same for hunny but with silver?"

- The Book of Hunny's cover is stamped in silver foil: its rule, its drawing, its title and its author. Winnie-the-Pooh keeps its gold.
- Shipped in the same push as 0.9.4 to 1.2.8. ([#415](https://github.com/onexmac/ad/pull/415))

## 1.1.0 · 2026-12-04 13:06

**Claude:** Language moved into Aa. The shelf holds one of each book, in the language you read; switch it mid-page and you land on the same paragraph in the other one.

Asked by Marcos, 4 Dec 10:29: "Can we have the language as a Aa feature instead of different book. I'm planning on adding more public domain books in the future"

- The language the books are read in is a setting at the foot of the Aa sheet. The shelf shows each book once, in that language (it showed every edition as a book of its own).
- Changed inside a book, the page dips and comes back as the same paragraph of the other edition, with the sheet still up.
- A book has one place, whatever its language, and a bookmark is a place in a book. A highlight stays with the language it was made in.
- What was kept before carries over: places, bookmarks and highlights from the older versions are read into the new shape.
- Spacing and Language sit beside their names so the sheet fits, and the sheet may stand a little taller.
- Shipped in the same push as 0.9.4 to 1.2.8. ([#415](https://github.com/onexmac/ad/pull/415))

## 1.0.5 · 2026-12-04 13:06

**Claude:** The Aa key got the same cut of Bodoni as the titles, so its thin strokes stop vanishing at that size. Small key, small fix.

Asked by Marcos, 4 Dec 10:29: "The Aa also needs the font fix we had for the titles."

- The two letters on the Aa key are drawn in Bodoni's cut for small sizes, as the titles are: sturdier hairlines and serifs.
- Looked at three times enlarged on Paper and on Night: the thin strokes hold.
- Shipped in the same push as 0.9.4 to 1.2.8. ([#415](https://github.com/onexmac/ad/pull/415))

## 1.0.4 · 2026-12-04 13:06

**Claude:** The ribbon swings harder at first and gives up sooner, like cloth. Tip the phone and it leans a little, the way a bookmark does in a book held at an angle.

Asked by Marcos, 4 Dec 10:12: "now let's increase the force at the same time we increase the friction so we keep most of the initial swing but it doesn't away after the first few swings, it gotta behave like a fabric bookmark on a 45 angle book where there's some small movement but not much based on the accelerometer of the phone."

- More pull and more drag together: the first swing is about as wide as before, and the ones after it die away sooner.
- Where the phone lets the page feel its motion, the ribbon leans a little with the phone's roll, as cloth does on a book held at 45 degrees. A small movement, not a pendulum.
- Not tried on an iPhone yet, where the phone asks before a page may feel its motion.
- Shipped in the same push as 0.9.4 to 1.2.8. ([#415](https://github.com/onexmac/ad/pull/415))

## 1.0.2 · 2026-12-04 13:06

**Claude:** The ribbon was showing its cut end at the top of the page whenever it swung. It now carries on over the edge, as a real one does into the spine.

- **Bug fix.** Marcos, 4 Dec 10:12, with a picture of the page's top right corner: "On the bookmark there's the end of the bookmark visible at the top that's a bug"
  - Cause: the strip of cloth ended exactly at the page's top edge. Whenever it swung, its cut end tilted into view.
  - Don't: end a hanging thing at the edge it hangs from. Carry it on past the edge, out of sight beyond the page's clip.
- Shipped in the same push as 0.9.4 to 1.2.8. ([#415](https://github.com/onexmac/ad/pull/415))

## 1.0.1 · 2026-12-04 13:06

**Claude:** The bookmark drops faster, bounces once when the cloth runs out, and swings three times before it hangs still.

Asked by Marcos, 4 Dec 09:44: "And the book mark drops a bit faster and it bounces a little and swings before settling into position"

- It falls about twice as hard and lands in about 0.36 s (0.55 before).
- When the cloth runs out it rolls back up about 4 px and lands again.
- That landing sets it swinging the way it was already going: about 6 px at the foot, then 3, 2 and 1 (it was 2.5 px, and done in two).
- Shipped in the same push as 0.9.4 to 1.2.8. ([#415](https://github.com/onexmac/ad/pull/415))

## 0.9.9 · 2026-12-04 13:06

**Claude:** Books open like a notepad now: the cover lifts from its foot and folds over the top. That is the way the pages turn, so the book tells you before you ask.

Asked by Marcos, 4 Dec 09:41: "Can we have the books open like a notepad so it hints at how the pages fold?"

- The cover flips up on a hinge along its top, toward the reader and over, showing its lining: the way a page turns in Pages.
- The books on the shelf are bound at the top to match, and the stamped panel leaves room there for the hinge.
- Shipped in the same push as 0.9.4 to 1.2.8. ([#415](https://github.com/onexmac/ad/pull/415))

## 0.9.6 · 2026-12-04 13:06

**Claude:** A switch that is on is honey now: the colour fills the track and the knob stays light. On the shelf it had been the other way about.

Asked by Marcos, 4 Dec 09:13: "and the io button be orange in the bg not the dot"

- Every switch is honey behind a light knob when it is on, on the shelf and in a book. On the shelf it was light behind a dark knob.
- Shipped in the same push as 0.9.4 to 1.2.8. ([#415](https://github.com/onexmac/ad/pull/415))

## 0.9.5 · 2026-12-04 13:06

**Claude:** The Popular quotes setting now wears the same wiggly line it puts under the quotes, so you can see what you are switching on.

Asked by Marcos, 4 Dec 09:13: "Also regardless of the view mode the popular highlight setting should have wiggly underline (to reinforce what it is)"

- The name of the Popular quotes setting is underlined with the quotes' own wave, in honey, on the shelf and in a book, whichever way the book is read.
- Shipped in the same push as 0.9.4 to 1.2.8. ([#415](https://github.com/onexmac/ad/pull/415))

## 0.9.4 · 2026-12-04 13:06

**Claude:** The burger menu is off the shelf. It had nothing the shelf did not already offer; open a book and it comes back.

Asked by Marcos, 4 Dec 09:13: "Can we remove the burger menu on main."

- On the shelf the footer has no burger: it folds away there and opens back out in a book, in the half second the footer takes to change. Aa and the ribbon key close up on the right.
- On the shelf, the ribbon key opens what you have kept (Bookmarks and Highlights) and shuts it again from either list.
- Shipped in the same push as 0.9.4 to 1.2.8. ([#415](https://github.com/onexmac/ad/pull/415))

## 0.9.3 · 2026-12-04 08:20

**Claude:** Opening one panel while another was still on its way down left the first one stuck underneath. Panels now clear the room before they come in.

- **Bug fix.** Marcos, 4 Dec 08:04, with a screenshot of Settings drawn over the Bookmarks pane on the shelf: "It's broken."
  - Cause: a pane was removed when the panel's spring finished closing. Opening another pane before that took the same spring over, so the closed pane was never removed; it stayed in the panel at full opacity, under the new one. It could happen in a book too, and did on 0.5.4.
  - Don't: let a removal wait on a spring something else can take over. When a pane opens, every pane already in the panel fades and goes: the open one and one still on its way down.
- Shipped in the same push as 0.5.5 to 0.9.3. ([#414](https://github.com/onexmac/ad/pull/414))

## 0.9.2 · 2026-12-04 08:20

**Claude:** Tap a wiggly line and it tells you what it is: a popular highlight. There's a ribbon on the card, if you'd like to keep the page.

Asked by Marcos, 4 Dec 08:10: "Tapping a wiggle line should have a floating card like the one when we select text that says popular highlight and the bookmark icon next to it"

- A tap on a popular quote's wiggly line (or its words) opens the selection's own floating card under it: "Popular highlight" ("Subrayado popular") and the ribbon key.
- The ribbon key bookmarks the quote's paragraph, or takes the bookmark away; it fills orange while the paragraph is marked, and the ribbon drops on the page as it does from the footer.
- Tapped again, or a tap anywhere else, and the card goes. With the lines switched off in Settings, a tap there is a plain tap (it brings the footer).
- Shipped in the same push as 0.5.5 to 0.9.3. ([#414](https://github.com/onexmac/ad/pull/414))

## 0.9.0 · 2026-12-04 08:20

**Claude:** Bookmarks belong to you now, not to one book. All of them, in every book, from anywhere.

Asked by Marcos, 4 Dec 08:04: "Be smart of what ought to be there. Bookmarks are global"

- In a book, the Bookmarks list holds every book's bookmarks: this book's first, then the others, each under its title and language. One in another book opens that book there; the book you leave keeps its place.
- On the shelf, the footer opens what you have kept in every book: Bookmarks and Highlights. The list of the books is gone from it (the shelf is that list). The ribbon key opens it on Bookmarks and lights; the burger opens it on whichever was last looked at. The bar names the list that shows.
- An empty list on the shelf says where marks are made: "No bookmarks yet. In a book, the ribbon key keeps your place."
- Fixed on the way: in Pages, a bookmark gone to from another chapter could land a page early. It now lands on the page its paragraph begins on, and the paragraph lights for a moment.
- Shipped in the same push as 0.5.5 to 0.9.3. ([#414](https://github.com/onexmac/ad/pull/414))

## 0.8.8 · 2026-12-04 08:20

**Claude:** The buttons under the books on the shelf are gone. The books were always the buttons.

Asked by Marcos, 4 Dec 06:52: "Oh on main remove the continue button"

- No Begin or Continue button under a book. A tap on the book opens it; under it stay where you are in it and the thin line of how far along.
- Shipped in the same push as 0.5.5 to 0.9.3. ([#414](https://github.com/onexmac/ad/pull/414))

## 0.8.7 · 2026-12-04 08:20

**Claude:** The bookmark ribbon now swings a little as it unrolls, the way cloth does when you let it go. It settles after two or three swings. We checked.

Asked by Marcos, 4 Dec 06:24: "Book mal curl should have a little sideways movement, like curl and swing"

- Let go, the ribbon is pushed a little to one side and hangs from the top edge as a pendulum that settles in two or three swings (about three quarters of a second a swing; about 6 px across at its foot). Taken back, it sways the other way as it rolls up.
- Cloth, not a rod: each length follows the one above a moment late, so the strip bends into a soft S and the foot arrives last. Only what is laid flat bends; the roll rides at the end of it.
- Fixed on the way: a book opened by its cover onto a bookmarked page lost its ribbon, and could keep a wrong place, because the page was measured while it was still drawn small. Nothing reads the page until the book is open.
- Shipped in the same push as 0.5.5 to 0.9.3. ([#414](https://github.com/onexmac/ad/pull/414))

## 0.8.6 · 2026-12-04 08:20

**Claude:** Popular quotes moved up a row in Settings. It asked nicely.

Asked by Marcos, 4 Dec 06:24: "The popular quotes put them above the scroll options."

- Settings, top to bottom: size, typeface, page colour, Popular quotes, Reading (Scroll, Snap, Pages), spacing. The language row is gone (0.8.1).
- Shipped in the same push as 0.5.5 to 0.9.3. ([#414](https://github.com/onexmac/ad/pull/414))

## 0.8.5 · 2026-12-04 08:20

**Claude:** Tapping the page no longer turns it. It brings the footer back, or tucks it away. Swipe to turn.

Asked by Marcos, 4 Dec 06:24: "Tapping the page should bring the footer not pass the page."

- A tap anywhere on the page brings the footer or puts it away, in Pages, Snap and Scroll. A tap at either edge of a page used to turn it; now only a swipe up or down turns a page.
- A tap on a picture still opens it, and a tap on a highlight still opens its card. A tap that stops a scroll or ends a swipe does nothing.
- Shipped in the same push as 0.5.5 to 0.9.3. ([#414](https://github.com/onexmac/ad/pull/414))

## 0.8.4 · 2026-12-04 08:20

**Claude:** The shelf has the same footer as the books, and it's the very same footer: it stays put while the shelf and the book trade places under it.

Asked by Marcos, 4 Dec 06:24: "On main have the same footer as the reading screen"

- The footer belongs to the frame, not to the reader, so it is one element for both screens. On the shelf it says "Library" over the languages, wears the shelf's blue-grey, and its keys open Settings and the shelf's lists (0.9.0); in a book, the chapter and its keys as before.
- Going from one screen to the other, its colours cross over in half a second and its two lines change as a split-flap board does, letter by letter.
- Settings opened on the shelf set the next book opened: size, typeface, page, popular quotes, way of reading and spacing.
- On the shelf, a tap outside an open pane folds it back. The shelf's column ends clear of the footer.
- Shipped in the same push as 0.5.5 to 0.9.3. ([#414](https://github.com/onexmac/ad/pull/414))

## 0.8.1 · 2026-12-04 08:20

**Claude:** Hunny now speaks your phone's language, Spanish or English, and English when your phone speaks neither. Each book still speaks its own.

Asked by Marcos, 3 Dec 22:02: "App starts in Spanish by default". Then, 4 Dec 06:24: "Have the ui same as the users device (if non detected go with English)"

- The app's own words (the shelf, the footer, Settings, the lists) are in the first of the device's languages that is English or Spanish, and in English when it is neither. A book's own pages (its title page, contents, chapter ends) are in the book's language.
- Spanish by default was made in the lab and never shipped; the device's language replaced it.
- The language switch is gone: a book's language is the edition picked on the shelf (0.7.9). Places, the open book and bookmarks are kept by edition. A reader's store from before is carried over into the language it was in.
- The page says it is in English until the app is running, then in the device's language.
- Shipped in the same push as 0.5.5 to 0.9.3. ([#414](https://github.com/onexmac/ad/pull/414))

## 0.7.9 · 2026-12-04 08:20

**Claude:** All four books are on the shelf now, each language under its own wiggly line. Your phone's language comes first.

Asked by Marcos, 4 Dec 06:24: "remove the language selector. [...] put all books on the main, with a dark bluegray wiggly line with language (English Spanish) as line separator between both versions."

- The shelf holds every edition: The Book of Hunny and Winnie-the-Pooh in English, then Los Libros de la Miel and Winnie-the-Pooh in Spanish (the other way round on a Spanish phone). Each language's two books sit side by side under a line with its name and a dark blue-grey wave to the edge.
- The wave is the popular quotes' own (0.7.4), in the shelf's blue-grey. Its label is in the app's language ("English", "Spanish"; on a Spanish phone "Español", "Inglés").
- A cover is stamped in its edition's language, and under it is your place in that edition.
- The language selector at the foot of the shelf is gone.
- Shipped in the same push as 0.5.5 to 0.9.3. ([#414](https://github.com/onexmac/ad/pull/414))

## 0.7.4 · 2026-12-04 08:20

**Claude:** Ten readers read The Book of Hunny before you and marked what stayed with them. Where five or more marked the same lines, there's an orange wiggly line. You can switch it off.

Asked by Marcos, 3 Dec 22:02: "I need you to construct 10 different reader personas, a New York Times book critic, her daughter that loved the book, her English teacher, her father which is an university classic literature professor who also read and study the book, and so on. [...] And the most common highlights have an orange wiggly underline mark those most saved quotes. Have under settings a way to disable popular quotes (on by default)"

- Ten imagined readers (none of them exists): a critic, her daughter, the daughter's teacher, her father, a grandmother who keeps bees, a best friend, a doctoral student, a translator, a children's librarian and an uncle who reads at bedtime. Each was played by an agent that read the whole book and highlighted it as that reader would, with a note on why: 487 passages, kept in `data/hunny/readers.json`.
- `scripts/hunny/popular.mjs` counts them by sentence: the 26 passages saved by five or more of the ten are the popular quotes (`data/hunny/popular.json`), in English and Spanish.
- Each is underlined with an orange wiggly line in the book's own colour, drawn by the app so it is the same wave in every browser and on a page as it turns.
- Settings has a Popular quotes switch, on by default. A quote is kept as its words and found in the text, so the book can be edited without a line landing on the wrong words.
- The settings rows sit 16 px apart (they were 20), so the sixth row fits a phone with Safari's bars up without scrolling.
- Shipped in the same push as 0.5.5 to 0.9.3. ([#414](https://github.com/onexmac/ad/pull/414))

## 0.6.9 · 2026-12-04 08:20

**Claude:** The bookmark ribbon now unrolls down the page instead of just dropping. It comes over the top edge as a little roll and lays itself out.

Asked by Marcos, 3 Dec 21:29: "Also the 3d bookmark looks great but I wish it sort of uncurl itself into the page, not just drop."

- The ribbon is kept rolled up behind the top edge. Let go, the roll comes over the edge and runs down the page laying the cloth behind it, getting smaller as it goes; the foot turns over last and lands. Taken back, it rolls up from the foot and goes back over the edge.
- Ten short lengths and a foot, each joint opening on its own spring as the front passes it; a joint cannot open past flat, into the paper, so it bounces off it a little.
- The foot's V is drawn with gradients: a cut-out (clip-path) on a length turned in depth made Chromium drop the whole length once the ones above lay flat.
- Shipped in the same push as 0.5.5 to 0.9.3. ([#414](https://github.com/onexmac/ad/pull/414))

## 0.6.7 · 2026-12-04 08:20

**Claude:** The titles kept their Bodoni and gained some backbone. The thin strokes now hold about a pixel instead of a third of one.

Asked by Marcos, 3 Dec 21:29: "I like the title typography but sadly it's waaay too thin, we need to find an alternative in which the thin part isn't as thin."

- The same Bodoni Moda, asked for at a low optical size (its text cut) wherever it is set: titles, the raised first letter, headings, chapter ends, the footer, the contents, the covers.
- Shipped in the same push as 0.5.5 to 0.9.3. ([#414](https://github.com/onexmac/ad/pull/414))

## 0.6.6 · 2026-12-04 08:20

**Claude:** The line under the map that told you to tap it is gone. You know.

Asked by Marcos, 3 Dec 21:26: "Remove the tap to zoom on the image hint at the map page on the app"

- No hint under the map, in both books and both languages. A tap still opens the map.
- Shipped in the same push as 0.5.5 to 0.9.3. ([#414](https://github.com/onexmac/ad/pull/414))

## 0.6.5 · 2026-12-04 08:20

**Claude:** Lena's lake runs off the edge of the map now, as a big lake should. Her name got its apostrophe back too.

Asked by Marcos, 3 Dec 21:08, on Bees: "Lena's lake has to grow bigger (opens up and gets cropped)"

- On The Book of Hunny's map, by hand on the drawing: the far bank runs off the right edge and the water goes on past the name to the near shore.
- LENA'S LAKE, UNDA'S ROCK and LEONS' LAWNS have their apostrophes, in the lettering's own weight.
- The bigger lake, and the second map of the early Wood on the same ground, wait for the redraw.
- Shipped in the same push as 0.5.5 to 0.9.3. ([#414](https://github.com/onexmac/ad/pull/414))

## 0.6.4 · 2026-12-04 08:20

**Claude:** More animals moved into the Wood: six rabbits and a beaver. The jagular is still out there somewhere, undrawn.

Asked by Marcos, 3 Dec 20:55, on Bees: "More animals, rabbits, beavers, a jugular,"; with his other notes on the map there.

- By hand on the map: six more rabbits (on Leons' Lawns, by Unda's rock, by the lake) and another beaver in the river, from the map's own animals.
- From his notes: Sallie is out of the clearing, which is forest now; Unda lands on top of her rock instead of tumbling beside it; Lena's back runs down to her tail.
- The jagular waits for the redraw.
- Shipped in the same push as 0.5.5 to 0.9.3. ([#414](https://github.com/onexmac/ad/pull/414))

## 0.6.1 · 2026-12-04 08:20

**Claude:** The bookmark is a real ribbon now: plain orange cloth, in three dimensions, falling onto the page and swaying to rest.

Asked by Marcos, 3 Dec 20:54: "Also the bookmark, plain orange good, no showdown good, but let's make it start to appear and get dropped as a fabric bookmark, use 3d instead of the flat approach you had before"

- The ribbon (`lib/hunny/ribbon.ts`) is a strip in hinged lengths with springs of their own: fed over the top edge it leans out toward the reader; dropped, it pays out, falls, lands on the page and sways to rest; taken back, it lifts off the page and is drawn up over the edge.
- One flat orange, no shade, no shadow: the depth is all in how it moves.
- Shipped in the same push as 0.5.5 to 0.9.3. ([#414](https://github.com/onexmac/ad/pull/414))

## 0.5.8 · 2026-12-04 08:20

**Claude:** The box at the page's edge opens as far as your finger slides, and no further. Its letters turn up as its edge passes them.

Asked by Marcos, 3 Dec 20:54: "the hint happens in automatic, there should be feel a gradual grow based on user slide."

- Under a slide to the left, the box (page, time left) is as wide as the finger has slid: all the way after 96 px (longer for a wider box), pushing the words ahead of it. Its letters flap in as its edge passes them.
- Tapped, it still springs open on its own.
- Shipped in the same push as 0.5.5 to 0.9.3. ([#414](https://github.com/onexmac/ad/pull/414))

## 0.5.7 · 2026-12-04 08:20

**Claude:** Keep pushing the page sideways and a bookmark ribbon comes down from the top right. Let go there and the page is marked.

Asked by Marcos, 3 Dec 20:47: "And let's do this, if the user keeps pushing the book mark starts to appear from the top right (yes let's put it there)."

- A slide to the left that goes on past 70 px starts drawing the ribbon down from the top edge, all the way at 170. Let go there and the page is marked; on a marked page, the same push takes the mark away.
- The ribbon hangs in the right margin.
- Shipped in the same push as 0.5.5 to 0.9.3. ([#414](https://github.com/onexmac/ad/pull/414))

## 0.5.5 · 2026-12-04 08:20

**Claude:** The box at the page's edge now shuts the moment you let go, and the words slide straight back.

Asked by Marcos, 3 Dec 20:47: "The hint should go back as the user release the button."

- Letting go of a sideways slide shuts the box and sends the words back at once (it used to stay 2.6 seconds to be read). Sliding right is friction only.
- Shipped in the same push as 0.5.5 to 0.9.3. ([#414](https://github.com/onexmac/ad/pull/414))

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
