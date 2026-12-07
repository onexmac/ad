# Updatr editions

One edition a week (Nº = ISO week), updated every day by
`.github/workflows/updatr.yml` (07:23 in Costa Rica) and committed to `main`,
which deploys it. The same system as Noticss (`scripts/noticss/`), shaped for
releases instead of storylines.

| Step | File | What it does |
|---|---|---|
| Brief | `generate.mjs` | Researches the followed franchises with web search, then writes the brief as structured output: 6–14 entries for the week and 8–14 suggestions: plain video games news beyond the list, about as many as the entries. Default model `claude-opus-5-5`; the repository variable `UPDATR_MODEL` changes it. |
| Tidy | `schema.mjs` | Unique, slugged ids; importance 1–3; no suggestion repeating an entry. An entry keeps its id across days and weeks, which is how a followed release is found again. Release dates only when a source gives them. |
| Merge | `edition.mjs` | Same id: the story moved on, replace it (keeping its photo). New id: add it. Suggestions keep the newest 28. |
| Trailers | `channels.mjs` | The week's trailers from the YouTube channels in `data/updatr/channels.json` (IGN, Xbox, Nintendo, PlayStation, GameTrailers, Indie Games Hub), read from each channel's public feed (no key, no model). The same trailer on several channels is told by its title without the channel's dressing and shown once; whose upload shows goes in turns (the channel the week has shown least, a draw between equals), so no channel is favoured. A trailer on one channel only needs 100,000 views (a smaller channel's own `bar`: 10,000 for the last two); one a story already carries is not added. To add a channel, add its id and name to that file. They are kept with the suggestions, marked `reel` (ids `trl-…`), ten a week at most and counted apart from the 28; the app shows them on the Trailers pages only, outside the two halves. |
| Videos | `video.mjs` | An entry's YouTube URL is kept only if YouTube answers for it (oEmbed); an entry sourced from a YouTube page has that page's video. |
| Photos | `edition.mjs` | The share image (og:image) of each entry's source page, via Noticss's `shareImage`, linked, not copied. Generic share cards are dropped. |
| Cover | `cover.mjs` | The issue's cover clip, made once an issue with ffmpeg (no model): a few seconds of a followed game's newest trailer on its Steam store page (`steam` in `data/updatr/franchises.json`), slowed and swung forth and back like a pendulum, tall, in black and white, about 1 MB. The stretch is one with no cut in it, lit and moving steadily; the entry the trailer is of leads the issue. Written to `public/kit/updatr/covers/<year>-W<week>.mp4` and `.jpg` and named in the edition as `cover`. YouTube is not a source: it refuses a server. An issue without one shows the cover story's picture. |
| Write | `edition.mjs` | `data/updatr/<year>-W<week>.json`, checked against the schema; the manifest `data/updatr/index.ts` (the newest 12); and `public/kit/updatr/latest.json`, which the app fetches when the reader pulls past the bottom of the issue. |

What the reader follows is `data/updatr/franchises.json` (shared with the app;
`radar` is for suggestions beyond the list).

Run by hand:

```bash
node scripts/updatr/edition.mjs                      # needs ANTHROPIC_API_KEY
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
