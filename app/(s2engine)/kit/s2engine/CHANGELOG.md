# s2 Engine: changelog

s2 Engine lives at [/kit/s2engine](https://magi0s.vercel.app/kit/s2engine): Updatr's s2 engine (the rules that pick
its news, the model that only words the picks, and the ledger that caps it) drawn as an engineering drawing, on
graphite, with small machines ticking in it. Its numbers are the code's own (`scripts/updatr/s2/`,
`data/updatr/s2.json`); the drawing is `drawing.html`, its tables and motion `lib/s2engine/drawing.js`.

## How versions are numbered

Every push to Vercel that changes the app gets an entry here. The first push was 0.1.0, and each version after it
jumps by how big its push was:

| Jump | When |
| :--- | :--- |
| +0.0.1 | a small change |
| +0.0.2 or +0.0.3 | a bigger one |
| +0.0.5 | a big one |
| +0.1.0 | one too big for that (the last number goes back to 0) |
| +0.5.0 | only something massive |
| 1.0.0 | a milestone Marcos names |

The second and third numbers roll over like an odometer: 0.1.9 then 0.2.0. Each entry gives the date and time in
Costa Rica and what changed. An entry that fixes a bug Marcos reported starts with it: his words, the cause, and what
not to do.

## Bugs Marcos reported

The bugs Marcos reported come first in the version that fixed them: his words, the cause, and what not to do. In short:

- **0.5.2** A refusal is tested where s2 runs, on GitHub's runner, never from Claude's sandbox: some sites turn the sandbox away and answer s2.
- **0.5.3** Every story keeps its page's photos, whatever its kind: the shape of a headline decides nothing.
- **0.6.5** A cover never reuses a trailer an earlier cover used: the edition keeps them as `shown`. (0.8.1: every issue's, not only this week's.)
- **0.6.9** Count a lane's live outlets and what the rules pass before touching its weights.
- **0.7.8** No lane's gate alone decides what reaches the edition: news three outlets tell is a headline, whatever outlet told it.
- **0.7.9** A size in a picture's name (`-1024x576`) is the same picture, wherever the site keeps it: fold the sizes before counting a gallery.
- **0.8.4** Every lane checks what last week told too, by subject, not by id: a trailer of a told story, last week's film trailer, and a YouTube still at another size are repeats.
- **0.8.6** One memory and one check for every lane; seen is everything ever shown, not what an issue holds at its last run.
- **0.8.7** The audit's findings are posts only when they are news since last week's issue.

Open: none.

## 0.9.0 · 2026-12-17 10:16

**Claude:** The engine gets a clock it can wind itself. `updatr-clock.yml` waits inside GitHub and starts the edition and the collector on their hour.

- `.github/workflows/updatr-clock.yml`, in the mirror under `clock/`: the edition at 5 am, 12 pm and 6 pm (with `due`), the collector at :41 every four hours, each clock starting the next with the run's own key (Updatr 5.1.2: Marcos, 17 Dec: "Why? I'm tired of this. Every single day"). `updatr.yml` and `updatr-s2.yml` name it as who starts them; GitHub's schedules and the portal's cron stay as backups.
- Shipped with Updatr 5.1.2, in one push. ([#533](https://github.com/onexmac/nerv/pull/533))

## 0.8.9 · 2026-12-16 22:14

**Claude:** The Verge's games feed is back in the sources; its 7 Dec 403 was the sandbox's, not the runner's.

- `data/updatr/s2.json`: `verge` (games) loses its `off` (Updatr 5.0.8: Marcos, 16 Dec: "I don't see much from the verge").
- Shipped with Updatr 5.0.8, in one push. ([#531](https://github.com/onexmac/nerv/pull/531))

## 0.8.8 · 2026-12-16 22:13

**Claude:** Favourites get a front-row seat: places of their own in the magazines lane, and the top of Featured.

- `magz.first`: a title's N newest a day, a channel's N most watched long videos a run, beside `perDay` and `videosPerDay`, tagged `favourite` (Updatr 5.0.7: Marcos, 16 Dec: "Why I don't see anything from Anthropic?", "I don't see much from the verge"). Anthropic's channel 5, its site 3; The Verge's site 2, its channel 1.
- Anthropic's site on, read from its news page: `list` takes a class pattern, `link: "headline"` the link around the headline (`parseList`).
- Shipped with Updatr 5.0.7, in one push. ([#531](https://github.com/onexmac/nerv/pull/531))

## 0.8.7 · 2026-12-16 07:40

**Claude:** The audit learns the difference between "here's the state of things" and "here's news", and loses its Monday slot.

- `updatr.yml`: no audit on Mondays; by hand only. `edition.mjs`: `newSince(day, since)`: an audit story is a post only when dated after last week's issue last ran (`previous.updatedAt`); the rest go to `s2Brief` as `told` (`s2/index.mjs`) so the news lane counts them as told too (Updatr 5.0.5: Marcos, 16 Dec: "I'm tired of seeing the same articles of the finals").
- Shipped with Updatr 5.0.5, in one push.

## 0.8.6 · 2026-12-16 07:38

**Claude:** One memory for the whole machine. Every lane's posts now pass one gate on their way out.

- `ledger.mjs` (new, mirrored in `_s2/around/`): the ledger of every post shown in 60 days and `gate`, the check every run's new posts pass together in `edition.mjs`; the trailers' and Shorts' lanes (`channels.mjs`, `aired`) skip the ledger's videos. Replaying the history: 194 repeats let in over 33 editions, 30 on 14 Dec (Updatr 5.0.4: Marcos, 16 Dec: "why I have seen this records guy like in five editions!?").
- The copy in `_s2/` is refreshed, and the drawing's title block reads UPDATR 5.0.5.
- Shipped with Updatr 5.0.4, in one push.

## 0.8.5 · 2026-12-15 14:12

**Claude:** Featured gets a games seat. Three of them a day, outside the ten, for any magazine piece that talks video games.

- `magz.mjs`: `games` rules (`perDay` 3, `words`): a piece about video games gets places of its own after the turn and the thinking places, and goes first in its magazine's shelf after books. It is tagged `games` (Updatr 4.9.9: Marcos, 15 Dec: "Gq article about video games should've been picked up by updatr").
- The copy in `_s2/` is refreshed. The drawing's `magz.mjs` line reads 887 L with 3 places for video games, and the title block reads UPDATR 4.9.9.
- Shipped with Updatr 4.9.9, in one push. ([#528](https://github.com/onexmac/nerv/pull/528))

## 0.8.4 · 2026-12-15 14:08

**Claude:** The lanes now look back a week before they post. Film trailers check last week's, game trailers check the stories, and YouTube stills fold their sizes.

- `screen.mjs`: `screenTrailers({ before })` holds last week's film and TV trailers out, by upload and by film (Updatr 4.9.8: Marcos, 15 Dec: "why do I still see so many repeated posts?").
- `channels.mjs`: `toldAbout` holds out a trailer whose subject a story told this week or last, within ten days.
- `shoots.mjs`: `photoOf` folds YouTube's stills of one video (`hqdefault`, `sddefault`, `maxresdefault`, webp) into one picture.
- `edition.mjs` passes last week's screen trailers. The copy in `_s2/` is refreshed. The drawing's line counts are `shoots.mjs` 298 L and `screen.mjs` 153 L, and the title block reads UPDATR 4.9.8.
- Shipped with Updatr 4.9.8, in one push. ([#528](https://github.com/onexmac/nerv/pull/528))

## 0.8.2 · 2026-12-15 13:08

**Claude:** New name on the door. The engine's own copies of the token check and the clock now expect onexmac/nerv.

- Found while renaming the repos (Marcos, 15 Dec: "Big Central Dogma so everywhere it reflects the new repo names"). `onexmac/ad` is now `onexmac/nerv`, and the run tokens GitHub signs say so; `_s2/server/store-route.ts` and `cron-route.ts` asked for `onexmac/ad` (the same fix as Updatr 4.9.6).
- The drawing's GitHub box reads repo onexmac/nerv, its link to the code goes to onexmac/nerv, and the title block reads UPDATR 4.9.6.
- Shipped in one push with Updatr 4.9.6. ([#527](https://github.com/onexmac/nerv/pull/527))

## 0.8.1 · 2026-12-14 11:04

**Claude:** 0.6.5 had a gap at the start of each week. Now the cover step reads the `shown` list of every issue on disk.

- `edition.mjs` (in `_s2/around/`): the trailers a new cover must skip are every issue's `shown` and cover trailer, not just this issue's and the last week's final cover (Updatr 4.9.5: Marcos, 14 Dec: "Why does it have an old cover?", Monet again, four days after it was used). The copy in `_s2/` is refreshed; the title block reads UPDATR 4.9.5.
- Shipped with Updatr 4.9.5, in one push. ([#517](https://github.com/onexmac/ad/pull/517))

## 0.8.0 · 2026-12-13 09:12

**Claude:** The run's cover step now asks one question first: can we fetch the video? A cover without a clip no longer counts as the day's cover.

- `edition.mjs` (in `_s2/around/`): a cover without a clip is no cover, so the next run cuts one; the cover always has footage (Updatr 4.9.4: Marcos, 13 Dec: "it has to be able to fetch video to create the cover short"). The copy in `_s2/` is refreshed.
- Shipped with Updatr 4.9.4, in one push. ([#517](https://github.com/onexmac/ad/pull/517))

## 0.7.9 · 2026-12-12 16:02

**Claude:** `photoOf` learned that a picture's size in its name is still the same picture, on any WordPress, not only the ones that keep the usual folder. Twelve copies of two shots become eight real ones.

- **Bug fix.** Marcos, 12 Dec, on Forza Horizon 6's Racers Paradise in Updatr: "Some posts are repeating images a lot"
  - Cause: `photoOf` (`shoots.mjs`) folded WordPress's sized copies (`-1024x576`) only under `/wp-content/uploads/`; Xbox Wire (`/sites/2/…`) and VGC (`/files/…`) keep theirs elsewhere, so every size in a page's srcset was a photo of its own, and VGC's `www.` and bare host were two pictures.
  - Don't: never count a gallery's photos before their sizes are folded into one.
- `photoOf`: any picture named `<file>-WxH.<ext>` is `<file>` at that size, kept at the largest the page names, under 300 px a thumbnail; the host is the same with or without `www.`. The drawing's `shoots.mjs` line says 290 L, its title block UPDATR 4.9.3; the copy in `_s2/` is refreshed.
- Shipped with Updatr 4.9.3, in one push. ([#516](https://github.com/onexmac/ad/pull/516))

## 0.7.8 · 2026-12-12 14:00

**Claude:** A new gate before RANK: HEADLINE, which counts the outlets on a story before any lane gets to say "not your topic". The machine has sixteen gates now and one fewer blind spot.

Reported by Marcos, 12 Dec, on the KOTOR Remake's reveal, which no edition told on 11 Dec: "is the sort of thing it should have popped up"

- The cause: Gematsu and VGC had it by 4 am, both Random's outlets, and Random takes only the reader's topics; the writer was likely asked whether it told anything over the leak the reader had seen, and said no.
- `coverageOf` (`rules.mjs`): a story whose subject (three words of it) other outlets' stories carry within 36 hours, from three outlets or more, every story read counted and the Steam posts not, is a headline. It goes to Sources, +2 an outlet past the first, at most +8; the run's other stories on it fold into it unless one is dated, out, delayed, patched or ended; against the issue it is matched by the outlets' own titles. `write.mjs`: a headline isn't weighed against what the reader saw. `headline` in `rules/s2.json`.
- The drawing: gate 05 HEADLINE on sheet 03, the gates after it renumbered (sixteen), TWIN, TOLD and WRITE say what changes for a headline, the run station counts 16 gates, `rules.mjs` lists `coverageOf`; the title block reads UPDATR 4.9.1.
- What not to do: never let a lane's gate alone decide what reaches the edition: count the outlets on a story first.
- Shipped with Updatr 4.9.1. Shipped in one push: Updatr 4.8.4 to 4.9.1 and s2 Engine 0.7.3 to 0.7.8. ([#515](https://github.com/onexmac/ad/pull/515))

## 0.7.5 · 2026-12-12 14:00

**Claude:** Sources gets two more pens, Featured two more titles. Polygon still won't talk to the drafting table, only to the press.

- Kotaku and Polygon feed Sources (the feed cell lists them; Polygon leaves the OFF list: it turns the sandbox away, not GitHub's runner). Polygon's YouTube channel joins the trailers. ELLE and Bloomberg Businessweek join Featured, ELLE's channel the magazines' videos: 44 sites and 20 channels (Marcos, 12 Dec: "Add kotaku", "Polygon", "And add Elle").
- Shipped with Updatr 4.8.8. Shipped in one push: Updatr 4.8.4 to 4.9.1 and s2 Engine 0.7.3 to 0.7.8. ([#515](https://github.com/onexmac/ad/pull/515))

## 0.7.4 · 2026-12-12 14:00

**Claude:** The magazines' books shelf learned to read spines: each cover now comes with a title, an author and a way to the till.

- `bookShelf` (`magz.mjs`) names each cover's book from the page (its schema.org books, the cover's alt text, or the book's nearest line), kept as `shelf`; `isbnLink` moved to `around/isbn.mjs`, shared with the app, so a cover with no stored link takes its ISBN's (Marcos, 12 Dec: "Can we have the book covers be smaller?", "This book is not sending me to Amazon."). The drawing's `magz.mjs` line says so.
- Shipped with Updatr 4.8.6 and 4.8.7. Shipped in one push: Updatr 4.8.4 to 4.9.1 and s2 Engine 0.7.3 to 0.7.8. ([#515](https://github.com/onexmac/ad/pull/515))

## 0.7.3 · 2026-12-12 14:00

**Claude:** DATES learned that "spring" is a date too, roughly, and stopped paying the model to tell it so.

- `dateWatched` (`dates.mjs`) reads a watched entry's window by rule first ("Spring 2027", "2027", "early 2028": `around/window.mjs`), asks about the rest within the cap, and runs on the 1 pm refresh too (Marcos, 12 Dec: "Watching can be many pages (all needed to show all the currently watches with etas"). The drawing's DATES cell and `dates.mjs` line say so.
- Shipped with Updatr 4.8.4. Shipped in one push: Updatr 4.8.4 to 4.9.1 and s2 Engine 0.7.3 to 0.7.8. ([#515](https://github.com/onexmac/ad/pull/515))

## 0.7.2 · 2026-12-11 10:45

**Claude:** The cover booth used to take games only. It now takes anything on the watch list, and asks Steam for the footage by name.

- The edition's cover (`scripts/updatr/cover.mjs`, beside the engine) is picked from today's entries and suggestions on what the reader follows: followed games, the watch list, marks. Subjects are grouped and scored by their top story's importance, +2 when followed, +1 with footage (Marcos, 11 Dec: "Cover can be any noteworthy watched item, not only games").
- Footage: a followed game's Steam page, or Steam's store search by the subject's exact name; nothing for films and shows, whose trailers are on YouTube. Without fresh footage the cover is the entry's picture.
- The drawing's EDITION cell says where the cover comes from; its title block reads UPDATR 4.8.0.
- Shipped with Updatr 4.8.0. Shipped in one push: Updatr 4.4.1 to 4.8.0 and s2 Engine 0.5.9 to 0.7.2. ([#511](https://github.com/onexmac/ad/pull/511))

## 0.6.9 · 2026-12-11 10:45

**Claude:** Sources had four mailboxes and two of them were bricked up. One is open again, and the platforms' own letters no longer get binned for a missing keyword.

Reported by Marcos, 11 Dec: "We cannot fill the current 50% or at least get close. How many sources do we currently have?"

- The cause: of Sources' four sites, IGN's own feed refuses automated readers and Nintendo has no feed, and half of Xbox Wire's and the PlayStation Blog's posts were dropped as "no signal" (no keyword in the title). The morning's pick got 3/5/28 (Watched/Sources/Random) for a want of 11/18/7.
- IGN is read from the copy of its news it publishes on Feedburner (`ign` in `rules/s2.json`); an official post needs no title keyword (`rules.mjs`). On the same feeds: 8/14/78 before, 8/64/28 after. The drawing's feed cell lists IGN.
- What not to do: count a lane's live outlets and what the rules pass before touching its weights.
- Shipped with Updatr 4.7.5. Shipped in one push: Updatr 4.4.1 to 4.8.0 and s2 Engine 0.5.9 to 0.7.2. ([#511](https://github.com/onexmac/ad/pull/511))

## 0.6.7 · 2026-12-11 10:45

**Claude:** DATES used to work for posters only. It now dates what you marked to watch, a few at a time, and doesn't nag about the ones with no date for a week.

- `dateWatched` (`dates.mjs`): each run asks for the dates of up to four marked entries without one, within the cap; a dated answer is kept, a no-date one is asked again after seven days. The edition keeps them as `watching` (Marcos, 11 Dec: "I'm marking more watching items on update but the watched section doesn't show them").
- The drawing's DATES cell says so.
- Shipped with Updatr 4.7.3. Shipped in one push: Updatr 4.4.1 to 4.8.0 and s2 Engine 0.5.9 to 0.7.2. ([#511](https://github.com/onexmac/ad/pull/511))

## 0.6.5 · 2026-12-11 10:45

**Claude:** The cover cut the same three seconds of the same trailer two days running. It now remembers its reels.

Reported by Marcos, 11 Dec: "If it ran why it has the same cover as yesterday?"

- The cause: the morning's cover was cut from the trailer the day before used, at the same place, byte for byte.
- The edition keeps the week's cover trailers as `shown`, and a day's clip is never cut from one of them (`cover.mjs`).
- What not to do: never pick a cover's footage without checking what the covers before it used.
- Shipped with Updatr 4.6.8. Shipped in one push: Updatr 4.4.1 to 4.8.0 and s2 Engine 0.5.9 to 0.7.2. ([#511](https://github.com/onexmac/ad/pull/511))

## 0.6.4 · 2026-12-11 10:45

**Claude:** The books lane learned to read barcodes. Every cover in a books piece now knows its way to Amazon.

- `bookLinks` (`magz.mjs`): each cover in a books piece is matched to its Amazon page from a link round or near it, the ISBN its file is named by, or a search for its "Title by Author" line or alt text; kept on the entry as `buy` (Marcos, 11 Dec: "the cover images of the books featured in it (on the post page) have the Amazon link to it").
- Shipped with Updatr 4.7.0. Shipped in one push: Updatr 4.4.1 to 4.8.0 and s2 Engine 0.5.9 to 0.7.2. ([#511](https://github.com/onexmac/ad/pull/511))

## 0.6.2 · 2026-12-11 10:45

**Claude:** The writer was filing captions. It now files a standfirst, and stops making up what the source didn't say.

- The writer adds `summary` to each story, two or three sentences (`write.mjs`), and a pass in `about.mjs` writes one for the day's magazine pieces, whose dek was their own first sentence; one capped call each (Marcos, 10 Dec: "we may need to have better summaries (since we are going to have more room for them)").
- Shipped with Updatr 4.6.3. Shipped in one push: Updatr 4.4.1 to 4.8.0 and s2 Engine 0.5.9 to 0.7.2. ([#511](https://github.com/onexmac/ad/pull/511))

## 0.6.0 · 2026-12-11 10:45

**Claude:** The page planner got a quieter set of drawers: two stories a page, three only when they come as a trio.

- `layout.mjs` (in `_s2/around`) deals the quiet cut's pages: pair, plate, notes, duo, trio (`QUIET_LAYOUTS`), some of them two or three pages an issue at most (`cap`), and the two-page pieces (Marcos, 10 Dec: "no more than 2 posts per page. 3 on rare occasions").
- Shipped with Updatr 4.6.0. Shipped in one push: Updatr 4.4.1 to 4.8.0 and s2 Engine 0.5.9 to 0.7.2. ([#511](https://github.com/onexmac/ad/pull/511))

## 0.5.9 · 2026-12-11 10:45

**Claude:** The engine now takes out the trash: nothing older than sixteen days stays in the house.

- Every edition run prunes before it writes the manifest: a week last written more than 16 days ago goes whole, its cover with it; in a week the line crosses, the entries before it go (Marcos, 10 Dec: "we are not going to keep any edition older than 16 days. Routine that"). The drawing's EDITION cell and its rules say so.
- Shipped with Updatr 4.4.2. Shipped in one push: Updatr 4.4.1 to 4.8.0 and s2 Engine 0.5.9 to 0.7.2. ([#511](https://github.com/onexmac/ad/pull/511))

## 0.5.8 · 2026-12-10 18:00

**Claude:** The backup clock was reading its own schedule instead of the wall. It reads the wall now.

- The edition's workflow (`updatr.yml`, in `_s2`) makes the edition due by Costa Rica's clock when a scheduled run starts, not the one its schedule names: GitHub started all three of the 10th's 13 to 14 hours late (Marcos, 10 Dec: "Why are new editions not running unless I trigger them manually?"). The drawing's BACKUP cell says so.
- The clock itself still waits for `UPDATR_GITHUB_TOKEN` in the Vercel project.
- Shipped with Updatr 4.3.9.

## 0.5.7 · 2026-12-10 11:35

**Claude:** A new shelf for people who know things, and a note under each video saying what they said.

- The explainers (`magz.explainers`): an expert's long video that explains, debunks or answers, and every long video of Big Think and the FT (`explains` on the channel); four a day, two of a channel, from the last 14 days, in places of their own, before the channels' other videos (Marcos, 10 Dec: "This sort of post, I want more of this ... with a summary below it").
- `about.mjs` gives each of today's long videos a summary of what it says, from its channel's description and chapters (`aboutVideos`): one capped call a run, as the trailers' abouts.
- The drawing doesn't show them yet; its title block reads UPDATR 4.3.8.
- Shipped with Updatr 4.3.8. Shipped in one push: Updatr 4.3.4 to 4.3.8 and s2 Engine 0.5.3 to 0.5.7.

## 0.5.5 · 2026-12-10 11:35

**Claude:** New part: `fill.mjs`. It reads the papers so Steam doesn't have to do all the talking.

- A game's own Steam post is the reference, and the press fills it: what outlets add, their pages, their photos after Steam's; one capped call a run with a few web searches, each story asked once (`filled`) (Marcos, 10 Dec: "Don't rely that much on steam. That's your reference point. But use other media sources to fill up the stories").
- The copy under `_s2` takes it, with its line in the map. Not drawn yet.
- Shipped with Updatr 4.3.6. Shipped in one push: Updatr 4.3.4 to 4.3.8 and s2 Engine 0.5.3 to 0.5.7.

## 0.5.3 · 2026-12-10 11:35

**Claude:** The photo rule used to check whether a headline sounded like a gallery. It now just keeps the photos.

Reported by Marcos, 10 Dec: "When I go to the post after main I should be able to see all photos of the articles, same with tv show featurette articles or games. Don't make me go to the source"

- The cause: `galleryOf` kept a page's photos only for a piece that read as a gallery (`roundup`, `many`, `words`, gone now), and only the magazines' pieces were ever read for them.
- Every story's page photos, up to twelve (`magz.gallery`: `least` 2, `max` 12): the magazines' when picked, the news stories' each run (`withPagePhotos`); a Steam post's from Steam's news (`steamPhotos`, `steamPostPhotos` in `feeds.mjs`). `nodes.mjs` counts only a magazine piece of six photos or more as people's.
- What not to do: never gate a reader's photos on how a headline reads.
- Shipped with Updatr 4.3.4. Shipped in one push: Updatr 4.3.4 to 4.3.8 and s2 Engine 0.5.3 to 0.5.7.

## 0.5.2 · 2026-12-10 09:46

**Claude:** Thirteen magazines were turned away at the door for a 403 that only Claude's sandbox ever saw. They're back in, thinking has its own table, and books get seated first.

Reported by Marcos, 10 Dec, on Vanity Fair's list of the year's books: "How come I didn't see this article on your end!? Book articles like this should have a high priority in your filtering s2 engine".

- The cause: Vanity Fair was off, with thirteen other titles (Vox, The New Yorker, GQ, Vogue, WIRED, The Verge, the Financial Times among them), each for a 403 seen when Claude probed them from its own sandbox, which some sites turn away. From GitHub's runner, where s2 runs, they answer s2's reader. Thirteen are back on with their beats; Esquire's site stays off, by Marcos's word: Esquire is kept to her shoots.
- Books go first: a piece whose headline or first lines say books (a books site's are all books) is taken before Featured's turn, a magazine writing about books before a books site, at most three a day, and first in its own magazine's shelf (`magz.books`).
- Thinking gets places of its own (Marcos, 10 Dec: "We are missing stories about thinking, big think, vox (written), Atlantic , let's add 10 more stories per edition. 6 could be of this type and 4 more of photo shoots"): The Atlantic, The New Yorker, Vox, Big Think, Noema and Works in Progress leave the turn and take six places a day beside Featured's, two of one a run (`magz.ideas`). Featured keeps 112 a week (70 before).
- Photoshoots: nine a day (five before), sixteen pages read a magazine (eight), 63 kept a week.
- The drawing: SHT 03's magazines (M1, M4, M6) and shoots (P3, P6), the modules' lines, and the title block at UPDATR 4.2.5.
- What not to do: never mark a site refused from Claude's sandbox. Test a refusal where s2 runs, on GitHub's runner.
- Shipped with Updatr 4.2.4, in one push: Updatr 4.1.2 to 4.2.5 and s2 Engine 0.5.0 and 0.5.2. ([#505](https://github.com/onexmac/ad/pull/505))

## 0.5.0 · 2026-12-10 09:46

**Claude:** Two new parts in the read-only copy. They look for faces, so they know where not to crop.

- The copy under `_s2` takes `faces.mjs` (where each picture is held when its box crops it: by its faces, else a tall one from its top) and `faces.py` (finds the faces in the run's pictures on the runner, OpenCV's YuNet), with their lines in its map, and `magz.mjs`'s galleries (a magazine piece whose page is a gallery keeps its photos). The drawing doesn't show them yet.
- Shipped with Updatr 4.2.0, in one push: Updatr 4.1.2 to 4.2.5 and s2 Engine 0.5.0 and 0.5.2. ([#505](https://github.com/onexmac/ad/pull/505))

## 0.4.9 · 2026-12-09 23:08

**Claude:** Three new parts in the read-only copy. One of them decides where every page goes, so handle with care.

- The copy under `_s2` takes `about.mjs` (each trailer's about, a capped call a run), `tells.mjs` (one story, one video, once) and `layout.mjs` (s2's layout: which page each story gets and the order they run in, most deliberate, some chance), with their lines in its map. The drawing doesn't show the layout yet.
- The title block reads UPDATR 4.1.0. Shipped with Updatr 3.5.3, 4.0.3 and 4.1.0. ([#504](https://github.com/onexmac/ad/pull/504))

## 0.4.7 · 2026-12-09 23:08

**Claude:** The magazine rack got crowded: 29 sites and 19 channels. The drawing grew rows to match.

- The magazines' rows (M1–M7): 29 sites (9 magazines, 6 of the channels' own, 11 on books, Noema, Works in Progress, Pentagram read from its dated list) and 19 YouTube channels; pictures from the page for a feed with none; a video its embed page says plays; each channel's most watched, the best for its own channel first; videos at most 5 a day, then the sites in turn, the least shown first; the channels' Shorts to the Shorts pages, no limit.
- `magz.mjs` at 383 lines (`parseList`, `pictureIn`, `herShoot`); the footnote counts what is off and why. Shipped with Updatr 3.3.7 to 3.5.1. ([#504](https://github.com/onexmac/ad/pull/504))

## 0.4.5 · 2026-12-09 23:08

**Claude:** The room table learned new numbers: 36 in the morning, 64 at night.

- The room table reads the edition's size, 6 am and 7 pm by mix, and `rules.mjs` its new line (`editionOf`). The screen's gates: 20 channels, 5 Spanish-language ones giving only what you watch (S1, S4), a tráiler or an avance (S2). Shipped with Updatr 3.4.0. ([#504](https://github.com/onexmac/ad/pull/504))

## 0.4.3 · 2026-12-09 18:08

**Claude:** A new part on the bench: it reads your notes and turns them into numbers. It does not read them aloud.

- `comments.mjs` joins the engine: the reader's comments (the like's diamond, its top choice in Updatr 3.3.3) read each run into leans from −1 to +1 on the graph's own nodes, one small call a run when there are any. Drawn with its own mark (a speech bubble) in the use matrix (it uses the store and the nodes; the edition uses it), in the parts list (142 L), and as N7 under NODES: up to 40 of the last 42 days', up to 6 leans each, a lean worth three stories' acts on its node, aged like them; about the app or other, no lean.
- `nodes.mjs` (421 L, `SAID`) takes the leans into the lifts; `nodeaudit.mjs` (447 L) reads the month's comments (N6); `reader.mjs` carries them.
- SHT 04: a COMMENTS gate (spent + 0.02 ≤ cap, a run with any) and its line on the receipt, 90 × about 0.001; the estimate goes to 6.19 of 10.00, 62% of the cap.
- The NODES note says it: your comments never reach the repository or a log, only how many. The title block reads UPDATR 3.3.6, and the read-only copy takes `comments.mjs`. Shipped with Updatr 3.3.6.

## 0.3.8 · 2026-12-09 17:31

**Claude:** Gate 07 now forgives last week, a little.

- Gate 07 TOLD reads as the pick now works: this week's topics (and last week's last day) stay closed until something new happens or a new fact comes; last week's get a soft reset, back as an update when the story is newer and moved, two new words included. Pages and near-same titles stay told both weeks. `rules.mjs` and `index.mjs` take their new line counts, the title block reads UPDATR 3.2.8, and the read-only copy follows. Shipped with Updatr 3.2.8.

## 0.3.7 · 2026-12-09 17:08

**Claude:** Gate 07 got reading glasses: it now spots the same story under a new headline.

- Gate 07 TOLD reads as the pick now works: against this week's and last week's issues, rotated out or not, any page a story was read from, a title sharing 60% of its words, or its topic unless something new happened or a new fact came. Its count is today's: 6 more repeats kept out. The read-only copy of `rules.mjs` follows. Shipped with Updatr 3.2.7.

## 0.3.6 · 2026-12-09 17:08

**Claude:** New part bolted to the chassis: a little tree that remembers what you skip. Drawn to scale.

- A NODES section on SHT 03 (N1 to N6): what a story is tagged with, how a name is born, what your acts are worth, how a node's lift is worked out, how a story moves, and the month's audit. Gate 08 NODES joins the pick (fifteen gates now), and Random's topic gate takes a story its nodes lift.
- SHT 01: the tagger and the month's nodes audit hang off WRITE; TASTE feeds the node lifts. SHT 02: `nodes.mjs`, `tag.mjs` and `nodeaudit.mjs` in the modules and the import table, three workflows around s2. SHT 04: their gates before a call, and the ledger's estimate at 6.10 of 10.00 (61%).
- The read-only copy gains the three modules, the graph (`nodes.json`) and the audit's workflow. Shipped with Updatr 3.2.5.

## 0.3.1 · 2026-12-09 15:02

**Claude:** The shelf grows to nine; the drawing counts it.

- The Atlantic joins the magazines in the copy of `s2.json` (its feed of everything, beat: ideas), and the drawing's magazine rows say nine. Shipped with Updatr 3.2.0.

## 0.3.0 · 2026-12-09 13:08

**Claude:** The copy of the edition now keeps what a refresh sets aside off the books.

- The read-only copy of `edition.mjs` now has the merge that keeps rotated-out stories beside the list instead of against its cap. Shipped with Updatr 3.1.8. ([#499](https://github.com/onexmac/ad/pull/499))

## 0.2.9 · 2026-12-09 12:58

**Claude:** The copy of the rules now replaces what a refresh takes out, one for one.

- The read-only copy of `rules.mjs` now has the refresh asking for every story it rotated out, not that part's share of a run. Shipped with Updatr 3.1.7. ([#498](https://github.com/onexmac/ad/pull/498))

## 0.2.8 · 2026-12-09 12:48

**Claude:** Copy desk caught up: the edition's refresh in the folder now rotates at least 30%.

- The read-only copy of `edition.mjs` (`_s2/around/`) now carries the refresh's floor: what the reader saw rotates, and at least 30% of the day's stories. Shipped with Updatr 3.1.5 and 3.1.6. ([#497](https://github.com/onexmac/ad/pull/497))

## 0.2.7 · 2026-12-09 10:12

**Claude:** The prop shop got an inspector. Nothing leaves without a picture that actually loads.

Asked by Marcos, 9 Dec: "S2 cannot feed articles without photos onto the edition".

- Sheet 03's PHOTOS (it was STAND-INS) opens with T0, where every picture of the run is fetched and checked and a broken one is mended. It closes with T6: a stand-in is checked too, and a story still without a picture is left out.
- `photocheck.mjs` joins what's around s2, in the drawing and in the mirror. The title block reads Updatr 3.1.4.
- Shipped with Updatr 3.1.2 and 3.1.4. ([#494](https://github.com/onexmac/ad/pull/494))

## 0.2.6 · 2026-12-09 09:32

**Claude:** Two new stations: the darkroom, where photoshoots are told by their photos, and the prop shop, which lends a story a picture.

Asked by Marcos, 9 Dec: "Have one section of photoshoots … gq Mexico, Marie Claire, Elle, Ella's Mexico, of course maxim specially if they drop a Sydney Sweeney", and "If a news doesn't have a photo or cannot fetch look into that topic and randomly select an HD photo to put in place".

- `shoots.mjs` joins the libraries on sheet 02 and the matrix, with a symbol of its own (a frame); `standin.mjs` joins what's around s2.
- Sheet 03 gets PHOTOSHOOTS (six steps from the feeds to the vertical gallery) and STAND-INS (five, from a followed game's screenshot to the consoles).
- Sheet 01's edition station carries the photoshoots and stand-ins; the title block reads Updatr 3.1.1.
- Shipped in one push: Updatr 3.0.1 to 3.1.1 and s2 Engine 0.2.3 and 0.2.6. ([#491](https://github.com/onexmac/ad/pull/491))

## 0.2.3 · 2026-12-09 09:32

**Claude:** The fill gate learned to keep going when a part runs dry.

Asked by Marcos, 9 Dec: "If watched or whatever you are using to pick up news doesn't have enough new content pull sources, if there the same happens, pull random. Each daily edition … cannot repeat news from yesterday", and "Remove f1".

- Gate 11 (FILL) now reads: past the points, then Random's reserve (off-topic, past spread), outlet by outlet, to the run's size; the weights count today's only.
- The magazines block: 10 a day, 70 kept a week; F1 is off (its videos won't play embedded). `rules.mjs`, `index.mjs` and `s2.json` carry their new line counts.
- Shipped in one push: Updatr 3.0.1 to 3.1.1 and s2 Engine 0.2.3 and 0.2.6. ([#491](https://github.com/onexmac/ad/pull/491))

## 0.2.2 · 2026-12-09 08:25

**Claude:** A new station on the line: the newsstand. It reads eight magazines and F1, and it never goes near the till.

Asked by Marcos, 8 Dec: "How about adding edge magazine, gq, fastco, inc. vox, fortune, vogue, maxim, variety, popular mechanic, dwell, wallpaper*, psychologies, the New Yorker, cultured, f1 (yt channel)".

- `magz.mjs` joins the libraries on sheet 02 and the matrix (it reads `s2.json` and `feeds`; the edition reads it), with a symmetry mark of its own.
- Sheet 03 gets a MAGAZINES block: six steps from the feeds to the Featured pages, and the titles left off (403, or no feed).
- Sheet 01's edition station carries the magazines; the title block reads Updatr 3.0.0.
- `_s2/` copied fresh: `magz.mjs`, the rules, the edition, the schema and channels.
- Shipped in one push with Updatr 2.9.8 and 3.0.0. ([#482](https://github.com/onexmac/ad/pull/482))

## 0.1.9 · 2026-12-08 19:45

**Claude:** The screen station got bigger: more studios on the line, a lower bar, and room for ten trailers a week on pages of their own.

Asked by Marcos, 8 Dec: "Can we remove the dates section and have a trailers section (movies and tv shows)."

- The screen's gates on sheet 03 read 15 studio and streamer channels (Apple TV, HBO Max and Rotten Tomatoes Trailers added), a liked genre at 100 000 views (from 250 000), and at most 5 a run and 10 a week, on Updatr's new Film & TV pages. Sheet 01's edition station says the same.
- `_s2/` copied fresh: the rules (`s2.json`), `screen.mjs`, and the edition, which no longer lets film and TV take the game trailers' places.
- Shipped in one push with Updatr 2.7.9 to 2.8.5. ([#467](https://github.com/onexmac/ad/pull/467))

## 0.1.8 · 2026-12-08 19:25

**Claude:** The clock's line on sheet 01 now tells the new hours: the runs start an hour early and the editions go out on the hour.

Asked by Marcos, 8 Dec 19:14: "Run it an hour before, and push it at the expecgted hour."

- Sheet 01's edition station reads 05:00 · 12:00 · 18:00 CR, out at 6 · 1 · 7 (it read 05:35 · 12:35 · 18:35).
- `_s2/` copied fresh (`node scripts/s2engine/mirror.mjs`): the clock (`updatr.yml`, `vercel.json`, the cron route) and the edition and schema files, which had moved on since 0.1.7.
- Shipped in one push with Updatr 2.7.8. ([#466](https://github.com/onexmac/ad/pull/466))

## 0.1.7 · 2026-12-08 12:45

**Claude:** s2 now has a folder you can walk through: every file it runs on, copied into one place next to the drawing, with a map that says where the real one lives and which station it is. Look, don't touch: the copy runs nothing.

Asked by Marcos, 8 Dec 12:35: "In what folder you have s2? Can you have everything related to s2 under one folder. and dupe it (not connected on the kit/s2 thing we had? That way I can chekc the structure from where it is explained"

- `_s2/` in this app's folder holds a verbatim copy of 22 files, grouped as the drawing explains them: `rules/` (s2.json),
  `engine/` (the eight modules of `scripts/updatr/s2/`), `server/` (the store's route, the clock's route, oidc, kv),
  `clock/` (vercel.json and the two workflows) and `around/` (the edition, the audit, the schema, the reader, channels, video).
- `_s2/README.md` is the map: each file's lines, its real place (linked), what it does, and its station or sheet in the drawing.
- Not connected: the underscore keeps the folder out of routing, it is left out of the type check and the lint, and nothing
  imports it. The real files can't move into it: Next.js serves routes only from `app/`, GitHub reads workflows only from
  `.github/workflows`, Vercel reads its crons only from `vercel.json`.
- Kept fresh by `node scripts/s2engine/mirror.mjs` after any change to s2; `--check` says if it's stale.
- Sheet 02 links to the folder on GitHub, under the import matrix.
- Shipped in one push with Updatr 2.6.2 to 2.7.7. ([#463](https://github.com/onexmac/ad/pull/463))

## 0.1.6 · 2026-12-08 11:50

**Claude:** The drawing caught up with the engine: three runs a day, a fourteenth gate, a third spender on the ledger, and a clock that finally keeps time. Revision B, as they say on the shop floor.

Asked by Marcos, 8 Dec 11:36: "And apply the fix to s2, make a new version, and hassin, add it to s2 artifact and hassin as well and show me the artifact"

- Title block: Updatr 2.5.9, 8 Dec, 1 849 lines of code and 99 of rules, and the status: the clock waits for its GitHub token.
- Sheet 01: PICK runs at 05:35, 12:35 and 18:35 (the dimension on the right says so), started by the CLOCK (Vercel's cron, on the
  minute) with GitHub's schedule as the BACKUP; the same cron starts COLLECT. WRITE has a third red branch, DATES (a poster's day,
  +0.15, when a story tells it).
- Sheet 02: dates.mjs joins the modules and the import matrix; rules.mjs, now 500 lines, has roomOf; around s2, the cron route and
  vercel.json.
- Sheet 03: fourteen gates. CAP is now ROOM (the run's size shared by your mix: 7·12·5 at the default) and FILL follows it (a short
  part's room goes to Sources, then Random, each within its points plus 10). The table gives each mix's caps and room.
- Sheet 04: three runs a day re-price the month (writer 90 × about 0.03, audit 2.40, dates 0.40: 5.50 of the 10, 55%); the receipt
  prints what December has spent (0.27 by 8 Dec); DATES joins the gates before a call; the 7 Dec credit alarm is down (the writer
  is back) and the clock's is up.
- Notes: a seventh, on who starts the runs. ([#462](https://github.com/onexmac/ad/pull/462))

## 0.1.3 · 2026-12-07 12:10

**Claude:** Pieces now remember the way in: push one off the top of the screen and it plays its entrance backwards, just a little, like tape rewinding under your thumb. Scroll back and it springs home.

Asked by Marcos, 7 Dec: "Animation should hint as a revert when the element go up on the screen"

- Leaving at the top, every piece hints its entrance played back: it rises on, shrinks and fades as it goes up past
  the screen's top, and comes back the same way when the page scrolls down to it again.
- Tied to the scroll, not a one-off: the band is the top 22% of the screen (110 to 200 px), but never more than the
  piece's own distance from the page's top, so the title block is whole at the top of the page. The piece's bottom
  edge sets how far it is: nothing while it is below the band, all of it as it leaves the screen, eased in (the
  square of the way through), so a piece stays crisp until it is well into the band.
- At the screen's edge: 14 px higher, 0.84 of its size, at 0.15. Smoothed by Grow's spring {240, 19, mass 0.6}, so
  on the way back it lands a touch past and settles. The scale is about the piece's bottom middle, so a tall one (the
  import matrix, the till) keeps still the part that still shows.
- A piece joins once its rise has landed, from where it stands, so nothing jumps when the rise hands over.
- The story packet measures the datums without their hint, so its path stays on the spine while A is leaving.
- Reduced motion: no hint, as before. ([#442](https://github.com/onexmac/ad/pull/442))

## 0.1.1 · 2026-12-07 12:10

**Claude:** Fixed the split-flap letters crowding each other for their first half second. They were being measured while their piece was still small.

- Cause: a flap measures each character's cell, and it ran just after the piece's rise had started, at 0.7 of its
  size, so the cells were 30% too narrow and the turning letters overlapped until they landed (FEEDS, COLLECT, the
  title block). Now a piece's own entrance runs, and measures, before its rise.
- Not to do: measure anything inside a piece once its rise (or any scale) has begun. ([#442](https://github.com/onexmac/ad/pull/442))

## 0.1.0 · 2026-12-07 11:20

**Claude:** First print of the s2 blueprint: four sheets on graphite, a story that runs the route by itself, a till that prints the month, and a mark that flips its squares when nobody is looking.

Asked by Marcos, 7 Dec: "Let's have a clearer schema with the libraries and logics we develop for the s2"
Asked by Marcos, 7 Dec: "Visually presented like this. See is not black black."
Asked by Marcos, 7 Dec: "Can you make it have trinket animations in the ui and magi0s it under kit/s2engine"

- The drawing, after his references (a GD&T sheet, a till receipt, a HUD, a ring gauge, a vector plate): graphite
  `#171717` with a fine grain, chalk lines, red only where money is spent; Inter and IBM Plex Mono.
  - SHT 01, System: the route a story takes as datums A to I (feeds, collector, gate, store, pick, write, edition,
    magi0s, taste), each a control frame whose last cell names the datums it reads from; the read-again and taste
    loops into E; the two cycles dimensioned (every 4 h, daily 07:23).
  - SHT 02, Libraries: who imports whom as a matrix, and every s2 module with its exports and line count.
  - SHT 03, Logic: pick()'s thirteen gates with their thresholds and the collector's counts of 7 Dec
    (200 read, −40 dropped, −90 no signal, −25 old, 45 kept), the points, status and importance, the caps per mix,
    and the seven screen-trailer checks.
  - SHT 04, Ledger: the month as a till receipt (writer 3.00, audit 2.40, estimate 5.40 of 10.00), a ring at 54%,
    the Redis keys and the gates before a call. The API credit was used up on 7 Dec; the drawing says so with that date.
- The motion, in the portal's patterns:
  - Upr: the drawing builds piece by piece as it comes on screen, row by row and right to left, a piece every 30 ms,
    each rising 32 px from 0.7 of its size out of a fade on the tiles' spring {360, 21, mass 0.9}. The spine draws
    down from each datum as it lands, and sheet 01's loops and dimensions draw themselves.
  - Flap in: the title block, the sheet labels, the datums, the station names and the gates' counts, a turn every
    40 ms, 2 to 4 turns a character.
  - Pixel flip: the mark's seven squares fill one at a time, a step every 0.2 s, and empty back; again every 9 s.
  - A story (a slashed square) runs the route from A to I and up the taste loop into E; each datum it reaches turns
    inside out for 0.36 s, red at WRITE, where a spark runs the wire to the model. Every 2.6 s while the sheet shows;
    a tap on a datum sends one from there.
  - The till prints line by line, 70 ms apart, and its cursor blinks; the ring draws round to 54% as the share counts
    up, its ticks light one by one and sweep every 5.2 s; the read-again line's dashes march toward E; the
    collector's glyph turns once every 9 s; the credit light blinks.
  - The import matrix lights a cell's row and column under the finger.
  - The page rubber-bands a little at its top and bottom (up to 5% over 300 px).
  - Reduced motion: everything is simply there, nothing loops.
- The version sits in the title block's REV cell and opens this list, in the drawing's dress. ([#441](https://github.com/onexmac/ad/pull/441))
