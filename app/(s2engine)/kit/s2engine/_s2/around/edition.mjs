#!/usr/bin/env node
/**
 * Updatr: makes (or updates) the week's edition and hands it to the app.
 *
 *   node scripts/updatr/edition.mjs                 update this week's edition by the s2 engine's rules
 *   node scripts/updatr/edition.mjs --audit         the same, with the weekly audit's research on top
 *   node scripts/updatr/edition.mjs --from b.json   use a brief written elsewhere (same shape as the model's)
 *   node scripts/updatr/edition.mjs --manifest      only prune (16 days) and rebuild the list the app loads
 *   node scripts/updatr/edition.mjs --edition refresh|full   the day's later editions (below)
 *
 * Three editions a day (Marcos, 8 Dec: "Daily let's do it at 6am. And have a
 * refreshed edition at 1pm (only rotates interacted articles (tapping to
 * expand counts)), full edition has more pages and it's both editions at it
 * goes live at 7pm (that's the one that is saved at the archive)"), run by
 * .github/workflows/updatr.yml so each is live by its hour:
 *
 *   morning  6 am (the default): the day's stories added, the trailers and
 *            Shorts, the posters; Mondays, the weekly audit on top.
 *   refresh  1 pm: the stories the reader saw (opened, expanded or
 *            judged: the sync's digest, reader.mjs) rotate, and at least
 *            REFRESH_SHARE of the day's, the least important next. Each is marked
 *            `away` (out of the live issue: lib/updatr/editions.ts) and new
 *            ones take their places, no more than it rotated out of each
 *            part; nothing else moves (trailers, Shorts, posters, cover).
 *   full     7 pm: both editions, the rotated ones back with what replaced
 *            them, and new ones up to the full edition's size (64 stories
 *            to the morning's 36: perRun in data/updatr/s2.json), more
 *            trailers and Shorts (FULL): more pages.
 *            The file as it stands then is what the archive (the calendar of
 *            past editions) keeps.
 *
 * A refresh on a day that has no edition yet (the morning's run never came)
 * makes the morning's instead: there is nothing of the day's to rotate.
 *
 * Options: --date YYYY-MM-DD (default: today in Costa Rica), --days N (how far
 * back to search; default 2 when the week already has an edition, else 7),
 * --no-channels (leave the channels' trailers as the edition has them),
 * --no-cover (leave the cover as the edition has it), --due (an automatic
 * start, the portal's cron or GitHub's schedule: stop when this edition, or a
 * later one of the day, is already made, so whichever arrives second does
 * nothing).
 *
 * The brief is the s2 engine's (scripts/updatr/s2/): stories read from news
 * feeds and chosen by rule (data/updatr/s2.json), put into words by a model
 * within a monthly cap, or in the feeds' own lines past it. Once a week the
 * audit (scripts/updatr/generate.mjs, a web search) adds what feeds can't:
 * the followed games' news s2 missed, the posters, Film, Books and TV. Film
 * and TV trailers come from the studios' channels by s2's rules (s2/screen.mjs);
 * the magazines' pieces, for the Featured pages, from their feeds (s2/magz.mjs).
 *
 * Steps: the brief (s2 and the audit, or --from) → tidy → merge into the week's
 * file (same id: the story moved on, replace it; new id: add it) → the
 * channels' trailers, each once (scripts/updatr/channels.mjs) → photos,
 * checked and held by their faces (photocheck.mjs, faces.mjs)
 * → the cover's clip, once a day (scripts/updatr/cover.mjs)
 * → data/updatr/<year>-W<week>.json, checked against the schema → the
 * prune (nothing older than 16 days, prune() below) → the
 * manifest (data/updatr/index.ts) and public/kit/updatr/latest.json, which
 * the app checks when the reader pulls past the bottom of the issue.
 * Run daily by .github/workflows/updatr.yml.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Brief, Edition, FRANCHISES, store, tidy } from "./schema.mjs";
import { shareImage } from "../noticss/shots.mjs";
import { checkVideo, parseYouTube } from "./video.mjs";
import { CHANNELS, REVEALS, SHORTS, TRAILERS, channelShorts, channelTrailers, isReel, isShort, readUploads } from "./channels.mjs";
import { posterVideos } from "./posters.mjs";
import { readerTaste } from "./reader.mjs";
import { coverName, coverNames, hasCover, makeCover, nameIn, pruneCovers } from "./cover.mjs";
import { RULES, s2Brief } from "./s2/index.mjs";
import { capOf, costOf, openStore } from "./s2/store.mjs";
import { isScreen, sameFilm, screenTrailers } from "./s2/screen.mjs";
import { isMagz as isMagazine, magzArticles, stillOn, withPagePhotos } from "./s2/magz.mjs";
import { isShoot, shootPieces } from "./s2/shoots.mjs";
import { standIns } from "./standin.mjs";
import { checkPhotos, photoChecker } from "./photocheck.mjs";
import { withFocus } from "./faces.mjs";
import { affinity, backboneOf, loadNodes, matchIn, saveNodes, seed } from "./s2/nodes.mjs";
import { tagEntries } from "./s2/tag.mjs";
import { readComments } from "./s2/comments.mjs";
// The magazines' two lanes (Featured's articles, the Photoshoots), apart from the games' everywhere.
const isMagz = (e) => isMagazine(e) || isShoot(e);
import { datePosters, dateWatched } from "./s2/dates.mjs";
import { aboutPieces, aboutTrailers, aboutVideos } from "./s2/about.mjs";
import { fillStories } from "./s2/fill.mjs";
import { fold, namesOf } from "../../lib/updatr/tells.mjs";
import { gate, loadLedger, remember, saveLedger } from "./ledger.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const DATA = path.join(ROOT, "data/updatr");
const LATEST = path.join(ROOT, "public/kit/updatr/latest.json");
/** How many weekly editions the app carries. */
const KEEP = 12;
/** No edition is kept older than this many days (Marcos, 11 Dec: "we are not going to keep any edition older than 16 days. Routine that"). */
const KEEP_DAYS = 16;
/** How many suggestions a week keeps (newest first): enough for a whole morning's edition from Sources, on a day the others come up short (perRun in data/updatr/s2.json: 36, the full run's 64). The channels' trailers are counted apart (channels.mjs). */
const POOL = 48;
/** How many of Random's a week keeps (newest first): from any top source, on the reader's topics (lib/updatr/mix.ts). */
const RANDOM_POOL = 36;
/** The day's editions (above). */
const EDITIONS = ["morning", "refresh", "full"];
/** The share of the day's stories a refresh rotates at least, seen or not (Marcos, 9 Dec: "Remove at least 30%"). */
const REFRESH_SHARE = 0.3;
/** The full edition keeps this many times the trailers, Shorts and suggestions a morning does (its stories: perRun in data/updatr/s2.json). */
const FULL = 1.5;

const arg = (name) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : undefined;
};
const flag = (name) => process.argv.includes(`--${name}`);

/** Costa Rica runs on UTC-6 all year. */
const crToday = () => new Date(Date.now() - 6 * 3600 * 1000).toISOString().slice(0, 10);

/** ISO week and its year for a YYYY-MM-DD. */
function isoWeek(iso) {
  const d = new Date(`${iso}T12:00:00Z`);
  const day = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - day + 3);
  const year = d.getUTCFullYear();
  const jan4 = new Date(Date.UTC(year, 0, 4));
  const week = 1 + Math.round(((d - jan4) / 86400000 - 3 + ((jan4.getUTCDay() + 6) % 7)) / 7);
  return { year, week };
}

const FILE = /^(\d{4})-W(\d{2})\.json$/;
const fileOf = (year, week) => `${year}-W${String(week).padStart(2, "0")}.json`;

/** Every edition on disk, newest first. */
async function onDisk() {
  const files = (await fs.readdir(DATA)).filter((f) => FILE.test(f));
  const list = await Promise.all(
    files.map(async (file) => ({ file, raw: JSON.parse(await fs.readFile(path.join(DATA, file), "utf8")) })),
  );
  return list.sort((a, b) => b.raw.year - a.raw.year || b.raw.week - a.raw.week);
}

/**
 * The routine (every run, and --manifest): nothing older than KEEP_DAYS stays.
 * A week last written before the line goes whole, its cover with it (below);
 * in a week the line crosses, the stories, trailers and Shorts that came
 * before it (Stored.added) go and the rest stays. A week written before the
 * stamp has no days of its own and goes by its last one.
 */
async function prune() {
  const cutoff = new Date(Date.parse(`${crToday()}T12:00:00Z`) - KEEP_DAYS * 86400000).toISOString().slice(0, 10);
  for (const { file, raw } of await onDisk()) {
    if (!raw.date || raw.date < cutoff) {
      await fs.rm(path.join(DATA, file));
      console.log(`prune: ${file} (last written ${raw.date ?? "?"}) is older than ${KEEP_DAYS} days, gone`);
      continue;
    }
    let cut = 0;
    for (const key of ["items", "suggestions"]) {
      if (!Array.isArray(raw[key])) continue;
      const kept = raw[key].filter((e) => !e.added || e.added >= cutoff);
      cut += raw[key].length - kept.length;
      raw[key] = kept;
    }
    if (cut) {
      await fs.writeFile(path.join(DATA, file), JSON.stringify(raw, null, 2) + "\n");
      console.log(`prune: ${file}, ${cut} entries from before ${cutoff} gone`);
    }
  }
}

async function writeManifest() {
  await prune();
  const list = (await onDisk()).slice(0, KEEP);
  const body = `// Written by scripts/updatr/edition.mjs: the editions the app carries, newest first.
// Do not edit by hand; run \`node scripts/updatr/edition.mjs --manifest\`.
${list.map((e, i) => `import e${i} from "./${e.file}";`).join("\n")}

export const rawEditions = [${list.map((_, i) => `e${i}`).join(", ")}];
`;
  await fs.writeFile(path.join(DATA, "index.ts"), body);
  // A cover's clip goes when no edition the app carries shows it.
  pruneCovers(new Set(list.flatMap((e) => coverNames(e.raw))));
  if (list[0]) {
    await fs.mkdir(path.dirname(LATEST), { recursive: true });
    await fs.writeFile(LATEST, JSON.stringify(list[0].raw) + "\n");
  }
  console.log(`manifest: ${list.length} editions (${list.map((e) => e.file).join(", ")}); latest.json → ${list[0]?.file ?? "none"}`);
}

/** Runs `fn` over `items`, `n` at a time. */
async function pool(items, n, fn) {
  const out = [];
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(n, items.length) }, async () => {
      while (i < items.length) {
        const k = i++;
        out[k] = await fn(items[k]);
      }
    }),
  );
  return out;
}

/**
 * A photo for each entry that has none: the share image of its source page,
 * or else of the first of its other pages (`also`) that has one. Linked, not
 * copied (the repository is public). A site's generic card (one image on three
 * or more pages, or named like a logo) is not a photo and is passed over.
 */
async function attachShots(entries) {
  const pagesOf = (e) => [e.url, ...(e.also ?? [])].filter(Boolean);
  const want = [...new Set(entries.filter((e) => !e.image).flatMap(pagesOf))];
  const found = await pool(want, 6, shareImage);
  const uses = new Map();
  for (const im of found) if (im) uses.set(im, (uses.get(im) ?? 0) + 1);
  const generic = (im) => !im || uses.get(im) >= 3 || /logo|favicon|placeholder|default[-_]?(share|image|og)/i.test(im);
  const byUrl = new Map(want.map((u, i) => [u, generic(found[i]) ? null : found[i]]));
  // A picture another entry already has is not this entry's picture (a studio's
  // news pages often share one share image): look on its other pages instead.
  const inUse = new Set(entries.map((e) => e.image).filter(Boolean));
  let fromOther = 0;
  const out = entries.map((e) => {
    if (e.image) return e;
    const pages = pagesOf(e);
    const hit = pages.find((u) => byUrl.get(u) && !inUse.has(byUrl.get(u)));
    if (!hit) return e;
    if (hit !== e.url) fromOther++;
    inUse.add(byUrl.get(hit));
    return { ...e, image: byUrl.get(hit) };
  });
  console.log(`photos: ${out.filter((e) => e.image).length} of ${entries.length} entries (${fromOther} from another page on the story), ${want.length} pages read`);
  return out;
}

/**
 * Each entry's video, checked against YouTube: a URL becomes what YouTube says
 * it is (id, video or Short, title, channel, a still), or is dropped. An entry
 * with a video and no photo takes the video's still as its picture. An entry
 * sourced from a YouTube page has that page's video.
 */
/**
 * The new content comes only from the reader's sources (Marcos, 7 Dec: "70
 * new content (only from the selected sources)"): the channels they named
 * (data/updatr/channels.json), as their sites' pages or their channels'
 * videos. A story from anywhere else is dropped.
 */
const SITES = CHANNELS.flatMap((c) => c.sites ?? []);
const hostOf = (url) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
};
function fromSources(e) {
  const host = hostOf(e.url ?? "");
  if (SITES.some((s) => host === s || host.endsWith(`.${s}`))) return true;
  // A video page: the channel YouTube names for it (Nintendo's is "Nintendo of America").
  const by = (e.video?.by ?? "").toLowerCase();
  return !!parseYouTube(e.url ?? "") && CHANNELS.some((c) => by.startsWith(c.name.toLowerCase()));
}

async function attachVideos(list) {
  // A story whose source page is the video itself carries that video.
  const entries = list.map((e) => (e.video == null && e.url && parseYouTube(e.url) ? { ...e, video: e.url } : e));
  const urls = [...new Set(entries.map((e) => e.video).filter((v) => typeof v === "string"))];
  const checked = new Map(await Promise.all(urls.map(async (u) => [u, await checkVideo(u)])));
  let kept = 0;
  const out = entries.map((e) => {
    if (typeof e.video !== "string") return e;
    const video = checked.get(e.video);
    const rest = { ...e };
    delete rest.video;
    if (!video) return rest;
    kept++;
    return { ...rest, video, image: rest.image ?? video.thumb ?? null };
  });
  if (urls.length) console.log(`videos: ${kept} of ${urls.length} check out on YouTube`);
  return out;
}

/**
 * The posters at the top: today's word on each game's next season or update
 * over the edition's, game by game (a game the research said nothing about
 * keeps its poster). A poster keeps its picture while its season stays the
 * same; a new one takes the share image of its page or of its other pages,
 * never one an entry already shows, and else keeps the game's last picture.
 */
async function nextUp(fresh, old, entries) {
  const before = new Map(old.map((n) => [n.franchise, n]));
  const inUse = new Set(entries.map((e) => e.image).filter(Boolean));
  const out = new Map(before);
  for (const n of fresh) {
    const prev = before.get(n.franchise);
    let image = prev && prev.label === n.label ? prev.image : undefined;
    if (!image) {
      for (const u of [n.url, ...n.also].filter(Boolean)) {
        const im = await shareImage(u);
        if (im && !inUse.has(im) && !/logo|favicon|placeholder/i.test(im)) {
          image = im;
          break;
        }
      }
    }
    image ??= prev?.image;
    const stored = { franchise: n.franchise, label: n.label, state: n.state, source: n.source };
    for (const k of ["name", "at", "window", "now", "url"]) if (n[k]) stored[k] = n[k];
    // The other pages its date was read from, its video (posters.mjs) and the rest of its sources ride along.
    if (n.also?.length) stored.also = n.also;
    if (prev && prev.label === n.label && prev.video) stored.video = prev.video;
    if (image) stored.image = image;
    // The last story the game's poster was told of (s2/dates.mjs), kept through the audit's posters.
    const asked = n.asked ?? prev?.asked;
    if (asked) stored.asked = asked;
    out.set(n.franchise, stored);
  }
  const list = [...out.values()];
  console.log(`next up: ${list.map((n) => `${n.franchise} ${n.label} (${n.state}${n.at ? ` ${n.at}` : n.window ? ` ${n.window}` : ""})`).join("; ") || "none"}`);
  return list;
}

/**
 * New entries over old ones by id (a photo already found is kept), newest
 * first, `cap` at most. What is out of the issue (`aside`: rotated out,
 * away) is kept beside it and never counts: counted, a refresh's eight new
 * stories pushed eight live ones off the end (9 Dec: 8 out, 8 in, 19 left of 25).
 */
function merge(old, fresh, cap = Infinity, aside = (e) => !!e.away) {
  const prev = new Map(old.map((e) => [e.id, e]));
  const ids = new Set(fresh.map((e) => e.id));
  const merged = fresh.map((e) => ({ ...e, image: e.image ?? prev.get(e.id)?.image ?? null, video: e.video ?? prev.get(e.id)?.video ?? null }));
  const all = [...merged, ...old.filter((e) => !ids.has(e.id))];
  let n = 0;
  return all.filter((e) => aside(e) || n++ < cap);
}

/** A day's news came out after `since` (a time), when it has a day at all: an undated estimate is never news. */
export const newSince = (day, since) => typeof day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(day) && Date.parse(`${day}T23:59:59-06:00`) > since;

/**
 * The weekly audit: the model's research, smaller (generate.mjs, audit), when
 * the month's ledger has room for it. Each call's cost goes on the ledger as
 * it comes. Any reason not to run, or a failure, and the day is s2's alone.
 */
async function runAudit(ctx) {
  if (!process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_AUTH_TOKEN) {
    console.log("audit: no ANTHROPIC_API_KEY, skipped");
    return null;
  }
  const store = await openStore();
  if (store.kind === "none") {
    console.log("audit: no ledger to count against, skipped");
    return null;
  }
  const cap = capOf(RULES);
  const { generate, AUDIT_BUDGET } = await import("./generate.mjs");
  try {
    const spent = await store.spent();
    if (spent + AUDIT_BUDGET > cap) {
      console.log(`audit: month at $${spent.toFixed(2)} of $${cap}, skipped`);
      return null;
    }
    let cost = 0;
    const charge = async (message) => {
      const c = costOf(message.model, message.usage);
      cost += c;
      await store.charge(c, "audit").catch(() => {});
    };
    const brief = await generate({ ...ctx, audit: true, charge });
    console.log(`audit: ${brief.items.length} stories, ${brief.next.length} posters; $${cost.toFixed(3)}`);
    return brief;
  } catch (err) {
    console.warn(`audit: failed (${err instanceof Error ? err.message : err}); s2 alone today`);
    return null;
  }
}

async function main() {
  if (flag("manifest")) return writeManifest();

  let run = arg("edition") || "morning";
  if (!EDITIONS.includes(run)) throw new Error(`--edition: one of ${EDITIONS.join(", ")}`);
  // The full edition's sections run to half as many pages again (FULL in
  // lib/updatr/issue.ts), so it keeps as many more stories, trailers (pages of
  // five) to fill them (Shorts and reveals have no limit); the next morning's run is
  // back to a morning's.
  const full = run === "full";
  const pages = (n, page = 1) => (full ? Math.ceil((n / page) * FULL) * page : n);
  const most = { pool: pages(POOL), random: pages(RANDOM_POOL), trailers: pages(TRAILERS, 5), shorts: pages(SHORTS, 4), reveals: pages(REVEALS) };
  const date = arg("date") || crToday();
  const { year, week } = isoWeek(date);
  const file = fileOf(year, week);
  const label = `issue Nº${week} (${year})`;

  const before = await onDisk();
  const current = before.find((e) => e.file === file)?.raw ?? null;
  const previous = before.find((e) => e.file !== file)?.raw ?? null;
  // Today's editions so far: the issue's last run, if it was today's (an issue
  // from before the three runs has none: a morning's).
  const made = current?.date === date ? EDITIONS.indexOf(current.run ?? "morning") : -1;
  if (flag("due") && made >= EDITIONS.indexOf(run)) {
    return console.log(`${run}: ${label} already has today's ${EDITIONS[made]} edition; nothing to do`);
  }
  if (run === "refresh" && made < 0) {
    console.log(`refresh: ${label} has no edition today yet, so this run makes the morning's`);
    run = "morning";
  }
  const refresh = run === "refresh";
  const days = Number(arg("days") || (current ? 2 : 7));
  // When last week's issue last ran: what came out before it was that issue's to show, never new in this one.
  const since = Date.parse(previous?.updatedAt ?? "") || 0;
  // What the tracker already carries, so a continuing story keeps its id.
  const known = [...(current?.items ?? []), ...(previous?.items ?? [])]
    .filter((e) => !e.mock)
    .filter((e, i, all) => all.findIndex((x) => x.id === e.id) === i)
    .slice(0, 40)
    .map((e) => ({ id: e.id, title: e.title, when: e.when ?? null }));
  // This week's entries still without a picture: the research looks for other pages on them.
  const bare = [...(current?.items ?? []), ...(current?.suggestions ?? [])]
    .filter((e) => !e.image && !e.mock && e.url)
    .slice(0, 12)
    .map((e) => ({ id: e.id, title: e.title, url: e.url }));

  let brief;
  let s2 = null;
  let taste = null;
  // The nodes (s2/nodes.mjs): the graph, its backbone checked every run, and
  // what the reader favors node by node, worked out from what they did and
  // never written down.
  const graph = seed(loadNodes(), { franchises: FRANCHISES, rules: RULES, date });
  let steer = null;
  let audited = false;
  let audit = null;
  // The refresh's: the stories it rotates out, by id, and the part each was in.
  const rotated = new Map();
  const from = arg("from");
  if (from) {
    const raw = JSON.parse(await fs.readFile(path.resolve(from), "utf8"));
    // Briefs written before these fields existed.
    raw.pictures ??= [];
    raw.next ??= [];
    raw.random ??= [];
    for (const n of raw.next) n.also ??= [];
    for (const e of [...raw.items, ...raw.suggestions, ...raw.random]) {
      e.also ??= [];
      e.video ??= null;
    }
    brief = Brief.parse(raw);
  } else {
    // First thing: the run's token is only good for a few minutes.
    taste = await readerTaste(before.map((e) => e.raw));
    if (taste?.ids) {
      // What the reader said in their comments, read into leans on nodes, steers this run already (s2/comments.mjs).
      const heard = taste.comments?.length ? await readComments(taste.comments, { graph, date, store: await openStore(), cap: capOf(RULES) }) : { said: [] };
      const liked = affinity({ graph, editions: before.map((e) => e.raw), ids: taste.ids, date, franchises: FRANCHISES, said: heard.said });
      const say = (l) => l.map((n) => `${n.name} ${n.lift >= 0 ? "+" : ""}${n.lift.toFixed(2)}`).join(", ");
      console.log(`nodes: ${liked.acts} stories the reader acted on (usual ${liked.base.toFixed(2)}); up: ${say(liked.top(8))}; down: ${say(liked.bottom(5).filter((n) => n.lift < 0))}`);
      steer = { score: liked.score, of: (c, v) => [...new Set([...backboneOf(c, graph, { franchises: FRANCHISES, v }), ...matchIn(graph, c.title, c.text)])] };
    }
    if (refresh) {
      // The stories the reader saw rotate out; new ones take their places, part by part.
      const seen = new Set((taste?.seen ?? []).map((e) => e.id));
      const ids = new Set((current?.items ?? []).map((e) => e.id));
      for (const e of [...(current?.items ?? []), ...(current?.suggestions ?? [])]) {
        // The cover's story stays with the cover: one a day (below).
        if (e.away || e.mock || isReel(e) || isMagz(e) || !seen.has(e.id) || e.id === current?.cover?.item) continue;
        rotated.set(e.id, ids.has(e.id) ? "watched" : e.random ? "random" : "sources");
      }
      const saw = rotated.size;
      // At least a share of the day's stories rotates, seen or not (Marcos, 9 Dec:
      // "Remove at least 30%"): after the ones the reader saw, the least
      // important, Random's before Sources' and the watched games' last.
      const today = [...(current?.items ?? []), ...(current?.suggestions ?? [])].filter(
        (e) => e.added === date && !e.away && !e.mock && !isReel(e) && !isMagz(e) && e.id !== current?.cover?.item,
      );
      const floor = Math.ceil(REFRESH_SHARE * today.length);
      const rank = (e) => (ids.has(e.id) ? 2 : e.random ? 0 : 1);
      const rest = today.filter((e) => !rotated.has(e.id)).sort((a, b) => rank(a) - rank(b) || (a.importance ?? 1) - (b.importance ?? 1) || (a.date ?? "").localeCompare(b.date ?? ""));
      for (const e of rest) {
        if (rotated.size >= floor) break;
        rotated.set(e.id, ids.has(e.id) ? "watched" : e.random ? "random" : "sources");
      }
      const limit = { watched: 0, sources: 0, random: 0 };
      for (const part of rotated.values()) limit[part]++;
      console.log(`refresh: ${rotated.size} of the day's ${today.length} stories rotate out, ${saw} the reader saw (${Object.entries(limit).map(([k, n]) => `${k} ${n}`).join(", ")})`);
      if (!rotated.size) return console.log("refresh: the issue has no stories of the day; it stays as it is");
      s2 = await s2Brief({ date, days, current, previous, taste, limit, nodes: steer });
    } else {
      audit = flag("audit") ? await runAudit({ date, label, days, known, bare, taste }) : null;
      // The audit's research is the followed games' state, news or not: what it found that came out after last week's
      // issue last ran is a post; the rest (an estimate with no date, last week's news again) stays out, a game with
      // no news has no post (Marcos, 16 Dec: "If there are no watching news don't repeat. I'm tired of seeing the same
      // articles of the finals": Nº51 opened on THE FINALS' "Season 12 estimated to end Jan 21" and five more like it).
      // What it found still counts as told, so s2 doesn't bring it back either.
      if (audit) {
        const stale = audit.items.filter((e) => !newSince(e.date, since));
        if (stale.length) console.log(`audit: ${stale.length} of ${audit.items.length} stories are no news since last week's issue (${stale.map((e) => e.id).join(", ")}), not posted`);
        audit = { ...audit, items: audit.items.filter((e) => newSince(e.date, since)), told: stale };
      }
      audited = !!audit;
      s2 = await s2Brief({ date, days, current, previous, taste, extraSeen: audit?.items ?? [], told: audit?.told ?? [], full, nodes: steer });
    }
    brief = Brief.parse(audit ? { ...s2.brief, items: [...audit.items, ...s2.brief.items], pictures: audit.pictures, next: audit.next } : s2.brief);
  }

  const { brief: clean, problems } = tidy(brief);
  if (problems.length) console.warn(`brief: ${problems.join("; ")}`);
  if (!clean.items.length && !current) throw new Error("no entries: not publishing");

  // A story that continues from an earlier week keeps the photo it had.
  const earlier = new Map((previous?.items ?? []).map((e) => [e.id, e]));
  // Each comes stamped with today: the app's issue for a day is that day's own (Stored.added).
  const withOld = (list) => list.map((e) => ({ ...e, image: e.image ?? earlier.get(e.id)?.image ?? null, added: date }));

  // Other pages found for an entry that had no picture: its picture is looked for there.
  const morePages = new Map(clean.pictures.map((p) => [p.id, p.also]));
  const withPages = (list) => list.map((e) => (!e.image && morePages.has(e.id) ? { ...e, also: [...(e.also ?? []), ...morePages.get(e.id)] } : e));
  // The refresh marks what it rotates out; the other editions bring everything back (both editions in one).
  const stamp = new Date().toISOString();
  const mark = (list) =>
    list.map((e) => {
      if (refresh) return rotated.has(e.id) ? { ...e, away: stamp } : e;
      if (!e.away) return e;
      const { away, ...back } = e;
      void away;
      return back;
    });
  const items = mark(withPages(merge(current?.items ?? [], withOld(clean.items).map(store))));
  const itemIds = new Set(items.map((e) => e.id));
  // The new content is the research's stories, from the reader's sources only;
  // Random's, from any top source on the reader's topics (lib/updatr/mix.ts);
  // and, counted apart, the channels' trailers.
  const pool = current?.suggestions ?? [];
  const aside = (e) => !!e.away || rotated.has(e.id);
  const stories = mark(withPages(merge(pool.filter((e) => !isReel(e) && !isMagz(e) && !e.random), withOld(clean.suggestions).map(store), most.pool, aside).filter((e) => !itemIds.has(e.id))));
  const storyIds = new Set(stories.map((e) => e.id));
  const randoms = mark(
    withPages(
      merge(
        pool.filter((e) => e.random && !isMagz(e)),
        withOld(clean.random).map(store),
        most.random,
        aside,
      ).filter((e) => !itemIds.has(e.id) && !storyIds.has(e.id)),
    ),
  );
  const checked = await attachVideos([...items, ...stories, ...randoms]);
  const fresh = checked.slice(items.length, items.length + stories.length);
  const ours = fresh.filter(fromSources);
  if (ours.length < stories.length) {
    const off = fresh.filter((e) => !fromSources(e));
    console.log(`sources: ${ours.length} of ${stories.length} new stories are from the reader's sources; dropped ${off.map((e) => hostOf(e.url ?? "") || "no page").join(", ")}`);
  }
  const theirs = checked.slice(items.length + stories.length);
  if (theirs.length) console.log(`random: ${theirs.length} stories from any top source on the reader's topics`);
  let told = [...checked.slice(0, items.length), ...ours, ...theirs];
  // The channels' game trailers and Shorts, and the screen's (film and TV, s2/screen.mjs), each kept apart.
  const kept = pool.filter((e) => isReel(e) && !isScreen(e) && !isShort(e));
  const keptShorts = pool.filter(isShort);
  const keptScreen = pool.filter(isScreen);
  // A trailer a story already carries (this week's or last week's) is not added again.
  const shown = [...told, ...(previous?.items ?? []), ...(previous?.suggestions ?? [])];
  // Everything Updatr ever showed (ledger.mjs), and what this issue holds already, which is not new. The trailers'
  // and Shorts' lanes skip every video in it, so no place goes to one the check (below) would take back out.
  const ledger = loadLedger();
  const inIssue = new Set([...(current?.items ?? []), ...(current?.suggestions ?? [])].map((e) => e.id));
  const aired = new Set(ledger.filter((r) => !inIssue.has(r.id)).flatMap((r) => [r.video, r.page?.startsWith("yt:") ? r.page.slice(3) : null]).filter(Boolean));
  // The refresh moves nothing but the stories it rotates.
  const channels = !flag("no-channels") && !refresh;
  let screen = keptScreen;
  if (channels) {
    try {
      // Last week's film and TV trailers stay shown: the same trailer, or another upload of the same film, never comes back the next week
      // (Marcos, 15 Dec: "why do I still see so many repeated posts?": Harry Potter's final trailer, The Spiral and How To Train Your Dragon 2, again in Nº51).
      screen = await screenTrailers({ rules: RULES, date, days, kept: keptScreen, before: (previous?.suggestions ?? []).filter(isScreen), taste });
    } catch (err) {
      console.warn(`screen: skipped (${err instanceof Error ? err.message : err})`);
    }
  }
  // The magazines' pieces (s2/magz.mjs), for the Featured pages: their own lane, never the games'.
  let magz = stillOn(RULES, pool.filter(isMagazine));
  let shoots = pool.filter(isShoot);
  if (channels) {
    try {
      magz = await magzArticles({
        rules: RULES,
        date,
        days,
        kept: magz.filter(isMagazine),
        seen: (previous?.suggestions ?? []).filter(isMagazine),
        score: steer ? (a) => steer.score(steer.of({ ...a, franchise: "magz", tags: [a.home?.beat] }, null)).points : null,
        // A summary under each of today's long videos (s2/about.mjs), within the month's cap.
        summarize: s2 ? (list) => aboutVideos({ list, date, store: s2.store, cap: capOf(RULES) }) : null,
        // A standfirst for each of today's new pieces (s2/about.mjs), within the month's cap.
        standfirst: s2 ? (list) => aboutPieces({ list, date, store: s2.store, cap: capOf(RULES) }) : null,
      });
    } catch (err) {
      console.warn(`magz: skipped (${err instanceof Error ? err.message : err})`);
      magz = magz.filter(isMagazine);
    }
    // The photoshoots (s2/shoots.mjs), for the Photoshoots pages.
    try {
      shoots = await shootPieces({ rules: RULES, date, days, kept: shoots, seen: (previous?.suggestions ?? []).filter(isShoot) });
    } catch (err) {
      console.warn(`shoots: skipped (${err instanceof Error ? err.message : err})`);
    }
  }
  let reels = kept;
  let shorts = keptShorts;
  // The channels' uploads as read: the posters look for their videos there too (posters.mjs).
  let read = { uploads: [] };
  if (channels) {
    try {
      // The feeds now, over what the collector kept of them (s2/collect.mjs).
      // The Trailers pages show TRAILERS at most (lib/updatr/issue.ts), the
      // channels' in their turns (channelTrailers), not the newest first. The
      // screen's have pages of their own (Film & TV) and take none of them.
      const uploads = await readUploads({ stored: s2?.uploads ?? [] });
      read = uploads;
      reels = await channelTrailers({ date, days, aired, kept, stories: [...shown, ...screen], uploads, limit: most.trailers });
      shorts = await channelShorts({ date, days, aired, kept: keptShorts, taken: [...shown, ...screen, ...reels], uploads, limit: most.shorts, reveals: most.reveals });
    } catch (err) {
      console.warn(`channels: skipped (${err instanceof Error ? err.message : err})`);
    }
  }
  // A film's trailer a games channel also carries is the screen's, shown once.
  reels = reels.filter((g) => !screen.some((f) => f.video?.id === g.video?.id || sameFilm(f.title, g.title)));
  reels = [...screen, ...reels.slice(0, most.trailers)].sort((a, b) => (b.date ?? "").localeCompare(a.date ?? "") || a.id.localeCompare(b.id));
  // One thing, once (lib/updatr/tells.mjs): a trailer or Short a story of the
  // issue tells is that story's (its video, when it has none), not a plate of
  // its own. Stories never go, so `told` keeps its length. Next run, the story
  // carries the video and channelTrailers fills the place.
  [told, reels, shorts] = fold([told, reels, shorts], namesOf(FRANCHISES));
  let shot = await attachShots([...told, ...reels, ...shorts]);
  let lead = items.length;
  // The one check (ledger.mjs, gate), on every lane's new posts together: a post Updatr already showed, the same page,
  // the same trailer or the same headline, in any lane, any week in the last two months, stays out (Marcos, 16 Dec:
  // "Do you think we can make this work? If not I'll be pulling the plug", after Mr. Records ran in five editions).
  {
    const all = [...shot, ...magz, ...shoots];
    const { out } = gate(all, { records: ledger, held: inIssue });
    if (out.length) {
      const gone = new Set(out.map((o) => o.e));
      const first = shot.slice(0, lead).filter((e) => !gone.has(e));
      shot = [...first, ...shot.slice(lead).filter((e) => !gone.has(e))];
      lead = first.length;
      magz = magz.filter((e) => !gone.has(e));
      shoots = shoots.filter((e) => !gone.has(e));
    }
    console.log(`ledger: ${out.length} repeat${out.length === 1 ? "" : "s"} of ${all.filter((e) => !inIssue.has(e.id)).length} new posts left out (${ledger.length} remembered)`);
  }
  // No photo, no place (Marcos, 9 Dec: "S2 cannot feed articles without
  // photos onto the edition"). The run's pictures are fetched and checked
  // (photocheck.mjs): a failing one is mended or cleared; a story without one
  // gets one of its topic's (standin.mjs), checked too; what is still without
  // a picture stays out. Older days' entries are not shown, so not checked.
  // Then each picture gets where it is held when its box crops it (Marcos,
  // 10 Dec: "Don't crop faces on posts"): by its faces, found from the bytes
  // the check fetched (faces.mjs); a tall one with none, from its top.
  {
    const checker = photoChecker({ keep: true });
    const ours = (e) => e.added === date || !e.added;
    // Every story's photos, not just its one (Marcos, 10 Dec: "When I go to the
    // post after main I should be able to see all photos of the articles, same
    // with tv show featurette articles or games. Don't make me go to the
    // source"): the news stories' pages read for theirs (s2/magz.mjs,
    // withPagePhotos), the magazines' already read for theirs when picked;
    // today's that have none yet, so the day's earlier ones get them too.
    try {
      shot = await withPagePhotos(shot, { which: ours, rules: RULES.magz?.gallery });
      magz = await withPagePhotos(magz, { which: ours, rules: RULES.magz?.gallery });
    } catch (err) {
      console.warn(`page photos: skipped (${err instanceof Error ? err.message : err})`);
    }
    // A game's own Steam post is the reference; the press fills it (Marcos, 10 Dec: "Don't rely that much
    // on steam. That's your reference point. But use other media sources to fill up the stories"): what
    // outlets add, their pages, their photos after Steam's (s2/fill.mjs), within the month's cap.
    if (s2) shot = await fillStories({ entries: shot, date, store: s2.store, cap: capOf(RULES), which: ours });
    const check = (list) => checkPhotos(list, { checker, which: ours }).catch((err) => (console.warn(`photocheck: skipped (${err instanceof Error ? err.message : err})`), list));
    [shot, magz, shoots] = [await check(shot), await check(magz), await check(shoots)];
    try {
      const n = shot.length;
      const both = await standIns([...shot, ...magz], { franchises: FRANCHISES, rules: RULES });
      [shot, magz] = [both.slice(0, n), both.slice(n)];
    } catch (err) {
      console.warn(`standin: skipped (${err instanceof Error ? err.message : err})`);
    }
    const stood = (list) => checkPhotos(list, { checker, which: (e) => !!e.standin && ours(e), log: () => {} }).catch(() => list);
    [shot, magz] = [await stood(shot), await stood(magz)];
    const minShoot = RULES.shoots?.minPhotos ?? 3;
    const out = [];
    const has = (e) => {
      const ok = e.mock || (!!e.image && (!isShoot(e) || (e.photos ?? []).length >= (e.importance >= 3 ? 1 : minShoot)));
      if (!ok) out.push(e.title);
      return ok;
    };
    const first = shot.slice(0, lead).filter(has);
    shot = [...first, ...shot.slice(lead).filter(has)];
    lead = first.length;
    magz = magz.filter(has);
    shoots = shoots.filter(has);
    if (out.length) console.log(`photocheck: ${out.length} left out without a photo: ${out.map((t) => `"${t.slice(0, 50)}"`).join(", ")}`);
    try {
      [shot, magz, shoots] = await withFocus([shot, magz, shoots], { checker, which: ours });
    } catch (err) {
      console.warn(`faces: skipped (${err instanceof Error ? err.message : err})`);
    }
    checker.clear();
  }
  // What each new trailer is about (s2/about.mjs): what the game is and what
  // is different, one small query for the run's new ones, within the cap.
  if (s2) shot = await aboutTrailers({ entries: shot, date, store: s2.store, cap: capOf(RULES) });
  // The posters' dates from the issue's own stories (s2/dates.mjs): by rule,
  // else one small query a game, within the month's cap. The audit's dated
  // posters stand; its undated ones give way.
  const oldPosters = current?.next ?? previous?.next ?? [];
  let posters = clean.next;
  if (s2 && !refresh) {
    const dated = await datePosters({ entries: items, official: s2.official, posters: oldPosters, fresh: clean.next, date, store: s2.store, cap: capOf(RULES) });
    posters = [...clean.next.filter((n) => !dated.some((d) => d.franchise === n.franchise)), ...dated];
  }
  // The entries the reader follows, dated beside the games' posters (s2/dates.mjs, dateWatched): by their own date, a window
  // their words state, else one small query each. Every run, the refresh's too, so a watch marked in the morning has its ETA by 1 pm.
  let watching = current?.watching ?? previous?.watching ?? [];
  if (s2 && taste?.ids?.follows?.length) {
    const held = [...before.flatMap((e) => [...(e.raw.items ?? []), ...(e.raw.suggestions ?? [])]), ...shot, ...magz, ...shoots];
    watching = await dateWatched({ ids: taste.ids.follows, entries: held, old: watching, date, store: s2.store, cap: capOf(RULES) });
  }
  // Each poster's video: the update's own, among the uploads and the stories' videos (posters.mjs).
  const next = refresh
    ? (current?.next ?? [])
    : posterVideos({ posters: await nextUp(posters, oldPosters, shot), old: oldPosters, uploads: read.uploads, entries: shot, names: Object.fromEntries(FRANCHISES.map((f) => [f.id, f.name])) });

  // Every entry the run brought gets its nodes (s2/tag.mjs): its backbone,
  // the tagger's reading, what its words name; the graph grows from them.
  // Never worth failing the run for.
  try {
    const prior = new Map([...(current?.items ?? []), ...(current?.suggestions ?? [])].filter((e) => e.nodes?.length).map((e) => [e.id, e.nodes]));
    await tagEntries(
      [...shot, ...magz, ...shoots].filter((e) => !e.mock && e.added === date),
      { graph, date, store: s2?.store ?? (await openStore()), cap: capOf(RULES), franchises: FRANCHISES, prior },
    );
    saveNodes(graph);
  } catch (err) {
    console.warn(`nodes: skipped (${err instanceof Error ? err.message : err})`);
  }
  const edition = Edition.parse({
    schemaVersion: 1,
    year,
    week,
    date,
    updatedAt: new Date().toISOString(),
    isSample: false,
    items: shot.slice(0, lead).map(store),
    suggestions: [...shot.slice(lead), ...magz, ...shoots].map(store),
    next,
    ...(watching.length ? { watching } : {}),
    ...(current?.cover ? { cover: current.cover } : {}),
    run,
  });
  // One cover a day (Marcos, 8 Dec, after a cover an edition: "Mmm no cover
  // change per day. Just one"): the day's first run cuts it, the 6 am one, and
  // the 1 pm refresh and the 7 pm full edition keep it, its story with it. A
  // new day's is led by a story no earlier day of the week led with, another
  // game's when there is one, and always one with footage (cover.mjs). Never
  // worth failing the run for: without a new one the day keeps the last clip.
  const led = [...new Set([...(current?.led ?? []), ...(current?.cover ? [current.cover.item] : [])])];
  if (led.length) edition.led = led;
  // The trailers every earlier cover was cut from, this week's and every week's before it, so a new day's clip is
  // never one seen before (Marcos, 11 Dec: "If it ran why it has the same cover as yesterday?"; 14 Dec, the first
  // cover of a new week cut from a trailer 10 Dec had used: "Why does it have an old cover?"). The list is this
  // issue's own; the older issues are read for theirs, not copied into it.
  // Its own name: `shown` above is the trailers the stories already carry (4.8.1: one name twice and no run starts).
  const used = (e) => [...(e?.shown ?? []), e?.cover?.trailer].filter((t) => typeof t === "number");
  const cutFrom = [...new Set(used(current))];
  const everCut = [...new Set([...cutFrom, ...before.filter((e) => e.file !== file).flatMap((e) => used(e.raw))])];
  if (cutFrom.length) edition.shown = cutFrom;
  // A cover without a clip (a still, as covers could be before 4.9.4) is no cover: the next run cuts one.
  const today = !!current?.cover?.clip && path.basename(current.cover.clip, ".mp4") === coverName(edition);
  if (!flag("no-cover") && !today) {
    try {
      const last = current?.cover && [...(current.items ?? []), ...(current.suggestions ?? [])].find((i) => i.id === current.cover.item);
      // The last cover's subject: a followed game's, else its entry's name (cover.mjs, pickStory).
      const not = last ? (FRANCHISES.some((f) => f.steam && f.id === last.franchise) ? last.franchise : nameIn(last.title).toLowerCase()) : null;
      // What the reader marked to watch: today's entries on it can be the cover too.
      const entries = new Map([...before.flatMap((e) => [...(e.raw.items ?? []), ...(e.raw.suggestions ?? [])]), ...edition.items, ...edition.suggestions].map((e) => [e.id, e]));
      const follows = (taste?.ids?.follows ?? []).map((id) => entries.get(id)).filter(Boolean).map((e) => ({ id: e.id, title: e.title }));
      const cover = await makeCover(edition, FRANCHISES, { force: true, avoid: led, not, shown: everCut, follows });
      if (cover) {
        edition.cover = cover;
        edition.led = [...new Set([...led, cover.item])];
        if (cover.trailer) edition.shown = [...new Set([...cutFrom, cover.trailer])];
      }
    } catch (err) {
      console.warn(`cover: skipped (${err instanceof Error ? err.message : err})`);
    }
  }
  if (edition.cover && !hasCover(edition)) delete edition.cover;
  await fs.writeFile(path.join(DATA, file), JSON.stringify(edition, null, 2) + "\n");
  // What this edition shows goes on the ledger: the next run's check knows it, whatever happens to it after.
  saveLedger(remember(ledger, [...edition.items, ...edition.suggestions], date));
  if (s2) await s2.store.log({ ...s2.run, audit: audited, edition: run, file, items: edition.items.length, suggestions: edition.suggestions.length }).catch(() => {});
  console.log(
    `wrote ${file} (${run}): Nº${week}, ${edition.items.length} entries (${clean.items.length} new or updated), ` +
      `${edition.suggestions.length} suggestions (${edition.suggestions.filter(isReel).length} of them the channels' trailers, ${edition.suggestions.filter((e) => e.random).length} Random's, ${edition.suggestions.filter(isMagazine).length} the magazines', ${edition.suggestions.filter(isShoot).length} photoshoots)`,
  );
  await writeManifest();
}

main().catch((err) => {
  console.error(err instanceof Error ? err.stack || err.message : err);
  process.exit(1);
});
