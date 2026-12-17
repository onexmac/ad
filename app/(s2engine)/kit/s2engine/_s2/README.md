# s2, in one folder

Every file of Updatr's s2 engine, copied here so its structure can be read in one place, next to the drawing that
explains it ([/kit/s2engine](https://magi0s.vercel.app/kit/s2engine)). **A copy to read, not to run:** nothing
imports it, nothing runs it, and a change made here does nothing. The real files are where the links point; they
can't all live in one folder (Next.js serves routes only from `app/`, GitHub reads workflows only from
`.github/workflows`, Vercel reads its crons only from `vercel.json`).

Copied from commit `2623968` on 2026-12-17. After a change to s2, refresh it with
`node scripts/s2engine/mirror.mjs`; `--check` says whether it is stale.

The route a story takes (the drawing's SHT 01): A feeds → B collect → C gate → D store → E pick → F write →
G edition → H magi0s → I taste, and back to E. The last column names the station or sheet.

## rules/

What s2 decides by. To change a rule, change the real file (not this copy), never a prompt.

| File | Lines | Real place | What it does | Drawing |
| :--- | ---: | :--- | :--- | :--- |
| [`s2.json`](rules/s2.json) | 278 | [`data/updatr/s2.json`](../../../../../data/updatr/s2.json) | The rules, as data: feeds, followed games, drops, signals, kinds, run size, fill, cap, nodes | SHT 03, every threshold |
| [`nodes.json`](rules/nodes.json) | 13527 | [`data/updatr/nodes.json`](../../../../../data/updatr/nodes.json) | The nodes' graph: names, kinds, parents, links, phrases; never a taste | SHT 03, NODES |

## engine/

The engine itself (scripts/updatr/s2/): no network but the feeds, no model but the writer, the dates, the tagger and the month's nodes audit.

| File | Lines | Real place | What it does | Drawing |
| :--- | ---: | :--- | :--- | :--- |
| [`feeds.mjs`](engine/feeds.mjs) | 240 | [`scripts/updatr/s2/feeds.mjs`](../../../../../scripts/updatr/s2/feeds.mjs) | Reads RSS, Atom and Steam news into one shape | A FEEDS |
| [`collect.mjs`](engine/collect.mjs) | 58 | [`scripts/updatr/s2/collect.mjs`](../../../../../scripts/updatr/s2/collect.mjs) | The collector run: read, gates 01–04, keep in the store | B COLLECT |
| [`store.mjs`](engine/store.mjs) | 152 | [`scripts/updatr/s2/store.mjs`](../../../../../scripts/updatr/s2/store.mjs) | The store from a run: the route, a folder or none; prices; the cap | D STORE, SHT 04 |
| [`rules.mjs`](engine/rules.mjs) | 677 | [`scripts/updatr/s2/rules.mjs`](../../../../../scripts/updatr/s2/rules.mjs) | Classify, drop, dedupe, rank, room by the mix, fill: the picks | E PICK, SHT 03 |
| [`index.mjs`](engine/index.mjs) | 114 | [`scripts/updatr/s2/index.mjs`](../../../../../scripts/updatr/s2/index.mjs) | One run's brief: stored ∪ read now → pick → entries → write | E PICK |
| [`write.mjs`](engine/write.mjs) | 143 | [`scripts/updatr/s2/write.mjs`](../../../../../scripts/updatr/s2/write.mjs) | The writer: words the picks, within the cap | F WRITE |
| [`dates.mjs`](engine/dates.mjs) | 458 | [`scripts/updatr/s2/dates.mjs`](../../../../../scripts/updatr/s2/dates.mjs) | A followed game's poster gets its day | F DATES |
| [`about.mjs`](engine/about.mjs) | 248 | [`scripts/updatr/s2/about.mjs`](../../../../../scripts/updatr/s2/about.mjs) | A trailer gets its about (a game, movie or TV show about what, and what is different); a magazine's video, a summary of what it says | F WRITE |
| [`fill.mjs`](engine/fill.mjs) | 141 | [`scripts/updatr/s2/fill.mjs`](../../../../../scripts/updatr/s2/fill.mjs) | A game's Steam post filled from the press: what outlets add, their pages, their photos after Steam's | not drawn yet |
| [`screen.mjs`](engine/screen.mjs) | 153 | [`scripts/updatr/s2/screen.mjs`](../../../../../scripts/updatr/s2/screen.mjs) | Film and TV trailers from the studios' channels, by the same rules | SHT 03, SCREEN |
| [`magz.mjs`](engine/magz.mjs) | 921 | [`scripts/updatr/s2/magz.mjs`](../../../../../scripts/updatr/s2/magz.mjs) | The magazines' pieces for Featured, in turn, in their own words; the explainers in places of their own; every story's page photos | SHT 03, MAGAZINES |
| [`shoots.mjs`](engine/shoots.mjs) | 298 | [`scripts/updatr/s2/shoots.mjs`](../../../../../scripts/updatr/s2/shoots.mjs) | The magazines' photoshoots, told by their pages' photos | SHT 03, PHOTOSHOOTS |
| [`nodes.mjs`](engine/nodes.mjs) | 425 | [`scripts/updatr/s2/nodes.mjs`](../../../../../scripts/updatr/s2/nodes.mjs) | The nodes: a story's hidden topics, the graph's growth, your lift on each | SHT 03, NODES; E PICK |
| [`tag.mjs`](engine/tag.mjs) | 189 | [`scripts/updatr/s2/tag.mjs`](../../../../../scripts/updatr/s2/tag.mjs) | The tagger: up to 20 nodes for each new entry, in one small call a run | F TAG, SHT 03, NODES |
| [`comments.mjs`](engine/comments.mjs) | 142 | [`scripts/updatr/s2/comments.mjs`](../../../../../scripts/updatr/s2/comments.mjs) | The comment reader: your comments as leans on nodes, in one small call a run when there are any | SHT 03, NODES (N7); SHT 04, gates |
| [`nodeaudit.mjs`](engine/nodeaudit.mjs) | 447 | [`scripts/updatr/s2/nodeaudit.mjs`](../../../../../scripts/updatr/s2/nodeaudit.mjs) | The month's audit of the graph, and the nodes' tuning | F NODES, SHT 03, NODES |

## server/

What runs on Vercel: the store's route, the clock's route, and what they lean on.

| File | Lines | Real place | What it does | Drawing |
| :--- | ---: | :--- | :--- | :--- |
| [`store-route.ts`](server/store-route.ts) | 123 | [`app/(updatr)/kit/updatr/s2/route.ts`](../../../../../app/%28updatr%29/kit/updatr/s2/route.ts) | The store's door on Vercel: stories, ledger, log, on Redis | C GATE, D STORE |
| [`cron-route.ts`](server/cron-route.ts) | 96 | [`app/(updatr)/kit/updatr/cron/[run]/route.ts`](../../../../../app/%28updatr%29/kit/updatr/cron/%5Brun%5D/route.ts) | The clock: Vercel's cron starts each run on the minute | E CLOCK |
| [`oidc.ts`](server/oidc.ts) | 74 | [`lib/updatr/oidc.ts`](../../../../../lib/updatr/oidc.ts) | Checks that a call is this repository's run on main | C GATE |
| [`kv.ts`](server/kv.ts) | 46 | [`lib/kv.ts`](../../../../../lib/kv.ts) | The portal's Redis (Upstash) | D STORE |

## clock/

Who starts what, and when.

| File | Lines | Real place | What it does | Drawing |
| :--- | ---: | :--- | :--- | :--- |
| [`vercel.json`](clock/vercel.json) | 10 | [`vercel.json`](../../../../../vercel.json) | The cron table: the three editions and the collector | E CLOCK, B |
| [`updatr-s2.yml`](clock/updatr-s2.yml) | 45 | [`.github/workflows/updatr-s2.yml`](../../../../../.github/workflows/updatr-s2.yml) | The collector's workflow (GitHub's schedule as backup) | B COLLECT |
| [`updatr.yml`](clock/updatr.yml) | 231 | [`.github/workflows/updatr.yml`](../../../../../.github/workflows/updatr.yml) | The edition's workflow: morning, refresh, full; due | E, G EDITION |
| [`updatr-clock.yml`](clock/updatr-clock.yml) | 97 | [`.github/workflows/updatr-clock.yml`](../../../../../.github/workflows/updatr-clock.yml) | The clock inside GitHub: waits, starts the edition and the collector on their hour, starts the next clock | E CLOCK |
| [`updatr-nodes.yml`](clock/updatr-nodes.yml) | 77 | [`.github/workflows/updatr-nodes.yml`](../../../../../.github/workflows/updatr-nodes.yml) | The nodes audit's workflow: the 1st of each month | F NODES |

## around/

Outside s2: what takes its picks, and what it reads.

| File | Lines | Real place | What it does | Drawing |
| :--- | ---: | :--- | :--- | :--- |
| [`edition.mjs`](around/edition.mjs) | 813 | [`scripts/updatr/edition.mjs`](../../../../../scripts/updatr/edition.mjs) | Takes s2's brief and makes the week's issue | G EDITION |
| [`generate.mjs`](around/generate.mjs) | 198 | [`scripts/updatr/generate.mjs`](../../../../../scripts/updatr/generate.mjs) | The audit, by hand only since 16 Dec | F MON |
| [`schema.mjs`](around/schema.mjs) | 314 | [`scripts/updatr/schema.mjs`](../../../../../scripts/updatr/schema.mjs) | The shape of a brief and an entry | G |
| [`reader.mjs`](around/reader.mjs) | 122 | [`scripts/updatr/reader.mjs`](../../../../../scripts/updatr/reader.mjs) | The reader's mix and taste, read by the run | I TASTE |
| [`channels.mjs`](around/channels.mjs) | 642 | [`scripts/updatr/channels.mjs`](../../../../../scripts/updatr/channels.mjs) | Game trailers from YouTube channels | G |
| [`ledger.mjs`](around/ledger.mjs) | 201 | [`scripts/updatr/ledger.mjs`](../../../../../scripts/updatr/ledger.mjs) | Everything shown, and the one check new posts pass: no repeat, whatever lane brings it | not drawn yet |
| [`video.mjs`](around/video.mjs) | 100 | [`scripts/updatr/video.mjs`](../../../../../scripts/updatr/video.mjs) | Checks a video plays | G |
| [`tells.mjs`](around/tells.mjs) | 170 | [`lib/updatr/tells.mjs`](../../../../../lib/updatr/tells.mjs) | One thing, once: a video a story tells is the story's; two uploads of one video are one | G |
| [`layout.mjs`](around/layout.mjs) | 507 | [`lib/updatr/layout.mjs`](../../../../../lib/updatr/layout.mjs) | The layout: which page each story gets and the order they run in, most deliberate, some chance | not drawn yet |
| [`window.mjs`](around/window.mjs) | 123 | [`lib/updatr/window.mjs`](../../../../../lib/updatr/window.mjs) | A release window a story states ("in Spring 2027"): a followed entry's ETA by rule, before any query | F DATES |
| [`isbn.mjs`](around/isbn.mjs) | 30 | [`lib/updatr/isbn.mjs`](../../../../../lib/updatr/isbn.mjs) | A book's Amazon page from the ISBN its cover's file is named by; the app reads it off covers the run gave no link | not drawn yet |
| [`standin.mjs`](around/standin.mjs) | 138 | [`scripts/updatr/standin.mjs`](../../../../../scripts/updatr/standin.mjs) | A picture by topic for a story whose pages had none | SHT 03, STAND-INS |
| [`photocheck.mjs`](around/photocheck.mjs) | 208 | [`scripts/updatr/photocheck.mjs`](../../../../../scripts/updatr/photocheck.mjs) | Every picture checked; no photo, no place | SHT 03, STAND-INS |
| [`faces.mjs`](around/faces.mjs) | 146 | [`scripts/updatr/faces.mjs`](../../../../../scripts/updatr/faces.mjs) | Where each picture is held when its box crops it: by its faces, else a tall one from its top | not drawn yet |
| [`faces.py`](around/faces.py) | 106 | [`scripts/updatr/faces.py`](../../../../../scripts/updatr/faces.py) | Finds the faces in the run's pictures, on the runner (OpenCV's YuNet) | not drawn yet |
