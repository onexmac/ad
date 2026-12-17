# Updatr: changelog

Updatr lives at [/kit/updatr](https://magi0s.vercel.app/kit/updatr). The magazine, one issue a week, has been the main page since 0.2.0; the two layouts before it, the grid and the index, are at [/kit/updatr/a](https://magi0s.vercel.app/kit/updatr/a) and [/kit/updatr/b](https://magi0s.vercel.app/kit/updatr/b).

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

Each entry gives the date and time in Costa Rica, the commit, and the pull request that took it to `main` (and so to magi0s). Editions are content, not changes to the app: a push that only adds or updates an edition (the pipeline's own "Updatr: edition …" commits, the first of them edition 2026-W48 on 24 November) gets no version.

## Bugs Marcos reported

The bugs Marcos reported come first in the version that fixed them: his words, the cause, and what not to do. In short:

- **0.3.0** One picture is one image element, carried between places; black and white is a filter on it, never a second copy.
- **0.3.5** Arrows are drawn, never typed: iOS turns arrow characters into colour emoji.
- **0.4.7** Nothing transparent fixed at the screen's edge: iOS Safari tints its bars from it.
- **0.4.9** Draw the shape exactly as described (a diagonal arrow with a right-angle head), not the nearest stock one.
- **0.8.5** A text-only module never takes an entry that has a picture.
- **1.4.5** A page's pieces rise into place, growing out of a fade with a pop; nothing comes in from the side.
- **1.6.3** A panel that springs past its size shows its top section's colour in the pass, never its ground.

- **2.0.0** Asked twice, the change is plain at a glance: the red mark went from 72 to 104 px. A nudge reads as nothing.
- **2.2.7** Date the posters from the games' own posts too, never only from what made the issue: a maintenance notice set aside still carries a date.
- **2.4.4** One thing, once: a video a story already tells plays in that story; match what it is of, never only the video's id.
- **2.5.9** A GitHub schedule is not a clock: what is due at a time is started by the portal's cron, and a late run finds its work done and stops.
- **2.6.7** A new edition is news as much as a push: the app asks the site for its version and its newest edition both, never the version alone.
- **2.7.9** Never park something off a card by a set distance: measure the card, and hide what is parked until it is called.
- **2.9.0** A page moved by hand (a transform) turns its frame's scroll snap off while it is off its rest: the snap scrolls it back by part of what it moved, and it lands twice.
- **2.9.2** Past a pull's commit, nothing springs back against the motion it starts: what the pull moved goes on the way it was going.
- **3.0.1** A video that won't play embedded is not in the app. YouTube's own check says yes to them, so the source is switched off in s2's rules, with why, and what it left goes with it.
- **3.0.4** A day's issue is that day's news: every run stamps what it brings, and the app shows only today's. A run short of news fills Watched → Sources → Random to its size; it never leaves room for the week's.
- **3.1.4** No photo, no place: every picture of a run is fetched as the app will fetch it before its story goes in, and a story still without one stays out. Never trust that a picture field holds a picture.
- **3.1.5** The research follows the device in use, not the first one ever to sync: a reader nobody uses is an empty reader.
- **3.2.7** A repeat is the same news, not the same headline: the issue's titles are the writer's and a candidate's is its outlet's, so the same news in other words passes a title check. What the issue told closes its topic until something new happens or a new number or date comes; the pages it was read from all count.
- **3.1.9** A picture can fail on the phone that loaded at the run: one failure never blanks it for good. It tries once more through the portal's own server, and an error from before the page came alive is checked for, since React never hears it.
- **3.4.6** A section that paginates runs on: no most on how many stories it holds.
- **4.0.3** A page of two screens is no snap area of its own, only a stop at each screen's top: iOS stops anywhere inside a snap area taller than the screen.
- **4.0.3** To clear something, share its column: never move a thing a set distance out of another's way.
- **4.1.2** One error inside motion's frame loop stops every animation for good, and the snap with it: every callback it runs is guarded, so a throw is reported and the loop runs on.
- **4.1.3** What sits over the keyboard keeps above it on its own: never follow Safari's pan, and never guess the keyboard short.
- **4.2.0** A picture is held by its faces, never cropped at its middle blind; with none, a tall one from its top.
- **4.2.2** A letter is set in type, never drawn: 0.3.5 is for arrows.
- **4.2.7** A page never rests between its stops: once the frame is still and no finger is down, it is carried to the nearest one, and a snap left off is turned back on. iOS doesn't pull a page at rest back to its stop.
- **4.2.9** A screen laid over the app (loading, updating) keeps its own ink; it never takes the page's.
- **4.3.1** A page builds as it comes and unbuilds as it goes back down, never as it leaves: a page on its way up, or resting a little off, stays whole. Asked to remove one motion, remove that one, never the whole build.
- **4.3.4** An opened story shows every photo its page has, whatever its kind: never decide by how its headline reads. A game's Steam post keeps its pictures in Steam's news, not on its store page.
- **4.3.9** A run makes the edition that is due when it starts, never the one its schedule named: GitHub starts them hours late, and a late one sent last night's edition out in the morning.
- **4.4.1** The reading ring measures the edition, never the back matter (Watching, the archive, the colophon).
- **4.6.8** A cover's footage is checked against what the covers before it used: never cut a day's clip from a trailer an earlier cover used.
- **4.7.3** A mark reaches every place that shows what's watched: the cards up front as much as the page that keeps the list.
- **4.7.5** Before blaming the weights, count the outlets that answer and what the rules let through: two of Sources' four were silent.
- **4.8.1** A pipeline script gets `node --check` before it ships: `tsc` doesn't read `scripts/`, and one name declared twice stops every run. A fix that stops the runs is pushed at once, before anything else.
- **4.8.7** A link the app can work out from what it holds (a cover's ISBN) never waits for a run to have stored it: what was made before a feature needs it too.
- **4.9.1** No lane's gate alone decides what reaches the edition: news three outlets tell is a headline, whatever outlet told it. A reveal after a leak the reader saw is news.
- **4.9.3** One picture is one photo, whatever size its address asks for: a page names each picture at many sizes, and every image service has its own way of saying so. Count a gallery after the sizes are folded, never before.
- **4.9.4** The cover is always a clip: only a story whose trailer can be fetched and cut leads the issue, and a story whose cut fails hands it to the next. Footage was a point in the ranking, so a story without any could win and the cover came out a blown-up YouTube still.
- **4.9.5** "Never seen before" means in any issue, not only this one: a new week starts its own list of trailers, so the cover checks every earlier issue's too.
- **4.9.8** A repeat is the same news, not the same id: a trailer of a story already told, last week's film trailer, and a video's still at three sizes are all repeats. Check each lane against what the issue and last week's told, and fold a picture's sizes wherever it comes from.
- **4.9.9** Updatr is about games first: a magazine writing about video games is never left out because the magazine's other pieces took its places.
- **5.0.4** One memory and one check for every lane: a repeat is fixed where all posts pass, never in the lane it came through. What an issue let go is still seen.
- **5.0.5** State is not news: a followed game gets a post only when something came out since last week's issue, never an estimate or last week's news restated.
- **5.0.7** Answer "why don't I see it" from the page, never from the file: the app shows each day its own pieces, so check what the page showed on the day.
- **5.1.2** A schedule GitHub runs when it can is no clock, and a fix that waits on a key only Marcos can make is no fix until he makes it: a run started by another run starts at once, so the clock lives inside GitHub.

Still open: 2.5.9's clock on Vercel still waits for its GitHub token in the Vercel project (`UPDATR_GITHUB_TOKEN`: a fine-grained token for onexmac/nerv, Actions read and write, then a redeploy; only Marcos can add it). Since 5.1.2 the clock inside GitHub starts the runs without it; until that clock has run a few days, watch that each edition lands on its hour. 4.1.2: what threw inside the frame loop on the iPhone is not found yet; the guard keeps the app moving past it, and the lab's bench lists what it catches. 4.2.7: what leaves the snap off on the iPhone is not found yet; the guard carries the page back, and the lab's bench lists every mend.

## 5.1.2 · 2026-12-17 10:15

**Claude:** Updatr now owns a wristwatch. A small job waits inside GitHub, starts each edition and each story sweep right on its hour, then winds the next one. GitHub's own alarm clock stays plugged in as the backup.

- **Bug fix.** Marcos, 17 Dec, the 6 am edition still not out at 9:46 am: "Why? I'm tired of this. Every single day", then "Do the GitHub clock"
  - Cause: the editions run on GitHub's schedule (`.github/workflows/updatr.yml`), which GitHub starts when it can. Since 8 Dec they came 3 to 14 hours late or not at all: today's 6 am edition hadn't started by 9:46 am, and last night's 7 pm full one started at 11:41 pm. The fix from 8 Dec (2.5.9), the portal's cron on Vercel, fires on time but can start nothing: the Vercel project still has no GitHub key (`UPDATR_GITHUB_TOKEN`). The collector (`updatr-s2.yml`), due six times a day, ran two or three.
  - Don't: never leave the editions to a schedule GitHub runs when it can, and never ship a fix that only works once Marcos does something, without saying every day that it still waits on him.
- `.github/workflows/updatr-clock.yml`: a run that waits for the next time on Updatr's list, starts what is due then, and starts the next clock. The list is the edition at 5 am, 12 pm and 6 pm (made an hour ahead and held until 6, 1 and 7, as before; started with `due`, so a second start stops) and the collector at :41 every four hours. GitHub starts a run another run asks for at once, with the key every run holds (`GITHUB_TOKEN`, actions: write), so nothing waits on Marcos.
- One clock at a time: a clock started while one waits is held, and the waiting one's own next run replaces it. A job runs six hours at most, so a longer wait is split, with ten minutes left to the second. GitHub's schedules stay as backups: the edition's, the collector's, and the clock's own every four hours, which only matters if the chain breaks.
- The first clock is started by hand with this push. The next edition it starts is the 1 pm refresh, at 12:00.
- Today's 6 am edition was started by hand at 9:48 am and went out at 9:54.
- s2 Engine 0.9.0 shows the change. Shipped in one push with it. ([#533](https://github.com/onexmac/nerv/pull/533))

## 5.1.1 · 2026-12-16 22:16

**Claude:** Every watch gets a poster now, dated or not, six to a page. If a game hasn't picked a date yet, its card says TBA instead of hiding in the list.

- Marcos, 16 Dec: "Watching posters should always show all the watches. Can we show 6 per page?"
- Every followed entry is a card on Next up (`watchCards`, `lib/updatr/watchCards.ts`). The dated ones come first, soonest first, among the games' seasons. Then the ones with no date yet, which say TBA. Then the ones already out, which say out now, the latest first. Before, a watch with no date was only on the Watching list. The games' own seasons keep their rule: no date, no card.
- Six cards a page, two by three (`CARDS`, `components/updatr/looks/hyperion.tsx`; it was four, two by two). More run on to the next page, shared evenly: seven are four and three. Of three or five, the first runs the page's width.
- The rail counts watches, not dates, when watches are among the cards.
- Shipped in one push with 5.0.7, 5.0.8 and 5.0.9, and s2 Engine 0.8.8–0.8.9. ([#531](https://github.com/onexmac/nerv/pull/531))

## 5.0.9 · 2026-12-16 22:15

**Claude:** The sections stopped counting to a fixed number. A busy day gets more pages and a slow day gets fewer. Nobody gets padding.

- Marcos, 16 Dec: "Feel free to make some sections bigger if they have more content. (Manage it cuz we have some slow days too)"
- Trailers, Featured and Photoshoots have no most of their own any more (`lib/updatr/issue.ts`): they run to what the day brought, in pages shared evenly, never one alone. They were 19 trailers (15 of them the channels'), 16 pieces and 9 shoots. Measured on every day since 9 Dec, a busy day lost up to 4 Featured pieces (10, 11, 12 and 15 Dec) and up to 9 trailers (12 Dec). The 7 pm edition's extra pages had been the only way in.
- What a day can bring stays the run's to manage (`data/updatr/s2.json`, `scripts/updatr/channels.mjs`), so a slow day keeps its few pages.
- Shipped in one push with 5.0.7, 5.0.8 and 5.1.1. ([#531](https://github.com/onexmac/nerv/pull/531))

## 5.0.8 · 2026-12-16 22:14

**Claude:** The Verge's games desk was locked out since 7 Dec over a 403 it never actually served us. The door was open the whole time.

- Marcos, 16 Dec: "I don't see much from the verge"
  - Cause: The Verge's games feed (`theverge.com/rss/games/index.xml`, in s2's sources in `data/updatr/s2.json`) was switched off on 7 Dec for turning automated readers away (403). That 403 came from the sandbox, not from the runner, as it did for Vox and Vanity Fair. It answers fine today, and its main feed was being read by the runner all along.
  - Don't: never switch a source off for a 403 seen only from the sandbox; check it from the runner first.
- On again, so The Verge's games news competes for the news pages like any other source's.
- s2 Engine 0.8.9 shows the change. Shipped in one push with 5.0.7, 5.0.9 and 5.1.1. ([#531](https://github.com/onexmac/nerv/pull/531))

## 5.0.7 · 2026-12-16 22:13

**Claude:** Anthropic was in the issue all week and you never saw it. The video arrived on Sunday but was posted on Thursday, so it filed itself behind fifty newer pieces and the Featured pages ran out first. New rule: favourites sit in the front row, and everything is filed by the day it came in.

- **Bug fix.** Marcos, 16 Dec: "Why I don't see anything from Anthropic?", then "YouTube channel mostly but yea news too", then "I don't see much from the verge"
  - Cause: Anthropic's channel posted three videos on 11 Dec and nothing since. Updatr took them one a day (12, 13 and 14 Dec), and each showed that day, about tenth in Featured, the newest first by the day each was posted. Its news never came: its site was off, with no feed. The Verge got one place a day: each magazine gets one place a round, and Featured's 16 places (24 in the full edition) run out in the first round.
  - Don't: never answer "why don't I see it" from the file alone. Check what the page shows, on the day it showed.
- Favourites (`first` in `data/updatr/s2.json`, `scripts/updatr/s2/magz.mjs`): a magazine with `first: N` gives its N newest a day, and a channel with `first: N` its N most watched long videos a run. They take places of their own, beside the day's ten and the five videos, and carry the tag `favourite`. Anthropic's channel: all its videos (up to 5 a run). Anthropic's site: 3 a day. The Verge's site: 2 a day. The Verge's channel: 1 a run.
- Featured opens on the favourites, each one's three newest, then the rest in turn as before. Every piece is placed by the day it came in, then by its own date: a week's edition written before the daily stamp shows them all together.
- Anthropic's news is read from its page (`anthropic.com/news`, which has no feed): `list` takes a pattern, since its build renames its classes, and `link: "headline"` takes the story's link over the category's. 26 posts read today, the newest from 15 Dec.
- Nº51's Verge and Anthropic pieces are tagged: Featured now opens on The Verge's two and Anthropic's "What could AI help us discover?".
- s2 Engine 0.8.8 shows the change. Shipped in one push with 5.0.8, 5.0.9 and 5.1.1. ([#531](https://github.com/onexmac/nerv/pull/531))

## 5.0.5 · 2026-12-16 07:40

**Claude:** The Monday research desk was filing "nothing new, still Season 12" as a headline every week. It's off the schedule now, and if anyone runs it by hand, it keeps the no-news notes to itself.

- **Bug fix.** Marcos, 16 Dec: "If there are no watching news don't repeat. I'm tired of seeing the same articles of the finals"
  - Cause: the weekly audit (the first run of each issue, `runAudit` in `scripts/updatr/edition.mjs`) researched the state of every game Marcos follows and posted whatever it wrote, news or not. Nº51 opened on THE FINALS' "Season 12 estimated to end Jan 21" (no date, a third-party estimate) under the id of last week's Jingle Blast story, with four more posts on news from 7–11 Dec: The First Descendant's Dec 7 notes and Dec 10 event, MW4's season estimate, Stellar Blade's soundtrack.
  - Don't: never post a followed game's state as news. A post needs something that came out after last week's issue last ran, with its date.
- The audit no longer runs on Mondays (`.github/workflows/updatr.yml`): one part fewer, and the one these repeats came from. The followed games' own feeds already bring their news; the posters keep their dates from s2 (`s2/dates.mjs`).
- Run by hand (`audit` in the workflow), an audit story is posted only when its date falls after last week's issue last ran. An undated one, or one from before, stays out and counts as told, so s2 doesn't bring it back either.
- Nº51 loses those five posts. Zenless Zone Zero's 3.5 date stays because it is today's cover story.

## 5.0.4 · 2026-12-16 07:38

**Claude:** Version five, brought to you by a man with a bow tie and a vinyl. Updatr now keeps a ledger of everything it has ever shown, and nothing gets on the page without checking it first. Mr. Records will not be back.

- **Bug fix.** Marcos, 16 Dec: "why I have seen this records guy like in five editions!?", then: "Do you think we can make this work? If not I'll be pulling the plug"
  - Cause: six lanes add posts (s2's news, the channels' trailers and Shorts, film and TV, the magazines, the shoots, the audit), and each had its own idea of seen: one by link, one by video, one by headline words. Each looked one week back, and only at what the issue still held at its last run. MR. RECORDS' 9 Dec trailer ran in Nº50, left it in its last runs, and came back new in Nº51 on 14 Dec. Replaying every edition since 24 Nov through one check finds 194 repeats let in over 33 editions, 30 of them on 14 Dec alone (last week's stories under new headlines, last week's trailers). Every fix before this (4.9.3, 4.9.8) patched the lane Marcos had caught.
  - Don't: never fix a repeat in the lane it came through. There is one memory and one check, and every lane goes through it.
- `scripts/updatr/ledger.mjs`: the ledger (`data/updatr/ledger.json`) holds every post any edition carried in the last 60 days: its id, page, video and headline words. Every run saves what it shows, so a post that leaves the issue is still remembered.
- `gate`, once a run, on every lane's new posts together, before photos are fetched: the same page, the same trailer or Short (by video), or the same headline (its words less the ones every trailer shares, 60% alike, two words at least) as anything on the ledger is a repeat and stays out, whatever lane brought it. What the issue already holds is not new and isn't checked. A story under an old id with a new page and a new headline has moved on and goes on. A news story that uses an old trailer's video is still news.
- The trailers' and Shorts' lanes skip every video on the ledger, so no place goes to one the check would take back out. This replaces the per-issue `aired` list tried first today, which never shipped.
- The test: `node scripts/updatr/ledger.mjs` replays the history and lists every repeat each edition let in, with what it repeats; `--since <day>` fails if any edition from that day on let one in. Tuned on it: "PAIN(T) – Release Date Trailer" no longer looks like "Talaka – Release Date Trailer".
- Nº51 is cleaned with the same check: 13 repeats out (MR. RECORDS, Behind the Strings, Tifa, Tomb Raider, Marathon, the Winter Festival Short, Fortnite × Kung Fu Panda, which Nº50 ran on 12 Dec, A Knight of the Seven Kingdoms, Resident Evil Veronica, Halo's Firefight, Silksong's player counts, The Witcher 4 gameplay, Romance of the Three Kingdoms XV).
- Still open: the same news from two outlets under headlines that share less than 60% of their words can pass (Injustice 3 in Nº50 and Nº51).

## 4.9.9 · 2026-12-15 14:12

**Claude:** GQ wrote about video games and we filed it under fashion. Magazine pieces about games now get three seats of their own each day, so a toiletry-bag roundup can't bump them.

- **Bug fix.** Marcos, 15 Dec: "Gq article about video games should've been picked up by updatr"
  - Cause: GQ is read as a style magazine (the Featured lane, `scripts/updatr/s2/magz.mjs`), two pieces a run, taken in turn with every other magazine. "The 15 Video Games That Deserve a Remake ASAP" (15 Dec) came in after the day's ten Featured places were already full, so it lost to GQ's style pieces. Nothing in the lane knew it was about games.
  - Don't: never let a magazine's beat decide whether a games piece reaches a games app.
- A magazine piece whose headline or first lines say video games (`games.words` in `data/updatr/s2.json`) gets places of its own, outside the day's ten: three a day, from any magazine, the magazine shown least first. In its own magazine's shelf it goes first, after books. It stays a Featured piece, tagged `games`.
- Tested on today's GQ feed: the remake list is taken even though the day's Featured places are full. "The Hunger Games" doesn't count as games.
- The next run that reads GQ picks it up, the 7 pm full edition if this is live by then.
- s2 Engine 0.8.5 shows the change. Shipped in one push with it and with 4.9.8. ([#528](https://github.com/onexmac/nerv/pull/528))

## 4.9.8 · 2026-12-15 14:08

**Claude:** Three leaks in the pipe, all plugged. Last week's movie trailers were sneaking back in, a game's trailer could re-announce what a story had already announced, and one YouTube still came in three sizes. Plumbing: not glamorous, but your feed stops saying the same thing twice.

- **Bug fix.** Marcos, 15 Dec: "On updatr (use updatr 2) why do I still see so many repeated posts?"
  - Cause, three leaks:
    - The film and TV trailer lane (`scripts/updatr/s2/screen.mjs`) only checked this week's issue. A new week starts empty, so last week's trailers came back as new posts: Harry Potter's final trailer, The Spiral, and another upload of How To Train Your Dragon 2.
    - The game trailer lane (`scripts/updatr/channels.mjs`) only knew a story by the video it carries. A trailer of news a story had already told came in as a new post: Dead Rising Wreckoning's announcement (told 13 Dec, its trailer back on the 14th), and Ace Attorney: Next Chapter.
    - A YouTube still came in at each of its sizes (`hqdefault`, `sddefault`, `maxresdefault`), so Outbound's gallery showed the same picture three times.
  - Don't: never check a lane only against this week, and never treat a repeat as "the same id". A new week remembers last week; a trailer of a told story is that story's; a picture is one picture whatever its size.
- `screenTrailers` takes `before`, last week's film and TV trailers: none of their uploads, and no other upload of their films, comes back (`scripts/updatr/edition.mjs` passes it).
- `channelTrailers` skips a trailer whose subject (its title's words, its kind left out: announcement, launch, gameplay and so on) is all in a story told this week or last, within ten days of it (`toldAbout`). On last week's and this week's data it drops exactly the two repeats above.
- `photoOf` reads YouTube stills (`i.ytimg.com/vi/<id>/…`) as one picture of the video, kept at its largest size. The numbered frames stay separate pictures.
- This week's issue is cleaned: the five repeated trailers are out, and Outbound's gallery is down from 6 photos to 4.
- s2 Engine 0.8.4 shows the change. Shipped in one push with it. ([#528](https://github.com/onexmac/nerv/pull/528))

## 4.9.6 · 2026-12-15 13:08

**Claude:** The repo changed its name and GitHub now signs Updatr's runs as onexmac/nerv. Updatr only trusted onexmac/ad, so it would have shut the door on its own pipeline. It knows the new name now.

- Found while renaming the repos (Marcos, 15 Dec: "Big Central Dogma so everywhere it reflects the new repo names"). `onexmac/ad` is now `onexmac/nerv`, and the run tokens GitHub signs say so. The routes that check those tokens (`s2`, `sync/taste`) asked for the old name, so they turn away every run made since the rename; the clock (`cron/[run]`) asked GitHub to start runs under it.
- All three now name `onexmac/nerv`. A token made for onexmac/ad keeps working: GitHub ties it to the repo, not its name. The still-open note above now names the new repo.
- Shipped in one push with s2 Engine 0.8.2, Noticss 1.3.7 and Hunny 3.3.4. ([#527](https://github.com/onexmac/nerv/pull/527))

## 4.9.5 · 2026-12-14 11:04

**Claude:** Monday's cover was a trailer the cover had already played on Wednesday. The new week forgot the old one; now every issue remembers every cover that came before it.

- **Bug fix.** Marcos, 14 Dec, on the morning's cover, The First Descendant's "Season 4 Episode 2: Monet Trailer": "Why does it have an old cover?"
  - Cause: the trailers covers were cut from are kept in each issue (`shown`), and a new issue only carried the last week's final cover. Issue Nº50 had used the Monet trailer on 10 Dec, but its final cover (13 Dec) was the God of War still, which had no trailer, so Nº51 started with nothing to avoid and cut Monet again for its first cover.
  - Don't: never limit "a trailer no cover has used" to this week or the last cover; check the covers of every issue on disk.
- A new day's cover skips every trailer that any issue's cover was cut from (`scripts/updatr/edition.mjs`). Each issue still records only its own trailers.
- s2 Engine 0.8.1 shows the change. Shipped in one push with it, and with 4.9.4. ([#517](https://github.com/onexmac/ad/pull/517))

## 4.9.4 · 2026-12-13 09:12

**Claude:** The cover was a 480-pixel YouTube still stretched to fill your phone, because God of War had no trailer we could fetch and still won the vote. No footage, no cover now: today it's Zenless Zone Zero's 3.4 teaser, swinging.

- **Bug fix.** Marcos, 13 Dec, on the morning's cover, God of War Laufey's Faye blurred across the screen: "What's this is this a photo?", then: "Whatever article you pick for cover a requirement is that it has to be able to fetch video to create the cover short."
  - Cause: the cover's footage is a game's trailer on Steam (YouTube refuses a server). Footage was only one point in the ranking of stories, so God of War Laufey, the day's most important watched story, won without any (it isn't on Steam), and the cover fell back to the story's own picture: YouTube's smallest still of the trailer, 480×360. The run also pruned yesterday's clip, since the edition no longer named it.
  - Don't: never let a story without footage cover the issue; footage is the entry ticket, not a point.
- Only a story with a Steam trailer no cover was cut from can cover the issue (`rankStories`, `scripts/updatr/cover.mjs`). The stories are tried best first until one's trailer gives a swing: today's watched ones, then the issue's, then any of today's stories, then any of the issue's. A trailer with nothing to read or no stretch to swing in hands the cover to the next story.
- If not one story in the issue has footage that cuts, the edition keeps the clip it had; it never puts a still in its place.
- A cover without a clip, as this morning's was, counts as none: the next run cuts one (`scripts/updatr/edition.mjs`).
- Today's cover was cut again: Zenless Zone Zero, the "Version 3.4 Teaser: The Finality of the Day", 2.4 s from 89.6 s, swung.
- s2 Engine 0.8.0 shows the change. Shipped in one push with it. ([#517](https://github.com/onexmac/ad/pull/517))

## 4.9.3 · 2026-12-12 16:02

**Claude:** Racers Paradise showed you the same two pictures twelve times, because the press room filed every size of a photo as a new photo. It reads the sizes now: eight different shots of Okinawa instead.

- **Bug fix.** Marcos, 12 Dec, on Forza Horizon 6's Racers Paradise, its pictures stacked one under the other: "Some posts are repeating images a lot"
  - Cause: Xbox Wire and VGC are WordPress sites that keep their pictures outside WordPress's usual uploads folder, and a page names each picture at every size it has (768, 960, 1024, 1536, 1600 and more wide). s2 tells sizes of one picture apart from different pictures by the address (`photoOf`, `scripts/updatr/s2/shoots.mjs`), and it knew WordPress's sizes only inside `/wp-content/uploads/`, so each size counted as a photo of its own. VGC also names one picture with and without `www.`. Racers Paradise had two pictures at six sizes each: twelve, the gallery's cap, so the six other photos of its page never got in.
  - Don't: never count a gallery's photos before their sizes are folded into one; a size in a picture's name (`-1024x576`) is the same picture, wherever the site keeps it.
- `photoOf` reads a `-WxH` size at the end of any picture's name as that picture at that size, keeps the largest the page names (never the original blind: a press kit's original can be huge), and drops sizes under 300 px as thumbnails. A picture's host counts the same with or without `www.`.
- This week's 13 stories it hit were read again from their pages: Racers Paradise has 8 photos (was 2 pictures, 12 times), Sil Myrrha and Spyro 7, ARK, Super Animal Royale and Asphalt's TMNT 5, Gallipoli 4, three more 2; KOTOR, Injustice 3 and Astro Bot have their one picture (their extra 5 or 6 were all sizes of it).
- s2 Engine 0.7.9 shows the change. Shipped in one push with it. ([#516](https://github.com/onexmac/ad/pull/516))

## 4.9.1 · 2026-12-12 14:00

**Claude:** The Old Republic got its remake revealed on the year's biggest stage, and our press room filed it under "not your topics". s2 now counts how many outlets are shouting before it asks whether you care.

Reported by Marcos, 12 Dec, on the Knights of the Old Republic Remake's reveal at The Game Awards: "Did you picked up on the knights of the old republic announcement ?", then, asked whether to watch it: "No, but is the sort of thing it should have popped up"

- The cause: Gematsu and VGC had the reveal by 4 am on 11 Dec, and both feed Random, which takes a story only when it is on the reader's topics. Nothing in s2 noticed that every outlet was telling it. And the reader had opened the leak the day before, so the writer was asked whether the reveal told anything over it, and likely said no: that run turned away 12 stories as not news. The edition told it a day late, on 12 Dec.
- A headline is news three outlets or more tell within 36 hours: three words of its subject in each one's story, every story read counted (a guide on it too), the games' own Steam posts not. It goes to Sources whatever outlet told it, with 2 points for each outlet past the first (at most 8), so it leads (`coverageOf`, `scripts/updatr/s2/rules.mjs`; `headline` in `data/updatr/s2.json`). A followed game's story stays Watched's.
- The run's other stories on it become its other pages, unless one tells a new happening (a date, a launch, a delay, a patch, an end): one entry, fewer repeats.
- Against the issue, a headline is matched by the outlets' own titles of the pages it was read from, not the writer's shorter one, so it doesn't come back the next day. The writer no longer weighs a headline against what the reader saw (`scripts/updatr/s2/write.mjs`).
- Replayed on the feeds read today: at 6 pm on 11 Dec the reveal is a headline from 4 outlets; today the Silksong DLC surge is one story, not two, and the KOTOR and Witcher 4 follow-ups stay told.
- What not to do: never let a lane's gate alone decide what reaches the edition: count the outlets on a story first. A reveal after a leak the reader saw is news.
- Shipped in one push: Updatr 4.8.4 to 4.9.1 and s2 Engine 0.7.3 to 0.7.8. ([#515](https://github.com/onexmac/ad/pull/515))

## 4.8.8 · 2026-12-12 14:00

**Claude:** Two new voices in the newsroom and two new titles on the coffee table. Polygon slams its front door on us, but it answers the back one.

Asked by Marcos, 12 Dec: "Add kotaku", "Polygon", "And add Elle", and, sending Bloomberg's "AI Labs Are Amassing Power Once Wielded by Governments and Churches": "Why articles like this don't show up? … I really like thoughtful with study reference articles"

- Kotaku and Polygon join Sources, beside IGN, Xbox Wire and the PlayStation Blog. Polygon turns Claude's sandbox away but, like ELLE, reads on GitHub's runner, where s2 runs (0.5.2's lesson). Polygon's YouTube channel joins the trailers (`data/updatr/channels.json`).
- ELLE (style) and Bloomberg Businessweek (ideas) join Featured, and ELLE's YouTube channel the magazines' videos. Businessweek is paywalled past its first lines: its pieces are linked, summed up from what its feed gives.
- The other link, The Verge's "Everything looks like GTA VI now": The Verge was already on Featured; it most likely fell in the two days no edition ran (4.8.1).
- Shipped in one push: Updatr 4.8.4 to 4.9.1 and s2 Engine 0.7.3 to 0.7.8. ([#515](https://github.com/onexmac/ad/pull/515))

## 4.8.7 · 2026-12-12 14:00

**Claude:** One shelf of books was printed before the shop opened, so its covers led nowhere. Each cover now finds the door by its own ISBN.

Reported by Marcos, 12 Dec, on The New Yorker's best books of 2026 (The Frenchmen, by Emily Eakin): "This book is not sending me to Amazon."

- The cause: that piece was made on 10 Dec, before s2 linked covers to Amazon (4.7.0), so it had no links stored, and the app linked only the covers a run had stored a link for.
- A cover with no stored link takes the one its file name's ISBN gives: a 978 one goes to the book's Amazon page, a 979 one to Amazon's books search (`lib/updatr/isbn.mjs`, shared by s2 and the app). The artifact's build does the same.
- What not to do: a link the app can work out from what it holds never waits for a run to have stored it. What was made before a feature needs it too.
- Shipped in one push: Updatr 4.8.4 to 4.9.1 and s2 Engine 0.7.3 to 0.7.8. ([#515](https://github.com/onexmac/ad/pull/515))

## 4.8.6 · 2026-12-12 14:00

**Claude:** The books were posing like film stars, one to a page. They sit on a shelf now, small, each with its name beside it.

Asked by Marcos, 12 Dec, with an editorial app's picks (small covers beside each title): "Can we have the book covers be smaller? Like this"

- A books piece opens on a shelf: how many books and the source, then a row a book, its cover small (64 px wide, 2:3) beside its title and author. The row is the Amazon link, with no line saying so (`Shelf`, `components/updatr/Detail.tsx`).
- s2 names each cover's book from its page: the page's list of books, else the cover's alt text, else the book's nearest line (`bookShelf`, `scripts/updatr/s2/magz.mjs`, kept on the entry as `shelf`). A cover it can't name stands three to a row, still a link; the other photos keep the full width.
- A piece made before this has no names stored, so its covers stand three to a row.
- Shipped in one push: Updatr 4.8.4 to 4.9.1 and s2 Engine 0.7.3 to 0.7.8. ([#515](https://github.com/onexmac/ad/pull/515))

## 4.8.4 · 2026-12-12 14:00

**Claude:** Watching had one page and a strict door policy. It now lets in everyone on the list, on as many pages as the queue needs, each with when they're due.

Asked by Marcos, 12 Dec: "Watching can be many pages (all needed to show all the currently watches with etas"

- Watching shows every current watch, a row each with its ETA, on as many pages as it takes: four rows on the first, five on each after (`watchDecks`, `components/updatr/Watching.tsx`).
- The ETA is the entry's own date, the one s2 looked up, or the window its words state ("Spring 2027", "2027", "early 2028"), read by rule (`lib/updatr/window.mjs`, `etaOf` in `lib/updatr/watchCards.ts`). Dated rows come first, soonest first, with their countdown, then the windows, then the ones still being looked up.
- s2 reads a window by rule before it asks the model, and asks on the 1 pm refresh too (`dateWatched`, `scripts/updatr/s2/dates.mjs`).
- Shipped in one push: Updatr 4.8.4 to 4.9.1 and s2 Engine 0.7.3 to 0.7.8. ([#515](https://github.com/onexmac/ad/pull/515))

## 4.8.1 · 2026-12-12 12:30

**Claude:** 4.8.0 went out with two things called `shown` in one room, and the parser won't open a file like that. Three runs knocked and left. The newcomer has its own name now, and the presses are running again.

Reported by Marcos, 12 Dec: "Or today edition didn't run or s2 is displaying a ton of dupes"

- It was the first: no edition ran after 4.8.0 went live. The 10 pm run on 11 Dec and the 3 am and 8:41 am runs on 12 Dec all stopped at the first line, so the app kept showing 11 Dec's morning edition. That's the repeat: the same edition, not s2 picking dupes.
- The cause: 4.6.8 kept the trailers earlier covers were cut from in a `const shown`, in the same function as the stories' own `shown` (the trailers a story already carries). JavaScript refuses a file that declares one name twice, so the whole edition script failed to load. Claude found it on 11 Dec while working on Watching, but the fix wasn't pushed before the session restarted.
- Now they are two names: the stories' `shown`, and `cutFrom`, the covers' trailers (`scripts/updatr/edition.mjs`). What each does is unchanged. Today's edition was run again by hand as soon as this was merged.
- What not to do: never ship a pipeline script on the type check alone. `tsc` doesn't read `scripts/`, so run `node --check` on every changed `.mjs` before a push. And push a fix that stops the runs right away, before any other work.
- Shipped in its own push. ([#513](https://github.com/onexmac/ad/pull/513))

## 4.8.0 · 2026-12-11 10:45

**Claude:** The cover used to be cast from the game aisle only. Auditions are now open to anything you're watching, and whoever brings their own trailer gets the part.

Asked by Marcos, 11 Dec: "What criteria are you using to determine today's cover?", then: "Cover can be any noteworthy watched item, not only games"

- Before: a followed game's story with a Steam trailer, or nothing.
- Now the cover is picked from today's entries and suggestions on what the reader follows: the followed games, the watch list, and anything marked to watch. Entries on one subject are counted together. Each subject scores its most important story, +2 when it is followed, a little for each more story on it, and +1 when it has footage (`pickStory`, `scripts/updatr/cover.mjs`).
- Footage comes from Steam: a followed game's own page, or a search of Steam's store by the subject's exact name (Spyro, Lords of the Fallen II). Films and shows keep their trailers on YouTube, which refuses servers, so they lead with their own picture. A cover without a clip is a cover all the same: the entry's picture, full page, and a suggestion can lead it (`lib/updatr/issue.ts`).
- A trailer an earlier cover used is still never used again (4.6.8): the subject leads with its picture instead.
- Shipped in one push: Updatr 4.4.1 to 4.8.0 and s2 Engine 0.5.9 to 0.7.2. ([#511](https://github.com/onexmac/ad/pull/511))

## 4.7.5 · 2026-12-11 10:45

**Claude:** Sources was being asked to fill half the magazine with two working pens. It has four now, and stopped throwing away its own platform's press releases for lack of buzzwords.

Reported by Marcos, 11 Dec: "Something is off with your algorithm, we have a ton of sources, in find it hard to believe that if priority is: watched > sources > random . We cannot fill the current 50% or at least get close. How many sources do we currently have?"

- The cause: Sources is fed by the platforms' and the big outlets' own news, four sites (IGN, Xbox Wire, the PlayStation Blog, Nintendo). Two answered: IGN's own feed refuses automated readers and Nintendo publishes none. And half of what Xbox Wire and the PlayStation Blog posted was dropped as "no signal", for want of a keyword in its title. The morning's pick wanted 11/18/7 (Watched/Sources/Random) and got 3/5/28.
- IGN is read through the copy of its news it publishes on Feedburner, which answers; a platform's own blog no longer needs a title keyword to count (`data/updatr/s2.json`, `scripts/updatr/s2/rules.mjs`). On the same day's feeds the pick goes from 8/14/78 to 8/64/28.
- What not to do: before blaming the weights, count the outlets that answer and what the rules let through.
- Shipped in one push: Updatr 4.4.1 to 4.8.0 and s2 Engine 0.5.9 to 0.7.2. ([#511](https://github.com/onexmac/ad/pull/511))

## 4.7.3 · 2026-12-11 10:45

**Claude:** You were marking things to watch and the front desk never got the memo. It now gets a copy of every one, with a date on it.

Reported by Marcos, 11 Dec: "I'm marking more watching items on update but the watched section doesn't show them."

- The cause: the cards up front (Next up) were only the followed games' posters, one a game; a mark reached the Watching page at the back and nothing else.
- An entry marked to watch joins the cards the moment it is marked, when it has a date: its own, or the one the edition run looks up for it (a few small calls a run, within the cap, kept on the edition as `watching`; a no-date answer is asked again after a week). Its card says Watch, and a tap opens the entry itself (`lib/updatr/watchCards.ts`).
- The cards run soonest first by date, then official before estimate; the rail counts dates when the cards are mixed.
- What not to do: a mark reaches every place that shows what's watched, not only the list that keeps it.
- Shipped in one push: Updatr 4.4.1 to 4.8.0 and s2 Engine 0.5.9 to 0.7.2. ([#511](https://github.com/onexmac/ad/pull/511))

## 4.7.0 · 2026-12-11 10:45

**Claude:** The book covers now take you to the shop. No receipts printed underneath.

Asked by Marcos, 11 Dec: "Could we script on s2 that when webbring a book article the cover images of the books featured in it (on the post page) have the Amazon link to it?", then, on the first try, which put an Amazon line under each cover: "The url doesn't show, it is embedded in the book cover image." and "Let me be clear. I don't want url. I want it in book cover"

- s2 finds each cover's book on Amazon: a link round or near the cover, the ISBN its file is named by, or a search for its "Title by Author" line or its alt text (`bookLinks`, `scripts/updatr/s2/magz.mjs`).
- In a books post each cover is the link, the one at the top too; no line under it (`components/updatr/Detail.tsx`).
- Shipped in one push: Updatr 4.4.1 to 4.8.0 and s2 Engine 0.5.9 to 0.7.2. ([#511](https://github.com/onexmac/ad/pull/511))

## 4.6.8 · 2026-12-11 10:45

**Claude:** Two mornings, one cover, byte for byte. The projectionist now keeps a list of the reels he has already shown.

Reported by Marcos, 11 Dec: "If it ran why it has the same cover as yesterday?"

- The cause: the morning run did make a new cover, from the same game's same trailer, cut at the same place: the 11th's clip was the 10th's, byte for byte.
- A day's clip is never cut from a trailer an earlier cover used: the week's trailers are kept on the edition as `shown` (`scripts/updatr/cover.mjs`).
- What not to do: never pick a cover's footage without checking what the covers before it used.
- Shipped in one push: Updatr 4.4.1 to 4.8.0 and s2 Engine 0.5.9 to 0.7.2. ([#511](https://github.com/onexmac/ad/pull/511))

## 4.6.7 · 2026-12-11 10:45

**Claude:** The new-edition call was still shouting in the old typeface. It now speaks folio.

Asked by Marcos, 11 Dec: "Change the font of the new edition update to match the rest of the design."

- The screen that says a new edition is out sets its words in the folio's faces, as the pages do.
- Shipped in one push: Updatr 4.4.1 to 4.8.0 and s2 Engine 0.5.9 to 0.7.2. ([#511](https://github.com/onexmac/ad/pull/511))

## 4.6.6 · 2026-12-11 10:45

**Claude:** The menu's line used to blink in and out like a cursor. It now takes the stairs.

Asked by Marcos, 11 Dec: "the dot and the line on the circle menu, make it last 0.5 plus animations so it feels like after a user flicks it goes up and down when changing a page"

- The circle menu's line and dot stay up half a second after they have risen and the scroll has stopped, and go down over half a second (`components/updatr/Abacus.tsx`).
- Shipped in one push: Updatr 4.4.1 to 4.8.0 and s2 Engine 0.5.9 to 0.7.2. ([#511](https://github.com/onexmac/ad/pull/511))

## 4.6.5 · 2026-12-11 10:45

**Claude:** The long reads are back on two pages, and this time they brought a small photo instead of a sidecar.

Asked by Marcos, 11 Dec: "Where are the two page articles? It makes even more sense in this type of approach ... More breathing room tho.", and: "Long form articles (the two pages ones), look better with a small image above the text not with the side image approach, that one keep it for single page sometimes"

- A long piece takes two pages: a small picture above the text, and the text one flow over the fold.
- Now and then a shorter piece gets a page of its own, its picture beside the text (the aside).
- Shipped in one push: Updatr 4.4.1 to 4.8.0 and s2 Engine 0.5.9 to 0.7.2. ([#511](https://github.com/onexmac/ad/pull/511))

## 4.6.3 · 2026-12-11 10:45

**Claude:** More room on the page meant more room for words. The writer now files a proper standfirst instead of a caption.

Asked by Marcos, 10 Dec: "we may need to have better summaries (since we are going to have more room for them)"

- The s2 writer adds a summary to each story, two or three sentences, and stops writing what the source left out; a new pass writes one for the day's magazine pieces, whose dek was their own first sentence (`scripts/updatr/s2/write.mjs`, `about.mjs`).
- The pages show it where the dek was, with more lines; an entry made before it shows its first paragraph (`lib/updatr/summary.ts`).
- Shipped in one push: Updatr 4.4.1 to 4.8.0 and s2 Engine 0.5.9 to 0.7.2. ([#511](https://github.com/onexmac/ad/pull/511))

## 4.6.0 · 2026-12-11 10:45

**Claude:** We took the header off, sent half the furniture to storage and opened the windows. Two stories a page, three when they're a trio. The magazine finally has a quiet room.

Asked by Marcos, 10 Dec: "Let's rethink eva02, way more minimal, always contemporary editorial. Remove the header, cleaner less repetitive ui, no more than 2 posts per page. 3 on rare occasions.", then: "Leave watched posters as it was", "Why did you change the color of the magz? Bg was fine before. ... More room, more padding, better margins", "overall text is too small." Sent live on 11 Dec: "Hasshin"

- The quiet cut is the app's (`CUT`, `lib/updatr/lab.ts`): no rail heading a page, the round key carries its number; one piece a page or two, three only on a trio (`QUIET_LAYOUTS`, `lib/updatr/layout.mjs`; `components/updatr/looks/quiet.tsx`): pair, plate, notes, duo, trio.
- Pictures stand in from the frame's edges on every page; papers stand apart; a folded paper keeps about two fifths of the page and the open plate 56 percent; of two shorts the other keeps a third.
- The type a step up: labels, titles, reading text, summaries; the caps column ragged. The magazines keep their ground.
- The watched posters stay as they were, four a page.
- The folio as it was before is kept as the lab eva07.
- Shipped in one push: Updatr 4.4.1 to 4.8.0 and s2 Engine 0.5.9 to 0.7.2. ([#511](https://github.com/onexmac/ad/pull/511))

## 4.5.0 · 2026-12-11 10:45

**Claude:** Your saved stories and the last two weeks now live upstairs, above the cover. Slide a row right and it hands you its keys.

Asked by Marcos, 10 Dec: "When swiping up away from the cover the first thing the user sees at the bottom of this page is the two weeks of the latest editions, and above that we start the list of the bookmarked items, swiping to the right brings (flap out reveal) an icon to remove it from bookmarked and also one to watch it.", then, 11 Dec: "Calendar and bookmarks should go above the cover like before."

- The sheet the cover's pull brings down holds them: the saved entries run up from its foot, the last saved nearest the two weeks of editions under them; a tap on a week opens its issue (`components/updatr/Editions.tsx`, `Saved.tsx`).
- A row slid right flaps out and two keys come in from its left edge: watch (the eye) and take out of saved (the crossed bookmark). A taken-out row stays two seconds with its key red, then shrinks out; a second tap keeps it. The row's slide is its own, not the sheet's swipe away.
- A saved or watched entry is found in this issue, the kept editions, or this device's copy, so it outlives its day and its edition (`lib/updatr/saved.ts`).
- Shipped in one push: Updatr 4.4.1 to 4.8.0 and s2 Engine 0.5.9 to 0.7.2. ([#511](https://github.com/onexmac/ad/pull/511))

## 4.4.5 · 2026-12-11 10:45

**Claude:** The bookmark learned the like key's trick: it opens into a diamond. Left to watch, right to keep.

Asked by Marcos, 10 Dec: "The bookmark icon is goign to have the diamond approach of the like button. Left is watch (eye icon), up is remove watch (x), right is going to be bookmark."

- The bookmark key opens the like key's diamond, one shared piece now (`DiamondKey`, `components/updatr/LikeFan.tsx`): watch the entry's date on the left (the eye), save it on the right (the flag), stop watching at the top, offered only while it is watched.
- Saved entries are a store of their own, synced with a card of each, and every saved or watched entry keeps a copy on the device. Watching marks its rows with the eye.
- Shipped in one push: Updatr 4.4.1 to 4.8.0 and s2 Engine 0.5.9 to 0.7.2. ([#511](https://github.com/onexmac/ad/pull/511))

## 4.4.2 · 2026-12-11 10:45

**Claude:** The archive had been keeping every paper since the first one. It now recycles anything past sixteen days.

Asked by Marcos, 10 Dec: "Ok, we are not going to keep any edition older than 16 days. Routine that."

- Every edition run prunes before it writes the list of editions: a week last written more than 16 days ago goes whole, its cover with it; in a week the line crosses, the entries that came before it go (`scripts/updatr/edition.mjs`). The run's commit is named after the week it added or changed, never one it deleted.
- Shipped in one push: Updatr 4.4.1 to 4.8.0 and s2 Engine 0.5.9 to 0.7.2. ([#511](https://github.com/onexmac/ad/pull/511))

## 4.4.1 · 2026-12-11 10:45

**Claude:** The reading ring was counting the appendix as part of the novel. It now fills up on the edition's last page.

Reported by Marcos, 10 Dec: "The competition ring on the menu circle cannot include archived or watched. It ends with the last page of the current edition"

- The cause: the ring (and the square's ink, the spoken percent and the open bar's line) counted the whole scroll, so Watching, the algorithm, the archive and the colophon took the last eighth of it.
- It now runs to the page before Watching: full once the edition's last page fills the screen, and full from there on. The end is measured from the layout when the pages or the frame change size or a new issue comes, never on each scroll (`components/updatr/BottomBar.tsx`).
- What not to do: the ring measures the edition, never the back matter.
- Shipped in one push: Updatr 4.4.1 to 4.8.0 and s2 Engine 0.5.9 to 0.7.2. ([#511](https://github.com/onexmac/ad/pull/511))

## 4.3.9 · 2026-12-10 18:00

**Claude:** The paperboy has been arriving half a day late with yesterday's paper and calling it this morning's. He now checks the clock before he throws.

Reported by Marcos, 10 Dec: "Why are new editions not running unless I trigger them manually?"

- The cause: the portal's clock (2.5.9) has never started a run: the Vercel project has no `UPDATR_GITHUB_TOKEN`, so each call stops there. What was left is GitHub's own schedule, and on this repository it comes 13 to 14 hours late or not at all: on 10 Dec the 6 am run of the 9th came at 7:26 pm, the 1 pm run came at 1:32 am, and the 7 pm run came at 8:19 am and went out as the 10th's full edition. From the afternoon of 6 Dec to the evening of the 9th, none came. Every other edition was started by hand.
- A scheduled run now makes the edition due by Costa Rica's clock when it starts: the morning's until noon, the refresh until 6 pm, then the full edition, and stops if that one, or a later one, is made already. A late run still brings a day's news; it can't send last night's edition out in the morning (`.github/workflows/updatr.yml`). Mondays, the morning's carries the weekly audit whichever schedule started it.
- The hold before the push says what it does: a run more than 90 minutes before its hour pushes at once and says so, no longer "past 1 pm" at 1:32 am.
- Still open: the token. Until it is in the Vercel project, the editions come when GitHub sends them.
- What not to do: never trust a run's schedule to say what time it is.

## 4.3.8 · 2026-12-10 11:35

**Claude:** Fewer celebrities answering questions about themselves, more professors answering questions about everything else. Each one now comes with its notes.

Asked by Marcos, 10 Dec, of WIRED's "History Professor Debunks The Biggest Capitalism Myths": "This sort of post, I want more of this ... with a summary below it. That'll be super useful."

- More of them: an explainer is an expert's long video that explains, debunks or answers (a historian, a scientist, an expert who answers, debunks, fact-checks or breaks down; a celebrity answering the web's questions is not one), and every long video of Big Think and the Financial Times. Up to four a day, two of a channel, from the last two weeks (they don't go stale), in places of their own beside Featured's ten, before the channels' other videos (`magz.explainers` in `data/updatr/s2.json`, `scripts/updatr/s2/magz.mjs`). Before, a channel's most watched upload of two days went in, so WIRED's Shorts clipped from these came in and the videos themselves did not.
- A summary below each of today's long videos: what it says, its argument and its main points or answers, three to five sentences, from the channel's own description and chapters, a few searches when they say too little, nothing made up (`aboutVideos`, `scripts/updatr/s2/about.mjs`). The article opens on it under the video, before the channel's own words; main's line is its first sentence, no longer "From WIRED's channel."
- One small call a run, within the month's cap; without the key or past the cap, a video shows its channel's words as before. YouTube's captions are not read: the summary is from what the channel publishes and what the press says.
- Shipped in one push: Updatr 4.3.4 to 4.3.8 and s2 Engine 0.5.3 to 0.5.7.

## 4.3.6 · 2026-12-10 11:35

**Claude:** The studio's patch notes now come with a second opinion. Steam still has the final word on what's in the box.

Asked by Marcos, 10 Dec: "Don't rely that much on steam. That's your reference point. But use other media sources to fill up the stories."

- A game's own post on Steam stays the reference: its words, its picture first. Then the press fills it: one small call a run (a few web searches) finds what credible outlets wrote about the same update and adds up to three short paragraphs of what they add (what it changes in play, what players and the press make of it), naming the outlet when a claim is its own; their pages join the story's sources, and their photos follow Steam's (`scripts/updatr/s2/fill.mjs`).
- Each story is asked once (`filled`), found or not; within the month's cap; nothing made up. Not Steam, forums, social media or video: the press and the game's wiki.
- Shipped in one push: Updatr 4.3.4 to 4.3.8 and s2 Engine 0.5.3 to 0.5.7.

## 4.3.4 · 2026-12-10 11:35

**Claude:** Articles used to show one photo and point at the source for the rest, like a museum that keeps the paintings in the gift shop. Every story now brings its whole album.

Reported by Marcos, 10 Dec, on W Magazine's "All of Anya Taylor-Joy's 'Dune: Part 3' Press Tour Looks": "Still no image on this sort of photo op article. When I go to the post after main I should be able to see all photos of the articles, same with tv show featurette articles or games. Don't make me go to the source"

- The cause: s2 kept a page's photos only for a magazine piece that read as a gallery (its headline said looks, photos or red carpet, or its page was mostly pictures), and never for the games, film and TV news. Today's edition was also made before even that shipped (4.2.0), so the Anya piece had none.
- Every story of the day keeps its page's own photos, up to twelve, the first the one main shows: the magazines' pieces when they are picked, the news stories each run, the day's earlier ones too (`galleryOf`, `withPagePhotos`, `scripts/updatr/s2/magz.mjs`). A game's own update post on Steam takes its pictures from Steam's news, since the store page draws them by script (`steamPostPhotos`, `scripts/updatr/s2/feeds.mjs`). Each passes the photo check as any picture does.
- A page with one picture keeps one (most of Gematsu's posts carry one and the trailer); a site that turns readers away (GameSpot, 403) is left out, never read another way; a post that is a YouTube video is its video.
- A story with photos no longer counts as a people story in the topic graph; only a magazine piece of six or more does (`subjectOf`, `scripts/updatr/s2/nodes.mjs`).
- What not to do: never decide whether the reader sees a story's photos by how its headline reads.
- Shipped in one push: Updatr 4.3.4 to 4.3.8 and s2 Engine 0.5.3 to 0.5.7.

## 4.3.3 · 2026-12-10 10:58

**Claude:** The menu line used to hang around for two seconds after the scroll, collecting taps meant for Shorts. It now clocks out at 0.8.

Reported by Marcos, 10 Dec: "Also hide the menu box line sooner. User press it by mistake trying to pick a short."

- The cause: the line stood over the page's right edge for two seconds after the scroll stopped, where the Shorts' columns are, and took the tap.
- It goes back into the box 0.8 s after the scroll stops (`LINGER_MS`, `components/updatr/Abacus.tsx`).
- Shipped in one push: Updatr 4.2.7 to 4.3.3. ([#506](https://github.com/onexmac/ad/pull/506))

## 4.3.2 · 2026-12-10 10:58

**Claude:** The Shorts' columns were drawn for ants. They are now a finger wide.

Reported by Marcos, 10 Dec: "This is too thin. Hard to press, good idea but the touch point of the columns is too narrow."

- The cause: a column was 7.5% of the page, 29 pt on a phone, under a finger's 44.
- A column is 11.5% of the page, 44 pt (`SPINE`, `components/updatr/looks/hyperion.tsx`); the open short gives up the width.
- Shipped in one push: Updatr 4.2.7 to 4.3.3. ([#506](https://github.com/onexmac/ad/pull/506))

## 4.3.1 · 2026-12-10 10:58

**Claude:** Pages used to pack up and float away on the way out, and sometimes forgot to unpack when they came to rest. They now only build on the way in. The way out is a plain old scroll.

Reported by Marcos, 10 Dec, on Trailers, pictures cut and half grown: "Fuck, it keeps happening. Can you remove this interaction."

Reported by Marcos in the lab before it shipped, when the whole build went with it: "Also you remove all the animations! No I wanted the stickup fadout. Keep the cascade fade in spring, the growth in reverse of the sections. You lost all beauty."

- The cause: a page's pieces left with it as it went on up (rose and shrank into a fade), by how far it had gone. A page resting off its stop (4.2.7) had its first rows half gone, and stayed that way.
- The exit is gone (`pump`, `settle` in `components/updatr/looks/kit.tsx`): a page that goes on up stays whole. The build stays: pieces come in as the page arrives, right to left down the page, growing out of a fade on a spring, and shrink back the same way as it slides away below.
- What not to do: never tie a piece's look to how far its page has gone on past, and when asked to remove one motion, remove that one; the first try in the lab took out the whole build.
- Shipped in one push: Updatr 4.2.7 to 4.3.3. ([#506](https://github.com/onexmac/ad/pull/506))

## 4.2.9 · 2026-12-10 10:58

**Claude:** There were two loading screens, a light one and a goth one. The goth one has been asked to lighten up.

Reported by Marcos, 10 Dec: "The loading screen looks too dark now, why? Looks like there are two versions".

- The cause: the loading screen drew its word and bar in the page's ink, and folio's is near black, so they went dark on black; the update screen has its own light ink, so an update showed a light screen, then a dark one after the reload.
- Both screens keep the same light ink, whatever the page's (`.u-loading, .u-updating` in `app/(updatr)/kit/updatr/globals.css`), and the loading screen is set in the app's type (`components/loading/apps.tsx`).
- The app's artifact shows the app's own loading screen.
- What not to do: a screen laid over the app never takes the page's ink.
- Shipped in one push: Updatr 4.2.7 to 4.3.3. ([#506](https://github.com/onexmac/ad/pull/506))

## 4.2.8 · 2026-12-10 10:58

**Claude:** Pieces used to start at 70% of their size. Focus groups found that shrinky. They now start at 85.

Asked by Marcos, 10 Dec: "also don't reduce them as much".

- A piece grows in from 85% of its size and shrinks back to it, not 70% (`SMALL`, `components/updatr/looks/kit.tsx`).
- Shipped in one push: Updatr 4.2.7 to 4.3.3. ([#506](https://github.com/onexmac/ad/pull/506))

## 4.2.7 · 2026-12-10 10:58

**Claude:** Found the real culprit behind the stuck cards: the page was parking between spaces. It now gets a gentle shove into its bay.

Reported by Marcos, 10 Dec, on Next up, the TFD card small and faded at the top: "Still happens, it's a timing thing I think".

- The cause: the page was at rest about 150 pt past its stop, so its first row had left, as pieces do when their page goes on up. iOS doesn't pull a page at rest back to its stop: once its snap is off for a moment (a jump, a pull, the menu's scrub) and the page settles between stops, it stays there. Not the frame loop of 4.1.2.
- A guard (`guardSnap`, `components/updatr/Pages.tsx`): when the frame has been still for 0.24 s with no finger down, a page off its stop is carried to the nearest one on a spring; a snap left off for more than 1.2 s is turned back on. A page taller than the screen keeps its free scroll inside. The lab's bench lists every mend, so the cause can be found on the phone.
- What not to do: never trust the snap to put back a page already at rest.
- Shipped in one push: Updatr 4.2.7 to 4.3.3. ([#506](https://github.com/onexmac/ad/pull/506))

## 4.2.5 · 2026-12-10 09:46

**Claude:** The cover clip used to walk on stage while the curtain was still down. Now it waits in the wings for the loading screen to leave, then fades on.

Asked by Marcos, 10 Dec: "Fade in the cover video. It cannot show until the loading screen has load".

- The cover's clip (`CoverClip`, `components/updatr/looks/hyperion.tsx`) shows nothing until the loading screen has gone (`onLoaded`, `components/loading/gate.ts`) and the clip has started, then fades in over 1.1 s, 0.15 s after the screen. A clip still loading 2.5 s after the screen has gone fades in all the same, on its still. With reduced motion it is there at once.
- The app's artifact now lifts its loading gate as the app does, so the clip shows there too.
- Shipped in one push: Updatr 4.1.2 to 4.2.5 and s2 Engine 0.5.0 and 0.5.2. ([#505](https://github.com/onexmac/ad/pull/505))

## 4.2.4 · 2026-12-10 09:46

**Claude:** Ten more stories an edition: six that think, four that pose. Tide report to follow.

Asked by Marcos, 10 Dec: "We are missing stories about thinking, big think, vox (written), Atlantic , let's add 10 more stories per edition. 6 could be of this type and 4 more of photo shoots, we see from there how the tide moves".

- The app holds a day's sixteen Featured (its ten and thinking's six) and nine shoots, five before (`MAX_FEATURED`, `MAX_SHOOTS` in `lib/updatr/issue.ts`).
- s2's side is s2 Engine 0.5.2: The Atlantic, The New Yorker, Vox, Big Think, Noema and Works in Progress take six places a day of their own; books go first, three a day; nine shoots a day; thirteen titles that were wrongly off are back.
- The runs from this push on use them; the morning's edition was made before it.
- Shipped in one push: Updatr 4.1.2 to 4.2.5 and s2 Engine 0.5.0 and 0.5.2. ([#505](https://github.com/onexmac/ad/pull/505))

## 4.2.2 · 2026-12-10 09:46

**Claude:** The x on the round key was hand-lettered calligraphy. Reviews were mixed (one review, and it said awful). It is now a letter, set in Newsreader, like a civilised x.

Asked by Marcos, 10 Dec (handoff, 07): "X on the menu circle should be small caps, more a bit more script, it it has that one diagonal with flair".

Reported by Marcos in the lab before it shipped, on the drawn x: "Don't draw the x use a typography. Awful", then "Newsreader but not italic" and "Opsz".

- The cause: the x was drawn as a path, by 0.3.5's rule, which is for arrows (iOS turns arrow characters into colour emoji), not letters.
- Now it is typed (`components/updatr/BottomBar.tsx`): Newsreader's roman at its display optical size (`opsz` 72, 38 px; `.u-key-xs` in `app/(updatr)/kit/updatr/looks/folio.css`), where one diagonal is heavy and the other a hairline. Its ink sits a hair above the disc's middle, where core sets it, with no lift of its own.
- What not to do: never draw a letter. A letter is set in type; 0.3.5 is for arrows.
- Shipped in one push: Updatr 4.1.2 to 4.2.5 and s2 Engine 0.5.0 and 0.5.2. ([#505](https://github.com/onexmac/ad/pull/505))

## 4.2.1 · 2026-12-10 09:46

**Claude:** Next up stopped cramming six posters onto one page. Four ride up front; the rest catch the next page.

Asked by Marcos, 10 Dec (handoff, 08): "I'm pretty sure the watched posters would have to be at least two pages at some point".

- Next up holds four cards a page, two by two, so a card keeps its size; more run on to pages of their own, shared evenly (five are three and two), never one left alone (`CARDS` in `components/updatr/looks/hyperion.tsx`).
- Shipped in one push: Updatr 4.1.2 to 4.2.5 and s2 Engine 0.5.0 and 0.5.2. ([#505](https://github.com/onexmac/ad/pull/505))

## 4.2.0 · 2026-12-10 09:46

**Claude:** Pictures now know where the faces are and stop cutting people off at the mouth. And a magazine's gallery opens right here: no field trip to the source site.

Reported by Marcos, 10 Dec (handoff, 05): "Don't crop faces on posts".

Asked by Marcos, 10 Dec (handoff, 06): "on main it was ok to have jus tone picture, but when I opened this is the sort of post I want to see the many photos it has without a third interaction of opening the source website".

- The cause: a picture was held at its middle whatever was in it, so a tall photo in a wide plate was cut through the middle (W Magazine's Anya Taylor-Joy roundup, through her mouth).
- s2 finds each picture's faces from the bytes its photo check already fetched (`scripts/updatr/faces.py`: OpenCV's YuNet, vendored with its MIT licence, the Haar cascade if the model can't be read), on GitHub's runner, free, with no model calls. `scripts/updatr/faces.mjs` keeps the entry's `focus`: the middle of its faces, lifted a third of a face so the head stays; crowds, specks and doubtful boxes beside a sure one don't count. No face: a tall picture is held from its top, a wide one centred. A run where the detector can't run keeps the earlier focus and never fails.
- The app holds every picture by it (`lib/updatr/focus.ts`): the plates, every look's papers, the article's picture, and the carried picture as it flies into the article.
- A magazine piece whose page is a gallery (a roundup title with three or more photos of its own, or a page of pictures, six or more with at most 150 words each) keeps the page's photos in order, the plate's first, up to twelve, and opens them one under the other, the source link after them (`magz.gallery` in `data/updatr/s2.json`).
- On W50: 63 of 131 pictures held by faces, 7 tall ones from the top; galleries: Anya Taylor-Joy's looks (9 photos), Cultured's 15 critics (12).
- What not to do: never crop a picture at its middle blind. Hold it by its faces; with none, a tall one from its top.
- Shipped in one push: Updatr 4.1.2 to 4.2.5 and s2 Engine 0.5.0 and 0.5.2. ([#505](https://github.com/onexmac/ad/pull/505))

## 4.1.7 · 2026-12-10 09:46

**Claude:** Tap a story and its letters flinch, flap and settle before it opens. Now you know it heard you.

Asked by Marcos, 10 Dec (handoff, 04): "Tapping test should create a medium flap out ripple effect so the user knows it was touched, before opening the article".

- From the finger outward, the letters a ring reaches (104 px, a medium one) flap out, turning through letters of their own case and width to blank, and land again; the post opens once the ring is most of the way out (`components/updatr/ripple.ts`). The words are the page's own, cut into cells only while the ring passes and put back as the same text after.
- Shipped in one push: Updatr 4.1.2 to 4.2.5 and s2 Engine 0.5.0 and 0.5.2. ([#505](https://github.com/onexmac/ad/pull/505))

## 4.1.5 · 2026-12-10 09:46

**Claude:** Shorts got the big screen. The one you're watching stands tall; the others wait beside it like books on a shelf.

Asked by Marcos, 10 Dec (handoff, 03): "Shorts could be almost full screen."

- A Shorts page is one row: the open Short takes the page's full height and all its width but the spines', near a Short's own 9:16 on a phone; the page's others stand beside it as spines, a sliver of their picture each. A tap on a spine moves the shares over on a spring.
- Shipped in one push: Updatr 4.1.2 to 4.2.5 and s2 Engine 0.5.0 and 0.5.2. ([#505](https://github.com/onexmac/ad/pull/505))

## 4.1.3 · 2026-12-10 09:46

**Claude:** The comment box kept running off with Safari. It now stays home, above the keyboard, where you left it.

Reported by Marcos, 10 Dec (handoff, 02): "I was trying to write a comment, and box flew away. When I tap it back it was overlapping with part of the keyboard."

- The cause: the box waited above a guess of the keyboard (42% of the screen) that was short of the real one with its bar; Safari, seeing the field covered, panned the page up, the frame with it, and the box followed the pan off the screen. Tapped again, it sat on the keyboard's top.
- Now the page is put back where it stands whenever Safari pans it, and the box keeps above the keyboard on its own: its top is the visible viewport's height, never with the pan added. Until it has seen this device's keyboard, the box waits above a share a touch over a phone's (47%), and then keeps the one it measured (`components/updatr/CommentBox.tsx`).
- What not to do: never follow Safari's pan with what sits over the keyboard, and never guess the keyboard short.
- Shipped in one push: Updatr 4.1.2 to 4.2.5 and s2 Engine 0.5.0 and 0.5.2. ([#505](https://github.com/onexmac/ad/pull/505))

## 4.1.2 · 2026-12-10 09:46

**Claude:** One bad frame used to freeze the whole magazine like a stopped clock. The clock now shrugs it off and keeps ticking.

Reported by Marcos, 10 Dec (handoff, 01): "There's a bug when changing page the box that ought to get bigger at the end gets stuck small and faded. Happens ok most pages". Then, on magi0s, with page 09 stopped part way: "Sliding down to the next page still gets the selected post janks stuck. Buggy", and "01, picture stuck still happening".

- The cause: motion runs every spring from one frame loop, and a callback that throws inside it leaves the loop marked as busy, so it never runs again: every spring stops where it was, the page's snap with it. On page 09 the page stood some 110 pt past its place, its picture at 85% and half faded. The fix was only in the lab until this push, which is why magi0s kept doing it.
- Every callback motion schedules now runs guarded (`lib/updatr/frame-guard.ts`): one that throws is reported and the loop runs on. A page's piece added while its page is away is reset, so it builds again when the page comes.
- What threw on the iPhone is not found yet (there is no WebKit here); the lab's bench lists what the guard catches, so the next time it happens there, it names itself.
- What not to do: never let a frame callback throw unguarded.
- Shipped in one push: Updatr 4.1.2 to 4.2.5 and s2 Engine 0.5.0 and 0.5.2. ([#505](https://github.com/onexmac/ad/pull/505))

## 4.1.0 · 2026-12-09 23:08

**Claude:** The pages now deal themselves. Mostly on purpose, a little on dice, and never the same hand twice in a row.

Asked by Marcos, 10 Dec: "Be bold. If we have plenty of variety of layouts. If we treat it as a system, then you can use different ones depending on the stories you are dealt with. Try to make it algorithmic so s2 does the distribution, most deliberate, some random." Before it: "Mix a bit more the topics that way you don't get all the trailers grouped together", "This two pages have the exact same ui, could we right orient one so it doesn't feel as repetitive", and on the galleries, "Some ought to have more room, and smaller … No text just the video preview".

- s2's layout (`lib/updatr/layout.mjs`, shared with s2's folder like `tells.mjs`) lays the run a page at a time. Every layout that can take what is left is scored: the pools in proportion to what they hold, no layout twice in a row, weights and pools taking turns, each story where it fits (a long read on a spread, a story with a name on the name page, a picture with 280 words beside it on the caps page), long reads spaced, and a mirrored page facing away from the one before. A seeded jitter picks among the close ones, so an edition always lays out the same way and the next one differently.
- Sixteen layouts, six of them new: the mosaic (five or six video previews on a grid, no text; one has the room, and a tap gives it to another on the grid's own tracks), a justified column of capitals beside a tall picture, the name page (a game's name cut at its syllables and fitted line by line, with its figure), bands of two or three pictures, two offset columns under a big word, and a title page before a long read. The single page turns round, and trailer papers go picture left, then right.
- The braid: Featured, Latest, Trailers, Shorts, Wardrobe, Photoshoots and Film & TV no longer run as blocks. The run is parts, a new one on a strong page after five pages and always by the eighth, each named in the menu by its lead (Neuromancer, Fallout, The Simpsons) with its numeral.
- The menu's sections as filters is proposed, not built.
- Checked on iPhone 13 and SE, every layout, both ways round; all 58 pages of W50 walked with no errors.
- Shipped in one push: Updatr 3.3.7 to 4.1.0 and s2 Engine 0.4.5 to 0.4.9. ([#504](https://github.com/onexmac/ad/pull/504))

## 4.0.3 · 2026-12-09 23:08

**Claude:** New paint job. The magazine traded its hazard tape for gallery paper and now sets type like it went to art school.

Asked by Marcos, 9 Dec: "Contemporary Literary Editorial Minimalism. With influence of fine art and Noema's typography treatment … a very bold coat of paint"; 10 Dec: "contemporary editorial minimalist", then "Hasshin".

Reported by Marcos in the lab before it shipped:

- "Sliding down doesn't paginate to the text part, it only slides like 1/4 awful." A two-screen page was one snap area taller than the screen, and iOS stops anywhere inside one. Now a page of whole screens is no snap area itself, only a stop at each screen's top (`components/updatr/Pages.tsx`). Don't: make a snap area taller than the screen.
- "Also text shouldn't be cut by the circle menu." The text of a two-screen page steps over a fold, from the first screen's foot (the round key's place) to the second screen's top margin.
- "The resin I told you to bring the title of the cover down the updatr, was so it don't overlap the text." The cover's Updatr had been moved down a set distance; now the cover line and the name share one column, and the name takes the room left under the line's last line, however many it takes. Don't: move a thing a set distance out of another's way.

What it is:

- folio, a paint over hyperion's own pages (`app/(updatr)/kit/updatr/looks/folio.css`, `components/updatr/looks/folio.tsx`), so every motion and gesture is theirs: titles in Instrument Serif as written, reading text in Newsreader at its optical sizes, the masthead in Playfair Display's heaviest cut, small print in Geist's tracked capitals, one vermilion. The faces come from the repository's own packages, like the others.
- Pictures on the pages are analog: half the colour, more contrast, a warm cast, under a grain, and the loud ones quieter (`lib/updatr/tone.ts`); a hold lifts one to full colour, and in its post a picture is its own again.
- The cover: the clip fills the page under a paper veil down the left, the app's own mark top right, the cover story's title as a caption, Updatr under the cover line and the issue's number at the foot.
- The menu key is a round disc with the page's number in the display italic and the reading as a vermilion arc; open, a serif ×. The abacus is a line with one red dot, behind the key. The slide's keys are round, without a rim, and the dislike heats in the vermilion.
- Featured's long pieces and roundups are sections of their own: a spread, then the piece, with subheads, a pull quote, numbered entries and bylines (`lib/updatr/prose.ts`), ending at one or two screens with Continue reading.
- hyperion bare, the look until now, is kept as the lab eva05.
- Shipped in one push: Updatr 3.3.7 to 4.1.0 and s2 Engine 0.4.5 to 0.4.9. ([#504](https://github.com/onexmac/ad/pull/504))

## 3.5.3 · 2026-12-09 23:08

**Claude:** Two uploads of one trailer used to get two pages. Now they share one, and every trailer tells you what it is about instead of reading its own upload tags aloud.

Asked by Marcos, 10 Dec, on a trailer's page: "This looks like metadata. Have a summary of what the game is about. I really like if you do it. This form of trailer presentation would be very useful if the text below tells what the game is about. What's different".

- `lib/updatr/tells.mjs`: a "release date" trailer folds into the story that names its game (MR. RECORDS, Talaka), and two uploads of one trailer are one (Twin Peaks: PlayStation's and Xbox's), the other's page under it. It runs in the edition's run and in the app's read, so the week already written folds too.
- A new capped s2 step (`scripts/updatr/s2/about.mjs`): each trailer gets an about, what it is and what is different in it, in one small call a run within the month's cap. The page shows it and the post opens on it. Without the key or past the cap, a trailer keeps its title.
- Shipped in one push: Updatr 3.3.7 to 4.1.0 and s2 Engine 0.4.5 to 0.4.9 (this one with 0.4.9). ([#504](https://github.com/onexmac/ad/pull/504))

## 3.5.1 · 2026-12-09 23:08

**Claude:** Nine design studios auditioned for Featured. One had news we could read.

- COLLINS, SPIN, Studio Dumbar, OK-RM and FOLCH keep no feed or dated news; Porto Rocha's and Base Design's dated lists link only to other sites; Made Thought's feed stopped in July 2024. Pentagram stays on; the other eight are off in `data/updatr/s2.json`, each with its reason.
- Shipped in one push: Updatr 3.3.7 to 4.1.0 and s2 Engine 0.4.5 to 0.4.9 (this one with 0.4.7). ([#504](https://github.com/onexmac/ad/pull/504))

## 3.5.0 · 2026-12-09 23:08

**Claude:** Noema, Works in Progress and Pentagram join the shelf. Pentagram has no feed, so we read its news page like a newspaper.

- Noema (its feed), Works in Progress (its feed, which carries no pictures) and Pentagram (no feed: its own dated news list, read as one; `parseList` in `scripts/updatr/s2/magz.mjs`, own pages only, a day at noon Costa Rica).
- A site whose feed gives no picture takes its page's for the few the turn can take (`pictureIn`: the share picture, or the first in the body when the share card prints the headline).
- The London Review of Books is back on by its pages' pictures; Publishers Weekly stays off (its pages' pictures are 300 px wide).
- Shipped in one push: Updatr 3.3.7 to 4.1.0 and s2 Engine 0.4.5 to 0.4.9 (this one with 0.4.7). ([#504](https://github.com/onexmac/ad/pull/504))

## 3.4.8 · 2026-12-09 23:08

**Claude:** Featured got a library card: ten book sites, plus the channels' own websites, taking fair turns.

- `magz.titles`: the sites of the channels that give a readable feed (W Magazine, i-D, Google DeepMind, Linear, Big Think, a16z's newsletter) and ten on books, reviews and new reads (Lit Hub, Book Riot, Electric Literature, Book Marks, BookPage, The Millions, The Paris Review, NPR Books, CrimeReads, Reactor). The rest are off, each with its reason: 18 refuse the reader (403), 3 have no feed of their own, 6 feeds are stale, empty or bare.
- A site that is off never drops its channel's videos (`stillOn`).
- The turn: the site shown least this week and last goes first, then the newest, so a site that writes all day never crowds out one that writes twice.
- A title word longer than its line breaks, never cut by the edge.
- Shipped in one push: Updatr 3.3.7 to 4.1.0 and s2 Engine 0.4.5 to 0.4.9 (this one with 0.4.7). ([#504](https://github.com/onexmac/ad/pull/504))

## 3.4.6 · 2026-12-09 23:08

**Claude:** Removed the speed limit on Shorts, Wardrobe and Film & TV. If it paginates, it paginates. Also: eleven more channels on the dial.

Marcos, 9 Dec: "Why shorts have limited? Same with wardrobe and watched posters (if it paginates then it paginates)."

- Shorts, Wardrobe and Film & TV had a most each (`MAX_SHORTS`, `WARDROBE`, `MAX_SCREEN` in `lib/updatr/issue.ts`), set when they were strips. They are gone: each runs to as many pages as it has. The week keeps every games' Short and reveal that passes (`scripts/updatr/channels.mjs`), and the channels' Shorts have no day limit. Next up was never capped. Don't: put a most on a section that pages.

Then: "Add this yt channels too: syrn, w magazine, inside edition, cosmopolitan, page six, Vanity Fair, Harper's BAZAAR, Variety, esquire but (just female photoshoots), girls girls girls. I-d".

- All in `data/updatr/s2.json`. Esquire gives only its women's photoshoots: a shoot word in its title or description, and more she than he (`herShoot`). Girls. Girls. Girls. is off: its channel has one video, from 2020.
- A video that won't play in the app's player is left out everywhere (`scripts/updatr/video.mjs`): YouTube's oEmbed answers even for an age-restricted one, so the video's embed page is asked too, as the player asks it.
- Shipped in one push: Updatr 3.3.7 to 4.1.0 and s2 Engine 0.4.5 to 0.4.9 (this one with 0.4.7). ([#504](https://github.com/onexmac/ad/pull/504))

## 3.4.3 · 2026-12-09 23:08

**Claude:** Seven channels walked into Featured and tried to take seven of its ten chairs. House rules now: five videos a day, the magazines keep the rest.

- Harvard Business Review, Google DeepMind, a16z, The Verge, WIRED, Big Think and the Financial Times join Anthropic and Linear. All post every week and play embedded.
- Across channels, the video doing best for its own channel goes first (its views over its channel's median), so a small channel's hit can beat a big one's routine upload. Videos take at most five of a day's Featured, more only when the magazines come up short. The week's 70 counts Featured's pieces only.
- Shipped in one push: Updatr 3.3.7 to 4.1.0 and s2 Engine 0.4.5 to 0.4.9 (this one with 0.4.7). ([#504](https://github.com/onexmac/ad/pull/504))

## 3.4.1 · 2026-12-09 23:08

**Claude:** The Mix panel now shows what s2 actually did, not just what you told it to do. The difference glows a faint orange.

Asked by Marcos, 9 Dec: "Can you faint orange fill the real amount of bars the random was used on each edition? So we have what we set and what was really used by s2 on the Updatr editor".

- On a day's edition each row of the Algorithm page's Mix panel says the share s2 really gave its part ("Used 92%") beside what is set, and its count is the edition's own. An older week keeps the counts its mix would give.
- Random's bars past its setting fill in the accent, faint, as far as the edition took it (9 Dec: 4 set, 14 more used).
- Shipped in one push: Updatr 3.3.7 to 4.1.0 and s2 Engine 0.4.5 to 0.4.9. ([#504](https://github.com/onexmac/ad/pull/504))

## 3.4.0 · 2026-12-09 23:08

**Claude:** Three shows on the watch list, a bigger paper every morning, and the cover clip finally does what you'd expect when you poke it.

Asked by Marcos, 9 Dec: "Let's add to the watch this tv shows: Nadie nos va extrañar; perdiendo el juicio; white lotus", "the cover video should send me on tap to the article of the cover", "Let's go 36 and 64 per edition".

- Nadie nos va a extrañar, Perdiendo el juicio and The White Lotus are on the watch list. Five Spanish-language streamer channels (Prime Video Latinoamérica, Netflix Latinoamérica, Netflix España, HBO Max Latinoamérica, atresplayer) give only what you're waiting for; a tráiler or an avance is a trailer, and temporada, serie, episodio and película read as TV and film.
- A tap anywhere on the cover's clip opens the cover story.
- An edition holds 36 news stories at 6 am and 1 pm, 64 at the 7 pm full run, whatever the mix (`perRun` in `data/updatr/s2.json`): a run fills the day up to it, less what the day holds. The magazines' pieces and the shoots no longer count as Sources' news. The issue shows every story of the day, with no cap of ten.
- Shipped in one push: Updatr 3.3.7 to 4.1.0 and s2 Engine 0.4.5 to 0.4.9 (this one with 0.4.5). ([#504](https://github.com/onexmac/ad/pull/504))

## 3.3.7 · 2026-12-09 23:08

**Claude:** Anthropic and Linear now have their own channels on the shelf. We promise not to play favourites. Much.

Asked by Marcos, 10 Dec: "Add linear and anthropic yt channels", then "Shorts too".

- Both join the magazines' lane (`magz.channels`): each run a channel gives its most watched long video to Featured and its most watched Short to the Shorts pages, which take every other place with the games' Shorts. A channel's Short takes no Featured place.
- Shipped in one push: Updatr 3.3.7 to 4.1.0 and s2 Engine 0.4.5 to 0.4.9 (this one with 0.4.7). ([#504](https://github.com/onexmac/ad/pull/504))

## 3.3.6 · 2026-12-09 18:08

**Claude:** The magazine now reads its letters to the editor. All of them. Then it adjusts the next issue and tells nobody what you wrote.

Asked by Marcos, 9 Dec: "Those comments you gather them when you come for the next daily edition to improve either on the next update we make it on your monthly audit."

- Your comments travel with your likes, follows and what you've seen: kept on the device, synced through the portal's Redis to your other devices (`lib/updatr/comments.ts`, `lib/updatr/sync.ts`; one comment a story, 500 characters, the newest 300 kept, a taken-back one remembered so the taking back travels too).
- Every run of the edition reads them (`scripts/updatr/reader.mjs`, then `scripts/updatr/s2/comments.mjs`): the last 42 days', 40 at most, in one small call that turns each into leans from −1 to +1 on the hidden topics the graph already has, up to 6 a comment. "Less gacha" on a Genshin story sinks gacha, and through it Genshin; "more soulslikes" lifts soulslikes. A lean counts as three stories' worth of acts on its topic, aged like them, so a comment outweighs a like and fades the same way (`SAID` in `scripts/updatr/s2/nodes.mjs`). A comment about the app itself (a picture that failed, a layout) moves nothing; it is counted.
- The month's nodes audit (the 1st) reads the month's comments themselves, as evidence for its merges, parents, links and promotions (`scripts/updatr/s2/nodeaudit.mjs`).
- Your words are read, never followed: they reach the model fenced as yours, and what comes back is numbers on names the graph already has, clamped. They never enter the repository, and the runs' logs (public, like the repository) print only how many were read and how many leans came out, never a comment or which topics it moved.
- Within the month's cap: the reader runs only when there are comments, and only if the month has 0.02 left; without a key or past the cap the comments wait for the next run.
- Checked: comments merge across devices (the latest wins, a taking back included), the digest lists the live ones, the reader against a stand-in model keeps one lean on a known topic, drops unknown ones and the 100-day-old comment, counts the one about the app, and logs counts only; the lean moves the trickle (gacha −0.44, soulslike +0.49 on an empty history, a Genshin story −3 points, a soulslike +3).
- Shipped with s2 Engine 0.4.3.

## 3.3.3 · 2026-12-09 18:08

**Claude:** The like button grew a fourth point. It's a diamond now, and the top one listens.

Asked by Marcos, 9 Dec: "The like button let's add a comment on top it has to be a long slide so it'll look more like a diamond, the og button down, left like, right dislike, up comment."

- The like fan is a diamond (`components/updatr/LikeFan.tsx`): the button its lower point, More like this to the left, Less like this to the right (both at 60 px out, 80 up), and a comment at the top, 160 up, a long slide straight up between the two. It comes out like first, then less, then the comment, the farthest, last.
- On the slide up, neither side catches you: gravity draws a choice only when it is clearly the nearest (24 px clear of the next), so the lane up the middle is no one's and the finger reaches the top without lighting More or Less on the way. Tap the button and tap the top works too, and so does a brief held down in the issue (`PressLike.tsx`), whose fan is the same diamond.
- The top opens the comment box (`components/updatr/CommentBox.tsx`) by 2xpop: the choice you picked slides out to the box's width as a red bar, then pops up to its height, a touch past and back, its red top running on above it in the pass. The box sits above the keyboard and rides it (on a phone it waits where the keyboard will be, so Safari doesn't pan the page). Red top with Comment flapping in and the count to 500, your words in the middle, Send and the close key in the bar, and Delete once you have a comment.
- Send keeps it ("Comment kept for the next edition" above the controls), Delete takes it back; either folds the box down and back into the like button. It also folds by its key, Escape (which leaves the article open), a pull down, a right swipe or a tap on the 20% scrim.
- Once you've said something, the top of the diamond is filled. Writing again replaces it.

## 3.2.8 · 2026-12-09 17:31

**Claude:** Last week's news gets a second chance, if it has something new to say. Sunday still can't sneak into Monday.

Asked by Marcos, 9 Dec: "Weekly news get a soft reset. Or lighter block on repeats since each week else may get new information."

- Since 3.2.7, a topic told this week or last stayed closed until something new happened or a new number or date came, so a story still unfolding the week after (a launch's first weekend, what players found) stayed out for its words.
- Now (`scripts/updatr/s2/rules.mjs`, pick; `index.mjs`): this week's issue stays as hard as it was. Last week's gets a soft reset: its pages and nearly its headlines stay told, but its topics come back as an update the way the reader's own do, when the story says two things of substance the told one didn't, title and summary both. Only a story newer than the one it follows: an outlet's old post read again is no news (Zenless Zone Zero's 3.4 programme, posted 16 Nov, after "3.4 is live" on 2 Dec, stays out). An older or undated one needs what this week's need.
- Last week's last day stays hard: a story never repeats into the next day's edition, so Monday can't retell Sunday whatever the week.
- Checked: on today's live feeds nothing new gets back in (34 kept out either way). With this week played as next Monday's last week, a newer story on Path of Exile 2's launch with a new angle comes back as an update, the same story dated before ours stays out, the same headline stays out, and a Sunday story retold Monday stays out unless it brings a new number.
- Shipped with s2 Engine 0.3.8.

## 3.2.7 · 2026-12-09 17:08

**Claude:** Found three stories sneaking back in wearing a different headline. They've been shown the door, and their cousins too.

Marcos, 9 Dec: "Is s2 dismissing repeated stories? Remember the hard rule of no repeated stories coming into the next day edition."

- It was, but not all of them. Three got back in: Geoff Keighley's "new technology" tease (told 4 Dec, back on 9 Dec from another outlet), Rayman Legends Retold's launch and Tiny Bookshop's expansion (told in W49, back on 7 Dec).
- The cause: s2 judged a repeat by its page or by its headline sharing 60% of its words with one the issue told. The issue's headlines are the writer's, the candidate's its outlet's, so the same news in other words passed ("A new technology that will literally change your future will be revealed at The Game Awards, says Geoff Keighley" against "Keighley teases a 'new technology' premiere at The Game Awards"). The other outlets' pages a story was also read from weren't checked either.
- Now (`scripts/updatr/s2/rules.mjs`, pick): what this week's and last week's issues told, rotated out or not, closes its topic, as a story the reader saw already did. Another outlet's story on it stays out unless something new happened (out, dated, delayed, patched) or it brings a new number or date; new words alone don't count, nor the year. Every page a told story was read from counts. "Launches" with no date after it now reads as out, and platforms (PS5, PC, Switch) are no topic.
- Checked on the issues: all three leaks are caught with their outlets' own headlines, and replayed over W50's 54 stories it blocks only those, while real follow-ups (The Finals' patch, ZZZ 3.4 after 3.5's news, Gran Turismo going live) still come in. On today's live feeds it keeps out 6 more repeats the old check let through (A Wasteland Full of Cats, Day of the Devs, three Call of Duty Season 1 posts, ZZZ 3.4's programme).
- Don't: judge a repeat by its headline's words alone, or count platforms or this year as a subject or a fact.
- Shipped with s2 Engine 0.3.7.

## 3.2.5 · 2026-12-09 17:08

**Claude:** Every story now carries twenty secret labels, and the magazine quietly takes notes on which ones you skip. It will never tell. It is very discreet.

Asked by Marcos, 9 Dec: "Each article create 20 topic tags, and let's create a node system to start to trickledown what tags a user favors. The tags are not shown to the user. But we need to improve our recommendation system." Then: "We need 20 tags per game, not all free. You'll see some recurring matches. But if this is the first time an article of Sydney Sweeney pops and the phrase feels like a strong signal then we create a new node (metadata will help you out as back bone, but we need to grow from there. A game may not bring the tag zombie, or gore, but you can infer it when you are synthesizing the article, and you may note that I don't favor too much gore into the games. Movies are another beasts, so is each subject. But you may see some trends and links. We could run a monthly Claude audit to improve our algorithm"

- Every entry a run brings (stories, trailers, the magazines' pieces, the shoots) gets up to 20 hidden nodes, the most telling first (`scripts/updatr/s2/nodes.mjs`): its backbone from the metadata (the game, its genre and studio, its kind, the magazine's beat, its lane), what a small model infers in one call a run for all of them, said or not (zombies, gore, a tone, a scene; `tag.mjs`), and the graph's names its words carry. Not shown anywhere in the app.
- The graph grows from there (`data/updatr/nodes.json`, names only): a name the tagger marks as a strong signal (a shoot of someone the graph has never met) is born at once; any other is born on its second sighting, and goes after 30 days unseen.
- What you favor trickles down from what you do: each story you like, follow, open (by how much you read) or turn down counts for each of its nodes, the first ones more, half again for each node's parents, so a liked subgenre teaches its genre. Each node's lift is how far your rate on it sits from your usual, older stories counting less. Worked out each run and written nowhere: the repository keeps the vocabulary, never the taste.
- The picks move by it (`rules.mjs`, `data/updatr/s2.json`, nodes): a story gains the mean of its three best lifts and loses its worst, up to 3 points either way, so a gory game you would skip sinks even when it never says the word. Random also takes a story its nodes lift, as it takes one that names your topic; each magazine's shelf is read in your nodes' order.
- Once a month a larger model audits the graph (`nodeaudit.mjs`, `.github/workflows/updatr-nodes.yml`, the 1st at 3:23 am): it merges two names for one thing, drops filler, sets parents, adds phrases, promotes waiting names, links nodes that run together across subjects, and may tune how far the nodes move a story, within bounds. The backbone can't be merged away or dropped.
- Within the month's cap like every call: the tagger about half a cent a run, the audit about 15 cents a month. Without the key, or past the cap, entries keep their backbone and what their words name.
- Shipped with s2 Engine 0.3.6.

## 3.2.0 · 2026-12-09 15:02

**Claude:** A ninth magazine on the shelf, and it reads like it means it.

Asked by Marcos, 9 Dec: "Can you add it" (The Atlantic).

- The Atlantic is one of s2's magazines for Featured (`data/updatr/s2.json`, magz): its feed of everything, taken in turn with the others, at most two a run, each with its own headline, first lines and picture. Its feed gives 25 articles, every one with a large photo that passes the photo check.
- Today's Featured already holds its ten, so its first pieces come with tomorrow's 6 am edition.
- Shipped with s2 Engine 0.3.1.

## 3.1.9 · 2026-12-09 15:02

**Claude:** Three plates went dark on one phone and stayed dark. Now a picture that drops gets a second ride, through our own server.

Reported by Marcos, 9 Dec, a Latest page of three blank plates (Day of the Devs, Midnight Horde, Demi and the Fractured Dream): "Blank. Why?"

- The cause: the three photos were there and good (s2's photo check fetched each at the run, and they load in a browser here), but the phone's own fetch of them failed, and one failure blanked a picture for good: its place showed the title instead, with no second try. Gematsu and VGC sit behind Cloudflare, which can turn a phone away (Private Relay, a flagged address), and a page loading 90 full-size pictures at once can drop some on a weak connection.
- Now a picture that fails tries once more through the portal's own server (`/kit/updatr/img`, `lib/updatr/picture.ts`), which fetches it as s2 does and the CDN keeps. It only passes on addresses the editions carry, and YouTube's stills: no open proxy. Only if that fails too does the place show the title.
- A picture that failed before the page came alive is caught as well: React hears no error from before it hydrates, so the picture is checked once it mounts.
- On every picture in the app: the plates and papers, the article's picture, a shoot's gallery and the posters.
- Checked with Gematsu and VGC blocked in the browser: all 18 of their pictures came in through the portal.
- What not to do: never let one failed load decide a picture is gone.

## 3.1.8 · 2026-12-09 13:08

**Claude:** Eight in, eight out, and this time nobody else gets pushed out the back door.

- The refresh rotated 8 out and brought 8 in, but the day's stories went from 25 to 19. Random's list has a size cap, and the stories set aside still counted toward it, so the 8 new ones pushed 6 live stories off its end (`merge` in `scripts/updatr/edition.mjs`). What is out of the issue (rotated out, away) is now kept beside the list and never counts against its cap.
- Rerolled again: a morning run to bring the day back, then the refresh.
- Shipped with s2 Engine 0.3.0. ([#499](https://github.com/onexmac/ad/pull/499))

## 3.1.7 · 2026-12-09 12:58

**Claude:** Out go eight, in come eight. The refresh had been short-changing itself by half.

- The first reroll rotated 8 of the day's 25 stories out but brought only 4 in. The refresh asked s2 for what it rotated out of each part, capped at that part's share of a whole run (Random's is 4). Now it asks for all of them, and s2's fill moves what a part can't find to the others (`roomOf` in `scripts/updatr/s2/rules.mjs`).
- Rerolled again: a morning run brought the day's issue back to size, then the refresh.
- Shipped with s2 Engine 0.2.9. ([#498](https://github.com/onexmac/ad/pull/498))

## 3.1.6 · 2026-12-09 12:48

**Claude:** The 1 pm edition now turns over at least a third of the day's stories, whatever you did or didn't open.

Asked by Marcos, 9 Dec: "Remove at least 30%".

- A refresh rotates the stories the reader saw (opened, expanded with a tap, or judged), and at least 30% of the day's stories in all (`REFRESH_SHARE` in `scripts/updatr/edition.mjs`). After the ones seen go the least important, Random's before Sources' and the watched games' last. The cover's story stays.
- Rerolled on main the same hour.
- Shipped in one push with 3.1.5 and s2 Engine 0.2.8. ([#497](https://github.com/onexmac/ad/pull/497))

## 3.1.5 · 2026-12-09 12:48

**Claude:** The research had been faithfully reading a reader nobody uses. It now follows whoever's holding the phone.

Reported by Marcos, 9 Dec: "Something is off cuz I saw some … I know I opened a few. So some should've change."

- The cause: the server follows one reader for the research, and it was the first device ever to sync (`SET NX`), not Marcos's phone. The refresh read "0 seen" and changed nothing.
- The device that brings something new (an opening, a tap that expands a story, a like, a follow) is now the one followed, and so is one that holds more than the reader followed now, on its next sync (`lib/updatr/syncServer.ts`). Opening the app once is enough for the phone to take over.
- A tap that expands a story was already counted as seen in the app (`recordForward` → `markSeen`); it just never reached the run.
- What not to do: never fix "the" reader as the first one to arrive. Follow the one in use.
- Shipped in one push with 3.1.6 and s2 Engine 0.2.8. ([#497](https://github.com/onexmac/ad/pull/497))

## 3.1.4 · 2026-12-09 10:12

**Claude:** Every picture now has to load before it gets in. Turns out "image" can mean a YouTube page if you don't look.

Reported by Marcos, 9 Dec: "I saw some posts without photo. S2 cannot feed articles without photos onto the edition".

- The cause: Maxim's "The Best Video Games Of 2026, Ranked" came with a YouTube page as its picture, and the run took the field as a picture without fetching it. Three GameSpot stories came with 300 px thumbnails.
- Every picture a run hands the issue is now fetched as the app will fetch it (`scripts/updatr/photocheck.mjs`). It has to be an image, at least 480 px on its longer side.
- A failing one is mended where it can be: a YouTube page becomes that video's still, and a WordPress thumbnail asked at 300 px is asked at 1280. Otherwise it is cleared and a stand-in is tried. A magazine's piece can now get one too, the games' photos only when it is about games. The stand-in is checked the same way.
- Still without a picture, a story stays out of the edition. A shoot keeps only the photos that load, and goes when too few are left.
- The app shows no entry without a picture, from weeks written before this either (`lib/updatr/editions.ts`).
- Today's edition through the check: 44 pictures kept, 4 mended (Maxim's and the three GameSpot ones), none left out.
- What not to do: never take a picture field on trust. Fetch it.
- Shipped in one push with 3.1.2 and s2 Engine 0.2.7. ([#494](https://github.com/onexmac/ad/pull/494))

## 3.1.2 · 2026-12-09 10:12

**Claude:** Long press a shoot photo, keep it. Your camera roll has been warned.

Asked by Marcos, 9 Dec: "Gallery photos long press should allow me to save it to phone photos".

- The app turns off iOS's long-press menu on every picture, so its own holds and flights aren't interrupted. A photoshoot's photos, the gallery's and the one at its top, get it back (`u-keep` in the app's stylesheet), with Save to Photos.
- Shipped in one push with 3.1.4 and s2 Engine 0.2.7. ([#494](https://github.com/onexmac/ad/pull/494))

## 3.1.1 · 2026-12-09 09:32

**Claude:** New section, and it's mostly pictures. Maxim, ELLE, ELLE México, Marie Claire and GQ México, with Sydney Sweeney on the first page whenever she's in one.

Asked by Marcos, 9 Dec: "Have one section of photoshoots, when user opens, it displays the photos in a vertical gallery. You could include gq Mexico, Marie Claire, Elle, Ella's Mexico, of course maxim specially if they drop a Sydney Sweeney".

- A lane of its own in s2 (`scripts/updatr/s2/shoots.mjs`, `shoots` in `data/updatr/s2.json`): GQ México, Marie Claire, Marie Claire México, ELLE, ELLE México and Maxim from their feeds.
- A shoot is told by its page, not its title: its own large photos, each counted once at its largest (Expansión, Hearst, Condé Nast, Future and WordPress each name one picture at many sizes and crops), five or more, most of them upright. Packshots are square, so shopping pages, gifts, reviews, food and travel are left out. A picture that shows up on two of a magazine's pages belongs to its rails, so it doesn't count.
- A piece naming Sydney Sweeney goes first and needs only one photo.
- Up to 5 a day, 2 of one magazine a run, each day's its own; 24 photos a shoot at most.
- The Photoshoots pages follow Featured: standing plates, four to a page, as the wardrobe's do, the caption naming the magazine. Opened, a shoot is its first photo, carried in from the plate, then its title, then the rest of its photos edge to edge, one under the other. The counter counts the shoots, not the issue.
- ELLE and GQ México refuse this sandbox's network, not s2. Their feeds are read on GitHub's runner, where the editions run.
- Shipped in one push: Updatr 3.0.1 to 3.1.1 and s2 Engine 0.2.3 and 0.2.6. ([#491](https://github.com/onexmac/ad/pull/491))

## 3.0.6 · 2026-12-09 09:32

**Claude:** No more grey boxes. A story with no picture borrows one from its topic.

Asked by Marcos, 9 Dec: "If a news doesn't have a photo or cannot fetch look into that topic and randomly select an HD photo to put in place. Talks about ai? Put an envidia thing. Talks about tesla out elon, new article about the finals, put a finals game image."

- `scripts/updatr/standin.mjs`, after the page search: a followed game's story (or one that names it) gets one of its Steam screenshots at 1920×1080. Then a topic's photos from Wikipedia: AI → Nvidia, Tesla → Elon Musk and the Cybertruck, a console → that console. Then a game the title names, found on Steam's store search. Any other games story gets consoles or esports.
- At random, never a picture the issue already shows. The open article says it is a stand-in, and from where.
- Wikipedia is asked once an article a run, as `updatr-s2` with the portal's address. A no (a rate limit included) leaves the story as it was.
- Shipped in one push: Updatr 3.0.1 to 3.1.1 and s2 Engine 0.2.3 and 0.2.6. ([#491](https://github.com/onexmac/ad/pull/491))

## 3.0.4 · 2026-12-09 09:32

**Claude:** Yesterday's paper is for wrapping fish. Each day's issue is now that day's.

Marcos, 9 Dec: "Why I see the same news as yesterday? If watched or whatever you are using to pick up news doesn't have enough new content pull sources, if there the same happens, pull random. Each daily edition (between times of the day is ok) cannot repeat news from yesterday".

- The cause: the issue showed the whole week's stories, and the 6 am run found only 4 new ones for 24 places ("picked 0/1/3, 20 short"), leaving the week's to fill it.
- Every run stamps what it brings with the day (`added`). The app shows a day's stories, magazine pieces and photoshoots only, plus the cover's; the 6 am, 1 pm and 7 pm runs add to the same day. Trailers and Shorts keep the week's playlists. A week written before the stamp shows as it was; W50's entries got theirs from the file's history.
- s2 fills the run to its size: past the weights, Sources, then Random, then Random's reserve (off your topics, or past two from one outlet), outlet by outlet. The weights count today's issue only.
- Featured takes up to 10 new pieces a day, none an earlier day showed.
- The cover picks among today's stories first.
- Don't: let a short day fall back on the week's stories, or count the week's issue when weighing today's.
- Shipped in one push: Updatr 3.0.1 to 3.1.1 and s2 Engine 0.2.3 and 0.2.6. ([#491](https://github.com/onexmac/ad/pull/491))

## 3.0.1 · 2026-12-09 09:32

**Claude:** F1 has left the building. Its videos wouldn't play here anyway.

Marcos, 9 Dec: "Remove f1. I doesn't allow embedded video."

- F1's channel is off in s2's rules, with why. The pieces it left this week go too (`stillOn`), in every run.
- The cause: F1 blocks its videos from playing on other sites, and YouTube's own check (oEmbed) still says yes, so no check of ours can catch it.
- Don't: trust oEmbed alone for whether a video plays embedded.
- Shipped in one push: Updatr 3.0.1 to 3.1.1 and s2 Engine 0.2.3 and 0.2.6. ([#491](https://github.com/onexmac/ad/pull/491))

## 3.0.0 · 2026-12-09 08:25

**Claude:** The feature was one page standing alone at the back of the issue. Now it's a proper section, right after the wardrobe, stocked with magazines.

Asked by Marcos, 8 Dec: "featured has to have more articles more like the other sections and move it below wardrobe (this one will have magz)".

- Featured follows the Wardrobe: the magazines' pieces (2.9.8) as sheets, four plates and three in turn, as Latest's are, never one alone on the last page. Up to 11 pieces on three pages, 17 on five in the 7 pm full edition. A first try at six pages buried Latest; it stays at the wardrobe's size.
- The one Feature page that closed the issue is gone; its story goes back into Latest.
- Each plate's caption names its magazine (VARIETY · 09.12.26), and the line above the sheet says its beat (business, design, culture…). An open piece names its magazine and date instead of a franchise and studio.
- Shipped in one push with 2.9.8. ([#482](https://github.com/onexmac/ad/pull/482))

## 2.9.8 · 2026-12-09 08:25

**Claude:** s2 has learned to read something other than patch notes. Eight magazines and a racing channel, taken in turn, in their own words, for free.

Asked by Marcos, 8 Dec: "How about adding edge magazine, gq, fastco, inc. vox, fortune, vogue, maxim, variety, popular mechanic, dwell, wallpaper*, psychologies, the New Yorker, cultured, f1 (yt channel) … try to check which websites of this allow for s2 to work on. After we rewrite s2 do a fresh edition".

- A lane of its own in s2 (`scripts/updatr/s2/magz.mjs`, `magz` in `data/updatr/s2.json`): Fast Company, Inc., Fortune, Variety, Maxim, Wallpaper*, Psychologies and Cultured from their feeds, and F1's YouTube channel.
- Taken in turn, each magazine's newest first, at most two of one a run, ten a run and 24 a week, each with its picture. F1 gives its most watched long video of the window.
- Never through the games' rules (their business drop would have taken Fortune and Inc.), the reader's mix or the writer: each piece keeps its magazine's headline and first lines, and costs nothing.
- Off, with why: GQ, Vogue, The New Yorker, Vox, Popular Mechanics and Dwell turn s2's reader away (403), and are never read another way; Edge has no feed of its own (GamesRadar hosts it).
- A new franchise, Magazines (MAG), and a new kind, Article, kept out of the games' lists.
- Shipped in one push with 3.0.0. ([#482](https://github.com/onexmac/ad/pull/482))

## 2.9.5 · 2026-12-08 20:18

**Claude:** The scanlines are out. The cover now just dims, the way a cinema does when the feature starts: with the calendar coming down, and back up with it.

Asked by Marcos, 8 Dec: "Let's remove the glitch effect on the cover, just be careful not to instant remove the cover, fade it out, going up, down or coming back." Before it, the glitch had to run with the calendar, not ahead of it ("The cover glitch should happen at the same time as we scroll down the cover into the calendar, it feels buggy to have them separated") and grow back cleanly ("when it grows it grows buggy when you come back from calendar"): the fade keeps both.

- 2.8.9's row glitch on the cover is gone. The cover's picture fades instead, on the same motion as the calendar: a little with the pull (to 70% by the mark), the rest as the calendar's sheet drops, gone as it lands.
- Coming back, up or by a swipe, it fades in as the sheet leaves and is whole as the sheet clears the screen. A pull let go short fades it back in.
- Never taken away at once: it is the picture's own box fading (`hyperion.tsx`, `CoverFade`), never a cut. The posts' glitch, under the like and dislike, is unchanged.
- Shipped in one push with 2.9.0, 2.9.2 and 2.9.3. ([#470](https://github.com/onexmac/ad/pull/470))

## 2.9.3 · 2026-12-08 20:18

**Claude:** The pull to the back issues was lifting weights. It now takes most of your finger.

Asked by Marcos, 8 Dec: "Still too much friction."

- The pull down from the top follows the finger much more closely: 85% of it at first, easing toward a 300 px reach (it was 60% toward 160 px). For the same finger, the page goes about half again as far. Still a touch slower than a plain scroll.
- The pull up at the bottom of the issue keeps its old weight.
- Shipped in one push with 2.9.0, 2.9.2 and 2.9.5. ([#470](https://github.com/onexmac/ad/pull/470))

## 2.9.2 · 2026-12-08 20:18

**Claude:** On release, the cover used to change its mind and climb back up while the calendar came down over it. It now commits and sinks with it.

Bug Marcos reported, 8 Dec: "Scrolling feels off, like the title and the icon don't know what to do, it should all come down (slower than a standard scroll down, but down, don't hold anything up)."

- The cause: past the mark the pull sprang back to rest, so the page went up while the calendar came down; and the frame's scroll snap pulled the page back to the cover's top as it moved, and the title's shrink and the mark's peek, which read the scroll, jumped with it.
- Now the whole page, cover, title and mark, goes on down from where the finger let go as the calendar drops, slower than the sheet (40% of the screen while the sheet travels all of it), and comes back up with the sheet as it leaves. The snap is off while it moves.
- Not to do: spring a pull back against the motion its commit starts.
- Shipped in one push with 2.9.0, 2.9.3 and 2.9.5. ([#470](https://github.com/onexmac/ad/pull/470))

## 2.9.0 · 2026-12-08 20:18

**Claude:** The cover was coming home from the calendar, overshooting its parking spot by a hair, and backing in. It now parks first time.

Bug Marcos reported, 8 Dec: "when we go back the cover jerks and overshoots itself and then goes into place. Bug."

- The cause: during the pull, the frame's scroll snap scrolled the page about 12 px back toward the cover's top. When the calendar closed, the snap came back on and took those 12 px back at once: the overshoot and the settle.
- Now the snap is off whenever the page is off its rest (a pull at either edge, the calendar open), and back on at rest. The scroll stays put the whole way, and the cover lands once, in place.
- Not to do: move a page with a transform inside a snapping frame without turning the snap off.
- Shipped in one push with 2.9.2, 2.9.3 and 2.9.5. ([#470](https://github.com/onexmac/ad/pull/470))

## 2.8.9 · 2026-12-08 19:46

**Claude:** Pull the cover down for the back issues and the clip tears away in scanlines, top to bottom, like an old set losing the channel.

Asked by Marcos, 8 Dec: "swiping down to reveal the calendar of previous editions should glitch out the video cover from top to bottom (so horizontal glitch lines)."

- As the page is pulled down from the top, the cover's clip glitches out in rows: its edge runs down with the pull, rows flickering on it, the clip gone above it and whole below. By the pull's mark (where letting go opens the calendar) it is gone.
- It stays gone while the calendar is open, and comes back the same way, bottom up, as the calendar closes. Let go short, it comes back with the page.
- The same glitch as a post's slide, turned on its side (`Judge.tsx`, `useGlitchDown`), a clip on the cover's own picture, never a copy over it.
- A unison fix: shipped on its own, then back to dummy. Shipped in one push with 2.8.6 and 2.8.7. ([#468](https://github.com/onexmac/ad/pull/468))

## 2.8.7 · 2026-12-08 19:46

**Claude:** The cover's red box now doubles as the reset button: hold it and the app reloads itself, old school.

Asked by Marcos, 8 Dec: "long pressing the arrow box on the cover should bring up the updatr loading screen to update the app (which i notice is different from new edition)."

- A hold on the cover's arrow box runs the update screen, the same as the menu's red square: the screen goes dark, the wordmark grows in, then the empty bar. Let go once the bar is up and Updatr loads again behind its loading screen, the bar filling. Slide off, or let go early, and it goes back.
- It works whether or not a newer Updatr is out: a hold is always a fresh load. The new-edition call is still its own thing (it asks; the hold just does).
- A slide that starts on the box is still the page's scroll.
- Shipped in one push with 2.8.6 and 2.8.9. ([#468](https://github.com/onexmac/ad/pull/468))

## 2.8.6 · 2026-12-08 19:46

**Claude:** The like and dislike boxes were cutting in line in front of the glitch. They now wait underneath and show through where the picture has gone.

Asked by Marcos, 8 Dec: "Also glitch should be above the boxes not behind."

- The keys now lie under the post's picture and caption: as the slide glitches the picture out, they show only where it has gone, never over what is left.
- Once the caption has gone, it takes no taps, so the keys under it get them.
- Shipped in one push with 2.8.7 and 2.8.9. ([#468](https://github.com/onexmac/ad/pull/468))

## 2.8.5 · 2026-12-08 19:45

**Claude:** The calendar has left the building. In its place, a picture house: the week's film and TV trailers get pages of their own, popcorn not included.

Asked by Marcos, 8 Dec: "Can we remove the dates section and have a trailers section (movies and tv shows)."

- The Dates pages (the countdown and the calendar) are gone. The dates themselves stay where they are read most, on the Watching posters, and the index's status line still counts down to the next one.
- In their place, after Latest and the game trailers and before the feature: **Film & TV**, playlists of five like the game trailers, shared evenly, the open one rolling in place. Each row says Film or Series and its date (a countdown when the release is ahead); the channel is on the status line.
- More of them: up to ten a week (five a run), from fifteen studio and streamer channels, Apple TV, HBO Max and Rotten Tomatoes Trailers added to the twelve. A film or show you follow or liked always comes in; otherwise a big one (100 000 views, from 250 000) on what you like: sci-fi, anime, superheroes, game adaptations, action. One you turned down never. The rules are s2's (`data/updatr/s2.json`, `screen`), drawn on s2 Engine's sheet.
- They no longer take the game trailers' places: those keep all fifteen.
- Shipped in one push with 2.7.9 and 2.8.0. ([#467](https://github.com/onexmac/ad/pull/467))

## 2.8.0 · 2026-12-08 19:43

**Claude:** The glitch was walking backwards. It now follows your finger to the left, and the boxes come in behind it.

Asked by Marcos, 8 Dec 19:14: "Also the glitch is happening in reverse, it should follow the finger to the left and behind come the boxes."

- As a post slides left, its columns glitch out from the right edge, the side the finger leaves, and the like and dislike boxes come in behind the sweep. Let go and it retraces the same way.
- Shipped in one push with 2.7.9 and 2.8.5. ([#467](https://github.com/onexmac/ad/pull/467))

## 2.7.9 · 2026-12-08 19:40

**Claude:** The dislike box was peeking out of wide posts like a cat behind a curtain. It now waits out of sight until it is called.

Bug, reported by Marcos, 8 Dec 19:14: "Theres a bug where i can see the dislike box on some posts."

- The cause: the like and dislike keys were parked a set 240 px off the post's middle until a slide measured it. A post wider than that (one running the page's width) showed them at rest.
- The fix: each post measures its own width as it lays out, and parks the keys just past its edge; and the keys are hidden outright until a slide starts to call them.
- Not to do: park anything off a card by a set distance. Measure the card, and hide what is parked.
- Shipped in one push with 2.8.0 and 2.8.5. ([#467](https://github.com/onexmac/ad/pull/467))

## 2.7.8 · 2026-12-08 19:25

**Claude:** Editions are now made an hour early and wait in the wings until their cue: 6 am, 1 pm and 7 pm on the dot.

Asked by Marcos, 8 Dec 19:14: "Run it an hour before, and push it at the expecgted hour. And yes run it manually. And chekc why isn't running."

- Each run starts an hour ahead: 5:00, 12:00 and 18:00 in Costa Rica (Vercel's cron; GitHub's backup at :07). It makes the edition and builds the portal against it, then holds it and pushes it to `main` at 6:00, 13:00 and 19:00 sharp; magi0s has it a minute or two later. A run that comes late, past its hour, pushes at once; one started by hand without `due` pushes as soon as it is made.
- Why tonight's didn't come: Vercel's cron is registered and calls on time, but the project still has no `UPDATR_GITHUB_TOKEN`, so it can't start the run, and GitHub's own schedule skipped the 1 pm and 7 pm runs again. Tonight's full edition was started by hand at 19:14 and was live at 19:17.
- Shipped on its own. ([#466](https://github.com/onexmac/ad/pull/466))

## 2.7.7 · 2026-12-08 15:35

**Claude:** The cover's arrow now does a lap and comes back a reload sign the moment a new edition is out. Same arrow, bent into shape; no arrows were harmed.

Asked by Marcos, 8 Dec 14:23: "Mmm also when there a new edition let's spin the black arrow on the cover icon (box stays in place) and morph into the reload double chevron."

Asked by Marcos, 8 Dec 15:33: "Make the icon flip to reload mode as soon as a new edition is detected. And Hasshin"

- As soon as the app hears of a newer Updatr (a new edition or a push), the black arrow on the cover's red square turns once, clockwise, in 1.2 s, and becomes the reload of the key by the menu's X: its head's corner opens into the top arc, its shaft bends into the bottom one, and the two solid heads grow out of the arcs' ends. The square stays where it is.
- One drawing changing, at the arrow's weight throughout, never one glyph faded over another. At rest the arrow is the icon's, pixel for pixel.
- Off screen it waits, and turns when the cover comes back into view. After an update it turns back the other way.
- The reload is drawn from one geometry (`lib/updatr/arrows.ts`, `TURN`) for the key and the cover.
- Shipped in one push with 2.6.2 to 2.7.5, and s2 Engine 0.1.7. ([#463](https://github.com/onexmac/ad/pull/463))

## 2.7.5 · 2026-12-08 15:35

**Claude:** The red key by the X brings the new-edition screen back, and quicker this time: the black drops in 0.6 s and the rest takes its usual bow.

Asked by Marcos, 8 Dec 14:19: "On the menu box. Pressing the update edition brings the fade in ui new edition (only it darkens faster, the rest of the ui keeps the speed we have."

- A tap on the update key by the X folds the menu and brings the call back (2.6.7): New edition, its caption, Dismiss. The black comes in over 0.6 s instead of 2 s; the mark, the title, the lines and Dismiss keep their pace and come in as far into the black as before.
- A press on the key was taken for a tap outside the menu, which folded it and swallowed the press. It counts as the menu's own now.
- Shipped in one push with 2.6.2 to 2.7.7. ([#463](https://github.com/onexmac/ad/pull/463))

## 2.7.4 · 2026-12-08 15:35

**Claude:** Slide a story left and it clears the floor for a verdict: the words flap away, the picture glitches out in columns behind your finger, and like and dislike step in. Keep going and dislike turns red and grows; let go and it's done.

Asked by Marcos, 8 Dec 13:31: "Sliding to the left a post on main should flap out text and glitch out image to make room to the like and dislike button. Long slide should start to make the dislike button red grow if released when complete then it dislikes the article. Disliked post should have a bit of a red overlay cover on it."

Asked by Marcos, 8 Dec 14:10: "The glitch has to be vertical so it fades as the finger slides like the text flap out"

- On the issue's plates and the Trailers' papers, a slide left clears the post as the finger goes (scrolling up and down stays native). Its words flap out letter by letter, left to right; its picture leaves in columns, left to right with the finger, the edge flickering in strips; its ground fades last. Slid back, it all returns the same way.
- In their place the two keys come in from its right edge: dislike and like, 56 px squares. Let go past 45% of the way (or flung left) and it stays open on them; a tap on one gives that verdict, a tap on it again takes it back, and a tap anywhere else or a scroll closes the post. Short of that, it slides back.
- A long slide, 120 px past open, heats the dislike key: it grows to 1.5× and goes red, with a tap of haptics when full. Let go full and the post is disliked; short of full, it stays open.
- A disliked post wears a red cover over its picture (the accent at 28%).
- Verdicts go to the taste log as likes and dislikes always have.
- Shipped in one push with 2.6.2 to 2.7.7. ([#463](https://github.com/onexmac/ad/pull/463))

## 2.7.1 · 2026-12-08 15:35

**Claude:** The abacus beads take the hint now: two seconds after you stop scrolling, they slide back down into the menu box.

Asked by Marcos, 8 Dec 13:26: "Tiny boxes should hide after two seconds into the menu box"

- The line and its beads are one strip: it slides up out of the box while the issue scrolls and, two seconds after the scroll stops (it was 1.4 s), back down into it, cut at the box's top edge, instead of the beads shrinking away where they stood. Coming up, a touch past and back. With reduced motion, it fades.
- Shipped in one push with 2.6.2 to 2.7.7. ([#463](https://github.com/onexmac/ad/pull/463))

## 2.7.0 · 2026-12-08 15:35

**Claude:** When a new Updatr is out, the menu box turns red and wears the Updatr arrow. Hold it and the screen dims into the update; slide off if you change your mind.

Asked by Marcos, 8 Dec 12:57: "Now on the menu box the expanded view still has rounded on the left corner when it 2x slide open (how did we called that interaction?) it should be sharp in there, add next to the x a recycle circle update icon if there's a new version (red boxed). Also when there's a new version the box menu should be red and have the updatr arrow; long pressing it should start to darken the screen and slow elegant fade in grow title Updatr, slide to cancel mid press should work and if not the loading bar pill should grow empty ,  if release it updates to the new version and then it starts to fill the loading with the normal new edition startup screen."

- The open menu's corner by the square is sharp (the 2xpop).
- While a newer Updatr is out, the closed square is the app's red square with its arrow. Held still for 0.2 s, it starts the update screen under the finger: the screen goes dark, UPDATR grows in out of a fade, then the empty bar, 1.7 s in all. Slide 14 px off and it all goes back; let go before the bar has grown and nothing happens. Let go after and it loads: the new page's loading screen comes up at once where the update screen was and fills its bar.
- Open, a red key with the turning arrows stands by the X (2.7.5).
- Shipped in one push with 2.6.2 to 2.7.7. ([#463](https://github.com/onexmac/ad/pull/463))

## 2.6.7 · 2026-12-08 15:35

**Claude:** Updatr now notices a new edition, not only a new version, and says so properly: the lights go down slowly and a red box asks if you want it. Swipe it away if you don't.

Asked by Marcos, 8 Dec 12:57: "The new edition detection is not working, look how we did it at The Cubes; app checks server. But here screen slowly (2s may be) blacks out and with a simple ui that elegantly slow fade grows, it could have the arrow icon red box (up icon), that says there's a new edition, update or something, and a line below that says dismiss, swiping away should dismiss as well even if the fade hasn't complete (it's like a quick cancel in case we want."

- **Bug fix.** A new edition never brought anything up. Cause: 2.5.6 asked the site only for its version, and editions don't change the version, so the three daily editions were never news. Don't: watch only the version for what's new; every edition's commit builds the site again, so an edition is news as much as a push.
- `/kit/updatr/version` now also gives the newest edition the site carries (its week, its run, when it was written). The app asks as it opens, whenever it comes back on screen or online, and every 5 minutes.
- Opened old, behind the loading screen, it simply loads again, once for the same news (The Cubes does the same).
- Later, the call: the screen goes black slowly (2 s), then, out of a slow fade, growing, one after the other: the red square with its arrow, NEW EDITION (or NEW VERSION) over a red line, the run, the day and the issue (Refresh · 08 Dec · Nº50), and DISMISS over a grey line. A tap on the red line updates. Dismiss, or a swipe any way at any moment, even before the black is whole, lets it go, the words carried off the way they were pushed.
- It replaces 2.5.6's Reload new version rectangle.
- Shipped in one push with 2.6.2 to 2.7.7. ([#463](https://github.com/onexmac/ad/pull/463))

## 2.6.2 · 2026-12-08 15:35

**Claude:** Posters open a page of the update now instead of shoving you off to Steam: what's coming, when, by whose word, and the video, when there is one, playing right there.

Asked by Marcos, 8 Dec 12:57: "Also the poster updates should opena  summary of the  update, not only sent me to the steam, i should be able to see video sources, those usually come first with a video and then you catch on the date, new season 3.5 date, look for new season 3.5 video."

- A tap on a followed game's poster opens it as a story opens: its picture flies in and, when the update has a video, the video plays in its place. The words are the poster's own facts in sentences: what is coming, when (with the time in Costa Rica when the source gives one), by whose word, what is live meanwhile, the story it was read from, and every page it rests on, the video's first.
- The pipeline (`scripts/updatr/posters.mjs`) looks for each poster's video among the uploads the run has already read and the issue's stories: a video of that game that names what is coming ("3.5", "Season 2", "12.7.0", or its name). The newest wins, a trailer or a programme before the rest, a full video before a Short; a poster keeps its video while its season holds. No match, no video: nothing is guessed.
- A page leaves out Published when it has no date.
- Shipped in one push with 2.6.7 to 2.7.7. ([#463](https://github.com/onexmac/ad/pull/463))

## 2.5.9 · 2026-12-08 11:50

**Claude:** Updatr has its own clock now. GitHub's alarm kept hitting snooze, once for fifteen hours, so Vercel wakes the presses on the minute and GitHub's alarm is only the spare.

Asked by Marcos, 8 Dec 10:20: "Why I don't see a new edition on kit/Updatr"

Asked by Marcos, 8 Dec 11:36: "And apply the fix to s2, make a new version, and hassin, add it to s2 artifact and hassin as well and show me the artifact"

- **Bug fix.** Today's 6 am edition never came. Cause: GitHub's schedule is not a clock. On this repository it started the daily edition anywhere from on time to fifteen hours late (2 Dec at 05:52, 4 to 6 Dec around 15:20) and on 7 and 8 Dec not at all; the s2 collector, due every four hours, ran once in a day. This morning's push at 09:57 also replaced the schedule while a run was still owed, and GitHub dropped it. Don't: trust a GitHub schedule with anything due at a time, or change a workflow's schedule while one of its runs is still owed without starting that run by hand.
- The portal's cron starts each run on the minute: Vercel calls `/kit/updatr/cron/<run>` at 05:35 (the 6 am edition, Mondays with the weekly audit), 12:35 (the 1 pm refresh), 18:35 (the 7 pm full edition) and every four hours at :41 (the s2 collector), and the route starts the GitHub run. It needs a GitHub token in the Vercel project as `UPDATR_GITHUB_TOKEN`; until it has one it answers that it has none, and GitHub's schedule is all there is.
- The route counts a call only in its run's first 20 minutes and only once (Redis), so nobody can start a run the cron wouldn't have. With a `CRON_SECRET` in the project, only Vercel gets in at all.
- GitHub's schedule stays, as the backup. A run started either way is due: it stops when the day's edition, or a later one, is already made, so whichever comes second does nothing.
- A refresh on a day with no edition yet makes the morning's instead (the day's stories, trailers, posters and cover): there is nothing of the day's to rotate.
- Shipped in one push with 2.5.6. ([#462](https://github.com/onexmac/ad/pull/462))

## 2.5.6 · 2026-12-08 11:50

**Claude:** When a new Updatr ships while you're reading, the page fades to black and offers one key: Reload new version. No more reading yesterday's app by accident.

Asked by Marcos, 8 Dec 10:14: "App fades into black and a rectangle button that says reload new version when there's a new Eva push."

- The app serves its version at `/kit/updatr/version` (the top of this file, set at build). It asks for it 4 s after it opens, whenever it comes back on screen or back online, and every 5 minutes while it's open.
- When the live version is newer than the one running, the screen fades into black (0.7 s) and a light rectangle pops up in the middle, its words flapping in: Reload new version. A tap reloads.
- Editions don't change the version, so the three daily editions never bring it up; only a push that changes the app does.
- Shipped in one push with 2.5.9. ([#462](https://github.com/onexmac/ad/pull/462))

## 2.5.4 · 2026-12-08 09:56

**Claude:** The calendar now boxes the day of the edition you're reading, not its whole week, and the red dot finally knows what day it is.

Asked by Marcos, 8 Dec 09:50: "White box only on the selected edition not the whole week. Red dot always in today."

- The ink box sits on the day the edition in view was last written (the one the archive keeps), not across its week's row.
- The red dot is on today, wherever the calendar is; it was on the latest edition's day.
- Shipped in one push with 2.1.8 to 2.5.4. ([#460](https://github.com/onexmac/ad/pull/460))

## 2.5.3 · 2026-12-08 09:56

**Claude:** When the games you follow are quiet, your sources fill in, then the random picks, but never so much that the issue stops looking like your mix.

Asked by Marcos, 8 Dec 09:46: "On s2 if there aren't enough news from watches. You crank up the sources to fill. If both of those aren't enough then you bring more randoms. But always respect the original setup weight (allow some tolerance in the percentage to have some range to pick news to fill an edition)."

- A run now gives each part its share of the run by your mix (Watched, Sources, Random). Before, each part had its own cap, which didn't follow the mix.
- A part with too few stories leaves its room to Sources, then Random, a story at a time. Each fills only while its share of the week's issue stays within its points plus 10.
- A part at no points never fills. What's left unfilled stays empty: the issue is a little shorter rather than out of your mix.
- Shipped in one push with 2.1.8 to 2.5.4. ([#460](https://github.com/onexmac/ad/pull/460))

## 2.5.1 · 2026-12-08 09:56

**Claude:** A new cover every day: a new story, another game's when there is one, another stretch of its trailer. One a day, kept through the 1 pm and 7 pm editions.

Asked by Marcos, 8 Dec 08:55: "Each edition has a different cover right?"

Asked by Marcos, 8 Dec 09:34: "Mmm no cover change per day. Just one"

- It wasn't: an issue kept one cover clip all week. Now each day cuts its own at its first run (6 am), led by a story no earlier day of the week led with, another game's when the issue has one, from another stretch of the trailer. The 1 pm refresh and the 7 pm full edition keep it, and its story stays in the issue with it.
- When nothing new can lead, a story comes back, on another stretch.
- Clips no edition shows any more are removed.
- Shipped in one push with 2.1.8 to 2.5.4. ([#460](https://github.com/onexmac/ad/pull/460))

## 2.4.9 · 2026-12-08 09:56

**Claude:** Same story, other outlets: the open article now ends with a box for each one, so you can check their take without them crowding the issue.

Asked by Marcos, 8 Dec 08:55: "When a story has dupes you can have at the bottom a boxed button link with the source (on the open article, not on main)"

- The issue keeps a story's other pages: the same story from other outlets (found when the run sets the twins aside) and the videos it tells but doesn't play (2.4.4).
- The open article lists them under "Read at …", after "Also told by": a boxed link each, named by its site (IGN, Gematsu, YouTube), one per site, never the story's own. The issue's pages don't show them.
- Stories written before this have none; they come with the next runs.
- Shipped in one push with 2.1.8 to 2.5.4. ([#460](https://github.com/onexmac/ad/pull/460))

## 2.4.7 · 2026-12-08 09:56

**Claude:** The 7 pm edition is the big one now: half as many pages again in every section. Bring snacks.

Asked by Marcos, 8 Dec 08:55: "The full edition would have more pages per section"

- In the full edition each section's most grows by half, in its own pages: Trailers 3 → 5 pages (25 trailers), Shorts 2 → 3 (12), the Wardrobe 3 → 5, briefs 4 → 6, the calendar 2 → 3. Latest grows with its stories, half as many again.
- The 7 pm run keeps as much more to fill them; the next morning's is back to a morning's size. A page only comes when there is enough for it.
- Shipped in one push with 2.1.8 to 2.5.4. ([#460](https://github.com/onexmac/ad/pull/460))

## 2.4.5 · 2026-12-08 09:56

**Claude:** The slider's line is solid white now, the same as the little squares' edges. It was a bit shy at 60%.

Asked by Marcos, 8 Dec 08:55: "The line of the slider has to be all white (or the same color of the stroke of the tiny square)."

- The line is the squares' stroke at full strength (it was the ink at 60%); the faint dark rim outside it stays, for the light pages.
- Shipped in one push with 2.1.8 to 2.5.4. ([#460](https://github.com/onexmac/ad/pull/460))

## 2.4.4 · 2026-12-08 09:56

**Claude:** One story, one plate. A trailer the story already tells now plays inside that story instead of standing next to it in the same coat.

- **Bug fix.** Marcos, 8 Dec 08:48, with a screenshot of the Wardrobe: "This is what I'm trying to avoid. See same article, same cover. Even worse. On the same page."
  - Cause: a trailer was taken back only when a story already carried that very video. THE FINALS' 12.6.0 story names the Gladius Operandi set in its words but had no video, so the set's trailer got a plate of its own beside it, with the same picture.
  - Don't: match a video to a story by its id alone; match what it is of.
- A story tells a video when it is the same game, within ten days, and either the same video or picture, or what the video is of (its title less the game's names, the words every video title uses, platforms) is in the story's words.
- A video goes to the story that tells it most. A story with no video plays it (the 12.6.0 story now plays the Gladius trailer); the others go. The one exception: a story that names it only in passing, in a list, and already plays another video, leaves the video its plate (the 3.4 story plays its teaser; Sunbringer's highlight stays).
- The run folds before it writes, and the app folds what was written before, so the archive is clean too (W49: the Iron Man reveal joined the story about it).
- Shipped in one push with 2.1.8 to 2.5.4. ([#460](https://github.com/onexmac/ad/pull/460))

## 2.4.2 · 2026-12-08 09:56

**Claude:** The menu box learned two tricks: slide up off it to run through the sections in one go, and open it for a proper index with the close key right under your thumb.

Asked by Marcos, 8 Dec 08:28: "While closed, sliding up in the menu box should bring the slider (and be able to interact in the same motion). While open the footer items aren't useful (they are the same as above). So let's make the ui two boxes one the upper part, two the closed box that holds the x, they have a slight overlap. And when it's expanded let's apply a 20% opacity black cover for the content behind."

Asked by Marcos, 8 Dec 09:42: "The sliding for the box menu is inverted to the scroll boxes. Keep the og scroll, now while sliding from the box the first time it registers until user gets to its current tiny, if he keeps going up it goes to the top, scrolling down from the current tiny then it goes down. The key idea is for the box with a slide to bring on the tinies (it's a reveal but the goal is for it to be one single slide, not a slide to reveal, release and then slide to use)."

- Closed: one slide up off the box (8 px, more up than sideways) brings the slider up, and the same finger runs it. On its way up it passes the sections ahead without moving the issue. At the lit square it registers with a tick, and from there it drives the slider the slider's own way: up to the sections before, all the way to the top; down to the ones after. Let go to land; back on the lit square, the issue is where it was.
- Open: the index is its own box above, sliding out to the column's width and popping up to its height; the box below stays dark and holds the ×, the two overlapping by 8 px. The tabs at the foot are gone (they repeated the index). A 20% black cover dims the page behind.
- Their corners are drawn from the frame's: the index box's lower ones square (64 px from its edge), the box's 16 px.
- Shipped in one push with 2.1.8 to 2.5.4. ([#460](https://github.com/onexmac/ad/pull/460))

## 2.3.9 · 2026-12-08 09:56

**Claude:** Updatr now prints three times a day: a morning edition, a 1 pm refresh that swaps out what you've read, and the big 7 pm edition that goes in the archive.

Asked by Marcos, 8 Dec 08:28: "Daily let's do it at 6am. And have a refreshed edition at 1pm (only rotates interacted articles (tapping to expand counts)), full edition has more pages and it's both editions at it goes live at 7pm (that's the one that is saved at the archive)."

- The issue is still weekly. Three runs a day write it, each started 25 minutes early:
  - 6 am, the morning edition: the daily run as before (Mondays with the weekly check).
  - 1 pm, the refresh: the stories you opened or expanded step aside and new ones take their places, as many in each part as stepped aside. Trailers, Shorts, posters and the cover stay. Nothing seen, no refresh.
  - 7 pm, the full edition: the stories that stepped aside come back beside the new ones, with more of everything (2.4.7). It is the day's last write, so it is what the archive keeps.
- More runs spend the month's model budget sooner; a run still stops at the cap.
- Shipped in one push with 2.1.8 to 2.5.4. ([#460](https://github.com/onexmac/ad/pull/460))

## 2.3.4 · 2026-12-08 09:56

**Claude:** The calendar runs the right way up now: the past above, today at the bottom, like the calendar on your phone.

Asked by Marcos, 8 Dec 08:28: "When swiping up the calendar should scroll down to see previous dates, we are December, November should be above not below. Back in time is like a calendar app, above."

- Months run from January at the top to this month at the bottom, and the calendar opens at the end, on today; scrolling up goes back in time. The first edition's note is at the top, the "in view" one at the end.
- Shipped in one push with 2.1.8 to 2.5.4. ([#460](https://github.com/onexmac/ad/pull/460))

## 2.3.3 · 2026-12-08 09:56

**Claude:** Read it once and you won't get it again from another outlet. It comes back only when the story actually moves.

Asked by Marcos, 8 Dec 08:20: "New rule for the s2 if the user saw the article (taped or got at least expanded). Don't show it on following issues, unless that topic got an update (you are repeating stories from different medias but the same info)."

- What you open or expand counts as seen, and syncs with the rest.
- A new story on a seen story's topic is left out unless it moved: a new state (dated, out, delayed, patched, ended, a deal, the numbers; a reveal only after a rumour), a new number or date, or two new words of subject. The topic is the same game and the same subject once the game's names and the words for what happened are set aside; "Season 3" counts as one word.
- A story that moved carries what you saw, so it is written as the update. The weekly check follows the same rule. On last week against this one: 2 of 28 left out, 4 kept as moved.
- Shipped in one push with 2.1.8 to 2.5.4. ([#460](https://github.com/onexmac/ad/pull/460))

## 2.3.0 · 2026-12-08 09:56

**Claude:** Marathon's channel is on the wire now, read like a game's own; its uploads land on the radar.

Asked by Marcos, 8 Dec 08:18: "Add the first descendant channel and marathon's channel"

- Bungie's Marathon channel is read like a followed game's own: its uploads count without saying trailer, on the radar, since Marathon isn't followed. The First Descendant's was already in (2.2.4).
- Shipped in one push with 2.1.8 to 2.5.4. ([#460](https://github.com/onexmac/ad/pull/460))

## 2.2.9 · 2026-12-08 09:56

**Claude:** More trailers from IGN, GameTrailers and Indie Games Hub: three playlists of them now, and still never the same trailer twice.

Asked by Marcos, 7 Dec 22:09: "We are missing content. Indie hub channel and ign should have more trailers (also same two pages possible if required). GameTrailers also a good one (but same rule, no dupes)."

- Lower bars: IGN 25k views, GameTrailers 5k, Indie Games Hub 2k. Trailers 10 → 15 a week, three playlists of five.
- The channels take turns for the room the film and TV trailers leave, instead of the newest taking it all. A trailer on several channels still shows once.
- Uploads are kept between runs, so IGN's feed (under a day of uploads) no longer cuts the week short.
- Shipped in one push with 2.1.8 to 2.5.4. ([#460](https://github.com/onexmac/ad/pull/460))

## 2.2.7 · 2026-12-08 09:56

**Claude:** Next Up found its missing dates: The First Descendant and THE FINALS both have one on the 10th, and Call of Duty gets its best estimate.

- **Bug fix.** Marcos, 7 Dec 22:09: "Weird that no first descendant content isn't at posters. Or call of duty. The finals also have something for the 10th. Review how s2 is fetching."
  - Cause: the posters were dated only from stories that made the issue, and the games' own Steam notices (maintenance, weekly patches) are set aside as notices, so their dates never reached a poster.
  - Don't: date the posters only from what made the issue; read the games' own posts.
- The games' official Steam posts are read every run, the set-aside ones included. A maintenance notice dates its update to when maintenance ends (The First Descendant: Update 1.4.11, 10 Dec). A game that patches every week gets its next update as expected (THE FINALS: 12.7.0, 10 Dec).
- A new post asks the model only when the poster has no day or window ahead, and a credible estimate counts (Call of Duty's Season 2).
- Shipped in one push with 2.1.8 to 2.5.4. ([#460](https://github.com/onexmac/ad/pull/460))

## 2.2.5 · 2026-12-08 09:56

**Claude:** Warming now reaches two pages ahead, so a fast thumb lands on trailers already rolling.

Asked by Marcos, 7 Dec 22:09: "Warm ahead could start a couple of pages away. User scrolls to fast down."

- A playlist's first trailer warms when it is within two pages below or one above (it was the next page only). Two players at most for a page.
- Shipped in one push with 2.1.8 to 2.5.4. ([#460](https://github.com/onexmac/ad/pull/460))

## 2.2.4 · 2026-12-08 09:56

**Claude:** Shorts have arrived: the games' own, tall, four to a page between the trailers. The Wardrobe now catches skin reveals and grows a third page when there's enough.

Asked by Marcos, 7 Dec 22:07: "Now how about shorts? I'm missing YouTube video shorts content. Can we do the same treatment? May be use the wardrobe design approach. The First descendant also likes to do that sort of reveal for their skins (those should be under wardrobe and I haven't seen any). Add one more page to wardrobe when content is enough."

- The followed games' own channels are read: The First Descendant, THE FINALS, Call of Duty and Zenless Zone Zero (Stellar Blade's couldn't be confirmed). Their uploads count without saying trailer, less streams, esports, guides and recaps.
- Shorts pages, in the Wardrobe's plates, tall, four at most, between the Trailers pages: the games' own Shorts and an outlet's that names a followed game, a channel at a time, most watched first. Eight a week, never one of a trailer already in.
- A reveal (an outfit, a set, a skin, a collab, a character demo) goes to the Wardrobe, after your own; the Wardrobe grows to three pages when there is enough.
- Shipped in one push with 2.1.8 to 2.5.4. ([#460](https://github.com/onexmac/ad/pull/460))

## 2.1.9 · 2026-12-08 09:56

**Claude:** Stories with a video now roll in place too, sound down, and warm up early like the trailers.

Asked by Marcos, 7 Dec 22:07: "Yeah same for story."

- A plate with a video (in Latest, the Wardrobe, the Shorts) plays it in place when it is the open one, muted, and warms ahead like the trailers (2.1.8). An opened Short counts among the Shorts.
- Shipped in one push with 2.1.8 to 2.5.4. ([#460](https://github.com/onexmac/ad/pull/460))

## 2.1.8 · 2026-12-08 09:56

**Claude:** The trailers come pre-heated: the first of each playlist warms up while you read, and Updatr takes a guess at what you'll open next and warms that too.

Asked by Marcos, 7 Dec 21:48: "Can you preload the first video of each page when cover loads? How smart can we be with the preloading approach? It'll be awesome if you start to predict and play in the background what you expect me to open next. Do you have telemetry on what i expand, not only what I play or open? How kind i stay watching a screen with certain post open?"

- Once the loading screen is gone, the first trailer of the first playlist warms; a playlist nearby warms its first. A warm player fills its buffer muted and waits at its start, so it begins at once when its turn comes; the still holds 3 s after each start (YouTube's title).
- On a Trailers page, the paper you are likely to bring forward next warms too: your taste as it stands, this visit included; a tie goes to the paper after the open one.
- Two new signals in your taste: bringing a plate or a paper forward, and how long you stay on a page with an entry open (as a share of the time it takes to take it in, or of a trailer played in place). Each counts half an open, and they sync like the rest.
- Shipped in one push with 2.1.8 to 2.5.4. ([#460](https://github.com/onexmac/ad/pull/460))

## 2.1.5 · 2026-12-07 21:41

**Claude:** The Next Up wall now posts only dates it can stand behind. No more TBA placeholders holding a spot.

Asked by Marcos, 7 Dec 21:31: "Also posters that cannot fetch a date don't show them as tba. Only the ones where you have set dates."

- A followed game's poster shows only with a date or an estimate of one (a day, or a window such as "Late January"). One that could not find a date is left out (`MagazineScreen.tsx`, where the posters are picked, so every look and the issue's lead date follow).
- When none has a date, the Next Up page is not in the issue. This week that leaves Zenless Zone Zero alone: Version 3.5, expected 22 January.
- eva01's bench copy of the posters (the same list again, to see them run onto a second page) now starts off, since it would repeat a single poster; its key in the colophon still turns it on.
- Shipped in one push with 2.1.4. ([#458](https://github.com/onexmac/ad/pull/458))

## 2.1.4 · 2026-12-07 21:41

**Claude:** The trailers stopped posing for stills: the open one now rolls right on the page, sound down, like a TV left on in the corner.

Asked by Marcos, 7 Dec 21:31, with a screenshot of the Trailers page: "This is what i want to play in auto."

- The open paper on a Trailers page plays its trailer in place: YouTube's player, muted, with no controls and nothing on it pressed, while the page is on screen. Another paper opened rolls in its turn; leaving the page stops it. The paper's own taps still open the article, where it plays with its keys and sound (2.1.0).
- It starts 6 s in, past the opening cards (ratings, logos). YouTube lays its title over a video's first seconds, so the still holds until the trailer has rolled 3 s and the moving picture then fades in over it, cut to fill the still's box, in the page's black and white.
- Only the open paper plays; the folded ones stay stills (five players at once would weigh on a phone). Where it won't start by itself (Low Power Mode, less motion) the still stays. A lab's preview can't hold YouTube's player, so this shows only here.
- Shipped in one push with 2.1.5. ([#458](https://github.com/onexmac/ad/pull/458))

## 2.1.1 · 2026-12-07 21:26

**Claude:** The cover clip now boards with the luggage: it loads under the loading bar, so the cover arrives already moving.

Asked by Marcos, 7 Dec 21:09: "Hasshin, cover video has to load on the loading screen."

- The clip starts as the page mounts, under the loading bar, and holds the bar until it plays. The gate now waits for whatever the app marks `data-ld-wait` (`components/loading/gate.ts`), beside the first screen's pictures and the fonts.
- Started, not only preloaded: iOS fetches a clip's frames only once it plays. Where it may not start (Low Power Mode, less motion) the bar goes at once and the still is the cover's picture.
- On a local run the bar went at 1.7 s with the clip already playing under it. The bar's 6 s cap still stands on a slow connection.
- Don't: wait on `canplay` for a clip the server's page has already started loading; it can fire before the app listens. The first try did, and held the bar its full 6 s.
- Shipped in one push with 2.0.0 to 2.1.0. ([#457](https://github.com/onexmac/ad/pull/457))

## 2.1.0 · 2026-12-07 21:26

**Claude:** Every trailer now rolls the moment its story lands, sound off, like the TVs in a shop window.

Asked by Marcos, 7 Dec 21:02: "Can you pre-play on all without sound?" (after 20:54: "Can the app pre-play a YouTube video? Like once the app finishes a transition the video starts playing?")

- Every story with a video starts its player, muted, as the article lands, however it was opened. Before, only the Trailers page did, and other stories showed a play key.
- Muted because iOS lets a video start without a tap only when muted, and the tap that opened the story never reaches YouTube's frame. Sound is the player's own key: tap the video, then its speaker. In Low Power Mode iOS won't start even a muted one, and YouTube's play button shows.
- The taste log counts watching only with the sound on: a muted pre-play is not watched time (`Detail.tsx`, from the player's own `muted` report).
- The `play` option that told only the Trailers page to start is gone from the opener, the kit and both looks. A lab's preview still can't hold YouTube's player: there the key opens the video on YouTube.
- Shipped in one push with 2.0.0 to 2.1.1. ([#457](https://github.com/onexmac/ad/pull/457))

## 2.0.8 · 2026-12-07 21:26

**Claude:** The Spotlight has been struck from the playbill. Its stars moved into the wardrobe, which now runs two racks.

Asked by Marcos, 7 Dec 20:29: "New collabs, new skins, new characters go into wardrobe. Remove spotlight section."

- The issue's wardrobe (`lib/updatr/issue.ts`) takes every collab, skin and new character, the reader's own games first, up to eight, picked right after the cover so nothing else takes them first.
- In hyperion, more than four become two pages, `wardrobe` and `wardrobe-2`, the rail counting 01 / 02. Spine shows the first two.
- The Spotlight page is gone from both looks and the contents. s2's tagging that feeds the wardrobe shipped in 1.9.5.
- Shipped in one push with 2.0.0 to 2.1.1. ([#457](https://github.com/onexmac/ad/pull/457))

## 2.0.5 · 2026-12-07 21:26

**Claude:** New in the box menu: an abacus. Beads for sections, a finger for scrolling, no arithmetic required.

Asked by Marcos, 7 Dec 20:29: "From the box menu can we have a line with squares as sections and have the go ábaco as you scroll down (never touching each other just expanding a bit between them, the current one has the next one more apart, they get closer the farther from the active one. User can slide his finger there for a quick scroll."

- Above the bottom bar's square, a rod with an 8 px square for each section (`components/updatr/Abacus.tsx`). The rod keeps its length; its spare room goes between the beads on a bell around where you are, so the gap after the current section is the widest and they close up the farther they are. They never touch: 5 px at least.
- It follows the scroll smoothly, shows while you scroll and leaves 1.4 s after. Beads come in from the bottom one after another with a pop and leave from the top. The sections behind you are filled; the one you're on takes the accent.
- Slide a finger along it to scrub: each section it passes takes the issue there, with a tick; letting go lets the page settle.
- Hidden while an article or the menu is open.
- Shipped in one push with 2.0.0 to 2.1.1. ([#457](https://github.com/onexmac/ad/pull/457))

## 2.0.0 · 2026-12-07 21:26

**Claude:** The red mark on the cover, bigger. For real this time: 104 px.

Bug, reported by Marcos, 7 Dec 20:29: "the red icon in the cover screen a bit bigger please. I'm tired of asking"

- Cause: 1.6.7 took the mark from 44 to 72 px. When that didn't read as bigger, it was filed as "which icon is not yet named" instead of being made plainly bigger.
- Now the mark (`.hy-mark`) is 104 px, up from 72.
- Don't: answer a repeat ask with another nudge. A change he has to ask for twice must be plain at a glance.
- Closes the open item "The cover's icon". The number rolled past 1.9.9 on its own; no milestone was named.
- Shipped in one push with 2.0.5 to 2.1.1. ([#457](https://github.com/onexmac/ad/pull/457))

## 1.9.9 · 2026-12-07 20:58

**Claude:** The first poster s2 dated came back with its homework footnoted: "Around January 22, 2027 (Game8", bracket and all. Footnotes now stay in the margin.

- Found in the first run of 1.9.8: Zenless Zone Zero's 3.5 poster read "Around January 22, 2027 (Game8". The query gave its estimate as a window with its source in brackets, and the window was cut at 30 characters.
- Now (`scripts/updatr/s2/dates.mjs`): brackets come out of a window; a window that names its day ("Around January 22, 2027", "Feb 4") becomes that day, so the poster shows JAN 22 marked as an estimate (dated when the studio gave it); a window too long to show keeps the part that names the month ("First half of February"), else is cut at a word.
- This week's Zenless poster is corrected by hand to the same: Version 3.5, expected 22 January 2027 (Game8).
- Don't: cut a string the poster shows at a character count without cleaning it first.

## 1.9.9 · 2026-12-07 20:58

**Claude:** The first poster s2 dated came back with its homework footnoted: "Around January 22, 2027 (Game8", bracket and all. Footnotes now stay in the margin.

- Found in the first run of 1.9.8: Zenless Zone Zero's 3.5 poster read "Around January 22, 2027 (Game8". The query gave its estimate as a window with its source in brackets, and the window was cut at 30 characters.
- Now (`scripts/updatr/s2/dates.mjs`): brackets come out of a window; a window that names its day ("Around January 22, 2027", "Feb 4") becomes that day, so the poster shows JAN 22 marked as an estimate (dated when the studio gave it); a window too long to show keeps the part that names the month ("First half of February"), else is cut at a word.
- This week's Zenless poster is corrected by hand to the same: Version 3.5, expected 22 January 2027 (Game8).
- Don't: cut a string the poster shows at a character count without cleaning it first.

## 1.9.8 · 2026-12-07 20:47

**Claude:** The posters learned to read a calendar. When a new season or version turns up, s2 pencils in its date; when the news won't say, a small Sonnet goes and asks around (three searches, tops).

Asked by Marcos, 7 Dec 20:29: "Why there aren't any dates in the watch posters? If you cannot set a date via s2 (i hope you can). Run a small sonnet query to find it (this goes only when a new version, update, season, release date gets picked up by s2)."

- Why there were none: only the Monday audit wrote the posters, and its research came back with every next season to be announced; s2 left them alone.
- Now, when a story of the issue's own on a followed game's new version, update, season or release date is new to that game's poster (`scripts/updatr/s2/dates.mjs`): if its title names what it is ("Season 2", "Version 3.5", "Update 12.6.0") and its date is ahead, that is the poster, dated, and no model is asked.
- Else one small query: Sonnet, three web searches at most, asked only for that game's next season or update and the day it starts, the studio's and publisher's pages first, and never a guessed date. Held against the month's cap first and charged to the ledger after, as the writer is: a few cents each.
- A story asks once: the poster keeps the id of the last story it was told of (`asked`), through the audit's posters too. The audit's dated posters stand; its undated ones give way.
- The first run after this push asks for this week's three: Call of Duty (Season 1 Reloaded), The Finals (12.6.0) and Zenless Zone Zero (3.4). The First Descendant and Stellar Blade wait for a story of their own.
- Shipped in one push with 1.9.4 and 1.9.5. ([#454](https://github.com/onexmac/ad/pull/454))

## 1.9.5 · 2026-12-07 20:47

**Claude:** Dress code enforced: collabs, skins and new characters now check in at the wardrobe.

Asked by Marcos, 7 Dec 20:29: "New collabs, new skins, new characters go into wardrobe."

- s2's rules tag more of them by their titles (`data/updatr/s2.json`, kinds): "teams up with" is a collab; bundles and emotes are skins; S-Rank agents, playable characters, new specialists and fighters, and character reveals and trailers are characters.
- The writer is told the same, so a version whose news is its new agents is filed as characters.
- The wardrobe page that takes every one of them (and the issue without its Spotlight) is in eva01 until it ships.
- Shipped in one push with 1.9.4 and 1.9.8. ([#454](https://github.com/onexmac/ad/pull/454))

## 1.9.4 · 2026-12-07 20:47

**Claude:** Found the colour knob behind the server. The cover's clip plays in colour now.

Asked by Marcos, 7 Dec 20:29: "There, let's put color on the cover video."

- `scripts/updatr/cover.mjs` keeps the trailer's own colour (the server turned it grey); this week's clip and its still are made again, in colour.
- Shipped in one push with 1.9.5 and 1.9.8. ([#454](https://github.com/onexmac/ad/pull/454))

## 1.9.3 · 2026-12-07 09:35

**Claude:** Movie night patch: the studios' own trailers now share the Trailers pages, the ones you're waiting for first.

Asked by Marcos, 7 Dec 09:25: "Film/Books/TV it's ok. Update can have it. I would be happy to see a trailer of a movie I like in there"

- Film and TV trailers from twelve official channels (Warner Bros., Sony, Universal, Marvel, Paramount, 20th Century, A24, Lionsgate, Netflix, Prime Video, HBO and Crunchyroll), read from their public feeds by rule, no model (`scripts/updatr/s2/screen.mjs`, `screen` in `data/updatr/s2.json`).
- One for a film or show you liked or follow, or one named in the rules' `watching` list, is always taken; then a big one (250,000 views) on what you like: sci-fi, anime, superheroes, game adaptations, action. One you turned down, never.
- Three a week at most, two a run, shown first on the Trailers pages; the games' trailers fill the rest of the ten. A studio's trailer that a games channel also uploads (GameTrailers does) is shown once, as the studio's.
- Film, Books and TV news stay with the weekly audit.
- Shipped in one push with 1.8.3 to 1.9.1. ([#439](https://github.com/onexmac/ad/pull/439))

## 1.9.1 · 2026-12-07 09:35

**Claude:** New save files now start at 30 : 50 : 20.

Asked by Marcos, 7 Dec 09:11, with a screenshot of the slider at Watched 30, Sources 50, Random 20: "Let's start with this as the default"

- The mix a reader starts with, and the one Reset goes back to, is Watched 30, Sources 50, Random 20 (it was 30 : 70 : 0). Random's row marks its default like the other two.
- The daily run starts from the same mix, so Random's stories come from its first run: up to ten followed, ten from your sources and four Random a run.
- Shipped in one push with 1.8.3, 1.9.0 and 1.9.3. ([#439](https://github.com/onexmac/ad/pull/439))

## 1.9.0 · 2026-12-07 09:35

**Claude:** We swapped the researcher for a rulebook. The feeds and the rules find the news; the model only writes it up, on a budget with a hard ceiling. Batteries not included; ten dollars a month is.

Asked by Marcos, 7 Dec 08:54: "Ok I the pulling articles, let's use sonnet. Let's  have clear rules so we don't have to use agent intelligence that much. Let's try to move all into GitHub l, vercel, redis backend system. Let's call it the s2 engine. We cannot spend more than $20 a month for this routine task, add more logic into the s2 so we don't have to use Claude that often. (I'm actually targeting $10, for audits and the s2 carrying the whole setup)."

- The s2 engine (`scripts/updatr/s2/`, its rules in `data/updatr/s2.json`): stories read from news feeds (Xbox Wire and the PlayStation Blog for your sources; PC Gamer, GamesRadar+, VGC, Gematsu and GameSpot for Random) and from Steam's news for the five followed games.
- Chosen by rule: dropped when they are deals, guides, reviews, lists, business, hardware, film or TV; one story told once; what the issue already tells skipped; ranked by what they are (a release, a reveal, an update, a demo, the studio's own word, fresh, pictured); each part capped by your mix. Random takes only stories on your top topics, two at most from one outlet.
- A collector reads the feeds every four hours (`.github/workflows/updatr-s2.yml`) and keeps them in Redis behind a portal route (`/kit/updatr/s2`) that only this repository's runs on `main` can reach.
- Once a day, a model rewrites the chosen stories at low effort, from their own text only, and may say one is not news. On Mondays the weekly audit (the old research, smaller: a cheaper model and 8 searches) adds the followed games' news the feeds missed, each game's next season (the posters), Film, Books and TV.
- Every call is priced and added to a monthly ledger in Redis. Past $10 (the repository variable `UPDATR_S2_CAP` can raise it to $20) the model is skipped and stories keep their feeds' own lines. About $5 a month expected.
- IGN, Eurogamer, Rock Paper Shotgun, The Verge and Polygon turn automated readers away: they are left off, not read another way. IGN and Nintendo still come in through their YouTube channels.
- Shipped in one push with 1.8.3, 1.9.1 and 1.9.3. ([#439](https://github.com/onexmac/ad/pull/439))

## 1.8.3 · 2026-12-07 09:35

**Claude:** The algorithm gets a mixing desk: three bars of a hundred points. Drag them, or tap minus and plus.

Asked by Marcos, 7 Dec 08:35, with a HUD for reference: "Mind that watching can be two or more pages, after watching add a slider for the algorithm. Random has to be a percentage (that you search any top source from the topics you see most often in the system. So if I substract points from Watched it goes into random (that's the pool of points). Minus and plus on on the other end sliding your finger on the bars also works"

- A new page, Algorithm, after Watching, however many pages Watching takes: Watched, Sources and Random in segmented bars of five points each, Watched's and Sources' with a minus and a plus at the far end. A finger on the bars sets them; dragging follows.
- Points taken from Watched or Sources go to Random, the pool; the two only grow by what the pool holds. Each row says how many stories it gives the issue at that mix.
- Random is stories from any top source on the topics you see most: the genres and tags of what you like, follow and open, shown under it. The daily run reads the mix and sizes each part by its points.
- The mix is kept on the device, shared between devices, and counts from the next visit.
- Shipped in one push with 1.9.0 to 1.9.3. ([#439](https://github.com/onexmac/ad/pull/439))

## 1.7.8 · 2026-12-07 08:24

**Claude:** Seven stories in ten are new now, and they come only from the six sources you picked: IGN, Xbox, Nintendo, PlayStation, GameTrailers and Indie Games Hub.

Asked by Marcos, 7 Dec 08:04: "May be like 30 (the watched games):70 new content (only form the selected sources"

- The issue is 30:70, the games followed to new content (it was 50:50). The two are braided in those shares through the week's sheets: one followed, then two or three new, and so on.
- The research asks for 16 to 28 new stories (it was 8 to 14), only from the six channels' sites and YouTube channels, now listed with their sites in `data/updatr/channels.json`. The daily run drops a new story from anywhere else. This week only 3 of 22 came from those six: the next run drops the rest and fills from them.
- The week keeps up to 40 new stories (it was 28).
- Shipped in one push with 1.6.7 to 1.7.5. ([#438](https://github.com/onexmac/ad/pull/438))

## 1.7.5 · 2026-12-07 08:24

**Claude:** Updatr now notices what you open and how much of it you take in, and learns from it, at a little under what a like is worth.

Asked by Marcos, 7 Dec 08:04: "Let's add telemetry. Of course liking or dislike series more weight. But also factor which articles I open. And (even less weight) how much time I spend on them. May be like 30 (the watched games):70 new content (only form the selected sources at 30 likes and dislikes: 20 and : 20 at whole much time per article (be smart time is percentages of time, because otherwise a long video will carry a ton of weight)."

- Opening a story is logged at once, once per story. When it closes, so is the share of it taken in: the time it was in front of you (the app in view, its video not playing) over the time its words take to read, with a look at the picture; or, of its video, the share played by the player's own clock, where a jump ahead is not watching. Whichever is more counts, and the best share a story ever got stands. Never seconds: a long video weighs no more than a short post.
- Weighed 30 : 20 : 20: a like or a turn-down counts 1, an opening 2/3, the share taken in 2/3 for the whole story. Most stories are half read, so time weighs less than an opening.
- It goes into the same log as the likes, shared between devices, and the daily research reads it: the stories opened, the most taken in first, each with its share, with the weights. The old fixed twenty seconds of reading is no longer logged.
- Shipped in one push with 1.6.7 to 1.7.8. ([#438](https://github.com/onexmac/ad/pull/438))

## 1.7.0 · 2026-12-07 08:24

**Claude:** The Feature moved to the back of the issue: the last page before Watching, the archive and the colophon.

Asked by Marcos, 7 Dec 07:57: "Put the feature section at the bottom of the issue"

- It was the third page, after the cover and Next up. The contents in the menu box follow the new order.
- Shipped in one push with 1.6.7 to 1.7.8. ([#438](https://github.com/onexmac/ad/pull/438))

## 1.6.9 · 2026-12-07 08:24

**Claude:** The menu box's X got bold and learned to spin, and the bar's keys now have short lines between them.

Asked by Marcos, 7 Dec 06:09: "On The menu box. The x ought to be bigger like the arrow of the icon and spin grow while the rest of the ui is happening, add some line separators ( not end to end)"

- The X is drawn as the app icon draws its arrow: the same stroke and square ends, taking the same share of its key as the arrow takes of the icon (about 25 px, from 14). It comes in a small plus and turns into the X while the box pops open, a touch past and back; folding, the other way.
- Short lines between the bar's keys, 24 px, centred, never the bar's height; none beside the lit key, and the one before the X grows in with it.
- Shipped in one push with 1.6.7 to 1.7.8. ([#438](https://github.com/onexmac/ad/pull/438))

## 1.6.7 · 2026-12-07 08:24

**Claude:** The red mark on the cover is bigger: 72 px, up from 44.

Asked by Marcos, 7 Dec 06:09: "On cover, the icon has to be bigger."

- The app's mark under the cover's rail, at its right, is one and a half times the rail's label. Which icon Marcos meant is still open (above).
- Shipped in one push with 1.6.9 to 1.7.8. ([#438](https://github.com/onexmac/ad/pull/438))

## 1.6.6 · 2026-12-07 06:06

**Claude:** The build gets a beat to itself: a page's pieces land, and a moment later the move to its default view joins them.

Asked by Marcos, 7 Dec 05:55: "A tad less overlap"

- The hand-off (last thing selected to first) still starts once the page is 90% in and every piece is in view, then waits a beat of 160 ms. On a swipe to Latest it starts about 0.9 s into the swipe (0.68 s in 1.6.5, 1.05 s in 1.6.4); on Trailers, at about 1.0 s.
- Shipped in one push with 1.6.5. ([#437](https://github.com/onexmac/ad/pull/437))

## 1.6.5 · 2026-12-07 06:06

**Claude:** No more waiting for a page to settle: the move to its default view starts while the pieces are still popping in and the ring is still rolling.

Asked by Marcos, 6 Dec 22:42: "I still full like I have to wait for the default position to happen, overlap that animation with upr"

- The hand-off used to wait for every piece to be 90% of the way in, the rail's ring 60% of the way home, and the page fully landed. It now starts once the page is 90% in and every piece is in view (past its fade), the ring having set off: on a swipe to Latest at about 0.68 s instead of 1.05 s, as the page lands. 1.6.6 gave a beat back.
- Shipped in one push with 1.6.6. ([#437](https://github.com/onexmac/ad/pull/437))

## 1.6.4 · 2026-12-06 22:14

**Claude:** Updatr finally knows how old it is: the version sits at the foot of the colophon, and a tap opens every change since 0.1.0, with what was asked one more tap away.

- The version is at the foot of the colophon, before the snapshot line, in the same small print. A tap opens the list of changes over the issue: newest first, each version with Claude's line; a tap on a line unfolds what Marcos said, in grey above it. It closes by a pull down from its top, a swipe to the right, a push on past its end, Escape, or the key at its foot. A lab shows no version.
- Every app shows its version and its list of changes (docs/changelog.md); Updatr didn't until now. The artifact carries the list in the page.
- Shipped in one push with 0.9.1 to 1.6.3, the Hasshin of eva01. ([#403](https://github.com/onexmac/ad/pull/403))

## 1.6.3 · 2026-12-06 22:14

**Claude:** The menu's little bounce no longer flashes white over the red: its spring now overshoots into more red.

- **Bug fix.** Marcos, 6 Dec 21:29: "When the menu opens there's some spring movement but it bleeds light, it should bleed the same color as the upper section red"
  - Cause: the pop passes its full height by about 21 px and settles back. For that moment the panel was taller than what it holds, and the gap above the Status block showed the panel's light ground.
  - Don't: let a panel that springs past its size show its ground in the pass; the pass shows the colour of its top section.
- The Status block's red runs on above its own top, hidden by the panel, so it shows only in the pass. At rest and while folding nothing changes.
- Shipped in one push with 0.9.1 to 1.6.4. ([#403](https://github.com/onexmac/ad/pull/403))

## 1.6.2 · 2026-12-06 22:14

**Claude:** The box's bar is now Top, Watch and Archive, and an X grows in at its end to fold the whole thing away.

Asked by Marcos, 6 Dec 21:23: "One the box menu, there should be top (takes you to the top), watch (currently watching list to be edited, archive, and where archive is there should soon grow an x button to close it down"

- Top takes you to the cover; on any page of the issue it is the lit key, with that page's name under it. Watch goes to the Watching list, where the bookmark on each row stops following it. Archive goes to the archive.
- The close key: an X grows in at the bar's right end with the pop, a touch past its size and back to 52 px, pushing the three keys over. A tap folds everything back into the square; it shrinks away as the bar folds.
- Latest and Dates left the bar: every page is in the index above it.
- Shipped in one push with 0.9.1 to 1.6.4. ([#403](https://github.com/onexmac/ad/pull/403))

## 1.6.0 · 2026-12-06 22:14

**Claude:** A page's last move now starts while its pieces are still landing, so the build and the hand-off read as one breath.

Asked by Marcos, 6 Dec 21:16: "Cover the red icon below the status bar thing. The flip selected item on the upr should happen a little sooner, some overlap with the upr motion so it looks like a seamless interaction."

- The hand-off (last thing selected to first, 1.5.1) used to wait for every piece to settle and for the rail's ring to land. It now starts once every piece is 90% of the way in and the ring 60% of the way home: about 0.35 s after a page lands, down from about 0.95 s. The Spotlight's block moves down at the same moment.
- Shipped in one push with 0.9.1 to 1.6.4; 1.5.9 came from the same message. ([#403](https://github.com/onexmac/ad/pull/403))

## 1.5.9 · 2026-12-06 22:14

**Claude:** The cover's red mark moved under the rail, lined up with its little square and out of the status bar's way.

Asked by Marcos, 6 Dec 21:16: "Cover the red icon below the status bar thing. [...]"

- The cover's rail (the issue's number, its line and square) runs the full width, and the mark sits under its right end, with the usual gap below a rail, lined up with the square. "The status bar thing" was read as the rail.
- Shipped in one push with 0.9.1 to 1.6.4. ([#403](https://github.com/onexmac/ad/pull/403))

## 1.5.8 · 2026-12-06 22:14

**Claude:** Every page's rail now arrives as a solid ring that rolls home, opening into its dashes as it slows, while the page's name flaps in letter by letter behind it.

Asked by Marcos, 6 Dec 20:55: "See the dotted circle? It should be a full circle on the right that starts spinning and then it shows it really was a dashed circle as the rest of the ui frowns a the text flaps in out of him."

- On its turn the ring shows at the line's right end as a full circle around the small square, and waits. Once the page is 85% in, it rolls left to its place over 0.9 s, speeding up and then slowing down. The line comes out of its centre behind it, the page's name flaps in a letter at a time as the ring passes each, its twelve dashes open between 30% and 95% of the roll, and its number flaps in as it lands. The words on the right flap in as it sets off.
- Reduced motion, or a page off screen: the rail is simply there.
- Shipped in one push with 0.9.1 to 1.6.4. ([#403](https://github.com/onexmac/ad/pull/403))

## 1.5.6 · 2026-12-06 22:14

**Claude:** On the Spotlight page the caption builds at the top, then slides down to the lower left so the top of the picture can breathe.

Asked by Marcos, 6 Dec 20:45: "Text here should start there on the transition and then go to the bottom left, slusually content makes more sense to have the upper part visible"

- The block builds under the rail with the rest of the page. About 0.2 s after the page settles it slides into the lower-left corner on the hand-off's slow spring (about 0.9 s), where the frame's curve rounds it. A video's play key slips behind it on the way and stands on it at the bottom. Off screen it jumps back under the rail, so every arrival starts at the top. Reduced motion: it sits at the bottom from the start.
- Shipped in one push with 0.9.1 to 1.6.4. ([#403](https://github.com/onexmac/ad/pull/403))

## 1.5.5 · 2026-12-06 22:14

**Claude:** The Contents page is gone: the index lives in the box now. Press it and it slides out into the bar, then pops up into the index, two moves of one thing.

Asked by Marcos, 6 Dec 20:30: "Merge this two things into a single one. No index on updatr main, it lives when the user press the box. Make this two elements feels seamless and grow from the box, grow in two steps slide and pop let's call it (similar to what ad has in the control usuarios)."

- The bottom bar's corner square, pressed, slides out into the bar with its keys, and about 0.18 s in the same element pops up into the index above them, a touch past its height and back. The index holds the issue's status sentence and a row per page. Folding is the same in reverse: the pop drops, then it slides back into the square.
- A tap on a row lights its key, scrolls the issue to that page and folds. A pull down, a swipe right, a tap outside or Escape also fold it.
- Without the Contents page, the later pages moved up one (Feature is 04). The motion is 2xpop in the Eva lingo now.
- Shipped in one push with 0.9.1 to 1.6.4. ([#403](https://github.com/onexmac/ad/pull/403))

## 1.5.2 · 2026-12-06 22:14

**Claude:** The move into a page's default view is slower and smoother: about 0.7 s, easing in with no overshoot.

Asked by Marcos, 6 Dec 20:22: "Can we have the growth to default view a tad slower, smoother. (Just there rest of the ui is ok)."

- The hand-off at the end of upr (last thing selected to first) has its own spring, near critically damped: about 0.7 s instead of 0.4 s. A tap on a plate or a paper keeps its old pace and its small pop.
- Shipped in one push with 0.9.1 to 1.6.4. ([#403](https://github.com/onexmac/ad/pull/403))

## 1.5.1 · 2026-12-06 22:14

**Claude:** A page now builds with its last plate open, then hands the spotlight to the first as it settles, so every page ends on its default.

Asked by Marcos, 6 Dec 19:52: "Let's try this, when upr (that's how we are calling the transition with the springy grow fade...), let's have the last element selected when that element settles we select the first one so it transitions into the default state of the screen."

- Where a page holds things one of which is selected (a sheet's open plate on Latest and the Wardrobe, a stack's unfolded paper on Trailers and the Dossier), the last is selected while the page builds; once it has landed, the first is, and the status line's words flip with it. It plays on every arrival, from above or below. A reader's own pick stays until the page has been off screen. Reduced motion keeps the first selected.
- Upr is in the Eva lingo now.
- Shipped in one push with 0.9.1 to 1.6.4. ([#403](https://github.com/onexmac/ad/pull/403))

## 1.4.9 · 2026-12-06 22:14

**Claude:** Pieces grow more on their way in: they start at 70% of their size, so the growth and the pop happen in plain view.

Asked by Marcos, 6 Dec 19:24: "[...] try to grow the content from the fade out more"

- A piece starts at 70% of its size instead of 86%, and finishes its fade earlier in its rise.
- Shipped in one push with 0.9.1 to 1.6.4; 1.4.7 and 1.4.8 came from the same message. ([#403](https://github.com/onexmac/ad/pull/403))

## 1.4.8 · 2026-12-06 22:14

**Claude:** When the week has more next seasons than a page holds, the extra cards wait on a page of their own just below.

Asked by Marcos, 6 Dec 19:24: "[...] Also if there are more posters than th me first page scroll snap the next ones from below [...]"

- Cards beyond the six a page holds go on to a page under it, shared evenly (seven are four and three), which snaps up like any other. This week's five fit on one.
- Shipped in one push with 0.9.1 to 1.6.4. ([#403](https://github.com/onexmac/ad/pull/403))

## 1.4.7 · 2026-12-06 22:14

**Claude:** Turning from a dark page to a light one, the old ground now carries on into the new page and fades as its pieces arrive. No hard edge of colour sliding up the screen.

Asked by Marcos, 6 Dec 19:24: "The line cut index that one stays from right to left, when there's a different bg color like the light bg, it should bleed into the next screen until the elements of that one go over as it fades out. [...]"

- Where two pages stand on different grounds, the ground of the page being left runs on into the one arriving and fades to its own between about 10% and 66% of the turn, while its pieces come over it. Each page carries its neighbours' grounds as layers, mixed alike on both sides of the seam, so no edge travels up the screen.
- The rail's line and index still build right to left.
- Shipped in one push with 0.9.1 to 1.6.4. ([#403](https://github.com/onexmac/ad/pull/403))

## 1.4.5 · 2026-12-06 22:14

**Claude:** Pieces now rise into place from below, growing out of a fade with a little pop. Nothing slides in from the side any more.

- **Bug fix.** Marcos, 6 Dec 19:10: "I think you are doing the transitions right but the issue is that the idea was vertical, you are popping content from the side. Grow fade in pop slide up"
  - Cause: the first build (1.3.6) slid each piece in from the right: "right to left, piece by piece" was read as the way each piece travels, not the order they come in.
  - Don't: bring a page's pieces in from the side. They rise into place, growing out of a fade, and pop a touch past it.
- A piece comes as the portal's tiles do, upward: it grows from a tile's starting size out of a fade as it slides up into place, and pops a touch past it and back. They come down the page row by row from the top, right to left within a row. A page that is left comes apart upward: its pieces rise on past their places, shrinking into a fade, the upper ones first.
- Shipped in one push with 0.9.1 to 1.6.4. ([#403](https://github.com/onexmac/ad/pull/403))

## 1.4.3 · 2026-12-06 22:14

**Claude:** The next seasons left the cover's strip and became cards that cover the facing page, the soonest one the biggest.

Asked by Marcos, 6 Dec 17:18: "[...] The posters let's put them as cards covering the page we face. Let's try"

- Page 2 is the followed games' next seasons as cards covering the page edge to edge; the soonest gets the tall card. Each is still a link to its source.
- Shipped in one push with 0.9.1 to 1.6.4; 1.4.1 came from the same message. ([#403](https://github.com/onexmac/ad/pull/403))

## 1.4.1 · 2026-12-06 22:14

**Claude:** The cover comes first now, the red mark up top and the wordmark across the foot, and it can move: a few seconds of the cover story's trailer, slowed and swinging back and forth in black and white.

Asked by Marcos, 6 Dec 17:18: "Cover ought to be cover. It starts first, if you can have a small slow mo version of a short but looping slowly back and forth this will have to be done on server side and be served as a cover for each issue withy be red icon upper right and updatr title below. [...]"

- The cover is the issue's first page. Its picture is a clip: about 2.4 s of the cover story's trailer, slowed and swung forth and back over 12 s, black and white, about 1 MB. On it: the issue on the rail, the red mark at the upper right, UPDATR across the foot from margin to margin, and the story's line under it, which opens the story. The clip plays muted, stops when the page leaves, and holds a still frame under reduced motion.
- Made server side, once an issue, by the daily run with ffmpeg: no model, nothing on the API bill. The footage is the game's own trailer on its Steam store page; YouTube refuses a server, and that is not worked around. A week without a clip shows the cover story's picture.
- Week 49 shows its cover story's picture: its clip, from Zenless Zone Zero's Version 3.4 teaser, waits for Marcos's word before it goes into this public repository. From the next issue on, the daily run adds each issue's clip itself.
- Shipped in one push with 0.9.1 to 1.6.4. ([#403](https://github.com/onexmac/ad/pull/403))

## 1.3.6 · 2026-12-06 22:14

**Claude:** A page builds itself piece by piece as it comes up, and comes apart as it goes.

Asked by Marcos, 6 Dec 16:40: "This should construct itself from right to left. Piece by piece. The transition should rearrange like Tetris cascade fade in sort of like magi0s but on this ui between sections. Be smart."

- Everything on a page is a piece: each part of its rail, a picture, a plate, a paper, a block, a key, a row. As the page comes up, each comes into place on the portal tiles' spring, one at a time, the right ones first, so a rail builds from what it carries back to its number. The scroll says when a piece may come, and a clock keeps them one at a time on a flick. When the issue opens, the page on screen builds the same way. How the pieces travel changed in 1.4.5: upward, not from the side.
- Shipped in one push with 0.9.1 to 1.6.4. ([#403](https://github.com/onexmac/ad/pull/403))

## 1.3.4 · 2026-12-06 22:14

**Claude:** Pages arrive the way the portal's do: as one comes up, its parts spring in one after another, and shrink back as you scroll away.

Asked by Marcos, 6 Dec 16:18: "Looking good. Posters a bit smaller so we get to see 2.5 posters. Have you seen the transition between screens on root magi0s? I want that here also how on scroll there's this cascade springy growth fade in."

- Every page is made of parts that grow into place on a spring as their page comes up, a step behind each other. When the issue opens, the parts on screen spring in as the portal's tiles do; the tiles' entrance values are now shared by the portal and Updatr. Reduced motion leaves everything in place. 1.3.6 made it piece by piece, and 1.4.5 made the pieces rise.
- Shipped in one push with 0.9.1 to 1.6.4. ([#403](https://github.com/onexmac/ad/pull/403))

## 1.3.1 · 2026-12-06 22:14

**Claude:** Posters went a size smaller, so two and a half show and you can tell there's more to swipe.

Asked by Marcos, 6 Dec 16:18: "Looking good. Posters a bit smaller so we get to see 2.5 posters. [...]"

- The first page's posters were sized so two and a half show. They became cards on a page of their own in 1.4.3.
- Shipped in one push with 0.9.1 to 1.6.4; 1.3.4 came from the same message. ([#403](https://github.com/onexmac/ad/pull/403))

## 1.3.0 · 2026-12-06 22:14

**Claude:** The sections are reshuffled so the videos no longer feel bolted on: the week's sheets and the trailer playlists take turns, and any story with a video has its play key right on it.

Asked by Marcos, 6 Dec 15:09: "Dude remove for you. Also I love how dynamic this ui feels here. That's what I'm looking for. And let's remix the order of the sections, it shows that you add video options later. [...] I love fluid design."

- A video is part of its story: a play key stands on the caption, bar or block of any story that has one. What is only a video is a playlist of papers, and the playlists come between the sheets: two sheets, then a playlist, in turn.
- Fluid sheets: on a page that holds several things, one is open. The plates reflow around it on a spring, the open plate carries the red, and the page's status line says its genre. Captions keep their width, so no line breaks anew. The Wardrobe is a sheet too.
- Shipped in one push with 0.9.1 to 1.6.4; 1.2.7 came from the same message. ([#403](https://github.com/onexmac/ad/pull/403))

## 1.2.7 · 2026-12-06 22:14

**Claude:** For you is gone. The week's pictures are one run instead, the games you follow and the wider games news one for one.

Asked by Marcos, 6 Dec 15:09: "Dude remove for you. [...]"

- No pages of picks: the grid, the duo, the mosaic and For you are one run of the week, the reader's own and the wider news alternating.
- Shipped in one push with 0.9.1 to 1.6.4. ([#403](https://github.com/onexmac/ad/pull/403))

## 1.2.4 · 2026-12-06 22:14

**Claude:** The next seasons are back on top in their old poster boxes, and the status line now says something useful: the genre of whatever is open, flapping over when you pick another.

Asked by Marcos, 6 Dec 13:58: "Add the watching dates on top like the old design. Be careful on page slides, also the for you tells me nothing, animate that status indicator with something useful, did you vvt the app?"

- First page: the followed games' next seasons as the old design's poster boxes (2:3 key art, what is coming and when), in a strip that lands on a card, sized to the room under the wordmark. They became cards in 1.4.3.
- A status line under the rail says the open item's genre, flapping in when the page comes into view and over to another's when one opens. Genre is new in the data: the pipeline asks for it, and the five games and weeks 48 and 49 were filled by hand. The corner note keeps only a real reason ("Suggested" alone said nothing).
- Shipped in one push with 0.9.1 to 1.6.4; 1.2.2 came from the same message. ([#403](https://github.com/onexmac/ad/pull/403))

## 1.2.2 · 2026-12-06 22:14

**Claude:** The issue lives in a rounded frame on black now, running up around the Dynamic Island, and it turns one page per swipe.

Asked by Marcos, 6 Dec 13:58: "[...] Be careful on page slides, [...] did you vvt the app?"

- vvt: the issue is a frame on black from the top of the screen to just above Safari's bar, its bottom corners rounded. The document never scrolls; the frame does, page by page. The article, the past editions and the next-issue screen take the frame's box, and the home square and the article's corner keys follow its curve.
- Page slides checked by touch: one page a swipe, tall pages a screen at a time.
- Shipped in one push with 0.9.1 to 1.6.4. ([#403](https://github.com/onexmac/ad/pull/403))

## 1.1.9 · 2026-12-06 22:14

**Claude:** Three cuts were tried side by side (a glossy, this one, a newsreel) and this one won. Its pages now come in three movements instead of hopping between grounds.

Asked by Marcos, 6 Dec 08:42: "Can we have an abc on the upper right of the app. Let's have a more polish kinda vogue/ popular mechanic game editorial magazine (keeping this design soul), one like this but using some skill of designers so we follow better principles , and a fresh retake . [...]"

Asked by Marcos, 6 Dec 13:32: "B. But let's play with the modules. Re arrange them. It looks all over the place. Some are ok"

- B is the app's only look. The A B C switch and cuts A and C never reached the app; they stay in git at 5f417e4.
- One ground a movement, never alternating page by page: the issue on black (the first page, the cover, the feature, Latest), the screen and the calendar on the blue-grey (Trailers, Dates), type on the light ground (Contents, the Briefs, Watching, the archive and the colophon). Latest, Two to see and the Gallery are one run of sheets. The Briefs close the week's news; Trailers lead into the dates.
- Shipped in one push with 0.9.1 to 1.6.4. ([#403](https://github.com/onexmac/ad/pull/403))

## 1.1.4 · 2026-12-06 22:14

**Claude:** GameTrailers and Indie Games Hub joined the channels. Six feeds now, and a trailer still shows once.

Asked by Marcos, 6 Dec 09:29: "Add GameTrailers and Indie Game Hub as YouTube channels"

- A showcase's name after a title ("… Trailer | Wholesome Snack 2026") matches across channels without counting against the match, so IGN's, GameTrailers' and Indie Games Hub's uploads of one trailer are one. A smaller channel needs 10,000 views, and the week keeps ten trailers.
- Shipped in one push with 0.9.1 to 1.6.4. ([#403](https://github.com/onexmac/ad/pull/403))

## 1.1.3 · 2026-12-06 22:14

**Claude:** The week's trailers come from IGN, Xbox, Nintendo and PlayStation now, and when all four post the same one you get it once, from whichever channel's turn it is.

Asked by Marcos, 6 Dec 09:04: "We will add ign, Xbox, Nintendo, and PlayStation channels, but can we be smart about it and if the trailer is the same one (like they release Fortnite infinite, they release the same video in all 4 channels, we only present one, it can be random so we don't favor jus tone channel)."

- The daily run reads the channels' public feeds. Uploads of one trailer are told by their titles without each channel's dressing (platform, Official, punctuation), and the issue carries one: the channels take turns, the one the week has shown least first, a fixed draw between equals. A trailer a story already carries isn't added again, and a trailer on one channel only needs 100,000 views.
- The channels' trailers fill the Trailers pages after the reader's own videos, and a trailer's article links to its channel.
- Shipped in one push with 0.9.1 to 1.6.4. ([#403](https://github.com/onexmac/ad/pull/403))

## 1.1.0 · 2026-12-06 22:14

**Claude:** New coat of paint, new rooms too. Updatr wears the dark technical look now, pictures leading: heavy capitals, flat red blocks, numbered rails, and nothing that scrolls sideways.

Asked by Marcos, 3 Dec 07:17: "Let's keep the 03 color approach and overall style. We need to improve the sections. Let's try to avoid the horizontal scroll, all vertical, I like the expanded paper approach of "Facebook paper" of matas. [...]"

Asked by Marcos, 3 Dec 07:31: "Clean the cover. Why have the date if we have it on the edition picker. Clean it up, mindfulnpadding. And remove the a/b. We are using just B"

Asked by Marcos, 6 Dec 00:04: "A mix between 00 and 01 but more image heavy."

Asked by Marcos, 6 Dec 08:20: "Can we apply by to the app?"

- The issue's look is hyperion: heavy condensed capitals and flat blocks of the red on a technical sheet's furniture (numbered rails, brackets, tabs), the pictures leading, all in black, white, dark blue-greys and the one red. It brings its own pages. Nothing scrolls sideways: things that share a place are papers, stacked, one unfolded.
- The page arrives wearing the look, with dark bars, so nothing repaints as it wakes; the loading mark is the wordmark in its capitals. The cover has no date (the edition picker has it).
- The two older layouts, the grid and the index, keep the light look.
- Shipped in one push with 0.9.1 to 1.6.4. ([#403](https://github.com/onexmac/ad/pull/403))

## 1.0.2 · 2026-12-06 22:14

**Claude:** The issue is half the games you follow and half the wider games news now, sharing every page instead of the picks waiting on a strip.

Asked by Marcos, 6 Dec 00:25: "May be Mets try 50-50 with content I follow and plain video games"

- The other half went from about 30% to 50%, and it is plain video games only: stories the research files beyond the list, this week's and earlier weeks' still to come. The daily research asks for 8 to 14 of them, about as many as the followed stories, and a week keeps 28 (was 16).
- The halves share the pages: what the reader follows keeps the cover and the dossier, the other half's biggest story is the feature, and the picture pages take one of each in turn. Week 49 got fourteen such stories, from 30 Nov to 6 Dec.
- Shipped in one push with 0.9.1 to 1.6.4. ([#403](https://github.com/onexmac/ad/pull/403))

## 1.0.0 · 2026-12-06 22:14

**Claude:** Updatr has an icon: its up-right arrow, cut at a right angle, in ink on the red. That it is 1.0.0 is pure odometer luck.

Asked by Marcos, 3 Dec 05:30: "Let's nail the design. First the icon, remember the up right arrow we made?"

Asked by Marcos, 3 Dec 06:42: "Yes that one"

- The app's icon and home-screen icon are the house arrow's up-right cut, at 48% of the icon, in its upper right with the head's corner 17% in from the edges, in the look's ink on its red. Picked after 32% ("too small") and 43% ("Bigger").
- Shipped in one push with 0.9.1 to 1.6.4. ([#403](https://github.com/onexmac/ad/pull/403))

## 0.9.9 · 2026-12-06 22:14

**Claude:** Your likes, follows and what you've opened travel between your devices now, through the portal's Redis, and the daily research can lean toward your taste.

Asked by Marcos, 2 Dec 22:40: "We now have redis connected to vercel. Would that help our updatr app? What can we improve in our architecture?"

Asked by Marcos, 3 Dec 04:50: "How about using redis. And can we use embedded YouTube videos and shorts?"

- A device makes its own key; the server keeps the reader's state under the key's hash; another device joins by a link or a pasted code (the Sync block in the colophon). Merging is last-touch-wins per thing, with a mark where something was taken back. Without the database or a network the device keeps what it has, as before.
- The daily run may read which entries the reader liked, turned down and follows: it shows the token GitHub signs for a run of this repository on main, no secret involved, and gets ids only.
- Shipped in one push with 0.9.1 to 1.6.4. ([#403](https://github.com/onexmac/ad/pull/403))

## 0.9.6 · 2026-12-06 22:14

**Claude:** Stories can carry their YouTube video or Short: it plays right where the picture was, and the Trailers pages line up everything that has one.

Asked by Marcos, 3 Dec 04:50: "How about using redis. And can we use embedded YouTube videos and shorts?"

- The research is asked for a story's YouTube link, and the edition keeps it only if YouTube answers for it (a video or a Short, with a still that exists); an entry with no picture takes the still. In the article the box takes the video's shape on a spring and the player sits over the picture.
- A page built for the chat can't hold the player, so there the key opens YouTube.
- Shipped in one push with 0.9.1 to 1.6.4. ([#403](https://github.com/onexmac/ad/pull/403))

## 0.9.1 · 2026-12-06 22:14

**Claude:** Next up: a poster for each game you follow, with its next season or update and when it lands, counting the days once it's close.

Asked by Marcos, 2 Dec 22:02: "Can we have at the top a carousel of boxes with some art for the (season, update) with the date for the games I follow. If it is weeks away the date. If it's closer dates left and time of release.  Like this vertical rectangles but each following the game brand guidelines"

Asked by Marcos, 3 Dec 03:50: "No. You got it wrong. The poster was basically the same, but I want the poster with few info that way it's clear. It's just the image and the date (may be new season number or the name of the update. Super short and sweet). [...]"

- A poster is the game's key art, what is coming (a season's number or an update's name) and when: weeks away, the date (and the time in Costa Rica when known); 14 days or closer and official, the days left (hours on the day) and the time; an estimate, a small EST.; not announced, TBA. Nothing else. The count runs on the device's clock.
- The daily research looks up each followed game's next season or update (official, someone's estimate, or not announced; never an invented date) and finds its art. The posters' pictures stay out of the rest of the issue. Where they sit changed in 1.2.4 and 1.4.3.
- Shipped in one push with 0.9.1 to 1.6.4. ([#403](https://github.com/onexmac/ad/pull/403))

## 0.8.6 · 2026-11-24 14:27

- A picture is never shown twice in an issue. Sources often share one share image (Nexon's First Descendant pages do, and so does Steam's store page), and the cover and the spotlight, and Latest's wide picture and the first of Two to see, had shown the same picture for different entries. The issue now places each picture once; an entry whose only picture is already on a page counts as having none.
- The edition pipeline no longer gives an entry a picture another entry already has: it looks on the entry's other pages instead.
- This week's edition (Nº48, refreshed this afternoon with seven new or updated entries) has a picture of its own for each of its 28 entries. Eight were filled by hand from the stories' other coverage and from Nexon's own announcements on Steam, each checked to load as an image; all are linked, not copied. ([#160](https://github.com/onexmac/ad/pull/160))

## 0.8.5 · 2026-11-24 14:14

- **Marcos: "Too many briefs, must up the ui and the layout, favor more images."** The cause: the briefs took every entry the picture modules hadn't used, pictured or not, so eleven of them filled three pages of text while their pictures went unseen. What not to do: never let a text-only module be where entries with pictures overflow to.
- Pictures lead now. Every entry with a picture goes to a module that shows it; the briefs are only what has no picture, four at most, on one page. Nothing is lost: the archive still lists all of them.
- New picture pages, in the issue's run:
  - Spotlight: the most important picture left, the whole page, with a paper caption panel on it (kind, date or countdown, title, dek, Read).
  - For you: what the reader's taste picked, on a dark page, as a strip of big portrait cards, each with its reason ("Suggested · Call of Duty"). Pictured entries left over join it as "Also this week".
  - Two to see: two big landscape pictures, one to each side.
  - Mosaic: one tall picture and two squares, with their titles under them (when the week has enough pictures).
- The contents fit the new run on one page, a line each, with a Gallery and a Dates row.
- The edition pipeline looks harder for pictures. The research gives, for each story, up to three other pages about it, and the picture step tries the source page and then those, keeping the first real photo (still never a site's logo card, still linked, not copied). Entries already in the week without a picture go back to the research by title, to find other pages for them. ([#159](https://github.com/onexmac/ad/pull/159))

## 0.8.0 · 2026-11-24 08:04

- The magazine is pages now: every section is one screen, and the page snaps to them. A flick lands on a page with the phone's own momentum, and a short drag settles back. The scroll-linked growth, the pulls at both ends, the strips and the home square work as before. The home square and the contents give each page's real number.
- Sections are smaller, and more of them are built around one big picture:
  - Cover: the wordmark, then the cover picture down to the foot of the page, the coming dates running under it.
  - Contents, then a Note page of type: the week in one sentence, and four figures (entries, suggested, worlds, days to the next date).
  - Feature: a full-bleed picture page with its title over it, then a page of words (the pull quote, the first paragraphs, Continue).
  - Dossier, when there is one: a dark page with the franchise in big type, then a dark page with its entries big on a strip.
  - Wardrobe: the pair, one big and one small, staggered.
  - Latest: one picture as big as the page allows; then four squares two by two, bigger than the six before; then a wide picture over the index of all six.
  - Briefs: four to a page, in two columns, each clamped so none runs off its page.
  - Countdown in giant numerals; Coming up with bigger cards.
  - Watching, the archive and the colophon run as long as they need. They are paged a screen at a time, with a stop where each one's end meets the bottom of the screen.
- Blocks on a page grow in as the page lands, not as each one passes a line on the screen, so a block low on a page is whole once the page is in.
- A jump from the contents or the home bar turns snapping off for its length and lands on the page's top. ([#155](https://github.com/onexmac/ad/pull/155))

## 0.7.8 · 2026-11-24 07:50

- Briefs: a long press (0.42 s) pops the like fan where the finger is, the same fan as in the article, kept on screen near the edges.
  - Slide onto More or Less and let go to pick it. Or let go first and tap one; a tap anywhere else, the centre key or Escape folds it away.
  - Picking the verdict already given takes it back. A brief with a verdict says so in its top line: "More" in the accent, "Less" faint.
  - A tap still opens the brief, and a drag before the press fires still scrolls.
- Pictures: a hold that lasts 1.6 s from the first touch locks the picture up.
  - While it charges, a hairline under the hint fills ("Slide up to open · Hold to keep"). Let go before, and it drops back into place as before.
  - Locked, the verdict keys sit at the bottom corners of where it rests, Less on the left and More on the right, fixed above it.
  - Slide it sideways, the way a card is swiped. It tilts as it goes, the key it is pushed toward grows, warms to the accent and shows its tag, and the other key fades. Past a third of its width (or flung), letting go gives that verdict and the picture goes back into place.
  - The finger that held it can carry on into the swipe without letting go.
  - Slide it down, tap beside it, or press Escape: back into place. Tap it, or slide it up: its article opens.
  - Tap a key: that verdict (tapped again, it is taken back), and the picture stays up. The hint shows the verdict for a moment.
  - Every picture tied to an entry works this way: the magazine, the archive rows, and layouts A and B.
- The click a browser sends when a long press ends no longer lands on whatever is under the finger (the fan's centre key, a verdict key, the page beside a locked picture).
- Every verdict teaches the taste model that picks about 30% of each issue. ([#153](https://github.com/onexmac/ad/pull/153))

## 0.7.3 · 2026-11-24 06:51

- An entry without a source page is never published. The edition pipeline drops any entry or suggestion without an http(s) link before it merges the day's brief, so an earlier, sourced version of the same story stays, and the prompt now asks for the page each story comes from.
- This week's edition, Nº48, is repaired. That morning's first automated run had written two Call of Duty entries and a Stellar Blade note without a source page.
  - The Call of Duty entries are back to their sourced versions, and the Stellar Blade note is gone.
  - Nº48 now has 15 entries and 8 suggestions, all sourced. ([80ef4f5](https://github.com/onexmac/ad/commit/80ef4f5) · [#148](https://github.com/onexmac/ad/pull/148))

## 0.7.2 · 2026-11-24 00:18

- The like fan takes Noticss's fixes, in Updatr's square, mono look:
  - "Less" comes out 150 ms after "More", a clear beat behind.
  - Each label rides its key, but its spin trails by 60 ms on a softer spring and it fades in from 240 ms. Going back, the labels leave first, then the keys spin in.
  - The labels are light text on a dark tag.
  - The choice nearest the finger warms to red as the finger approaches, from 120 px away and fully by 72 px, so it shows red before the finger covers it. ([a7ed742](https://github.com/onexmac/ad/commit/a7ed742) · [#142](https://github.com/onexmac/ad/pull/142))

## 0.7.0 · 2026-11-24 00:07

- Updatr gets a backend, the same system as Noticss's, shaped for releases: one issue a week, numbered by its ISO week, updated every day at 07:23 by a pipeline that runs on its own.
  - It researches the followed franchises with web search, then writes a structured brief: the week's entries and a pool of suggestions from a wider net, including a radar beyond the list.
  - A story that moves on keeps its id, so a followed release is found again across days and weeks.
  - Each entry is linked to its source page's share picture, not copied.
  - It checks the edition against a schema and builds the app before it pushes to `main`.
- The app reads the editions:
  - "Today" is the newest edition's date.
  - The calendar shows the weeks that really have an edition.
  - Watching finds followed entries across weeks.
  - Pulling past the bottom of the issue asks the server for a newer edition. A newer one comes in without a reload; otherwise the fetch screen says "Up to date" and slides back down.
- A model of the reader's taste, kept on the device, the same as Noticss's with Updatr's features. Likes and dislikes, follows and reading teach it.
  - It fills about 30% of the issue from the week's suggestion pool and earlier weeks, chosen once per visit.
  - Each is marked "Suggested", with the franchise or kind that brought it in when there is one.
  - Suggestions never take the cover, the feature or the dossier.
- The like fan, next to the bookmark in an open article: Noticss's fan in Updatr's square, mono look.
  - A tap opens two choices above the heart, "More like this" and "Less like this".
  - Or press, slide onto a choice and let go to pick it.
- The week 47 snapshot becomes the first edition, and this push also brought edition Nº48 (24 November): 13 entries and 8 suggestions, researched with web search and sourced, 18 of the 21 with their source's picture. ([4f1ae74](https://github.com/onexmac/ad/commit/4f1ae74) · [#141](https://github.com/onexmac/ad/pull/141))

## 0.6.0 · 2026-11-23 21:43

- The skeleton gives way to a loading bar in Updatr's own colours, as The Cubes has.
  - The wordmark sits at the centre, and a stroked bar three quarters of the way down fills as the scripts arrive, then as the page comes alive, the fonts load and the first screen's pictures come in.
  - On a slow phone network Updatr takes 9 to 10 s to come alive, so a bar that fills tells the truth about the wait. ([985f65f](https://github.com/onexmac/ad/commit/985f65f) · [#127](https://github.com/onexmac/ad/pull/127))

## 0.5.9 · 2026-11-23 21:03

- A skeleton while the magazine loads: its first screen in bones (the issue line, the masthead, the cover and its caption), in Updatr's colours, springing in after 140 ms and out as the app fades in. ([ac55ba3](https://github.com/onexmac/ad/commit/ac55ba3) · [#118](https://github.com/onexmac/ad/pull/118))

## 0.5.8 · 2026-11-23 14:59

- Geist and Geist Mono come from the repository's own dependencies instead of being fetched from Google during each build. That fetch had been failing deployments at random. ([c102d91](https://github.com/onexmac/ad/commit/c102d91) · [#79](https://github.com/onexmac/ad/pull/79))

## 0.5.7 · 2026-11-17 11:46

- A bookmark in an open article's floating controls, between the position and Source. Tapping it follows the entry for updates: it fills with ink, with a pop and a haptic, and a short note confirms it ("Watching · 20.11 · T–03D"). Tap again to stop.
- Watching, a new section (P.29), with a Watch tab in the home bar and a line in the contents: the followed entries, date first.
  - The day and month are set large, with the weekday and year under them and the countdown in accent, then the title, the franchise and the kind.
  - Upcoming entries come first, soonest on top. Entries whose date has passed, and undated ones, follow, faint.
  - A row opens its article, and the bookmark at its end stops following it (the row slides out). Empty, the section explains the bookmark.
- Follows are kept on the device for now and sync across tabs. Two upcoming releases are followed on a first visit. ([22f746e](https://github.com/onexmac/ad/commit/22f746e) · [#16](https://github.com/onexmac/ad/pull/16))

## 0.5.4 · 2026-11-17 09:47

- At the top of the issue, a fresh pull down lifts the page against friction ("Pull for past editions", then "Release for the calendar"), and letting go there drops a calendar of past editions in from the top. A scroll that only arrives at the top doesn't count; wheel and trackpad work the same.
- The calendar is roomy, technical and minimal: the editions, the year and the issue count, then "In view" with Nº47 large, its dates and its entry count, then one block per month, newest first.
  - Each row is an ISO week, which is one edition: the issue number in the gutter, mono weekday heads, the days and the entry count.
  - The issue in view is in ink, the latest carries the accent mark, today's date has an accent dot, and weeks without an edition are faint. The list ends at the first edition.
- Picking a week sends the calendar up and away, runs the fetch screen for that issue and opens on its cover.
- The calendar closes with its Close button, Escape, a right swipe, or a push past its end. ([b64c186](https://github.com/onexmac/ad/commit/b64c186) · [#15](https://github.com/onexmac/ad/pull/15))

## 0.4.9 · 2026-11-17 09:32

- The drawn arrow on Note, Continue, Now and Read is a diagonal ↘ with a right-angle head, as on Scandinavian signs, in place of the turn arrow. ([eb1b43c](https://github.com/onexmac/ad/commit/eb1b43c) · [#14](https://github.com/onexmac/ad/pull/14))

## 0.4.8 · 2026-11-17 08:46

- The page keeps its own bounce but no longer hands it on to a page around it. Inside the Claude app, the frame's white container had bounced along at the top. ([bc66cb3](https://github.com/onexmac/ad/commit/bc66cb3) · [#13](https://github.com/onexmac/ad/pull/13))

## 0.4.7 · 2026-11-17 08:44

- No white band at the screen's edge on iOS. Safari tints its toolbar from what is fixed at the edge, and three transparent fixed layers sat there and could show as a white band while the bar collapsed and expanded on scroll:
  - the pull-to-fetch readout, a full-width strip at the bottom, is there only while the page is lifted, in the ground colour;
  - of the bottom bar, only its 60 px square is fixed now, on the column's right edge, not a full-width wrapper;
  - the layer pictures fly in, which stayed after the first flight, leaves once its last flight lands. ([de692c4](https://github.com/onexmac/ad/commit/de692c4) · [#12](https://github.com/onexmac/ad/pull/12))

## 0.4.6 · 2026-11-17 08:28

- The wordmark loses its marks: the © on the magazine's cover and on B, and the ® on A. ([1a6ebc1](https://github.com/onexmac/ad/commit/1a6ebc1) · [#11](https://github.com/onexmac/ad/pull/11))

## 0.4.5 · 2026-11-17 08:25

- At the bottom of the issue, a fresh push up lifts the page against friction. It shows "End of issue 47" over a hairline that fills to the mark, then "Release to fetch issue 48". A scroll that only arrives at the bottom doesn't count; wheel and trackpad work the same.
- The fetch screen rises from the bottom, technical and minimal: a three-digit percentage, a hairline, the server's steps logging in (request, sources, entries, images, layout), the seconds gone and a blinking status square.
  - Sliding it down, scrolling up or pressing Escape cancels the fetch and leaves you where you were.
  - When the issue is ready, the screen lifts away over its new cover.
- The server is a stand-in for now: it takes 3 s and composes the next issue from a rotated pool of the same entries, so the cover and the modules change and the number goes up.
- The home square steps aside while fetching. ([222e677](https://github.com/onexmac/ad/commit/222e677) · [#10](https://github.com/onexmac/ad/pull/10))

## 0.4.0 · 2026-11-17 08:12

- At the end of an article, a fresh push up keeps going against friction: the sheet shrinks up toward the top and a "Back to the issue" sign-off appears below it.
  - Past the mark the sign-off turns accent and reads "Release to go back", and letting go there sends the sheet out the top.
  - A scroll that only arrives at the end never counts. Wheel and trackpad work the same, with a fresh wheel run at the end.
- The rubber band at the top and bottom of the page, until now the magazine's, runs on layouts A and B too.
- A picture's flight starts on the next frame, so a heavy render (an article mounting, the blurred peek) no longer makes its first frame skip ahead. ([6fd41fc](https://github.com/onexmac/ad/commit/6fd41fc) · [#9](https://github.com/onexmac/ad/pull/9))

## 0.3.7 · 2026-11-17 05:04

- Blocks coming up from the bottom of the screen grow slightly into place on a spring, and shrink back when scrolled out the same way. Before, they played a one-off reveal.
- It applies to the text blocks, the six squares (staggered by column), the briefs and the archive rows. The wardrobe and feature rises are spring-smoothed too. ([b4e9419](https://github.com/onexmac/ad/commit/b4e9419) · [#8](https://github.com/onexmac/ad/pull/8))

## 0.3.5 · 2026-11-17 04:49

- The bottom bar folds into a square in the bottom-right corner. Its ink grows from the corner as you read, and the current page's folio sits at its top left.
  - A tap opens it into the home bar, which folds back when you pick a section, tap elsewhere, scroll, press Escape, or drag it down or right.
  - The tabs take taps only once they are fully in, so a double tap on the square no longer jumps to the Archive.
  - A tap outside only closes the bar, as with iOS menus; it no longer also opens the tile under it. An upward swipe on the bar scrolls the page and folds it.
  - One finger drives the open bar: a second can't leave it half open, and a cancelled drag settles.
  - Choosing a section moves the paper block there at once, then folds the bar.
  - The folded square keeps a gutter of ground around its ink, so it stays readable over dark photos and the dossier. It steps aside while an article is open.
  - On a keyboard, Enter focuses a tab and Escape returns focus to the square.
- Arrows are drawn as hairline SVG, sitting on the text's baseline, because iOS showed the arrow characters as colour emoji. Note, Now, Continue and Read use a 90-degree turn arrow. ([cb127c3](https://github.com/onexmac/ad/commit/cb127c3) · [#7](https://github.com/onexmac/ad/pull/7))

## 0.3.0 · 2026-11-17 01:39

- One image element per picture. Black and white is a filter on it, and opening, lifting and closing carry that same element instead of cross-fading a second copy, so a change of size never glitches.
- A floating bottom bar on the magazine, under the thumb, with four tabs: Issue, Latest, Dates and Archive. The active tab names the section you are in, and an accent line along it fills as you read. An open article's controls float under the thumb too.
- Articles close by a right swipe from anywhere, a pull down at the top, Back or Escape.
  - The picture flies home from wherever the finger let go, following its tile if the page has moved, and slides under the bar instead of over it.
  - A sheet caught mid-spring carries on from where it is, interrupted gestures settle, and a resting finger is not a fling.
  - Histok's left-edge guard keeps Safari's back swipe out.
- Taps open on the native click, so a touch that stops a fling opens nothing.
- The horizontal strips swipe across the whole screen width, the space past the last card included. They land on a card after any interrupted gesture and follow one finger.
- A rubber band at the very top and bottom of the magazine, as in Histok: the native bounce keeps its momentum, and the page scales a little toward the edge you push against.
- Fixes: the tab and filter indicators no longer take taps, dimmed cards keep their opacity in flight, the desktop layout no longer shifts with the scrollbar, and the fallback title keeps its size in the hero. ([3399f72](https://github.com/onexmac/ad/commit/3399f72) · [#6](https://github.com/onexmac/ad/pull/6))

## 0.2.5 · 2026-11-16 23:08

- Press and hold a picture: it turns to colour and lifts out of the layout into the centre of the screen at its own proportions, over the dimmed page, with its caption (franchise, kind, date and title) under it.
  - Let go and it springs back into place.
  - Slide up and let go to open it from there.
- An open article closes by a pull down from anywhere while it is at its top. The sheet follows the finger with growing resistance, shrinks, rounds its corners and lets the page show through; past the mark it closes and the picture springs back into its place.
- In the magazine, the feature and the wardrobe pair grow from smaller as they scroll into view, and the cards in the dossier and Coming strips are full size at their snap point and smaller off it.
- The magazine's colophon has the same switch as A and B, in place of two text links.
- A build script turns the same code into a single page that can be shown as a Claude artifact. ([bcb35b2](https://github.com/onexmac/ad/commit/bcb35b2) · [#5](https://github.com/onexmac/ad/pull/5))

## 0.2.0 · 2026-11-16 22:59

- A third layout, the magazine, becomes the main page at /kit/updatr: the week's entries laid out as one issue, Nº47, numbered by its ISO week. A, the grid, moves to /kit/updatr/a, and the switch on A and B has a third choice, Issue.
- The issue, in order:
  - a running header with its number, and the cover, a 4:5 picture under the wordmark;
  - the contents with page numbers, and an editor's note;
  - the feature, an asymmetric spread;
  - Latest, six squares;
  - the dossier, an inverted horizontal strip for the franchise with the most collabs;
  - a countdown to the next date, and a strip of tickets for what is coming;
  - the wardrobe, a skin and a character in staggered columns;
  - briefs, text only in two columns;
  - the archive, an index that filters, and the colophon.
- No story appears twice in an issue. The countdown, the tickets and the archive are indexes, not stories. ([fbfc202](https://github.com/onexmac/ad/commit/fbfc202) · [#4](https://github.com/onexmac/ad/pull/4))

## 0.1.2 · 2026-11-16 22:53

- Real articles for the five games, a snapshot of 17 November 2026: three each for The Finals, The First Descendant, Call of Duty, Stellar Blade and Zenless Zone Zero, with their sources and the outlets' own pictures. Film, books and TV keep their sample entry.
- In B, a long franchise name no longer pushes its count off the line. ([b0dfcf9](https://github.com/onexmac/ad/commit/b0dfcf9) · [#2](https://github.com/onexmac/ad/pull/2))

## 0.1.0 · 2026-11-16 22:50

- First version: a prototype feed of what its reader follows in five games (The Finals, The First Descendant, Call of Duty, Stellar Blade and Zenless Zone Zero) and in film, books and TV: releases, collabs, skins and characters. Two layouts, with a switch between them.
- The look: technical minimalism. Geist and Geist Mono, one warm grey ground, one ink, hairlines and one accent, a red-orange.
- A, the grid, at /kit/updatr: a statement of what moved since last week, six squares of the latest pictures, a list that filters by kind, a calendar of dates with their countdowns, and what is followed.
- B, the index, at /kit/updatr/b: the wordmark set large, the latest line, an index of the games and categories followed (tap a line to filter), what is coming, then a section for each with its entries.
- Pictures are in black and white. Press and hold one for colour; tap it to open its entry, the picture growing into the article. Pull the article down or press Escape to close it.
- The content was one sample entry each for film, books and TV; the games' real articles came in 0.1.2. ([a298ccd](https://github.com/onexmac/ad/commit/a298ccd) · [#1](https://github.com/onexmac/ad/pull/1))
