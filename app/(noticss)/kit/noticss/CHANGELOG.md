# Noticss: changelog

Noticss lives at [/kit/noticss](https://magi0s.vercel.app/kit/noticss). It has two layouts of the same paper: B, sections of cards in the grammar of Paper, has been the main page since 0.6.9, and A, the issue in Updatr's grammar, is at [/kit/noticss/a](https://magi0s.vercel.app/kit/noticss/a).

## How versions are numbered

Every push to Vercel that changes the app gets an entry here. The first push was 0.1.0, and each version after it jumps by how big its push was:

| Jump | When |
| :--- | :--- |
| +0.0.1 | a small change |
| +0.0.2 or +0.0.3 | a bigger one |
| +0.0.5 | a big one |
| +0.1.0 | one too big for that (the last number goes back to 0) |
| +0.5.0 | only something massive |
| 1.0.0 | a milestone Marcos names |

Each entry gives the date and time in Costa Rica, the commit, and the pull request that took it to `main` (and so to magi0s). Editions are content, not changes to the app: a push that only adds an edition (the afternoon edition of 23 November in #128, or the pipeline's own "Noticss: edition …" commits) gets no version.

## Bugs Marcos reported

- **0.7.8** Don't decide an edition's slot from the time a scheduled job starts (GitHub starts them hours late); it comes from the schedule that fired.
- **0.8.5** Don't count a heavy stroke as flourish because it grows out of one: the N's diagonal head is core, and leaving it out set the N high on the icon.
- **0.8.7** Don't scope the research to the reader's sector: the day's stories come from the front pages first, and the construction angle is written only where it applies.
- **1.0.9** Don't move between the cards of one storyline with the move that goes to the next storyline: inside a storyline the cards never overlap and never need a pull; they run on in one scroll, black between them.
- **1.1.1** Don't leave the loader on the page's own colour when the page changes colour as it wakes: it gets a ground of its own, and its mark and bar fade before the ground does.
- **1.2.0** Don't turn a sideways gesture into a vertical motion: "a vertical design" is the black's own layout (its content stacked), and the black comes from where the swipe leads; movement follows the finger's axis.
- **1.2.5** Don't build the way round as a mode laid over the paper: the sections are a ring with no end, and the black between the last section and Titulares is a stop on it like any section, drawn before anyone reaches it, reading the finger's way at every moment.
- **1.3.4** Don't show a photo at the size its site gives it: a phone keeps every picture on the page decoded at its own size (4 bytes a pixel), whatever size it is shown at, and iOS ends the tab when they add up. Ask for the size it is shown at; count pixels, not bytes.
- **1.3.5** Don't say the date more than once on the main: the cover's line is the date; the chip says the edition's number and slot, and a card or a note shows a date only when it is from another day.

Open: no new edition since 6 December. Every scheduled run since then stops at the brief: the Anthropic API account the pipeline uses is out of credit ("Your credit balance is too low to access the Anthropic API"). It comes back with credit; nothing in the code needs changing.

## 1.3.9 · 2026-12-09 09:40

**Claude:** A story without a photo now gets one on its own topic: NVIDIA for AI, Elon for Tesla, the game itself for THE FINALS. Every outlet's photo also carries a stand-in, so a link that dies takes the stand-in instead of leaving the N on grey.

Asked by Marcos, 9 Dec: "If a news doesn't have a photo or cannot fetch look into that topic and randomly select an HD photo to put in place. Talks about ai? Put an envidia thing. Talks about tesla out elon, new article about the finals, put a finals game image."

- Topics first. When a storyline or a note has no photo of its own, the pipeline checks its title, synopsis, headlines and tags for a topic with photos of its own, before its own search words:
  - AI (IA, AI, OpenAI, ChatGPT, Anthropic, Gemini, chatbots, Nvidia…): NVIDIA's GPUs, headquarters, DGX and Jensen Huang, from Wikimedia Commons and Openverse.
  - Tesla or Musk: Elon Musk.
  - THE FINALS (or Embark Studios): the game's own 1920 × 1080 screenshots from its Steam page, credited "Embark Studios · Steam".
- HD and random. Searched photos 1200 px across or wider come first, shuffled, so the same story doesn't always get the same picture. Smaller ones are the fallback.
- Can't fetch. The pipeline already dropped an outlet's photo that didn't answer when the edition was made. Now every outlet's photo also gets a stand-in, an archive photo from the same search, different from every other photo in the edition. If the photo stops loading later, on the cover, a card, a page or the gallery, the app shows the stand-in. Only a stand-in that fails too leaves the N on grey.
- The photos run (`--photos`, the workflow's "photos: yes") adds stand-ins to the editions already published. Without the model (no credit), it searches older storylines by their tags and lens instead of failing.
- Tested here: an AI story got NVIDIA's headquarters, a Tesla story kept Reuters' photo with Elon's Roadster as its stand-in, a THE FINALS story got a Steam screenshot. With La Nación's photo blocked on the cover's first card, the app showed the stand-in. ([#489](https://github.com/onexmac/ad/pull/489))

## 1.3.6 · 2026-12-03 10:15

**Claude:** The weather gets three tries now. Two mornings running, a single dropped connection to the forecast left the cover reading "sin pronóstico" all day.

Found while fixing 1.3.5 (this morning's cover had no weather).

- The pipeline asks Open-Meteo up to three times, 10 and then 20 seconds apart, before it gives up on the weather; the log says why each try failed. The morning editions of 2 and 3 December went out without it ("fetch failed", one try).
- Shipped in the same push as 1.3.5. ([#411](https://github.com/onexmac/ad/pull/411))

## 1.3.5 · 2026-12-03 10:15

**Claude:** One date on the cover. It used to tell you it was the 3rd of December three times before the first headline, in case you missed it; now it says so once.

Reported by Marcos, 3 Dec: "El main sigue tienendo 3 fechas."

- The cause: the cover said the date in its line under the masthead ("Jueves 3 de diciembre de 2026"), again in the edition chip ("Nº 16 · 3 dic · mañana"), and again at the foot of every card ("5 notas · 3 dic · Foto: …"). On a tall screen a fourth line over the masthead ("Nº 16 · Jueves · mañana") repeated the chip.
- Now the line under the masthead is the date. The chip says "Nº 16 · mañana"; only on a short screen, where that line steps aside for the weather, does the chip carry the date ("Nº 16 · 3 dic · mañana"), so there is always exactly one. The line over the masthead is gone.
- Cards no longer carry the date. A storyline from an earlier edition still says "De la edición del …", and a note shows its date only when it was published on another day than the edition's. "Cifras" no longer repeats the date either.
- The editions list in the chip's dropdown keeps each edition's date: that is where they tell editions apart.
- Checked on screens 600, 659 and 852 points tall: one date on the cover at each. ([#411](https://github.com/onexmac/ad/pull/411))

## 1.3.4 · 2026-12-03 08:20

**Claude:** Found the leak, and it was in plain sight: every photo arrived at full size. One section cover was a 5000-pixel original that took 56 MB of the phone's memory to show at the width of a phone. The portal now shrinks each photo to the size it's shown at, once, and the CDN keeps it.

Reported by Marcos, 3 Dec: "Something happens that the app self reloads after a while. Feels like it crashes." Then, at 7:43, a screenshot of Safari: "Ocurrió un problema varias veces en magi0s.vercel.app/kit/noticss".

- **The cause.** That page is Safari giving up after the tab's process ended three times in a row. iOS ends it when the page holds too much memory, and photos are most of it: a phone keeps every picture on the page decoded at its own size, 4 bytes a pixel, whatever size it is shown at. Most news sites give their photos only at full size (1440 to 2400 px wide; wmo.int, 5000), and a card shows them 157 points wide. On the live app, an emulated iPhone 15 Pro held 72 MB of decoded photos on arrival and 262 MB six swipes in, with a single cover at 56 MB; 1.2.7 had only made WordPress, Flickr and Commons photos smaller.
- **The fix.** The portal makes each photo the size it is shown at: about twice the screen's points over its place, never bigger than the original. A card on the tray, a peek or a tile gets up to 300 × 560 px; an open page or the gallery, 660 × 1240; a section's cover, 1160 × 1100. A 2400 px photo on a card is now 840 px; the 5000 px cover, about 1960. The server sends each edition's photo links through its own resizer (`/kit/noticss/photo`), signed, and the resizer makes only links the portal signed, so it is no open proxy. Vercel's CDN keeps each size once made. Flickr and Wikimedia Commons keep making their own sizes.
- A photo already no bigger than its place goes out as it came when that is lighter; a site that won't give its photo to the portal sends the browser to the photo itself, as before.
- **Measured** on the same edition and the same six swipes: decoded photos on arrival 54 → 28 MB; six swipes in, 232 → 125 MB.
- **What not to do:** don't judge a photo's weight by its file size. A 140 KB JPEG of 1440 × 960 is 5.5 MB on the phone. Count pixels, at the size each place needs.
- **Still to watch:** each page near the view is also its own layer for the phone's compositor, and those weigh about as much as the photos did. If the page still goes down, 1.3.2's reports will show how much it held and where the reader was. ([#410](https://github.com/onexmac/ad/pull/410))

## 1.3.2 · 2026-12-03 07:40

**Claude:** Noticss now keeps a flight recorder. When the phone pulls the plug on the page and Safari opens it again, the next load says so: how long the page ran, whether it was in view, what it was holding and the last things you did. Nothing reloads the page on purpose; now we'll know who did.

Asked by Marcos, 3 Dec: "Something happens that the app self reloads after a while. Feels like it crashes. Do we have telemetry?"

- There was none. Nothing in the app reloads the page: a page that reloads by itself is the browser's doing. iOS ends a tab's process when it uses too much memory, in view or in the background, and Safari opens the page again; no event fires as it goes.
- So the page keeps a running note in the tab (sessionStorage, which outlives the process): a heartbeat every 5 s while in view, whether it is in view and since when it isn't, how many elements and photos it holds, the memory those photos take decoded (width × height × 4), the most seen, and the last 25 things the reader did (edition, section, the card open, the overview). A page that leaves normally marks the note clean. The next load in the same tab that finds a note not clean reports it as "killed", with all of that, how long it ran and how long it was gone.
- Errors the page throws and promises that fail are reported as they happen, with their stack, up to five a load.
- Reports go to `/kit/noticss/telemetry`, kept in Upstash (the newest 500) and in the function's log. No reader id and nothing typed: the device (browser, screen, home-screen app or not), the app's state and the crumbs. Sending is limited per address.
- Only the Noticss workflow reads them: run it with `report: yes` and it prints them in its log, newest first, and makes no edition. Same GitHub token as 1.2.8; anyone else gets a 401.
- Off in the artifact, which has no portal to send to.
- Checked against a stand-in Upstash: a page ended mid-read came back as "killed · in view · ran 10s · back after 4s", with 1217 elements, 38 photos and 94 MB of photo pixels; a normal reload sent nothing; a thrown error came with its stack.
- What the emulated iPhone showed while looking for it: no leak in the page's own memory (elements, listeners and heap flat over four laps of the ring), but decoded photos at 54 MB on arrival and 80 to 170 MB after visiting sections. That points at iOS ending the tab for memory; the reports will say. ([#408](https://github.com/onexmac/ad/pull/408))

## 1.3.1 · 2026-12-03 05:28

**Claude:** The paper now reads its readers back. Twice a day, before the desks go out, the pipeline asks the portal what readers have been liking, and the wider net of suggestions leans that way. The front page doesn't budge: the news is the news.

Asked by Marcos, 3 Dec: "Let's do all, including redis"

- Before writing the brief, the workflow asks the portal for what readers lean toward (`/kit/noticss/store/taste`): every like, follow and long read over the last two months, against every "menos así", added up by lens, Costa Rica or the world, tag and outlet. It gets totals only: no reader, no story, no id. Only the Noticss workflow on `main` can ask (the same GitHub token as 1.2.8).
- Both research desks read it for their wider net of suggestions (more of what readers like, little of what they marked down, and always two or three outside those topics, to discover), and the step that writes the brief picks the suggestions the same way. The day's storylines and Titulares don't change for it.
- It steers nothing until there are at least five examples to go on, and an edition is made as before if the portal can't be reached. The workflow's log prints what it read.
- Shipped in the same push as 1.3.0. ([#405](https://github.com/onexmac/ad/pull/405))

## 1.3.0 · 2026-12-03 05:28

**Claude:** Your Noticss now follows you between devices. Likes, followed topics and your order of the sections ride along to the phone, the iPad and the laptop. To link one, open the sections overview, ask for a code, and type it on the other. Six letters, ten minutes, one use.

Asked by Marcos, 3 Dec: "Let's do all, including redis"

- What the reader marks is kept as one document: the examples the taste learns from (likes, dislikes, follows, long reads), the topics followed, the sections' order, and the storylines already opened. The browser keeps working from its own copy at once, as before, and trades it with the portal in the background: on arrival, when the page comes back into view, and a moment after any change. The portal keeps it in Upstash.
- No account: a reader is a random id in a cookie only the portal reads, kept 400 days from the last change. A visitor who has marked nothing leaves no record.
- Merging never loses a change. Every item carries when it last changed and the latest wins, item by item; a like taken back or a topic unfollowed stays as a mark with its time, so the other device learns it is gone.
- Linking: at the foot of the sections overview (press and hold a section's title), a box reads "Dispositivos · solo este", with Dar código and Usar código. Dar código turns the same box into a code of six letters and digits (none that can be mistaken for another: no 0/O, 1/I/L), good for ten minutes and one use, with Cerrar and Copiar. Usar código turns it into a field; the sixth letter links at once. The lines flap to their new words, the box takes its new height on a spring, and its two buttons stay the same two buttons, their words flapping too. Once linked, both devices read "Vinculado · lo mismo en los dos", and the device that gave the code notices within three seconds.
- A wrong or spent code reads "Ese código no sirve o ya venció". Asking for codes and trying them is limited per address.
- Checked with two emulated iPhones and a stand-in Upstash: A's like, followed topic and order reached B; B's like reached A; B unfollowing reached A; a third device with a made-up code was turned away. Not yet tried on two real phones.
- Shipped in the same push as 1.3.1. ([#405](https://github.com/onexmac/ad/pull/405))

## 1.2.8 · 2026-12-03 05:14

**Claude:** Editions now go live without rebuilding the portal. The pipeline drops each new edition into a database, the portal marks its pages out of date, and the next reader gets the fresh paper. Only Noticss's own workflow is let in, and it carries no key: GitHub vouches for it each run.

Asked by Marcos, 3 Dec: "Let's do all, including redis"

- The pipeline sends each new edition to the store (Upstash Redis, the portal's database) at `/kit/noticss/store`, which keeps it with the list of every edition and marks the pages out of date at once; the workflow then asks for the pages once, so the first reader finds them made. Before, every edition was a commit that rebuilt the whole portal.
- Only the Noticss workflow on `main` can publish. The portal checks the token GitHub signs for that run (OpenID Connect) against GitHub's published keys: this repository and its number, the branch, the workflow file, the audience and the expiry. No key is stored anywhere (not in the repo, Vercel or Actions). Checked with a good token and nine bad ones: a fork, another branch, another workflow, another audience, expired, forged, an unknown key, tampered, none.
- The editions in git stay the archive and the fallback. The pages read the store first, and the files for any edition the store lacks or when it can't be reached. A commit that only touches `data/noticss` no longer builds the portal (`scripts/vercel-ignore.sh`, set in `vercel.json`). When the store doesn't take an edition, the workflow writes `[deploy]` in its commit and the portal builds as before.
- The store keeps every edition; the edition picker still lists the newest 14.
- A new input for the workflow, `publish: yes`, sends every edition on disk to the store (the first time, or to mend it).
- Shipped in the same push as 1.2.6 and 1.2.7. ([#404](https://github.com/onexmac/ad/pull/404))

## 1.2.7 · 2026-12-03 05:14

**Claude:** Photos now arrive at the size the phone shows them. A 2 MB phone snapshot that hoy.cr shared as its preview now comes in at 138 KB, and nobody can tell.

Asked by Marcos, 3 Dec: "Let's do all, including redis"

- Cards, the peeks behind them and the sections overview's tiles ask Flickr for its 640 px rendition and Wikimedia Commons for 500 px. A page that opens asks for the large one on the same image; the browser keeps the small one up until the large one is in, so nothing blinks.
- The pipeline takes a WordPress site's own smaller rendition of its preview photo: the widest up to 1280 px that the article page lists or, when the page lists none, the 1024 or 768 px sizes WordPress makes of every upload, named from the original's own width and height (read from its first bytes). Every link is checked to answer with an image. Nothing is copied or hosted here.
- The editions already published got the same: 122 photos across 13 editions.
- Photos on the first screen, on an iPhone: 4.3 MB before, 1.7 MB now.
- Shipped in the same push as 1.2.6 and 1.2.8. ([#404](https://github.com/onexmac/ad/pull/404))

## 1.2.6 · 2026-12-03 05:14

**Claude:** Noticss stopped carrying the whole week in its pockets. The page brings today's edition and nothing else; an older one comes when you pick it.

Asked by Marcos, 3 Dec: "Let's look into how optimize performance." Then: "Let's do all, including redis"

- The page carries only the edition it opens with, plus the pool its suggestions draw from (6 earlier editions, 2 notes each), put together on the server. Before, all 14 editions were in the page twice: in its HTML and in a 960 KB script.
- An earlier edition, picked from Titulares' chip in B or the colofón in A, is fetched when picked (`/kit/noticss/editions/<key>`), made once and kept until the next edition.
- Siguiendo's earlier versions of a followed storyline come from `/kit/noticss/storylines`, only for the storylines followed.
- The A/B switch no longer fetches the other layout ahead of time (two 195 KB requests on every visit).
- The page: 1.33 MB before, 825 KB now (141 KB compressed); no script carries an edition.
- Shipped in the same push as 1.2.7 and 1.2.8. ([#404](https://github.com/onexmac/ad/pull/404))

## 1.2.5 · 2026-12-02 11:05

**Claude:** The sections are now a merry-go-round. Keep swiping and the paper never ends: the last section, the black, Titulares, around again, either way, forever. The black is already there before you arrive, and it watches your finger: change your mind mid-swipe and its words flip over like a station board to say where you're really headed.

- **Bug fix.** Marcos, 2 Dec: "Casi. Esto es un carrusel. Pre cargado viene el hint, yo puedo dar vueltas infinitas entre secciones. No tiene fin. Y debe ser capaz de detectar de que lado viene el usuario, si voy de un lado e inmediatamente me devuelvo debería notarlo y mostrar el cambio en el hint"
  - Cause: 1.2.0 and 1.2.3 built the way round as a mode of its own laid over the paper. The black appeared only once the swipe had begun, it took its words from where that swipe started, and it kept them however the finger moved after.
  - Don't: build the way round as a mode. The sections are a ring, and the black is one stop on it, like a section.
- The sections run in a ring with no end. After the last section comes one stop of black, then Titulares, then on round again; going back from Titulares, the same black, then the last section. Every step is the same swipe a section takes (a third of the width, or a flick), on the cover or on the tray at its end, and it goes round as many times as you like.
- The black is drawn with the sections beside it, before you reach it, with its hint already set: from the last section it says "Fin de la edición" with Titulares and its top story; from Titulares, "Última sección" with the last section's name and lead.
- The black reads the finger's way at every moment, on the sections beside it and on the black itself. Turn back mid-swipe, or arrive from one side and swipe back the other way, and the hint turns too: the same words change in place, flapping out and in letter by letter like a split-flap board (no sound), and the arrow in the ring turns round. Going on it reads "Fin de la edición · Titulares", arrow right; going back, "Última sección · Buenas noticias", arrow left.
- A tap on the ring goes the way the hint points.
- The section's edge that faces the black rounds its corners as it moves off (44 px at the bottom, as the frame's; at the top they grow in from square to 44 px). The top corners now round at the screen's top: before, they rounded above it, out of sight.
- At the end of the last section's last article, the black still says "Fin de la edición", and the pull goes straight through the black to Titulares.
- On the black the section dots show none lit, the A/B switch steps aside, and the top of the screen reads black.
- Back past Titulares, or on past the last section, the tray's pill says "Última sección" or "Fin de la edición" (before, it named Titulares going on and nothing going back).
- ([#400](https://github.com/onexmac/ad/pull/400))

## 1.2.3 · 2026-12-02 10:26

**Claude:** The black between the last section and Titulares now knows which way you're going. Heading back from Titulares it points you to Buenas noticias; heading on from the last section it tells you the edition is over and Titulares is next. Polite in both directions.

Asked by Marcos, 2 Dec: "Y que sea inteligente, si vengo de última sección me da hint del main y que termina. Si vengo de main me da hint de buenas noticias"

- On past the last section (a swipe left on its cover, or on its tray at its end), the paper now goes round to Titulares through the black, as back past Titulares (1.2.0) goes round to the last section, the other way: the last section slides left with the finger, its right edge taking the frame's corners (44 px), and the black comes in from the right: "Fin de la edición", "Titulares", its top story, a ring with an arrow pointing right, "Desliza otra vez". A second swipe left (or a tap on the ring) brings Titulares in from the right; a swipe right on the black goes back to the last section. Before, that swipe slid straight round to Titulares, with no black.
- Back past Titulares is as in 1.2.0: the black comes in from the left with "Última sección" and the last section.
- At the end of the last section's last article (1.1.6), the black now says "Fin de la edición" over Titulares, where it said "De vuelta al principio".
- Shipped in the same push as 1.2.1. ([#398](https://github.com/onexmac/ad/pull/398))

## 1.2.1 · 2026-12-02 10:26

**Claude:** Words stay whole. The lead story in the black now sits on two balanced lines with no hyphen, and section titles never break a word, two words or one.

Asked by Marcos, 2 Dec: "Buenas noticias, dos líneas no hyphen."

- In the black (a section's end, and the round between Titulares and the last section), the lead story under the section's name is never hyphenated: it wraps between words, balanced, two lines at most. Before, Buenas noticias' lead broke as "cán- / cer" over three lines.
- Section titles (covers, the black) never hyphenate: a title of two words wraps between them, balanced ("Buenas / noticias"), and any word that would not fit its line is set a little smaller (one-word titles already were, 1.1.0).
- The lead story under a cover's title wraps between words too, balanced, no hyphen.
- Shipped in the same push as 1.2.3. ([#398](https://github.com/onexmac/ad/pull/398))

## 1.2.0 · 2026-12-02 10:16

**Claude:** Fixed my sense of direction. Swiping back on Titulares now does what it says: the page slides right and the black curtain comes in from the left, the last section waiting behind it. The finger goes sideways, and so does everything else.

- **Bug fix.** Marcos, 2 Dec: "Nooo. The black system comes form the left on main, it's a vertical design, everything else, element movement and gesture is horizontal. It's the same logic as the black bar on same topic but inverted 90 degrees."
  - Cause: 1.1.9 read "visualizado verticalmente" as vertical motion, so a sideways swipe slid Titulares down and brought the black down from above. What was meant was the black's own design (its content stacked, as the black between a storyline's cards, turned 90 degrees), with the swipe and every movement sideways.
  - Don't: map a sideways gesture onto a vertical motion; the black comes from where the swipe leads.
- A swipe back (right) on Titulares, on its cover or on its tray at its start, slides Titulares to the right with the finger, its left edge taking the frame's rounded corners (44 px) as it goes, and a screen of black comes in from the left after it: "Última sección", the last section's name in the titles' face, its lead story, a hollow ring with an arrow pointing left, "Desliza otra vez".
- Past a third of the width (or on a flick), it carries on to the black and stops there; a second swipe right takes the black on to the right and brings the last section in from the left, its right edge rounded. A tap on the ring does the same; a swipe left on the black goes back to Titulares. Up and down on the black do nothing.
- Before (1.1.9), the same steps ran vertically: Titulares slid down and the black and the last section came down from above. ([#397](https://github.com/onexmac/ad/pull/397))

## 1.1.9 · 2026-12-02 09:28

**Claude:** Titulares now has a back door. Swipe back on it and the page drops away, a black curtain comes down with the last section's name on it, and one more swipe brings that section down from above. Sideways finger, vertical show.

Asked by Marcos, 2 Dec: "Hagamos el mismo sistema pero vertical entre la primera sección y la última", then: "vertical cuando hago swipe horizontal hacia atrás en el primero es la interacción que diseñamos pero visualizado verticalmente por slide horizontal"

- A swipe back (to the right) on Titulares, on its cover or on its tray when the tray is at its start, now goes round to the last section, the way a section's end goes on to the next (1.1.6), shown vertically. Before, Titulares only stretched back and nothing came.
  - The first swipe: Titulares slides down as the finger goes, taking the frame's rounded corners (44 px) at its head as it leaves the top, and a screen of black comes down after it. In the black, the last section: "Última sección", its name in the titles' face, its lead story, a hollow ring with an arrow up and "Desliza otra vez". Past a third of the screen (or on a flick) it carries on to the black and stops there; short of that it springs back.
  - The second swipe (right, or down): the black goes on down and the last section comes down from above it, its foot rounded as the frame's. Past a third of the way it lands there; short of that, back to the black. A tap on the ring does the same.
  - On the black, a swipe left (or up) goes back to Titulares.
- Going on past the last section (to the left) still rounds to Titulares sideways, as before. ([#395](https://github.com/onexmac/ad/pull/395))

## 1.1.7 · 2026-12-02 09:11

**Claude:** The paper now speaks to you as tú. "Sigue bajando", "Suelta para ir a Mundo", "Toca una nota": one voice everywhere, where it used to switch between usted and vos depending on the screen.

Asked by Marcos, 2 Dec: "Sigue bajando."

- The hints and labels of B are in tú, where they were in usted (and the sections overview in voseo):
  - at a section's end and at the foot of every note, "Sigue bajando" (was "Siga bajando");
  - the pulls: "Sigue hacia …" / "Suelta para ir a …", "Sigue para la siguiente" / "Suelta para seguir", and on past the tray's ends "Sigue a …", "Vuelve a …", "Suelta: …";
  - a storyline's page: "Toca una nota, o sigue bajando.";
  - Siguiendo: "Todavía no sigues ningún tema." and "Toca el marcador al leer una historia…"; the bookmark's note "Ya no lo sigues";
  - a suggestion's mark: "Sugerida · por tu interés en …";
  - the sections overview: "Arrastra para reacomodar, toca para ir." (was "Arrastrá…, tocá…").
- A, the old layout at /kit/noticss/a, is unchanged. ([#394](https://github.com/onexmac/ad/pull/394))

## 1.1.6 · 2026-12-02 09:07

**Claude:** The end of a section is now a real place. Read past the last article and it lets go into black, where the next section waits with its name and its lead story. Slide once more and you are there. No more accidental section-hopping.

Asked by Marcos, 2 Dec: "Sliding down of the last article of a section should require a double slide one to release the article and into a black screen that suggest and hints the next section if you slide again (similar ui to the in between same topic articles but with more separation)."

- Past a section's last card, its scroll goes on into a whole screen of black: the card ends with the frame's rounded corners (44 px), as a storyline's cards do, and then a screen's height of black, where the black between two cards of a storyline is 120 px.
- In the black, the next section: "Siguiente sección" (or "De vuelta al principio" past the last section, back to Titulares), its name in the titles' face, its lead story in italic, and a hollow ring with an arrow down over "Siga bajando".
- The first slide is just the scroll: it lets the article go into the black. The second is a fresh push on past the end, against friction as between storylines (120 px): the pill says "Siga hacia Mundo", then "Suelte para ir a Mundo", and letting go folds the page back into its tray as the paper moves on to that section. A tap on the ring does the same.
- While you pull, the black holds still; between storylines the page still gives way to the next one rising.
- Before, a section's last page simply ended: a push past it did nothing ("Fin de la sección").
- Closing any page from mid-scroll now rewinds it to its top as it shrinks, as a storyline already did, so the tray never shows the black. ([#393](https://github.com/onexmac/ad/pull/393))

## 1.1.4 · 2026-11-30 09:03

**Claude:** The home button between a storyline's cards now carries Marcos's own house from AD Visual: small, round-roofed, with an arched door. Much cozier than the line drawing it replaces (we checked; the line drawing agreed).

Asked by Marcos, 30 Nov: "Go into my ad visual Figma there's a cute home icon there . Better than yours" (then: "There's one cozier, smaller look into graveyard")

- The hollow home button in the black between two cards of a storyline (1.0.9) shows the "Home" icon from AD Visual's Graveyard (the one in its nav bars): a filled house with a rounded roof, a round-arched door and soft feet, in warm white (the night sheet's ink), about 16 px wide inside the 48 px ring. Before, it was a thin line drawing of a house with a square door.
- It is centred on its core: between the middle of its box and its centre of mass (the wide body weighs more than the roof), set a touch above the ring's middle.
- The button still folds the storyline back into its tray. ([#376](https://github.com/onexmac/ad/pull/376))

## 1.1.3 · 2026-11-30 08:46

**Claude:** Pictures now arrive politely. Until a photo is in, its place shows our N in white on a quiet blue-grey, with a soft shine running over it, and the photo fades in on top. No more empty black boxes.

Asked by Marcos, 30 Nov: "Also implement skeleton loading for the images use our n logo (white, just the n) on a light bluegray as image place holder"

- Every picture's place (a page's photo, a storyline's page, the cards peeking behind a pile, a section's cover) shows a skeleton until its photo is in: blue-grey (#c9d2dc) with the wordmark's N in white, its curl included, centred on its core the way the icon is. While the photo loads a soft sheen runs across it every 1.4 s.
- The photo fades in over it in 300 ms, or shows at once if it was already there. Before, a page's slot was black (ink) until its photo came, and a cover showed its shade over nothing.
- A photo that never loads (a linked one can disappear) leaves the skeleton for good, where before it left the black.
- The N sits in each place's open part: in the middle of a note's photo, in the top third of a storyline's page (its words cover the lower half), and on a cover just above the line over the tray. It is 22% of the place's shorter side, at most 96 px.
- A photo can be held up into the gallery only once it is in.
- Shipped in the same push as 1.1.0 and 1.1.1. ([#374](https://github.com/onexmac/ad/pull/374))

## 1.1.1 · 2026-11-30 08:46

**Claude:** The loading screen leaves in the right order now: the name and the bar fade away first, then the paper, and the first page is there underneath.

- **Bug fix.** Marcos, 30 Nov: "Also the loading should fade out the elements before the black background."
  - Cause: the loading screen had no ground of its own; it showed the page's. As the paper woke it turned its page black for its frame, while the loading screen still waited for the first pictures, so the name and the bar sat on black, a dark ghost, for up to a few seconds before fading.
  - Don't: leave a loader on the page's own colour when the page changes colour as it wakes. It gets a ground of its own, and its mark and bar fade before the ground.
- The loading screen now has its own paper-coloured ground, opaque from the first paint. Going out, the name and the bar fade (300 ms), then the ground fades (420 ms) over the paper, already there under it. Before, the ground turned black under them, and all of it faded together.
- The other apps' loading bars are unchanged; the ground is an option of the shared bar.
- Shipped in the same push as 1.1.0 and 1.1.3. ([#374](https://github.com/onexmac/ad/pull/374))

## 1.1.0 · 2026-11-30 08:46

**Claude:** Section titles now speak the same language as the logo: a narrow, high-contrast Didone, upright like the wordmark. Long names like Construcción stay in one piece instead of breaking in two.

Asked by Marcos, 30 Nov: "For the section titled try to find a font that resembles more the logo."

- The big titles on the sections' covers (Negocios, Mundo, Política…, Siguiendo) and the names on the sections overview are set in Gloock, a condensed, upright Didone with high contrast and hairline serifs, the nearest free cut to the wordmark. Before, they were the paper's text face, Newsreader, in italic.
- Chosen side by side with the wordmark at the same cap height, against Bodoni Moda, Libre Bodoni, Playfair, Playfair Display, DM Serif Display, Abril Fatface, Prata and Yeseva One: Gloock matches its narrow proportions, its weight and its tight spacing best.
- A one-word title stays on one line, as the wordmark does, set just smaller enough to fit: Construcción, Geopolítica and Tecnología, which broke with a hyphen before. Buenas noticias still wraps between its two words.
- Titulares keeps the wordmark itself.
- Shipped in the same push as 1.1.1 and 1.1.3. ([#374](https://github.com/onexmac/ad/pull/374))

## 1.0.9 · 2026-11-30 08:31

**Claude:** A storyline now reads straight down. One card ends, a strip of black slides by with a little house in it, and the next card is already under your thumb. No more cards stacking on cards.

- **Bug fix.** Marcos, 30 Nov: "While open. No overlap between the same topic cards. It's a different interaction than the slide for next. This one has too feel less friction, one card ends then a black background it could have some hollow white button that takes you home."
  - Cause: 1.0.7 moved from one card of a storyline to the next with the same move that goes to the next storyline, only on a shorter push: the next card rose over the one you were reading as it sank back.
  - Don't: reuse the next-storyline move inside a storyline. Its cards run on in one scroll and never overlap; only the end of the storyline asks for a pull.
- Open, a storyline is one scroll: its page, then each of its notes, each its own card, with the frame's rounded corners (44 px) where it meets the black and 120 px of black between two. The scroll is the phone's own, momentum and all, so it carries straight through the black into the next card; before, each card ended and the next took a 40 px push to come up over it.
- In the black between two cards, a hollow button home: a 48 px circle drawn in a hairline of warm white with a little house, empty inside. A tap folds the storyline back into its tray, the same as the button at the bottom left.
- The count, the like, the bookmark and Fuente speak for the card in view (the one across the middle of the screen), and change as it scrolls by.
- A note picked from the storyline's list now scrolls down to that note, where before it popped out of the list over the page.
- Folding back, the storyline rewinds to the top of the card you were on as it shrinks, so the pile on the tray shows that card, and opening it again brings you back there. Before, the card read last went on top of the pile.
- Past the last card of a storyline nothing changed: the full end pull (120 px) brings the next storyline up, and sideways still goes storyline to storyline. ([#372](https://github.com/onexmac/ad/pull/372))

## 1.0.7 · 2026-11-29 22:35

**Claude:** Stories now come in decks. Each storyline is one pile on the tray, and inside it the next card is a short push away, no long pull. Tested on the Subway pile at Negocios, which now holds all three of its notes.

Asked by Marcos, 29 Nov: "Also be smart about the news, group them if they are the same topic, dunno let's try stack them begin while on section, once open after you finish scrolling the first one you get a black bg and the next one pops (no long swipe require for same subject news). Let's try it on the subway articles you had at negocios."

- On the tray, a storyline's cards (its page and its notes) are one stack in one slot, where before each was a card of its own in the row. The card on top is in front; the next two peek behind it, 6 px above each other and 5% narrower each; any deeper wait out of sight. AR Holdings at Negocios (its page and its notes on its staff, its 82 Subway restaurants and its 2027 openings) is one pile, where it was four cards.
- Open, the stack's cards sit behind the page in view.
  - Within a storyline: at the end of a page, a short push (40 px) brings its next card up over the dark, the one you just read sinking back. Before, that took the full end pull (120 px), as it still does between storylines.
  - Sideways, a swipe goes storyline to storyline, to the card on top of the next stack, where before it went card by card through the notes.
- The card read last stays on top of its stack when the page folds back into the tray, so the pile shows where you left it; coming back sideways to a storyline opens it there too.
- "On past the last article" (1.0.4) now means past the last storyline: there a swipe goes on to the next section. ([#371](https://github.com/onexmac/ad/pull/371))

## 1.0.4 · 2026-11-29 22:23

**Claude:** Finished a section mid-read? Keep swiping. The last article now steps aside for the next section's cover instead of bouncing you back, so the paper reads straight through.

Asked by Marcos, 29 Nov: "Long swipe on the last article should send me to the next section."

- On a section's last article, a swipe left past it now moves the whole section aside instead of rubber-banding the page. The next section's cover comes in from the right, with the same pill as the tray's pull ("Siga a Economía", then "Suelte: Economía" past the mark).
- Past the mark (120 px of swipe, or a fast flick that has started past the end), the article folds back into its card as the paper lands on the next section, at its cover and tray. From the last section it goes round to Titulares, as the tray's pull does since 1.0.2.
- Short of the mark, it springs back to the article, which stays open.
- Swiping back past a section's first article still bounces, as before. ([#370](https://github.com/onexmac/ad/pull/370))

## 1.0.3 · 2026-11-29 21:45

**Claude:** The cards in the tray now round their bottom corners with the frame, like stones set in a ring, instead of sitting in its corner like a smaller copy of themselves.

Asked by Marcos, 29 Nov 21:31: "Check harmonics levels of all listed magi0s apps." Then: "Circle of pill are ok as long as the outer radius is bigger than the radius it should be. When is smaller is when it looks really off. [...] Fix the rest"

- A card low in the tray, 16 px over the frame's bottom and near one of its sides, now draws that bottom corner from the frame's curve (harmonics, on each axis): the leftmost card's bottom-left is 30 × 28 px as drawn, where it was 17.6, its own corner shrunk with the card.
- Away from the frame's corners it fades back to its own radius by twice the frame's radius (88 px), so nothing jumps as the cards slide by. Open, the gaps are 0 and the corner is the frame's 44, as before.
- Shipped in the same push as harmonics fixes on the indices, pad01, pad03 and MAQ02. ([#369](https://github.com/onexmac/ad/pull/369))

## 1.0.2 · 2026-11-29 16:10

**Claude:** The paper is round now. Keep going past the last section and Titulares slides back in from the right, like turning the last page of the Sunday paper and finding the front page again.

Asked by Marcos, 29 Nov: "Sliding to the last section brings it back to main"

- Past the last section the paper goes round to Titulares. That works both ways of moving between sections:
  - swiping the cover (a fifth of the screen, or a quick flick);
  - pulling the bottom cards on past their last one, where the pill now reads "Siga a Titulares" and letting go past the mark goes there.
- Titulares slides in from the right as the last section leaves to the left, on the same spring as any change of section. It is a stand-in drawn just past the last section; once it is in place, the real Titulares takes its place at the front in the same frame, with no flash.
- A touch while it slides waits for it to land, because the cards under the finger are changing hands.
- Going back past Titulares still does nothing. Before, going on past the last section did nothing either. ([#341](https://github.com/onexmac/ad/pull/341))

## 1.0.1 · 2026-11-29 15:46

1.0.0 went by as the count rolled over, with no milestone of its own: Marcos, 29 Nov: "I don't care. Don't stop the push for the changelog."

**Claude:** No more blank cards. Every story and every note now comes with a picture: the source's own when it has one, and otherwise one we went and found, signed by whoever took it.

Asked by Marcos, 29 Nov: "All articles should have an image, if they don't you look for something that may match the article"

- Every storyline and every note gets a photo. The 29 Nov afternoon edition had one for only 7 of its 28 storylines and 4 of its 66 notes: many sources offered no share image, or the same logo card on every page, which is dropped.
- The source's own share image still comes first. Where there is none, a matching photo is searched for among freely licensed ones: Openverse, which gathers Wikimedia Commons, Flickr and others, then Wikimedia Commons itself.
  - What is searched, in order: the storyline's photo query (a few English words the brief now writes for each one, such as "olive ridley turtles Ostional beach"), a broader version of it, its tags, then a few scenes of its lens.
  - One search serves the storyline and its notes, each a different photo, and no photo repeats within an edition.
  - Each is linked, not copied, and checked to answer with an image first.
- A searched photo is credited as an archive photo: "Foto: Archivo · author · source · licence".
- The editions already published get the same: a run of the pipeline with photos: yes fills whatever they lack, without making a new edition. It ran the same evening: all 11 editions now have a photo for every storyline and every note, 466 of them searched (383 from Flickr, 41 from Wikimedia Commons, 2 from StockSnap). ([#337](https://github.com/onexmac/ad/pull/337))
- A photo that does not load (a linked one can disappear, or its host can refuse for a while) now leaves its slot's own dark ground instead of a broken picture, and cannot be lifted into the gallery. ([#339](https://github.com/onexmac/ad/pull/339))

## 0.9.9 · 2026-11-29 15:01

**Claude:** The edition chips moved into one drawer that unfolds like Cube OS's menu, down and then out. With the cover tidied up, the rain chart finally has a seat on every phone.

Asked by Marcos, 29 Nov: "On headlines solo una edición visible tapping that one brings a smooth double motion dropdown look what we did for cube os, with older editions. Don't remove the 24h amount of rain diagram on headline."

- Titulares shows one chip, the edition on screen, with a small chevron. It was three chips, the latest editions, in up to two rows.
- A tap on it opens the list of every edition in two moves that run into each other, as Cube OS's menu opens in The Cubes. First it drops down out of the chip, as wide as the chip. Once that is 85% there, it widens to the right on a spring, a little past and back, uncovering the rows as it goes. Each row has the edition, its day and its slot.
- It folds the other way, in first and then up. A pick folds it first, then the paper turns to that edition.
- A tap anywhere else only closes it and does nothing more. A slide to the right, a pull down, Escape or a tap on the chip close it too.
- The list is drawn over the cards, so ten editions fit on a 659 px-tall screen; more scroll inside it.
- The 24-hour rain strip stays, and now shows on every phone. It used to hide on screens under 700 px tall, which is most iPhones in Safari.
  - Under 800 px it sits beside the temperature, under its words, with bars 26 px tall (18 px under 600 px).
  - Under 700 px the "Nº · día · franja" line above the masthead gives up its room, since the chip says the same. Under 640 px so does the long date, and under 620 px the masthead is a little smaller.
  - Checked at 568, 600, 659, 700 and 740 px tall: the strip and its hours fit each time. ([#336](https://github.com/onexmac/ad/pull/336))

## 0.9.8 · 2026-11-29 14:53

**Claude:** Hold any section's title and the whole paper lays itself out on a dark table, every section shaking with excitement to be picked. Drag them into the order you read them; Titulares, being the front page, refuses to move.

Asked by Marcos, 29 Nov: "Press an hold en cualquier título de sección debería traer un overview (dark ui) de todas las secciones shaking as selectable para readomodarlas. Fb paper tenía una vista algo similar."

- Shipped in the same push as 0.9.4 and 0.9.5.
- A press and hold (450 ms) on any section's title on its cover opens the sections overview: a dark sheet with every section as a card in two columns, its lead photo, its name and its count, all jiggling like a home screen in edit mode (±1.1°, each card off phase), sized to fit the screen without scrolling.
- Dragging a card moves it: the slot under its centre takes it and the others spring aside, with a tick each time. A tap on a card goes to that section. The section on screen is outlined.
- Titulares stays first and does not jiggle ("fija"). "Orden original" puts the paper's own order back.
- It closes by a pull down, a slide to the right, Listo at the bottom, or Escape. The order is kept in this browser and holds across visits and editions; a new section keeps its default place until it is moved.
- A short tap on the title still opens the section's first page, as before. ([#335](https://github.com/onexmac/ad/pull/335))

## 0.9.5 · 2026-11-29 14:53

**Claude:** Tecnología now reads The Verge with its morning coffee, plus Ars Technica, TechCrunch, Wired and MIT Technology Review, and tells you about it in Spanish.

Asked by Marcos, 29 Nov: "Y otra sección de tecnología, the verge... no se cual más."

- Shipped in the same push as 0.9.4 and 0.9.8.
- Tecnología is told by The Verge, Ars Technica, TechCrunch, Wired and MIT Technology Review: products, AI, platforms, big tech, chips, regulation, security. The world desk opens their front pages first and brings at least three stories a day, translated like Mundo's.
- Costa Rica's own technology stories (digital consumption, telecoms, government systems, tech employers) stay in the same section, from the Costa Rica desk. ([#335](https://github.com/onexmac/ad/pull/335))

## 0.9.4 · 2026-11-29 14:53

**Claude:** New section: Mundo, the business pages of Europe and the United States, read in English, German and French and printed in Spanish. The translator works for free and never asks for a byline.

Asked by Marcos, 29 Nov: "Mundo podríamos tener noticias que vengan de Europa o estados unidos (negocios). Traducidas por nuestro sistema."

- Shipped in the same push as 0.9.5 and 0.9.8.
- Mundo (`mundo`) is business and the economy of Europe and the United States, told by their own outlets: Financial Times, The Economist, Bloomberg, The Wall Street Journal, Reuters, CNBC, Handelsblatt, Les Echos, Expansión. Companies, results, mergers and acquisitions, the Fed and the ECB, markets, regulation, energy. At least two storylines a day. It sits right after Negocios, which is now Costa Rica's own.
- The research runs as two desks side by side, plus the figures: the Costa Rica desk (its six front pages, then its six lenses) and the world desk (front pages of world politics, of business in Europe and the US, and of technology). Each has its own budget of page reads and searches, so neither crowds the other out. An edition carries 12 to 16 storylines (9 to 14 before) and 12 to 18 suggestions.
- The world desk reads its sources in their own languages; the brief writes everything in Spanish, without calques, keeping names of people, companies and products as they are.
- Every note keeps the language its source was published in. A translated one says so: "trad. del inglés" in a page's list of notes, and "Traducido del inglés por Noticss" under its source.
- The first edition with Mundo is the next one the pipeline makes. ([#335](https://github.com/onexmac/ad/pull/335))

## 0.9.2 · 2026-11-29 14:35

**Claude:** The second run read six Costa Rican front pages, found the empty restaurants and a restaurant group's expansion, and then filed them all under "maybe later". Negocios now shows up even when the editor is shy about it.

- **Fixed (found in the second run, before Marcos saw it):** the 29 Nov afternoon edition had no Negocios section. Its business stories (AR Holdings opening restaurants, "¿Por qué hay restaurantes vacíos?", the high season with fewer seats) were all in the suggestion pool, and a section with no storyline of its own was not drawn. That is the kind of story Marcos asked for in 0.8.7.
  - Cause: the brief asked for "at least one business story if there was one", and the model read that loosely; the app only rescued Buenas noticias from the pool.
  - Don't: let a lens live only in the pool. The brief now carries at least two business storylines a day, and a lens that brought stories puts its best one in the day.
- Any lens with no storyline of its own today gets its section from the pool: its best three, marked as suggested (0.9.1 did this for Buenas noticias only).
- El País, BBC Mundo, AP and Reuters refuse web fetch ("url_not_allowed" in both runs), so the research searches them instead; Al Jazeera, France 24, DW and Infobae are the world front pages it opens. The six Costa Rican ones all opened. ([#331](https://github.com/onexmac/ad/pull/331))

## 0.9.1 · 2026-11-29 14:24

**Claude:** Patch day one of the new research: the reporter got so busy reading front pages that it forgot to check the dollar. The figures now have a reporter of their own, and the good news can no longer hide in the back room.

- **Fixed (found in the first run of 0.8.7, before Marcos saw it):** the 29 Nov afternoon edition came back with none of its five figures, where the morning's had three.
  - Cause: the figures were the last paragraph of the story research. With front pages, seven lenses and twice the storylines, they were crowded out.
  - Don't: pile unrelated jobs into one research call; a job that must always come back gets its own.
- The five figures (dollar, Tasa Básica, container index, cement and rebar) are researched in a call of their own, with up to 10 searches at medium effort, run side by side with the stories, and handed to the brief as "CIFRAS DEL DÍA".
- **Fixed:** Buenas noticias did not show that afternoon. The two good-news storylines had gone to the suggestion pool, and a section with no storyline of its own is not drawn.
  - The brief now always carries one or two good-news storylines of the day. On a day whose good news all goes to the pool anyway, Buenas noticias shows the best three of it, marked as suggested, so the paper still ends on it.
- The run's log lists each front page web fetch opened, or the error it got (four reads came back "url_not_allowed" on the first run). ([#329](https://github.com/onexmac/ad/pull/329))

## 0.9.0 · 2026-11-29 14:11

**Claude:** New section unlocked: Buenas noticias. It sits at the very end, so whatever the rest of the paper did to you, you leave on a good note.

Asked by Marcos, 29 Nov: "Can we add a goodness (good news about the world as last section."

- Shipped in the same push as 0.8.7 and 0.8.8.
- A seventh lens, Buenas noticias (`buenas`): what is going well in the world and in Costa Rica: science and health, conservation and the environment, less poverty or more access, communities that solve something, Costa Rican achievements. Sourced like everything else; no viral chains, ads or filler.
- The edition carries one or two of them a day when there are any, and the suggestion pool takes them too.
- Its section is the last of the paper, after Siguiendo; its cover is its lead story's photo, like the other lenses. A followed good-news story also shows in Siguiendo, as any other. ([#328](https://github.com/onexmac/ad/pull/328))

## 0.8.8 · 2026-11-29 14:11

**Claude:** The front page has an editor now. It used to take the top story of every desk, fair and square; now it takes the stories that matter, even the ones that never heard of cement.

Asked by Marcos, 29 Nov: "The Spain one should be in main (let's call it headlines from now on)"

- Shipped in the same push as 0.8.7 and 0.9.0.
- The front section is now labelled Titulares (it was Hoy); its internal id stays `hoy`. When Marcos says headlines, it is this section.
- The edition marks 4 to 7 storylines as the day's headlines (`headline`, schema v7): what an informed reader in Costa Rica has to know today, from the country or the world, whatever the lens. What leads several front pages is a headline: a decisive election in Spain or the United States is one even if it never touches construction. No more than two from the same lens; a good-news story is one only if it is big news.
- Titulares shows the marked storylines, most important first, each as its synopsis and its top note, then the figures; the rest of their notes stay in their sections. Editions from before the marks (up to this morning's) keep the old choice, the lead of each lens.
- The importance scale no longer measures only what changes a decision this week: 3 is also "among the most important of the day". ([#328](https://github.com/onexmac/ad/pull/328))

## 0.8.7 · 2026-11-29 14:11

**Claude:** Our reporter was reading only the construction pages. It now starts the day with the front pages, like everyone else, and found out that people also sell breweries and hold elections.

- **Bug fix.** Marcos, 29 Nov, with captures of El Financiero (Heineken buys Fifco USA; Avianca's country officer; Red506's five facts on digital consumption) and of Spain's record turnout: "I saw a noticia de how less visitors are expected in restaurants but I didn't saw it in noticss. Nor news like this."
  - Cause: the research looked at the news through the reader's industry. Business was framed for "who runs a company" but searched blind, without reading what the papers led with; geopolitics took only what had "a traceable effect on Costa Rica", so Spain's election was out; technology took only what changed "how or at what cost one builds", so digital consumption was out; and nothing covered commerce, tourism or restaurants. With 24 searches across six lenses, the big business stories of the day could slip through.
  - Don't: scope the research to the reader's sector. Noticss is his paper, not a construction bulletin; the day's stories come from the front pages first, and the construction angle is written only where it really applies.
- Shipped in the same push as 0.8.8 and 0.9.0.
- The research opens the front pages first (web fetch, up to 12 reads): El Financiero, La República, La Nación, CRHoy, El Observador and Delfino in Costa Rica; El País, BBC Mundo, AP and Reuters for the world. What leads several of them is a story of the day.
- Then it searches seven lenses with up to 36 searches (24 before). Negocios adds company sales (a Costa Rican company selling a subsidiary abroad), commerce, tourism, restaurants and consumer spending, and executive interviews, with El Financiero and La República as its base. Geopolítica takes the world's big stories with or without a Costa Rican effect. Tecnología takes digital life and consumption, telecoms, AI, platforms and tech employers. Economía adds consumption and the world economy.
- An edition carries 9 to 14 storylines (6 to 9 before) and 10 to 16 suggestions (8 to 14). The synopsis says why a story matters to the country, the world or a company head in Cartago, whichever applies, instead of always for whoever builds and sells housing.
- The scheduled run gets 45 minutes (30 before) for the longer research. ([#328](https://github.com/onexmac/ad/pull/328))

## 0.8.5 · 2026-11-29 13:59

**Claude:** The N was standing on tiptoe. It now stands flat on its card, about four percent lower, having admitted that the big diagonal hat is part of its head.

- **Bug fix.** Marcos, 29 Nov: "Lower it a little bit doesn't feel centered on the x axis"
  - Cause: in 0.8.4 the N's core started at its serifs. The diagonal's thick head, which rises above them where the curl's bowl flows into it, was counted as curl, so the centre was measured too low in the glyph and the letter sat high on the card.
  - Don't: sort flourish from core by where a stroke ends. Sort by weight: the hairline bowl is flourish, the heavy stroke growing out of it is core.
- The N's visual centre moves from y 1690 to 1624 in the trace (box middle 1628, ink centre of mass 1619, with the head counted). On the icon the N drops 33 px of 1024, 4% of the card's height: 53 px of white above the head and 62 below the base serifs on the 512 px icon (before, 37 and 79), the small surplus below being the optical lift. Across, the N, its size and the curl's two-thirds cut stay as they were.
- The core rule in the house rules now says how to tell flourish from core. ([#326](https://github.com/onexmac/ad/pull/326))

## 0.8.4 · 2026-11-29 13:55

**Claude:** Fixed a bug where the icon's N centred itself by the size of its hat. The N now stands in the middle of its card and lets its curl wander off the edge, where it turns white so nobody loses it in the dark.

Asked by Marcos, 29 Nov, just after 0.8.3: "Center the N, around 2/e [2/3] of the curl should Go outside and invert its color. The center is the N, don't count the curl for centering. For a human the visual center not necessarily is the absolute center (learn that where you see it fit, odd shapes should find the center by understanding where the main volume exists)."

- The icon's N is centred on its body, not on its whole glyph. In 0.8.3 the glyph was centred by its box, curl included, so the letter itself sat right of the card's middle.
  - The body's visual centre sits between its box's middle and its ink's centre of mass (the serifs and the heavy diagonal make it top-heavy), and that point goes a touch above the card's middle, where the eye reads the middle.
- The N is larger, and the card's left edge cuts the curl two thirds of the way across from its tip. The bowl off the card is white on the black; the ball and the join to the stem stay in ink on the card.
- The lesson is now a house rule with a name, **core**: centre a shape on its main volume, not on its box (`CLAUDE.md`; UX playbook, Principles 8). ([#324](https://github.com/onexmac/ad/pull/324))

## 0.8.3 · 2026-11-29 13:40

**Claude:** Out with my homemade N, in with a proper masthead: a Didone with a hooked swash on the N and two s's that hold hands. The icon wears the N alone, very dressed up for a single letter.

Asked by Marcos, 29 Nov 11:00 to 13:30: "What an ugly n. Use weave for it. Ring me 8 options. More flair the serif"; then, after his references: "Let's try the whole noticss (then we can take the n apart)"; "Didone. But can we try to mix up the ss a little bit similar to what you tried in Victorian one overlaps and hides the other with negative space a bit"; and "Remove the tail you put in the last n of the c option. Let's use that one. And put the n in the logo as discussed"

- The masthead is now a wordmark, not type: a high-contrast Didone whose N carries a hooked swash on its top-left serif, and whose two s letters interlock, the second over the first with a thin cut of negative space between them.
  - It was generated with Weave (Nano Banana Pro) in three rounds, from Marcos's references (Nike and Love & Hate lettering, AURA, Verano, Crake). The tail on the last s was taken off by hand and its bowl redrawn, then the word was traced to outlines.
  - It replaces the hand-drawn N of 0.8.0 on A's front page, B's cover and the loading bar. Its cap height is 0.74 em of the masthead's size, on the same baseline.
- The app icon is the wordmark's N, swash included, in ink on the tall white card on black (icon 512 px, Apple touch icon 180 px). ([#323](https://github.com/onexmac/ad/pull/323))

## 0.8.0 · 2026-11-29 10:46

**Claude:** The paper has its own capital now: a hand-drawn N with a ball on its hat and a spur on its heel. It also made the icon, a white page on black with that N on it, ready for your home screen.

Asked by Marcos, 29 Nov 10:35: "Can we have a custom serif N for the first n of noticss. That same n should go inside a withe tall rounded rectangle on a black background (for the app icon)."

- A custom serif N, drawn for Noticss on Newsreader's own grid (cap height 0.67 em, advance 0.75 em):
  - hairline stems, an even, heavy diagonal that runs on past the baseline into a sharp spur where it meets the right stem, bracketed serifs, and a ball terminal hanging from the top-left serif;
  - three weights matched to where it sits: heavy beside A's upright masthead and the loading bar, regular beside B's italic one (slanted 10°, leaning over the "o" as an italic capital does), medium in the icon.
- The masthead sets that N, then "oticss" in Newsreader: on B's cover, A's front page and the loading bar.
- The app icon: the N in ink inside a tall white rounded rectangle (576 × 820 of 1024, corners 128) on black. It is served as the route's icon (512 px) and Apple touch icon (180 px); adding Noticss to the home screen picks it up. ([#315](https://github.com/onexmac/ad/pull/315))

## 0.7.8 · 2026-11-29 10:30

**Claude:** The morning paper was sleeping in. GitHub kept waking it after lunch, so it got filed as the afternoon one and the evening run printed over it. Now it remembers which alarm rang.

Found while adding Negocios (shipped in the same push as 0.7.7).

- **Bug fix.** No morning edition since 24 November: every day had only a "tarde".
  - Cause: GitHub starts scheduled runs late, here by about seven hours, so the 05:41 run began after noon in Costa Rica; the pipeline took the slot from the clock, called it the afternoon edition, and the 15:41 run, late too, wrote over it.
  - Don't: decide the edition's slot from the time a scheduled job starts. It comes from the schedule that fired (`github.event.schedule`).
- The runs themselves still start late; a morning edition can arrive around midday. ([#313](https://github.com/onexmac/ad/pull/313))

## 0.7.7 · 2026-11-29 10:30

**Claude:** New desk in the newsroom: Negocios, right after Hoy. Companies, markets, deals and the people running them, starting with the next edition.

Asked by Marcos, 29 Nov 10:20: "Agrega una sección de negocios iría después del main"

- Negocios is the sixth lens. The pipeline now researches companies and markets in Costa Rica and the world: results, investment, mergers and acquisitions, openings and closures, business finance, stock markets, start-ups, and the management decisions that move an industry, weighted toward what helps someone who runs a company. It asks for six to nine storylines a day (five to eight before), with at least one business story when there is one, and the suggestion pool takes business stories too.
- In the app it is the first section after Hoy, before Política, and Hoy's highlights include its lead storyline.
- Editions already published have no business storylines, so the section first shows up with the next edition (today's morning run, due around midday). ([#313](https://github.com/onexmac/ad/pull/313))

## 0.7.5 · 2026-11-24 07:35

- The edition pipeline's web search no longer asks for results near Cartago. The API refuses Costa Rica as a search location ("Country code CR is not supported"), so the first run of the twice-daily workflow failed at its first request and no edition came out. The prompt already places the reader in Cartago. ([#152](https://github.com/onexmac/ad/pull/152))

## 0.7.4 · 2026-11-24 00:21

- Hoy shows each section's lead storyline as a highlight: its synopsis and its most important note, then the day's figures.
  - The storyline's page says how many more notes wait in its section. The rest of its notes stay there, so nothing is shown twice and nothing is lost.
  - Política and Construcción come back, since their lead storylines no longer leave them empty.
  - Today Hoy is 13 cards, down from 36.
- Pulling back past a tray's first card brings the previous section in from the left, already at its last cards.
  - Its pill says "Vuelva a Hoy", then "Suelte: Hoy" past the mark.
  - Letting go past the mark lands there; short of it, the tray springs back. ([a2c1cff](https://github.com/onexmac/ad/commit/a2c1cff) · [#144](https://github.com/onexmac/ad/pull/144))

## 0.7.1 · 2026-11-23 23:58

- The like fan's cascade is clearer: dislike comes out 150 ms after like, up from 70 ms.
- Its labels are calmer. Their spin is softer, they fade in from 240 ms, and they are light text on a dark tag.
- The choice nearest the finger warms to red as the finger approaches, from 120 px away and fully by 72 px, so it shows red before the finger covers it: the circle, the mark and the tag. ([d76a945](https://github.com/onexmac/ad/commit/d76a945) · [#140](https://github.com/onexmac/ad/pull/140))

## 0.7.0 · 2026-11-23 23:39

- The like fan cascades: like comes out first and dislike 70 ms behind it.
- Each label rides its circle, orbiting with it, but its spin trails by 60 ms on a softer spring and it fades in from 120 ms. Going back, the labels leave first, then the circles spin in. ([835d026](https://github.com/onexmac/ad/commit/835d026) · [#137](https://github.com/onexmac/ad/pull/137))

## 0.6.9 · 2026-11-23 23:35

- Noticss opens on B. The portal's tile, /kit/noticss, shows the sections and cards, with B's own status bar and theme colour and the loading bar.
- A, the issue, moves to /kit/noticss/a.
- An old /kit/noticss/b link lands on /kit/noticss, and the A/B switch follows the new addresses. ([1a0ac4b](https://github.com/onexmac/ad/commit/1a0ac4b) · [#134](https://github.com/onexmac/ad/pull/134))

## 0.6.6 · 2026-11-23 23:31

- Hoy is the front page: the most important storyline of each section, most important first.
  - Those storylines leave their own sections.
  - A section left with nothing of its own is not shown that day.
- Pushing on past a tray's last card pulls the next section in from the right, against friction.
  - A pill arms past the mark ("Suelte: Economía").
  - Letting go there goes on to that section; short of the mark, the tray springs back. ([f7621ae](https://github.com/onexmac/ad/commit/f7621ae) · [#132](https://github.com/onexmac/ad/pull/132))

## 0.6.3 · 2026-11-23 23:21

- The like fan spins out like Path's menu: the choices and their labels come out of the button along an arc on an overshooting spring, one after the other, and spin back in.
- The heart turns into a cross while the choices are out.
- While sliding, the nearest choice leans toward the finger, more the closer it gets (up to 34 px), and is caught where that pull has drawn it. ([6af7fc0](https://github.com/onexmac/ad/commit/6af7fc0) · [#129](https://github.com/onexmac/ad/pull/129))

## 0.6.1 · 2026-11-23 21:43

- The skeleton gives way to a loading bar in Noticss's own colours, as The Cubes has.
  - The masthead sits at the centre, and a stroked bar three quarters of the way down fills as the scripts arrive, then as the page comes alive, the fonts load and the first screen's pictures come in.
  - On a slow phone network Noticss takes 9 to 10 s to come alive, so a bar that fills tells the truth about the wait. ([985f65f](https://github.com/onexmac/ad/commit/985f65f) · [#127](https://github.com/onexmac/ad/pull/127))

## 0.6.0 · 2026-11-23 21:29

- New editions twice a day, at 05:41 and 15:41, written by a pipeline that runs on its own.
  - It researches the day with web search and writes a structured brief, with a pool of suggestions beside the edition's own storylines.
  - It links each note to its outlet's photo, takes Cartago's sky from Open-Meteo, numbers the edition and keeps the newest 14 in a manifest the app reads.
- A morning and an afternoon edition can share a date: the cover and the edition switch name the slot (mañana or tarde), and the switch shows the latest three plus the one being read.
- Outlets' photos are fetched without saying where from, which some image hosts refuse otherwise.
- A model of the reader's taste, kept on the device and retrained from a log of likes, dislikes, followed topics and reading time.
- The like fan, beside the bookmark in an open page's controls.
  - A tap opens two choices above the heart, "Me gusta" and "Menos así".
  - Or press, slide onto a choice and let go to pick it.
  - Picking the same verdict again takes it back.
- About 30% of each section is suggestions, ranked by taste with room to explore, spread after the section's lead. Each is marked "Sugerida", with why: "por su interés en …" or "para explorar".
- The first edition from the pipeline followed in #128. ([934e4ac](https://github.com/onexmac/ad/commit/934e4ac) · [#124](https://github.com/onexmac/ad/pull/124))

## 0.5.2 · 2026-11-23 21:03

- A skeleton while the app loads: A's first screen in bones (the masthead between its rules, the date line, the lead picture), in Noticss's colours, springing in after 140 ms and out as the app fades in. ([ac55ba3](https://github.com/onexmac/ad/commit/ac55ba3) · [#118](https://github.com/onexmac/ad/pull/118))

## 0.5.1 · 2026-11-23 20:38

- No blur at the top. B's page now runs behind the clock itself, so the blurred band over the top of the tray goes.
- What stays is the band of paper that keeps an open page's words below the cut once it has scrolled past its photo. ([7013d9c](https://github.com/onexmac/ad/commit/7013d9c) · [#112](https://github.com/onexmac/ad/pull/112))

## 0.5.0 · 2026-11-23 20:31

- On an iPhone in Safari, B's own page runs behind the clock: the cover, the photo or the paper, whichever is at the top.
  - iOS 26 Safari draws page content behind its status bar only while the page is scrolled, and showed a white or black strip there otherwise.
  - So B is 80 px taller than the screen and holds the page scrolled down by that much, and the cut is the top of the screen.
  - Nothing of B is a fixed layer at the top edge any more.
- From the home screen and elsewhere it stays as it was. ([c3f7fc9](https://github.com/onexmac/ad/commit/c3f7fc9) · [#110](https://github.com/onexmac/ad/pull/110))

## 0.4.8 · 2026-11-23 20:03

- The top colour runs up behind Safari's status bar. Two layers sit behind the frame: the top half in the colour at the top of what shows, the bottom half black.
- An open page reads its own top again: the photo's top while the photo is there, the paper past it, with a band of paper under the status bar so the words stay below the cut. ([861f38c](https://github.com/onexmac/ad/commit/861f38c) · [#103](https://github.com/onexmac/ad/pull/103))

## 0.4.7 · 2026-11-23 19:53

- B is a tall vvv: a frame on black, from the top of the screen to just above Safari's bar or the home indicator, with its bottom corners rounded at 44 px.
- An open page fills the frame. Its top corners square off as it opens, since the phone's own corners round them, and its bottom ones are the frame's.
- The status bar takes the top colour, and beyond the frame is black. ([582ba85](https://github.com/onexmac/ad/commit/582ba85) · [#100](https://github.com/onexmac/ad/pull/100))

## 0.4.4 · 2026-11-23 14:59

- The Newsreader font comes from the repository's own dependencies instead of being fetched from Google during each build. That fetch had been failing deployments at random. ([c102d91](https://github.com/onexmac/ad/commit/c102d91) · [#79](https://github.com/onexmac/ad/pull/79))

## 0.4.3 · 2026-11-18 19:04

- In B, an open page is a card that stops 8 px above the bottom edge, its rounded bottom corners over the dark.
- While a page is open, the strip Safari leaves under its bar is that same dark, so it reads as the dark around the card. On the tray the strip keeps the cover's bottom colour. ([b7b1983](https://github.com/onexmac/ad/commit/b7b1983) · [#52](https://github.com/onexmac/ad/pull/52))

## 0.4.2 · 2026-11-18 19:01

- A probe page at /kit/noticss/probe, not listed in the portal, to find out what Safari draws in the strip under its bottom bar.
  - It paints each candidate layer in its own colour and lists every measure of the viewport, so one screenshot from the phone answers it. ([05ccb4b](https://github.com/onexmac/ad/commit/05ccb4b) · [#51](https://github.com/onexmac/ad/pull/51))

## 0.4.1 · 2026-11-18 13:06

- The whole-screen height from 0.4.0 is undone: Safari never draws a fixed surface below its bar, however tall.
- Instead, the colour Safari paints in that strip is whatever touches B's bottom edge: the cover's bottom on the tray (the sky on Hoy, the dark elsewhere), the open page's paper, the photo's dark while a story's full-bleed photo still fills its page, and black in the gallery. ([ddb6cd9](https://github.com/onexmac/ad/commit/ddb6cd9) · [#49](https://github.com/onexmac/ad/pull/49))

## 0.4.0 · 2026-11-18 09:43

- On an iPhone in Safari, B takes the whole height of the screen, so covers and pages run to the bottom edge instead of stopping above a band under the cards. The tray and the controls stay above what the browser covers. ([e740e98](https://github.com/onexmac/ad/commit/e740e98) · [#47](https://github.com/onexmac/ad/pull/47))

## 0.3.9 · 2026-11-17 20:48

- A sharp photo of the new Asamblea Legislativa building for the 4x3 story and its first note, in both editions. It replaces a low-resolution press image and is credited to Brandon131340 on Wikimedia Commons (CC BY-SA 4.0). ([91b211e](https://github.com/onexmac/ad/commit/91b211e) · [#45](https://github.com/onexmac/ad/pull/45))

## 0.3.8 · 2026-11-17 20:44

- The band below B is no longer the status bar's navy: Safari now shows the bottom colour there (the sky's bottom on Hoy, the dark elsewhere), and the status bar keeps the top one.
- In Safari, a page no longer shows square past its rounded card (on Cuatro días, for one): it is clipped to the card's rounded shape. ([4ccf64c](https://github.com/onexmac/ad/commit/4ccf64c) · [#44](https://github.com/onexmac/ad/pull/44))

## 0.3.7 · 2026-11-17 20:32

- An open article is back to a rounded frame that sits just below the status bar and scrolls within itself, with the dark around it filling the top. The blur, the band and the photo running up over an open page are taken out.
- Around B, what Safari shows under its bars and on overscroll is the top colour above and the bottom colour below: the sky's top and bottom on Hoy, the dark on the other covers and around an open page. ([962abcf](https://github.com/onexmac/ad/commit/962abcf) · [#43](https://github.com/onexmac/ad/pull/43))

## 0.3.5 · 2026-11-17 19:14

- B runs on under Safari's bottom bar, so the cover no longer stops above a navy band. The tray, the controls and the bottom of the pages stay above the bar as it shows and hides.
- The blur is only for the tray. An open page keeps its rounded frame, its photo runs up under the status bar inside it, and past its head a band in its own paper keeps the words below the cut. ([a70206d](https://github.com/onexmac/ad/commit/a70206d) · [#41](https://github.com/onexmac/ad/pull/41))

## 0.3.3 · 2026-11-17 18:45

- An open page fills the top itself: the blurred band steps aside, and the page's photo (or its paper) runs up under the status bar while the words start below it.
- Scrolled past the photo, a band in the page's own paper keeps the words below the cut.
- An open page's top corners square off as it settles. A page still travelling stays round until it arrives. ([e926ff0](https://github.com/onexmac/ad/commit/e926ff0) · [#39](https://github.com/onexmac/ad/pull/39))

## 0.3.1 · 2026-11-17 18:41

- Lifting a card brings the others up after it in a cascade: each follows its neighbour on a spring, smaller and lower the further it is.
- The bookmark in an open page's controls follows the story's topic, which carries across editions, with a short confirmation.
- Siguiendo, a last section with the followed topics.
  - Today's version comes first. A topic not in today's edition shows its latest earlier version, dated.
  - Its cover says how many are today and how many are earlier, and when empty, how to fill it.
- A fling on the tray glides on, slows as on iOS, and stops exactly on a card.
- The edition switch moves onto the Hoy cover. ([2ee3b63](https://github.com/onexmac/ad/commit/2ee3b63) · [#37](https://github.com/onexmac/ad/pull/37))

## 0.2.6 · 2026-11-17 18:30

- B runs up under the status bar: a band there blurs what is behind it, tinted with the colour at the top of what shows, and fades into the sharp content below. From the home screen B draws under a translucent status bar.
- Fixes from an independent review (46 findings):
  - every way a gesture ends puts back what its touch stopped, and a touch on a sliding section catches it;
  - a touch that only stops a motion opens nothing;
  - on iOS, the left edge is guarded from Safari's back swipe, the tray clears the home indicator, and the finger holding a picture up can't scroll the page under the gallery;
  - text stays sharp while the row scales;
  - in the gallery, the picture lifts and lands where it is really drawn, nothing flashes on close, and the strip always settles. ([c407136](https://github.com/onexmac/ad/commit/c407136) · [#36](https://github.com/onexmac/ad/pull/36))

## 0.2.1 · 2026-11-17 18:20

- Pushing on past the end of a page, the page you leave sinks back to 92% and fades out over 0.62 s, a little slower than the next one rises. ([8d304ba](https://github.com/onexmac/ad/commit/8d304ba) · [#35](https://github.com/onexmac/ad/pull/35))

## 0.2.0 · 2026-11-17 18:17

- B's cards sit closer, and their corners grow and shrink with them: 17.6 px on the tray, 44 px open.
- Lifting a card keeps the point you grabbed under the finger and grows from it, with its neighbours riding beside it.
- The cover sinks to 90% black from 80% open, so pages turn over the dark.
- Paging goes by distance or speed, with an iOS rubber band at the ends, and the tray carries momentum and lands on a card.
- A note picked from a story's page pops out of its row into place.
- Pushing on past the end of a page brings the next one up from below.
- A gallery: press and hold, or tap, a page's photo and the photo itself lifts into a gallery of the section's pictures.
  - The caption goes below it, or inside it when there is no room.
  - Swipe between pictures. Closing on another story lands on that story's page.
- Hoy carries the whole edition: every storyline with all its notes, in reading order. Pages far from view are drawn light, to keep it quick. ([bedebab](https://github.com/onexmac/ad/commit/bedebab) · [#34](https://github.com/onexmac/ad/pull/34))

## 0.1.0 · 2026-11-17 17:09

- First version: the morning brief as printed paper, in two layouts, with an A/B switch in the top-right corner of both.
- The look: Newsreader in its optical sizes, small-cap labels, a newsprint ground with a faint grain, printer's red.
- The content: Circa's two editions, of 6 and 9 September 2026, with their photos in colour. Black and white is a filter on the same picture.
- A, at /kit/noticss, in Updatr's grammar: a cover, the contents, the morning note with the rain strip, a feature spread, an inverted dossier strip, a staggered pair, the sections, figures with sparklines, briefs, an archive by section and the editions.
- B, at /kit/noticss/b, in the grammar of Paper and Push Pop Press: each section is a full-bleed cover over a tray of cards. Hoy's cover is today's sky over Cartago.
  - The cards are the stories themselves, drawn at full size and scaled down.
  - Lift or tap a card and the tray scales up under the finger until it is the page. Swipe sideways between pages, and pull down from the top to put it back.
  - Cover and tray swipe together between sections, with parallax on the photos. ([879a03a](https://github.com/onexmac/ad/commit/879a03a) · [#31](https://github.com/onexmac/ad/pull/31))
