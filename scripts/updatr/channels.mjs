#!/usr/bin/env node
/**
 * Updatr: the trailers of the week, from the YouTube channels the reader
 * named (data/updatr/channels.json: IGN, Xbox, Nintendo, PlayStation,
 * GameTrailers, Indie Games Hub), each shown once.
 *
 * A publisher's trailer goes up on several of those channels at once, under a
 * title each channel words its own way ("Fortnite - Infinite: The Highlights
 * Trailer | PS5 & PS4 Games", "Fortnite Infinite | The Highlights Trailer").
 * Uploads of the same trailer are grouped by what their titles say once the
 * channel's dressing is off (the platform, "Official", the punctuation), and
 * the issue carries one of them. No channel is favoured: the channels take
 * turns, the upload shown being the one from the channel the week has shown
 * least so far, and a draw settles a tie (a number from the trailer's id and
 * the channel's, spread evenly, the same on every run). Once a trailer is in
 * the week its upload stays. A trailer a story of the week already carries
 * is that story's, and is not added again.
 *
 * Read from each channel's public feed (its latest 15 uploads; no key).
 * Nothing is written by a model: the title is the upload's, the words are
 * its description's, and the video is checked against YouTube like any other.
 *
 *   node scripts/updatr/channels.mjs [--date YYYY-MM-DD] [--days N] [--feeds dir]
 *     what a run would carry, without writing anything (--feeds: saved
 *     feed-<channel id>.xml files instead of the network).
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { checkVideo } from "./video.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const DATA = path.join(ROOT, "data/updatr");
export const CHANNELS = JSON.parse(fs.readFileSync(path.join(DATA, "channels.json"), "utf8"));
const FRANCHISES = JSON.parse(fs.readFileSync(path.join(DATA, "franchises.json"), "utf8"));

/** How many trailers a week keeps: what the Trailers pages show (MAX_REELS, lib/updatr/issue.ts). They are counted apart from the research's stories. */
export const TRAILERS = 10;
/**
 * A trailer on one channel only is carried once this many have watched it; one
 * on several always is. A smaller channel has a bar of its own (`bar` in
 * channels.json), or nothing of its own would ever pass.
 */
const BAR = 100_000;
const barOf = (channel) => CHANNELS.find((c) => c.id === channel)?.bar ?? BAR;
/** From here a trailer is a big one (importance 3; one on several channels is 2, the rest 1): the week keeps the big ones longest. */
const BIG = 500_000;
/** Uploads of one trailer land within days of each other. */
const WITHIN = 72 * 3600 * 1000;
const HOUR = 3600 * 1000;
/** Costa Rica runs on UTC-6 all year. */
const CR = 6 * HOUR;

/** A channel's trailer, not a story of the research (its id starts with trl-). */
export const isReel = (e) => e.reel === true;

/* ---------- reading a feed ---------- */

const unescape = (s) =>
  s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&amp;/g, "&");
const tag = (xml, name) => {
  const m = xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`));
  return m ? unescape(m[1]).trim() : "";
};

/** A channel's feed → its uploads (Shorts are told by their link). */
export function parseFeed(xml, channel) {
  return [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(([, e]) => ({
    vid: tag(e, "yt:videoId"),
    title: tag(e, "title"),
    at: Date.parse(tag(e, "published")),
    short: /<link[^>]+href="[^"]*\/shorts\//.test(e),
    views: Number(e.match(/<media:statistics[^>]*views="(\d+)"/)?.[1] ?? 0),
    text: tag(e, "media:description"),
    channel: channel.id,
    by: channel.name,
  }));
}

async function readFeed(channel) {
  const res = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${channel.id}`, { signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.text();
}

/* ---------- telling the same trailer ---------- */

/** The dressing a channel puts after a title: its platform. */
const TAILS = [/\s*\|\s*PS\s?[45][^|]*$/i, /\s*[–—-]\s*Nintendo Switch(\s*2)?\s*$/i, /\s*\|\s*Xbox[^|]*$/i];
/** Platform names, wherever they sit (the number goes with the name). */
const PLATFORMS = /\b(nintendo switch(\s*2)?|xbox (series x\s*\|?\s*s|one|game pass)|playstation\s?[45]?|ps\s?vr\s?2|ps\s?[45])\b/gi;
const NOISE = new Set(["official", "trailer", "the", "a", "an", "and", "new", "video", "4k", "hd", "uhd", "xbox", "nintendo", "switch", "pc", "steam"]);
const numeral = (t) => /^\d+$/.test(t) || /^(ii|iii|iv|vi|vii|viii|ix)$/.test(t);
export const saysTrailer = (title) => /\b(trailer|teaser)\b/i.test(title);

const plain = (s) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[’'`™®©]/g, "");

const wordsOf = (s) => [
  ...new Set(
    plain(s)
      .replace(PLATFORMS, " ")
      .replace(/[^a-z0-9]+/g, " ")
      .split(" ")
      .filter((w) => w && !NOISE.has(w) && !/^20\d\d$/.test(w)),
  ),
];

/**
 * A title in two: what it says, and what some channels add after it, past a
 * bar ("… Release Date Trailer | Wholesome Snack 2026": the showcase it was
 * in). The part after the last one that says trailer is that addition.
 */
function parts(title) {
  let t = title;
  for (const tail of TAILS) t = t.replace(tail, "");
  const bits = t.split(" | ");
  const last = bits.findLastIndex((b) => saysTrailer(b));
  return last >= 0 && last < bits.length - 1 ? [bits.slice(0, last + 1).join(" | "), bits.slice(last + 1).join(" ")] : [t, ""];
}

/** What a title says once the dressing is off: its words, in order, each once. */
export const keyOf = (title) => wordsOf(parts(title)[0]);
/** The words of what a channel added after the title (the showcase's name): another channel may have them in the title itself. */
export const tailOf = (title) => wordsOf(parts(title)[1]);

/**
 * Whether two uploads are one trailer: null when not, else how many words one
 * title has that the other lacks (0: the same words). The shorter title's
 * words must all be in the longer (or in what its channel added after it),
 * which may add two at most and never a number: a sequel is another game.
 */
export function same(a, b) {
  if (a.channel && a.channel === b.channel) return null;
  if (Math.abs(a.at - b.at) > (a.loose || b.loose ? WITHIN + 24 * HOUR : WITHIN)) return null;
  if (a.vid === b.vid) return 0;
  const fits = (s, l) => {
    if (!s.key.length) return null;
    const has = new Set([...l.key, ...(l.tail ?? [])]);
    if (s.key.some((w) => !has.has(w))) return null;
    const small = new Set(s.key);
    const extra = l.key.filter((w) => !small.has(w));
    if (!extra.length) return 0;
    if (s.key.length < 2 || extra.length > 2 || extra.some(numeral)) return null;
    return extra.length;
  };
  if (a.key.length < b.key.length) return fits(a, b);
  if (b.key.length < a.key.length) return fits(b, a);
  return fits(a, b) ?? fits(b, a);
}

/** Groups uploads into trailers: the closest titles first, and never two uploads of one channel together. */
export function cluster(members) {
  const group = members.map((m, i) => [i]);
  const of = members.map((_, i) => i);
  const pairs = [];
  for (let i = 0; i < members.length; i++)
    for (let j = i + 1; j < members.length; j++) {
      const d = same(members[i], members[j]);
      if (d != null) pairs.push({ i, j, d, gap: Math.abs(members[i].at - members[j].at) });
    }
  pairs.sort((x, y) => x.d - y.d || x.gap - y.gap);
  for (const { i, j } of pairs) {
    const [a, b] = [of[i], of[j]];
    if (a === b) continue;
    const channels = group[a].map((k) => members[k].channel).filter(Boolean);
    if (group[b].some((k) => members[k].channel && channels.includes(members[k].channel))) continue;
    for (const k of group[b]) of[k] = a;
    group[a].push(...group[b]);
    group[b] = [];
  }
  return group.filter((g) => g.length).map((g) => g.map((k) => members[k]));
}

/**
 * Whose upload shows: the channel the week has shown least first (`shown`:
 * channel → trailers of the week from it), a draw between equals. The draw is
 * each channel's number for this trailer, fixed by the trailer's id and the
 * channel's, so a run tomorrow draws the same.
 */
export function drawOrder(seed, members, shown = new Map()) {
  const n = (m) => crypto.createHash("sha1").update(`${seed}|${m.channel}`).digest("hex");
  return [...members].sort((a, b) => (shown.get(a.channel) ?? 0) - (shown.get(b.channel) ?? 0) || n(a).localeCompare(n(b)));
}

/* ---------- the entry ---------- */

const slug = (s) => s.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 44).replace(/-+$/, "");
const crDay = (ms) => new Date(ms - CR).toISOString().slice(0, 10);
const list = (names) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);
/** Xbox's, GameTrailers'. */
const whose = (name) => (name.endsWith("s") ? `${name}'` : `${name}'s`);

/** The upload's title without the channel's dressing, its parts joined one way (a channel uses bars, another hyphens). */
export function cleanTitle(title) {
  let t = title;
  for (const tail of TAILS) t = t.replace(tail, "");
  return t
    .replace(/[™®©]/g, "")
    .replace(/\bOfficial\s+/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 140)
    // The dash keeps to the end of its line (a no-break space before it).
    .replace(/ (\||-|–|—) /g, "\u00a0– ");
}

/** Cuts at the end of a sentence, else of a word. */
function clip(s, n) {
  if (s.length <= n) return s;
  const cut = s.slice(0, n);
  const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! "), cut.lastIndexOf("? "));
  if (end > n * 0.4) return cut.slice(0, end + 1);
  return `${cut.slice(0, cut.lastIndexOf(" "))}…`;
}

/** The description's own words: its first two paragraphs of prose, without links, tags or the channel's footer. */
export function blurb(text) {
  const out = [];
  for (const para of text.replace(/\r/g, "").split(/\n\s*\n/)) {
    const lines = para
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    if (!lines.length) continue;
    // From the footer on (subscribe, follow, the legal line) there is no more prose.
    if (/^(subscribe|follow|visit|©|[—–_-]{3,})/i.test(lines[0])) break;
    const prose = lines.filter((l) => !/https?:\/\//i.test(l) && !/^#/.test(l));
    if (!prose.length) continue;
    // A short first line with no full stop is a heading over the rest.
    const head = prose.length > 1 && prose[0].length < 40 && !/[.!?:]$/.test(prose[0]) ? `${prose.shift()}: ` : "";
    const s = (head + prose.join(" ")).replace(/\s+/g, " ").replace(/(\s*#\w+)+$/, "").trim();
    if (s.length < 40) continue;
    out.push(clip(s, 420));
    if (out.length === 2) break;
  }
  return out;
}

const KINDS_OF = [
  ["launch", /\blaunch\b/i],
  ["reveal", /\breveal\b/i],
  ["announcement", /\bannounce(ment)?\b/i],
  ["release date", /\brelease date\b/i],
  ["gameplay", /\bgameplay\b/i],
  ["update", /\bupdate\b/i],
  ["expansion", /\b(expansion|dlc)\b/i],
  ["teaser", /\bteaser\b/i],
];

/** A followed game the title names, else the radar. */
function franchiseOf(title) {
  const t = ` ${plain(title).replace(/[^a-z0-9]+/g, " ")} `;
  const hit = FRANCHISES.find((f) => !["film", "books", "tv", "radar"].includes(f.id) && t.includes(` ${plain(f.name).replace(/[^a-z0-9]+/g, " ")} `));
  return hit ? hit.id : "radar";
}

const dekOf = (by, with_) => (with_.length ? `Trailer from ${whose(by)} channel; the same one is on ${list(with_)}.` : `Trailer from ${whose(by)} channel.`);

/** Where the words come from, and who else has the trailer: the entry's last paragraph. */
const credit = (by, others, quoted) =>
  `${quoted ? `That is ${whose(by)} own description of the video.` : `From ${whose(by)} channel.`}` +
  (others.length ? ` The same trailer is on ${list(others)} too; one upload is shown, and the channels take turns.` : "");

/* ---------- the run ---------- */

/**
 * The week's trailers as stored entries (the suggestions' shape, video
 * included), the kept ones and the new, TRAILERS at most.
 *
 *   date, days   the run's day (Costa Rica) and how far back it looks
 *   kept         the trailers the week's edition already has
 *   stories      every other entry that counts as shown (this week's and last
 *                week's), videos already checked: a trailer one of them
 *                carries is not added, and a kept one is taken back
 *   read, check  the feed and the YouTube check (the network, unless given)
 */
export async function channelTrailers({ date, days, kept = [], stories = [], read = readFeed, check = checkVideo, log = console.log }) {
  const end = Date.parse(`${date}T23:59:59-06:00`);
  const start = Date.parse(`${date}T00:00:00-06:00`) - days * 24 * HOUR;

  const feeds = await Promise.all(
    CHANNELS.map(async (c) => {
      try {
        return parseFeed(await read(c), c);
      } catch (err) {
        log(`channels: ${c.name}'s feed did not answer (${err instanceof Error ? err.message : err})`);
        return [];
      }
    }),
  );
  const uploads = feeds.flat().filter((u) => u.vid && !u.short && u.at >= start && u.at <= end);
  if (!uploads.length) return kept;

  const noon = (day) => Date.parse(`${day}T12:00:00-06:00`);
  const members = uploads.map((u) => ({ ...u, key: keyOf(u.title), tail: tailOf(u.title) }));
  const byVid = new Map(members.map((m) => [m.vid, m]));
  // A kept trailer is its upload, when the feed still has it; else it stands in for itself.
  for (const e of kept) {
    const live = e.video && byVid.get(e.video.id);
    if (live) live.kept = e;
    else if (e.video) {
      const channel = CHANNELS.find((c) => c.name === e.source);
      members.push({ vid: e.video.id, title: e.video.title ?? e.title, key: keyOf(e.video.title ?? e.title), tail: tailOf(e.video.title ?? e.title), at: noon(e.date), channel: channel?.id ?? `?${e.source}`, by: e.source, views: 0, kept: e, ghost: true, loose: true });
    }
  }
  for (const e of stories) {
    if (!e.video || typeof e.video === "string") continue;
    const live = byVid.get(e.video.id);
    if (live) live.taken = e.id;
    else if (e.video.title && e.date) members.push({ vid: e.video.id, title: e.video.title, key: keyOf(e.video.title), tail: tailOf(e.video.title), at: noon(e.date), channel: null, taken: e.id, loose: true });
  }

  const ids = new Set([...kept, ...stories].map((e) => e.id));
  const out = [];
  const told = new Set();
  /** How many have watched each trailer (its most watched upload): what ranks them when the week has too many. */
  const heat = new Map();
  /** How many of the week's trailers each channel shows. */
  const shown = new Map();
  const count = (channel) => shown.set(channel, (shown.get(channel) ?? 0) + 1);
  const others = (real, channel) => [...new Set(real.filter((m) => m.channel !== channel).map((m) => m.by))];
  const news = [];
  for (const group of cluster(members)) {
    const mine = group.filter((m) => m.kept);
    const real = group.filter((m) => m.channel);
    const taken = group.find((m) => m.taken);
    mine.forEach((m) => told.add(m.kept.id));
    // A story already carries it: the trailer is that story's.
    if (taken) {
      if (mine.length) log(`channels: ${mine.map((m) => m.kept.id).join(", ")} is now in ${taken.taken}, taken back`);
      continue;
    }
    const views = Math.max(...real.map((m) => m.views));
    const channels = new Set(real.map((m) => m.channel)).size;
    const weight = views >= BIG ? 3 : channels > 1 ? 2 : 1;
    if (mine.length) {
      // In the week already: its upload stays; who else has it may have grown.
      const { kept: was, channel, by } = mine[0];
      // Who had it on an earlier run still does, though their feed has moved on.
      const before = was.dek.match(/the same one is on (.+)\.$/)?.[1].split(/, | and /) ?? [];
      const with_ = [...new Set([...before, ...others(real, channel)])];
      count(channel);
      heat.set(was.id, views);
      out.push({
        ...was,
        importance: Math.max(was.importance ?? 1, weight),
        dek: dekOf(by, with_),
        body: [...was.body.slice(0, -1), credit(by, with_, was.body.length > 1)],
      });
      continue;
    }
    if (!real.some((m) => saysTrailer(m.title)) || (channels < 2 && views < barOf(real[0].channel))) continue;
    news.push({ real, weight, views, first: Math.min(...real.map((m) => m.at)) });
  }
  // Kept trailers the feeds no longer reach stay as they are.
  for (const e of kept) {
    if (told.has(e.id)) continue;
    out.push(e);
    const channel = CHANNELS.find((c) => c.name === e.source);
    if (channel) count(channel.id);
  }

  // The new ones in the order they went up, each from the channel shown least so far.
  for (const { real, weight, views, first } of news.sort((a, b) => a.first - b.first)) {
    const shortest = [...real].sort((a, b) => a.key.length - b.key.length)[0];
    const base = `trl-${slug(shortest.key.join("-")) || shortest.vid.toLowerCase()}`;
    let id = base;
    for (let i = 2; ids.has(id); i++) id = `${base}-${i}`;
    // The first in the order that YouTube answers for.
    let pick = null;
    let video = null;
    for (const m of drawOrder(id, real, shown)) {
      video = await check(`https://www.youtube.com/watch?v=${m.vid}`);
      if (video) {
        pick = m;
        break;
      }
    }
    if (!pick) continue;
    ids.add(id);
    count(pick.channel);
    const with_ = others(real, pick.channel);
    const words = blurb(pick.text);
    const kind = KINDS_OF.find(([, re]) => re.test(pick.title))?.[0];
    const entry = {
      id,
      franchise: franchiseOf(pick.title),
      kind: "game",
      status: "out",
      importance: weight,
      title: cleanTitle(pick.title),
      dek: dekOf(pick.by, with_),
      body: [...words, credit(pick.by, with_, words.length > 0)],
      date: crDay(first),
      tags: ["trailer", ...(kind ? [kind] : [])],
      source: pick.by,
      url: `https://www.youtube.com/watch?v=${pick.vid}`,
      video,
      reel: true,
    };
    if (video.thumb) entry.image = video.thumb;
    heat.set(id, views);
    out.push(entry);
  }

  // When the week has more than it shows: every channel keeps its best, then
  // the big ones and the most watched fill the rest. Stored newest first.
  const best = [...out].sort(
    (a, b) => (b.importance ?? 1) - (a.importance ?? 1) || (heat.get(b.id) ?? 0) - (heat.get(a.id) ?? 0) || (b.date ?? "").localeCompare(a.date ?? "") || a.id.localeCompare(b.id),
  );
  const firsts = CHANNELS.map((c) => best.find((e) => e.source === c.name)).filter(Boolean);
  const keep = new Set([...firsts, ...best.filter((e) => !firsts.includes(e))].slice(0, TRAILERS).map((e) => e.id));
  const week = out.filter((e) => keep.has(e.id)).sort((a, b) => (b.date ?? "").localeCompare(a.date ?? "") || a.id.localeCompare(b.id));
  const before = new Set(kept.map((e) => e.id));
  const fresh = week.filter((e) => !before.has(e.id)).length;
  const shared = week.filter((e) => / too; one upload/.test(e.body.at(-1) ?? "")).length;
  const from = CHANNELS.map((c) => `${c.name} ${week.filter((e) => e.source === c.name).length}`).join(", ");
  log(
    `channels: ${uploads.length} uploads read (${CHANNELS.map((c, i) => `${c.name} ${feeds[i].length}`).join(", ")}); ` +
      `${week.length} trailers in the week (${fresh} new, ${shared} on more than one channel), shown from ${from}`,
  );
  return week;
}

/* ---------- by hand ---------- */

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const arg = (name) => {
    const i = process.argv.indexOf(`--${name}`);
    return i > 0 ? process.argv[i + 1] : undefined;
  };
  const date = arg("date") || new Date(Date.now() - CR).toISOString().slice(0, 10);
  const dir = arg("feeds");
  const week = await channelTrailers({
    date,
    days: Number(arg("days") || 2),
    read: dir ? async (c) => fs.promises.readFile(path.join(dir, `feed-${c.id}.xml`), "utf8") : undefined,
  });
  for (const e of week) console.log(`${e.date}  ${e.importance}  ${e.source.padEnd(11)}  ${e.id}\n            ${e.title}\n            ${e.dek}`);
}
