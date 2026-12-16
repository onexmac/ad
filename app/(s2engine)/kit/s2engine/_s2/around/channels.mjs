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
 * The followed games' own channels are read too (franchises.json, `youtube`:
 * The First Descendant, THE FINALS, Call of Duty, Zenless Zone Zero): what
 * they post is their game's, a trailer or not, less their streams, esports
 * and guides (CHATTER), from a smaller bar. A game's channel the reader named
 * without following the game (channels.json, `game`: "radar"; Marathon's)
 * is read the same way, its uploads on the radar. Their Shorts, and an outlet's
 * that names a followed game, are the week's Shorts (channelShorts). A
 * reveal (an outfit, a set, a skin, a collab, a new character's demo) is
 * kind skin, collab or character, so the issue shows it in the Wardrobe
 * (lib/updatr/issue.ts) and not among the trailers or the Shorts.
 *
 * Read from each channel's public feed (its latest 15 uploads; no key), over
 * what the collector kept of the feeds every few hours (s2/collect.mjs,
 * `stored`): a busy channel posts more than 15 a day, so the feed alone
 * would show the run only its last hours. Nothing is written by a model:
 * the title is the upload's, the words are its description's, and the video
 * is checked against YouTube like any other.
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

/**
 * The followed games' own channels (franchises.json, `youtube`): everything
 * they post is their game's, whatever the title says.
 */
export const GAME_CHANNELS = FRANCHISES.filter((f) => f.youtube).map((f) => ({ id: f.youtube, name: f.name, game: f.id, sites: [] }));
/** Every channel read: the outlets the reader named, then the games' own. */
export const ALL_CHANNELS = [...CHANNELS, ...GAME_CHANNELS];

/** How many trailers a week keeps: what the Trailers pages show, three of five (MAX_REELS, lib/updatr/issue.ts). They are counted apart from the research's stories. */
export const TRAILERS = 15;
/**
 * How many Shorts a week keeps, and how many reveals besides (the
 * Wardrobe's): every one that passes, on as many pages as they take
 * (MAX_SHORTS and WARDROBE, lib/updatr/issue.ts; Marcos, 9 Dec: "Why shorts have limited? Same with wardrobe and watched posters (if it paginates then it paginates)").
 */
export const SHORTS = Infinity;
export const REVEALS = Infinity;
/**
 * A trailer on one channel only is carried once this many have watched it; one
 * on several always is. A smaller channel has a bar of its own (`bar` in
 * channels.json), or nothing of its own would ever pass.
 */
const BAR = 100_000;
/** A game's own channel is a small one: its bar. */
const GAME_BAR = 5_000;
const channelOf = (id) => ALL_CHANNELS.find((c) => c.id === id);
const barOf = (channel) => channelOf(channel)?.bar ?? (channelOf(channel)?.game ? GAME_BAR : BAR);

/** What a game's channel posts that is not news of the game: its streams, esports, guides and recaps. */
const CHATTER =
  /\b(live\s?streams?|streams?|dev(eloper)?\s+(live|stream|talk)|best moments|day \d+|playoffs?|championship|invitational|major|kickoff|qualifiers?|recaps?|tl;?dw|guides?|pick'?ems|sponsors?|twitch drops|q&a|patch notes)\b|#cdl/i;
/** What a reveal is, by its title: kinds the Wardrobe takes (lib/updatr/issue.ts), else none. "SET" in capitals is THE FINALS' word for an outfit. */
const DRESS = [
  ["collab", /\b(collab(oration)?s?|crossover)\b/i],
  ["skin", /\b(outfits?|skins?|costumes?|cosmetics?|bundles?|battle pass|operators?)\b|\bSETS?\b/],
  ["character", /\b(character|agent|descendant|operator)\s+(demo|trailer|teaser|reveal|showcase)\b/i],
];
const dressOf = (title) => DRESS.find(([, re]) => re.test(title))?.[0];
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

/** A channel's feed → its uploads (Shorts are told by their link; a game's channel says whose game). */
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
    ...(channel.game ? { game: channel.game } : {}),
  }));
}

async function readFeed(channel) {
  const res = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${channel.id}`, { signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.text();
}

/** An upload's address in the s2 store (sixteen hex, as the store keys a story). */
export const uploadKey = (vid) => crypto.createHash("sha1").update(`yt:${vid}`).digest("hex").slice(0, 16);

/**
 * Every channel's uploads, each once: the feeds read now over what the
 * collector kept of them (`stored`, the same shape), the newer reading of
 * one (its views) winning. `counts`: what each channel's feed gave now.
 */
export async function readUploads({ read = readFeed, stored = [], log = console.log } = {}) {
  const feeds = await Promise.all(
    ALL_CHANNELS.map(async (c) => {
      try {
        return parseFeed(await read(c), c);
      } catch (err) {
        log(`channels: ${c.name}'s feed did not answer (${err instanceof Error ? err.message : err})`);
        return [];
      }
    }),
  );
  const byVid = new Map();
  for (const u of stored) if (u?.vid && channelOf(u.channel)) byVid.set(u.vid, { ...u, ...(channelOf(u.channel).game ? { game: channelOf(u.channel).game } : {}) });
  for (const u of feeds.flat()) if (u.vid) byVid.set(u.vid, u);
  return { uploads: [...byVid.values()], counts: new Map(ALL_CHANNELS.map((c, i) => [c.id, feeds[i].length])), kept: stored.length };
}

/* ---------- telling the same trailer ---------- */

/** The dressing a channel puts after a title: its platform. */
const TAILS = [/\s*\|\s*PS\s?[45][^|]*$/i, /\s*[–—-]\s*Nintendo Switch(\s*2)?\s*$/i, /\s*\|\s*Xbox[^|]*$/i];
/** Platform names, wherever they sit (the number goes with the name). */
const PLATFORMS = /\b(nintendo switch(\s*2)?|xbox (series x\s*\|?\s*s|one|game pass)|playstation\s?[45]?|ps\s?vr\s?2|ps\s?[45])\b/gi;
const NOISE = new Set(["official", "trailer", "the", "a", "an", "and", "new", "video", "4k", "hd", "uhd", "xbox", "nintendo", "switch", "pc", "steam"]);
const numeral = (t) => /^\d+$/.test(t) || /^(ii|iii|iv|vi|vii|viii|ix)$/.test(t);
/** A title that says it is a trailer: in English, or in Spanish (tráiler, avance) for the screen's Spanish-language channels. */
export const saysTrailer = (title) => /\b(tr[aá]iler|teaser|avance)(?![a-z])/i.test(title);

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
    .replace(/ (\||-|–|—|丨) /g, "\u00a0– ");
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
  const hit = FRANCHISES.find((f) => !["film", "books", "tv", "radar", "magz", "shoots"].includes(f.id) && t.includes(` ${plain(f.name).replace(/[^a-z0-9]+/g, " ")} `));
  return hit ? hit.id : "radar";
}

/** The words of a trailer's title that say what kind it is, not what it is of. */
const KIND_WORDS = /^(launch|reveal|announcement|announce|release|date|gameplay|update|expansion|dlc|teaser|story|overview|first|look|cinematic|season|accolades|showcase|deep|dive|world|premiere|final|character|spotlight|pc|ps5|ps4|playstation|series|x|s|out|now|coming|soon)$/;

/**
 * The story a trailer's news is already in: one whose title has every word of
 * what the trailer is of (two words at least, its kind left out), told within
 * ten days of it.
 */
export function toldAbout(real, told) {
  for (const m of real) {
    const name = m.key.filter((w) => !KIND_WORDS.test(w));
    if (name.length < 2) continue;
    const hit = told.find((t) => Math.abs(t.at - m.at) <= 10 * 24 * HOUR && name.every((w) => t.w.has(w)));
    if (hit) return hit;
  }
  return null;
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
 *   uploads      or the uploads already read (readUploads), for both runs
 *   limit        how many the week keeps (TRAILERS, less the screen's)
 */
export async function channelTrailers({ date, days, aired = new Set(), kept = [], stories = [], read = readFeed, check = checkVideo, log = console.log, uploads: given, limit = TRAILERS }) {
  const end = Date.parse(`${date}T23:59:59-06:00`);
  const start = Date.parse(`${date}T00:00:00-06:00`) - days * 24 * HOUR;

  const { uploads: all, counts, kept: stored } = given ?? (await readUploads({ read, log }));
  // A game's own channel: anything but its chatter. An outlet: what says trailer (below, once grouped).
  const uploads = all.filter((u) => u.vid && !u.short && u.at >= start && u.at <= end && !(u.game && CHATTER.test(u.title)));
  if (!uploads.length) return kept;

  const noon = (day) => Date.parse(`${day}T12:00:00-06:00`);
  const members = uploads.map((u) => ({ ...u, key: keyOf(u.title), tail: tailOf(u.title) }));
  const byVid = new Map(members.map((m) => [m.vid, m]));
  // A kept trailer is its upload, when the feed still has it; else it stands in for itself.
  for (const e of kept) {
    const live = e.video && byVid.get(e.video.id);
    if (live) live.kept = e;
    else if (e.video) {
      const channel = ALL_CHANNELS.find((c) => c.name === e.source);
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
  // The stories (not trailers) the two weeks told, by the words of their titles.
  const told_ = stories.filter((e) => !e.reel && e.title && e.franchise !== "magz" && e.franchise !== "shoots").map((e) => ({ id: e.id, at: noon(e.date ?? e.added ?? date), w: new Set(wordsOf(e.title)) }));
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
    // A followed game's own trailer counts as one on several channels: the reader follows it.
    const weight = views >= BIG ? 3 : channels > 1 || real.some((m) => m.game && m.game !== "radar") ? 2 : 1;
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
    if (!real.some((m) => m.game || saysTrailer(m.title)) || (channels < 2 && views < barOf(real[0].channel))) continue;
    // Carried by an issue before, this week's or last week's, and dropped since: never new again (Marcos, 16 Dec:
    // "why I have seen this records guy like in five editions!?": MR. RECORDS' 9 Dec trailer left Nº50 in its last
    // runs and came back new in Nº51, whose first run looks seven days back). `aired` is every video the issues ever
    // carried (edition.mjs), not just what they hold now.
    const again = real.find((m) => aired.has(m.vid));
    if (again) {
      log(`channels: "${real[0].title}" was in an issue before, not new again`);
      continue;
    }
    // A trailer of news a story already told, this week or last, is that story's, not a new post (Marcos, 15 Dec:
    // "why do I still see so many repeated posts?": Dead Rising Wreckoning's announcement, told on the 13th, came
    // back on the 14th as its trailer).
    const about = toldAbout(real, told_);
    if (about) {
      log(`channels: "${real[0].title}" is ${about.id}'s news, told already`);
      continue;
    }
    news.push({ real, weight, views, first: Math.min(...real.map((m) => m.at)) });
  }
  // Kept trailers the feeds no longer reach stay as they are.
  for (const e of kept) {
    if (told.has(e.id)) continue;
    out.push(e);
    const channel = ALL_CHANNELS.find((c) => c.name === e.source);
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
    // A game's own channel says whose it is.
    const game = real.find((m) => m.game)?.game;
    const dress = dressOf(pick.title);
    const entry = {
      id,
      franchise: game ?? franchiseOf(pick.title),
      kind: dress ?? "game",
      status: "out",
      importance: weight,
      title: cleanTitle(pick.title),
      dek: dekOf(pick.by, with_),
      body: [...words, credit(pick.by, with_, words.length > 0)],
      date: crDay(first),
      tags: ["trailer", ...(kind ? [kind] : []), ...(dress ? [dress] : [])],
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
  const firsts = ALL_CHANNELS.map((c) => best.find((e) => e.source === c.name)).filter(Boolean);
  const keep = new Set([...firsts, ...best.filter((e) => !firsts.includes(e))].slice(0, limit).map((e) => e.id));
  const week = out.filter((e) => keep.has(e.id)).sort((a, b) => (b.date ?? "").localeCompare(a.date ?? "") || a.id.localeCompare(b.id));
  const before = new Set(kept.map((e) => e.id));
  const fresh = week.filter((e) => !before.has(e.id)).length;
  const shared = week.filter((e) => / too; one upload/.test(e.body.at(-1) ?? "")).length;
  const from = ALL_CHANNELS.map((c) => `${c.name} ${week.filter((e) => e.source === c.name).length}`).join(", ");
  log(
    `channels: ${uploads.length} uploads in the window (feeds now: ${ALL_CHANNELS.map((c) => `${c.name} ${counts.get(c.id) ?? 0}`).join(", ")}; ${stored} kept by the collector); ` +
      `${week.length} trailers in the week (${fresh} new, ${shared} on more than one channel), shown from ${from}`,
  );
  return week;
}

/* ---------- Shorts ---------- */

/** A Short's title without its hashtags and its emoji (the page sets it in capitals). */
export const shortTitle = (title) =>
  cleanTitle(
    title
      .replace(/(^|\s)#[\p{L}\p{N}_]+/gu, " ")
      .replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, "")
      .replace(/\s+([.!?…])/g, "$1"),
  ).replace(/( –\s*)+$/, "");

/**
 * The week's Shorts as stored entries (reel: true, the video a Short), from
 * the followed games' own channels (their bar, GAME_BAR) and an outlet's
 * that names a followed game (the outlet's bar). Not their chatter, not a
 * Short a story or a trailer of the week already carries (`taken`), nor the
 * Short of a trailer its own channel put up too. Each channel takes its turn,
 * its most watched first, so one loud channel doesn't lead the pages: SHORTS
 * (no limit now) and REVEALS reveals besides (an outfit, a set, a collab: the
 * Wardrobe's), or the `limit` and `reveals` a run asks for. Once in the week
 * a Short stays.
 */
export async function channelShorts({ date, days, aired = new Set(), kept = [], taken = [], read = readFeed, check = checkVideo, log = console.log, uploads: given, limit = SHORTS, reveals = REVEALS }) {
  const end = Date.parse(`${date}T23:59:59-06:00`);
  const start = Date.parse(`${date}T00:00:00-06:00`) - days * 24 * HOUR;
  const { uploads: all } = given ?? (await readUploads({ read, log }));
  // What an issue carried before and dropped never comes back new (channelTrailers, aired); what it holds now stays.
  const holds = new Set(kept.map((e) => (e.video && typeof e.video === "object" ? e.video.id : null)).filter(Boolean));
  const vids = new Set([...[...aired].filter((v) => !holds.has(v)), ...[...taken, ...kept].map((e) => (e.video && typeof e.video === "object" ? e.video.id : null)).filter(Boolean)]);
  // A trailer's own Short: the same words, from the same channel.
  const trailers = taken.filter((e) => e.video && typeof e.video === "object").map((e) => ({ by: e.source, key: new Set(keyOf(e.video.title ?? e.title)) }));
  const twin = (u) => {
    const key = keyOf(u.title);
    return key.length >= 2 && trailers.some((t) => t.by === u.by && key.every((w) => t.key.has(w)));
  };
  const game = (u) => u.game ?? (franchiseOf(u.title) !== "radar" ? franchiseOf(u.title) : null);
  const fresh = all.filter((u) => u.vid && u.short && u.at >= start && u.at <= end && !vids.has(u.vid) && !CHATTER.test(u.title) && game(u) && u.views >= barOf(u.channel) && !twin(u));

  // Each channel's, most watched first; then in turns.
  const queues = new Map();
  for (const u of fresh.sort((a, b) => b.views - a.views || a.vid.localeCompare(b.vid))) queues.set(u.channel, [...(queues.get(u.channel) ?? []), u]);
  const order = [];
  for (let round = 0; [...queues.values()].some((q) => q.length > round); round++) for (const q of queues.values()) if (q[round]) order.push(q[round]);

  const out = [...kept];
  const count = (reveal) => out.filter((e) => ["skin", "collab", "character"].includes(e.kind) === reveal).length;
  const ids = new Set([...taken, ...kept].map((e) => e.id));
  for (const u of order) {
    const dress = dressOf(u.title);
    if (count(!!dress) >= (dress ? reveals : limit)) continue;
    const video = await check(`https://www.youtube.com/shorts/${u.vid}`);
    if (!video || video.kind !== "short") continue;
    const title = shortTitle(u.title);
    const base = `sht-${slug(plain(title)) || u.vid.toLowerCase()}`;
    let id = base;
    for (let i = 2; ids.has(id); i++) id = `${base}-${i}`;
    ids.add(id);
    const words = blurb(u.text.replace(/(^|\s)#[\p{L}\p{N}_]+/gu, " "));
    const entry = {
      id,
      franchise: game(u),
      kind: dress ?? "game",
      status: "out",
      importance: 1,
      title,
      dek: `Short from ${whose(u.by)} channel.`,
      body: [...words, `From ${whose(u.by)} channel.`],
      date: crDay(u.at),
      tags: ["short", ...(dress ? [dress] : [])],
      source: u.by,
      url: `https://www.youtube.com/shorts/${u.vid}`,
      video,
      reel: true,
    };
    if (video.thumb) entry.image = video.thumb;
    out.push(entry);
  }
  const week = out.sort((a, b) => (b.date ?? "").localeCompare(a.date ?? "") || a.id.localeCompare(b.id));
  const by = [...new Set(week.map((e) => e.source))].map((n) => `${n} ${week.filter((e) => e.source === n).length}`).join(", ");
  log(`shorts: ${fresh.length} Shorts past the bars; ${week.length} in the week (${count(true)} reveals, ${week.length - kept.length} new)${by ? `, from ${by}` : ""}`);
  return week;
}

/** A Short of the channels (its id starts with sht-), not a trailer. */
export const isShort = (e) => e.reel === true && typeof e.id === "string" && e.id.startsWith("sht-");

/* ---------- by hand ---------- */

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const arg = (name) => {
    const i = process.argv.indexOf(`--${name}`);
    return i > 0 ? process.argv[i + 1] : undefined;
  };
  const date = arg("date") || new Date(Date.now() - CR).toISOString().slice(0, 10);
  const dir = arg("feeds");
  const days = Number(arg("days") || 2);
  const uploads = await readUploads({ read: dir ? async (c) => fs.promises.readFile(path.join(dir, `feed-${c.id}.xml`), "utf8") : undefined });
  const week = await channelTrailers({ date, days, uploads });
  for (const e of week) console.log(`${e.date}  ${e.importance}  ${e.kind.padEnd(9)} ${e.source.padEnd(15)}  ${e.id}\n            ${e.title}\n            ${e.dek}`);
  const shorts = await channelShorts({ date, days, taken: week, uploads });
  for (const e of shorts) console.log(`${e.date}  short  ${e.kind.padEnd(9)} ${e.source.padEnd(15)}  ${e.id}\n            ${e.title}`);
}
