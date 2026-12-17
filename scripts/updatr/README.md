# Updatr editions

One edition a week (Nº = ISO week), updated three times a day by
`.github/workflows/updatr.yml` (started at 05:00, 12:00 and 18:00 in Costa Rica,
an hour ahead, and held until 6 am, 1 pm and 7 pm: the 6 am edition, the 1 pm
refresh and the 7 pm full edition), then committed to `main` on the hour, which
deploys it. Updatr's clock starts each run on the hour
(`.github/workflows/updatr-clock.yml`, 17 Dec): a run that waits inside GitHub
for the next time, starts what is due (the edition, or the collector at :41
every four hours) and starts the next clock, since GitHub starts a run another
run asks for at once. The portal's cron would do the same (`vercel.json` →
`app/(updatr)/kit/updatr/cron/[run]`) once the Vercel project has a GitHub
token as `UPDATR_GITHUB_TOKEN`. GitHub's own schedule is only the backup,
since it came hours late or not at all (8 Dec to 17 Dec). A run started any
way is `--due`: it stops when the day's edition is already made. The same system as Noticss (`scripts/noticss/`), shaped for
releases instead of storylines.

| Step | File | What it does |
|---|---|---|
| Brief | `s2/` | The s2 engine (below): stories read from news feeds and chosen by rule, put into words by a model within a monthly cap. The weekly audit (`generate.mjs --audit` mode, web-search research) no longer runs on Mondays (16 Dec: it posted each followed game's state, news or not); by hand, only what came out after last week's issue last ran becomes a post. |
| Tidy | `schema.mjs` | Unique, slugged ids; importance 1–3; no suggestion repeating an entry. An entry keeps its id across days and weeks, which is how a followed release is found again. Release dates only when a source gives them. |
| Merge | `edition.mjs` | Same id: the story moved on, replace it (keeping its photo). New id: add it. Suggestions keep the newest 28. |
| Trailers | `channels.mjs` | The week's trailers from the YouTube channels in `data/updatr/channels.json` (IGN, Xbox, Nintendo, PlayStation, GameTrailers, Indie Games Hub), read from each channel's public feed (no key, no model). The same trailer on several channels is told by its title without the channel's dressing and shown once; whose upload shows goes in turns (the channel the week has shown least, a draw between equals), so no channel is favoured. A trailer on one channel only needs 100,000 views (a smaller channel's own `bar`: 10,000 for the last two); one a story already carries is not added. To add a channel, add its id and name to that file. They are kept with the suggestions, marked `reel` (ids `trl-…`), ten a week at most and counted apart from the 28; the app shows them on the Trailers pages only, outside the two halves. |
| Ledger | `ledger.mjs` | Everything Updatr has shown in the last 60 days (`data/updatr/ledger.json`), and the one check every lane's new posts pass together before the edition is written: the same page, the same trailer or Short, or the same headline as anything shown before stays out, whatever lane brought it and whatever happened to it since. What the issue already holds is not new, so it isn't checked. `node scripts/updatr/ledger.mjs` replays the history and lists every repeat each edition let in; `--since <day>` fails if any did from that day on. |
| Videos | `video.mjs` | An entry's YouTube URL is kept only if YouTube answers for it (oEmbed); an entry sourced from a YouTube page has that page's video. |
| Photos | `edition.mjs` | The share image (og:image) of each entry's source page, via Noticss's `shareImage`, linked, not copied. Generic share cards are dropped. |
| Cover | `cover.mjs` | The issue's cover clip, made once an issue with ffmpeg (no model): a few seconds of a followed game's newest trailer on its Steam store page (`steam` in `data/updatr/franchises.json`), slowed and swung forth and back like a pendulum, tall, in black and white, about 1 MB. The stretch is one with no cut in it, lit and moving steadily; the entry the trailer is of leads the issue. Written to `public/kit/updatr/covers/<year>-W<week>.mp4` and `.jpg` and named in the edition as `cover`. YouTube is not a source: it refuses a server. An issue without one shows the cover story's picture. |
| Write | `edition.mjs` | `data/updatr/<year>-W<week>.json`, checked against the schema; the manifest `data/updatr/index.ts` (the newest 12); and `public/kit/updatr/latest.json`, which the app fetches when the reader pulls past the bottom of the issue. |

## The s2 engine

Rules carry the routine; a model only writes. Everything lives in GitHub
(the workflows), Vercel (the store's route) and Redis (the store).

| Piece | File | What it does |
|---|---|---|
| Rules | `data/updatr/s2.json` | The feeds and which part of the mix each feeds; the followed games (Steam app ids, title patterns); what is never chosen (deals, guides, reviews, lists, business, hardware, film and TV); the signals a story earns points for; kinds; how many stories a run takes per part, scaled by the reader's mix; the month's cap. Edit these, not prompts. A feed that turns automated readers away is marked `off`, never read another way. |
| Feeds | `s2/feeds.mjs` | RSS, Atom and Steam's news for the followed games, read with plain fetch, no packages: every story as one candidate (key, page, title, its first words, picture, video, date). |
| Collector | `s2/collect.mjs` | Every four hours at :41 (`.github/workflows/updatr-s2.yml`, started by Updatr's clock): reads the feeds and keeps what the rules would consider, so a feed that lists only its last few loses none between runs. |
| Store | `s2/store.mjs`, `app/(updatr)/kit/updatr/s2/route.ts` | Redis behind the portal's route: the collected stories (a hash a day, ten days), the month's spend (the ledger) and a run log. Only this repository's runs on `main` get in, by the token GitHub signs for them. `UPDATR_S2_LOCAL=<folder>` keeps it in a folder instead. |
| Pick | `s2/rules.mjs` | Classify (a story naming a followed game is Watched's), drop, dedupe (same page, or titles sharing half their words: the others' pages become `also`), skip what the issue already tells, rank by points, cap each part by the reader's mix. Random takes only stories on the reader's top topics, two at most per outlet. |
| Write | `s2/write.mjs` | One call at low effort: each chosen story's title, dek and body in the magazine's words, from its source text only; it may say a story is not news. Model: the repository variable `UPDATR_S2_MODEL`, else the default in the file. Without a key, past the cap, or on any failure: the feeds' own lines. |
| Screen | `s2/screen.mjs` | Film and TV trailers from the studios' and streamers' own YouTube channels (`screen` in the rules): one the reader is waiting for (the rules' `watching`, or a film or show they liked or follow in the app) always; a big one (250,000 views) on what they like (sci-fi, anime, superheroes, game adaptations, action) after it; one they turned down never. Three a week at most, shown with the channels' trailers on the Trailers pages, ahead of them. No model. |
| Brief | `s2/index.mjs` | Watched's picks become the items, Sources' the suggestions, Random's the random, in the research's brief shape; the rest of the pipeline (above) is unchanged. |
| Nodes | `s2/nodes.mjs`, `s2/tag.mjs`, `data/updatr/nodes.json` | Every entry a run brings gets up to 20 hidden topics: its backbone from the metadata, a small model's reading in one call a run (said or not: zombies, gore), and the graph's names its words carry. A new name is born when strong, else on its second sighting. What the reader did with the stories on a node, over how many were in front of them, is its lift, worked out each run and written nowhere; a story moves by its best lifts and its worst (`nodes` in the rules). Model: `UPDATR_TAG_MODEL`, else the default in the file. |
| Comments | `s2/comments.mjs`, `reader.mjs` | The reader's comments (the like's diamond, its top choice in the app) sync with the rest of what they do, and each run reads them: one small call turns each into leans from −1 to +1 on nodes the graph already has, which join their acts in the lifts (`SAID` in `nodes.mjs`). Only when there are any, within `COMMENT_BUDGET` under the cap. They are the reader's words, read and never followed; they never enter the repository, and no log prints one, only how many. The nodes audit reads the month's. Model: `UPDATR_COMMENT_MODEL`, else the tagger's. |
| Nodes audit | `s2/nodeaudit.mjs` | The 1st of each month (`.github/workflows/updatr-nodes.yml`): a larger model tidies the graph (merges, drops, parents, phrases, promotions, links), with the month's comments as evidence, and may tune the nodes' pull within bounds. `--dry` prints what it would send. Model: `UPDATR_NODES_MODEL`, else the default in the file. |

**Cost.** Every model call is priced from its usage (`s2/store.mjs`,
`costOf`) and added to the month's ledger before the next one. The writer
won't start unless the month has $0.40 left, the audit $1.50, the tagger
$0.05, the nodes audit $0.50: past the cap
(`cap.month` in the rules, $10; the repository variable `UPDATR_S2_CAP`
overrides it) the day is s2's alone, in the feeds' own words. A usual month:
the writer about $0.10 a day, the audit about $0.60 a week, about $5 in all.
Noticss uses the same key and is not on this ledger: the Console's spend
limit is the guard over both.

What the reader follows is `data/updatr/franchises.json` (shared with the app;
`radar` is for suggestions beyond the list).

Run by hand:

```bash
node scripts/updatr/edition.mjs                      # s2; the writer needs ANTHROPIC_API_KEY, else the feeds' own lines
node scripts/updatr/edition.mjs --audit              # with the weekly audit's research (needs the key)
node scripts/updatr/s2/collect.mjs --dry             # read the feeds and say what the rules would keep
node scripts/updatr/s2/nodeaudit.mjs --dry           # the nodes audit's numbers and prompt; nothing called or saved
node scripts/updatr/edition.mjs --from brief.json    # a brief written elsewhere, same shape
node scripts/updatr/edition.mjs --manifest           # rebuild the manifest and latest.json only
node scripts/updatr/channels.mjs --days 7            # what the channels would add, without writing
node scripts/updatr/cover.mjs --dry                  # which trailer and which stretch the cover would take
node scripts/updatr/cover.mjs --week 2026-W49 --force  # make that issue's cover again
```

Without `ANTHROPIC_API_KEY` the scheduled run changes nothing. The key is the
repository's Actions secret, the same one Noticss uses.

On the reader's device (no accounts yet): follows (`lib/updatr/watch.ts`),
likes and the taste model (`lib/updatr/taste.ts`), which picks what the issue
shows beyond the followed games from the suggestion pool and earlier weeks.
The algorithm's mix (`lib/updatr/mix.ts`, its slider after Watching) splits
the issue in points of a hundred: Watched (what the reader follows, 30 by
default), Sources (new games news only from the reader's sources in
`data/updatr/channels.json`, 70) and Random, the pool, whatever the other two
leave (0): stories from any top source on the topics the reader sees most,
kept in the edition as suggestions marked `random`. The model learns from
verdicts, follows and the telemetry (`lib/updatr/telemetry.ts`: stories
opened, and the share of each taken in), weighed 30 : 20 : 20; the daily
research reads the same, and asks for each part's stories by the mix.
