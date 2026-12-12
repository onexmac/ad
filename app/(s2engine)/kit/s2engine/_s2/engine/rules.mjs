/**
 * s2 engine: choosing stories by rule (data/updatr/s2.json), so the model is
 * asked only to put the chosen ones into words. Pure functions: candidates in
 * (scripts/updatr/s2/feeds.mjs), entries out, in the brief's shape
 * (scripts/updatr/schema.mjs, Entry).
 *
 *   compile   the rules' patterns as regular expressions
 *   classify  a candidate's game (Watched's when it names one), why it is
 *             dropped, its kind, its points, its date and status
 *   pick      dedupe, skip what the issue already has, rank, cap each part
 *             by the reader's mix
 *   entryOf   a pick as an entry, worded from the feed's own lines (the
 *             writer, scripts/updatr/s2/write.mjs, rewords it when it can)
 */
import fs from "node:fs";
import { canonical } from "./feeds.mjs";

/** "(?i)…" (case-insensitive, as the rules file writes it) or as written. */
export const re = (src) => {
  const i = src.startsWith("(?i)");
  return new RegExp(i ? src.slice(4) : src, i ? "i" : "");
};

/** The rules with their patterns compiled. */
export function compile(raw) {
  return {
    ...raw,
    games: Object.entries(raw.games)
      .filter(([, g]) => g && typeof g === "object")
      .map(([id, g]) => ({ id, steam: g.steam ?? null, title: g.title ? re(g.title) : null })),
    steamDrop: raw.steamDrop ? re(raw.steamDrop) : null,
    drop: Object.entries(raw.drop).filter(([k]) => k !== "about").map(([name, src]) => [name, re(src)]),
    signals: Object.entries(raw.signals)
      .filter(([k]) => k !== "about")
      .map(([name, s]) => ({ name, points: s.points, re: s.re ? re(s.re) : null, hours: s.hours ?? null })),
    kinds: Object.entries(raw.kinds).filter(([k]) => k !== "about").map(([kind, src]) => [kind, re(src)]),
  };
}

/** What the reader follows (read here, not through schema.mjs, so the collector needs no packages). */
const FRANCHISES = JSON.parse(fs.readFileSync(new URL("../../../data/updatr/franchises.json", import.meta.url), "utf8"));
const BY_ID = new Map(FRANCHISES.map((f) => [f.id, f]));
const DAY = 86400000;
/** Costa Rica runs on UTC-6 all year: a story's day is its day there. */
const crDay = (iso) => new Date(Date.parse(iso) - 6 * 3600000).toISOString().slice(0, 10);

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const MONTH = "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?";
const DATES = [
  // December 11, 2026 / Dec 11 / December 11th
  new RegExp(`\\b${MONTH}\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s+(\\d{4}))?\\b`, "gi"),
  // 11 December 2026 / 11th Dec
  new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+${MONTH}(?:,?\\s+(\\d{4}))?\\b`, "gi"),
  // 2026-12-11
  /\b(\d{4})-(\d{2})-(\d{2})\b/g,
];
/** Words that make a date in a sentence the story's own: when it comes out or starts (an end date is not its date). */
const WHEN_WORDS = /\b(releas|launch|out\b|available|arriv|begin|start|live|coming|drops?\b|kicks? off|lands?\b|theat(er|re)s?\b|cinemas?\b|premier|streaming)/i;

/** Every date a text names, as YYYY-MM-DD, each read against `pub` for its year. */
function datesIn(text, pub) {
  const out = [];
  const base = Date.parse(pub);
  const add = (y, m, d) => {
    if (!(m >= 0 && m < 12 && d >= 1 && d <= 31)) return;
    let year = y;
    if (!year) {
      // No year: the one that puts the date nearest after the story (up to ten months on), else before it.
      const pubYear = new Date(base).getUTCFullYear();
      year = [pubYear, pubYear + 1, pubYear - 1].find((cand) => {
        const t = Date.UTC(cand, m, d);
        return t >= base - 60 * DAY && t <= base + 300 * DAY;
      });
      if (!year) return;
    }
    out.push(new Date(Date.UTC(year, m, d)).toISOString().slice(0, 10));
  };
  for (const m of text.matchAll(DATES[0])) add(m[3] ? Number(m[3]) : null, MONTHS.indexOf(m[1].slice(0, 3).toLowerCase()), Number(m[2]));
  for (const m of text.matchAll(DATES[1])) add(m[3] ? Number(m[3]) : null, MONTHS.indexOf(m[2].slice(0, 3).toLowerCase()), Number(m[1]));
  for (const m of text.matchAll(DATES[2])) add(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return out;
}

/**
 * The story's own date: one its title names, else the first its text names in
 * a sentence about it coming out or starting. Never a guess: none found, none given.
 */
export function whenOf(c) {
  const pub = c.published ?? new Date().toISOString();
  const inTitle = datesIn(c.title, pub)[0];
  if (inTitle) return inTitle;
  for (const sentence of (c.text ?? "").split(/(?<=[.!?])\s+|\n/).slice(0, 12)) {
    if (!WHEN_WORDS.test(sentence)) continue;
    const d = datesIn(sentence, pub)[0];
    if (d) return d;
  }
  return null;
}

/** A candidate's verdict under the rules: its game and part, or why it is dropped; its kind, points and dates. */
export function classify(c, R, now = Date.now()) {
  const game = c.franchise ?? R.games.find((g) => g.title?.test(c.title))?.id ?? null;
  const part = game ? "watched" : c.part;
  let drop = null;
  if (c.feed?.startsWith("steam-") && R.steamDrop?.test(c.title)) drop = "steam notice";
  else drop = R.drop.find(([, rx]) => rx.test(c.title))?.[0] ?? null;

  const hits = [];
  let titlePoints = 0;
  let points = 0;
  for (const s of R.signals) {
    let hit = false;
    if (s.re) hit = s.re.test(c.title);
    else if (s.name === "fresh") hit = !!c.published && now - Date.parse(c.published) <= (s.hours ?? 24) * 3600000;
    else if (s.name === "official") hit = !!c.official;
    else if (s.name === "pictured") hit = !!c.image;
    if (!hit) continue;
    hits.push(s.name);
    points += s.points;
    if (s.re) titlePoints += s.points;
  }
  // A point from the title, a followed game's own post on Steam (its studio's
  // word on it is news), or a platform's own blog (Xbox Wire, the PlayStation
  // Blog: half their posts were dropped here, "New XBOX Announcements from The
  // Game Awards" among them, and Sources ran dry; the writer still turns away
  // what isn't news).
  if (!drop && !titlePoints && !c.feed?.startsWith("steam-") && !c.official) drop = "no signal";

  const kind = R.kinds.find(([, rx]) => rx.test(c.title))?.[0] ?? "game";
  const date = c.published ? crDay(c.published) : null;
  const when = whenOf(c);
  const today = crDay(new Date(now).toISOString());
  const status = when
    ? when > today
      ? "upcoming"
      : hits.includes("update") || kind !== "game"
        ? "live"
        : "out"
    : /\b(announc|reveal|trailer|teaser|coming|delay)/i.test(c.title)
      ? "upcoming"
      : hits.includes("update")
        ? "live"
        : "out";
  // 3 when it changes what the reader does this week, 2 worth knowing, 1 context.
  const soon = when && when >= today && Date.parse(when) - Date.parse(today) <= 7 * DAY;
  const importance = soon || points >= 7 ? 3 : points >= 4 ? 2 : 1;
  return { game, part, drop, kind, points, hits, date, when, status, importance };
}

const STOP = new Set("the a an and or of to in on for with at by from is are was be its it this that new now out as into how what why who your you our will has have after over up more than just about".split(" "));
/** A title's words, for telling one story from another. */
export const words = (t) =>
  new Set(
    t
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .split(/[^a-z0-9.]+/)
      .map((w) => w.replace(/^\.+|\.+$/g, ""))
      .filter((w) => w.length > 1 && !STOP.has(w)),
  );
export function jaccard(a, b) {
  if (!a.size || !b.size) return 0;
  let both = 0;
  for (const w of a) if (b.has(w)) both++;
  return both / (a.size + b.size - both);
}

/** How a story is ranked within its part: points, then the studio's own word, a picture, then the newest. */
const rank = (a, b) =>
  b.v.points - a.v.points || Number(b.c.official) - Number(a.c.official) || Number(!!b.c.image) - Number(!!a.c.image) || Date.parse(b.c.published ?? 0) - Date.parse(a.c.published ?? 0);

/**
 * How many news stories the day's edition holds (Marcos, 9 Dec: "Let's go
 * 36 and 64 per edition"): the morning's and the refresh's, the 7 pm full
 * one's (s2.json, perRun), whatever the reader's mix.
 */
export const editionOf = (R, full = false) => (full ? R.perRun.full : R.perRun.size);

const PARTS = ["watched", "sources", "random"];

/**
 * The run's size and each part's room in it, in the reader's weights (Marcos,
 * 8 Dec: "On s2 if there aren't enough news from watches. You crank up the
 * sources to fill. If both of those aren't enough then you bring more
 * randoms. But always respect the original setup weight (allow some tolerance
 * in the percentage to have some range to pick news to fill an edition)").
 * `want`: each part's share of the run. A morning or a full run fills the
 * day's edition up to its size (editionOf), less what the day holds already
 * (`have`: an earlier run's, the refresh's rotated ones too, which a full run
 * brings back), each part up to its share of the edition; the refresh wants
 * what it rotated out of each part (`limit`). `tolerance`: how far past its
 * points a part may go in the issue (s2.json `fill`); a part at no points
 * takes none.
 */
export function roomOf(R, mix, { full = false, limit = null, have = null } = {}) {
  const sum = PARTS.reduce((a, p) => a + Math.max(0, mix[p] ?? 0), 0) || 1;
  const share = Object.fromEntries(PARTS.map((p) => [p, Math.max(0, mix[p] ?? 0) / sum]));
  let want;
  // The refresh replaces every story it rotated out, part by part; the fill
  // below moves what a part can't find to the others. Capping at the part's
  // share of a whole run left it short (9 Dec: 8 out, 4 in).
  if (limit) want = Object.fromEntries(PARTS.map((p) => [p, Math.max(0, limit[p] ?? 0)]));
  else {
    // What the edition still has room for, shared out by what each part is
    // short of its share of the edition, the odd ones to the largest remainders.
    const edition = editionOf(R, full);
    const h = Object.fromEntries(PARTS.map((p) => [p, Math.max(0, have?.[p] ?? 0)]));
    const size = Math.max(0, edition - PARTS.reduce((a, p) => a + h[p], 0));
    const short = PARTS.map((p) => Math.max(0, edition * share[p] - h[p]));
    const all = short.reduce((a, x) => a + x, 0);
    const exact = short.map((x) => (all ? (x * size) / all : 0));
    want = Object.fromEntries(PARTS.map((p, k) => [p, Math.floor(exact[k])]));
    let left = size - PARTS.reduce((a, p) => a + want[p], 0);
    for (const k of exact.map((x, k) => k).sort((a, b) => (exact[b] % 1) - (exact[a] % 1))) {
      if (left <= 0) break;
      if (share[PARTS[k]] > 0) {
        want[PARTS[k]]++;
        left--;
      }
    }
  }
  const size = PARTS.reduce((a, p) => a + want[p], 0);
  return { size, share, want, tolerance: (R.fill?.tolerance ?? 10) / 100 };
}

/**
 * Random's test: a story counts when its title or first lines name one of
 * the reader's topics, two points for the whole topic, one for its last word.
 */
export function topicPoints(c, topics) {
  const hay = `${c.title}\n${(c.text ?? "").slice(0, 400)}`.toLowerCase();
  let best = 0;
  let topic = null;
  for (const t of topics) {
    const whole = t.toLowerCase();
    const last = whole.split(/\s+/).at(-1);
    const has = (w) => new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}s?\\b`, "i").test(hay);
    const p = has(whole) ? 2 : last.length > 2 && has(last) ? 1 : 0;
    if (p > best) [best, topic] = [p, t];
  }
  return { points: best, topic };
}

/* ---------- what the reader saw ---------- */

/*
 * Marcos, 8 Dec: "if the user saw the article (taped or got at least
 * expanded). Don't show it on following issues, unless that topic got an
 * update (you are repeating stories from different medias but the same
 * info)." A story the reader saw (opened, brought forward or judged:
 * lib/updatr/taste.ts, markSeen; reader.mjs, `seen`) closes its topic: another
 * outlet's story on it is left out, unless it moved.
 *
 *   topic    the same game (a followed one, or both on the radar) and titles
 *            on the same subject: two words at least in common past the
 *            game's name and the words of what happened, and most of the
 *            shorter title's;
 *   moved    something the seen stories (title and dek) didn't say: what
 *            happened (announced, dated, out, delayed, patched, leaked,
 *            ended, a deal, the numbers), a number or a date, or two words of
 *            new subject.
 *
 * A story that moved goes on with `update` (the title it follows), so the
 * writer, when it runs, can still say it tells nothing new (write.mjs).
 */
const SAYS = {
  announced: /\b(announce[sd]?|announcement|reveal(s|ed)?|unveil(s|ed)?|tease[sd]?|teaser)\b/i,
  dated: /\b(release date|launch date|dated|coming (on|in)|arrives?|arriving|set for|slated|launch(es)? (on|in) )/i,
  // "launches" with no date after it is out ("launches to positive reviews"); "launches on December 16" is dated.
  out: /\b(out now|now (live|available|out)|available now|is (out|live)|launched|released|live today|out today|goes live|early access|launch trailer|launches(?!\s+(?:on|in|this|next|later|early|date)\b)(?!\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b)(?!\s+\d))\b/i,
  delayed: /\b(delay(s|ed)?|postpone[sd]?|pushed back|push(es)? back)\b/i,
  patched: /\b(patch(es|ed)?|hotfix(es)?|patch notes|balance changes?|nerf(s|ed)?|buff(s|ed)?|update \d)/i,
  leaked: /\b(leak(s|ed)?|rumou?r(s|ed)?|datamine[sd]?|reportedly|insider)\b/i,
  ended: /\b(cancel+ed|cancels?|shut(ting|s)? down|end of service|sunset(ting|s)?|delisted)\b/i,
  deal: /\b(sale|discount(ed)?|free|price[sd]?)\b/i,
  numbers: /\b(sold|sales figures?|million|record|peak|concurrent|metacritic|opencritic|review scores?|\d+\/10)\b/i,
};
/** Words of what happened, words every headline uses and the platforms: not the subject ("announced for PS5 and PC" is no topic). */
const PLAIN = new Set(
  "announce announces announced announcement reveal reveals revealed unveil unveils unveiled tease teases teased teaser release releases released releasing date dated launch launches launched coming arrives arrive arriving set slated out live available today delay delays delayed postponed patch patches patched hotfix notes update updates updated leak leaks leaked rumor rumour rumors reportedly cancelled canceled ends ended sale discount free price trailer video official first look game games gets get adds add brings bring shows show makes make takes comes says here heres everything know need details finally officially next season chapter episode part act volume edition version dlc expansion mode event year ps5 ps4 pc xbox series switch steam playstation nintendo consoles console mobile ios android".split(
    " ",
  ),
);
const MONTH_WORD = new RegExp(`^(${MONTHS.join("|")})[a-z]*$`);
/** A game's names, as words (its own and the ones its rule reads it by: Modern Warfare is Call of Duty), so two stories on one game aren't the same subject for its name alone. */
const S2_GAMES = JSON.parse(fs.readFileSync(new URL("../../../data/updatr/s2.json", import.meta.url), "utf8")).games ?? {};
const NAMES = new Map(
  FRANCHISES.map((f) => [f.id, words(`${f.name} ${(S2_GAMES[f.id]?.title ?? "").replace(/\(\?i\)|\\b|[()|?\\]/g, " ")}`)]),
);
const nameWords = (game) => NAMES.get(game) ?? new Set();
/** "Season 3" as one word, "season3": which season is the subject, and a one-digit number is no word of its own. */
const joined = (text) => text.replace(/\b(season|chapter|episode|part|act|volume|update|patch|version|year)\s+(\d+(?:\.\d+)*)\b/gi, "$1$2");
/** A title's subject: its words less the game's name and the plain words. */
const subjectOf = (title, game) => {
  const name = nameWords(game);
  // A month or a bare number is a fact, not a subject ("December 2026" is two stories' dates, not their topic).
  return new Set([...words(joined(title))].filter((w) => !name.has(w) && !PLAIN.has(w) && !MONTH_WORD.test(w) && !/^[\d.]+$/.test(w)));
};
/** What a text says happened. */
const saysOf = (text) => new Set(Object.keys(SAYS).filter((k) => SAYS[k].test(text)));
/** The numbers and dates in a text (a version, a day, a month, a price). */
const factsOf = (text) => new Set([...words(joined(text))].filter((w) => /\d/.test(w) || MONTH_WORD.test(w)));

/** Stories ready to compare (the reader's seen ones, or the ones the issue already tells): every page each was read from, its game, subject, what happened and its facts. */
export const seenOf = (read = []) =>
  read
    .filter((e) => e && e.title)
    .map((e) => {
      const game = e.franchise ?? "radar";
      const all = `${e.title}\n${e.dek ?? ""}`;
      const urls = new Set([e.url, ...(e.also ?? [])].filter(Boolean).map(canonical));
      return { title: e.title, url: e.url ? canonical(e.url) : "", urls, date: e.date ?? e.added ?? null, game, subject: subjectOf(e.title, game), says: saysOf(all), facts: factsOf(all), words: words(joined(all)) };
    });

/** Whether a story is on a seen story's topic. */
export function sameTopic(story, seen) {
  if ((seen.url && seen.url === story.url) || seen.urls?.has(story.url)) return true;
  if ((story.game ?? "radar") !== seen.game) return false;
  const both = [...story.subject].filter((w) => seen.subject.has(w));
  if (!both.some((w) => /[a-z]/.test(w)) || both.length / Math.min(story.subject.size, seen.subject.size) < 0.5) return false;
  // Two words at least; on a followed game one will do when it says which (season9, update12.6.0) or is a long one.
  return both.length >= 2 || (story.game !== "radar" && both.some((w) => /\d/.test(w) || w.length >= 6));
}

/**
 * What a story on seen topics says that they didn't: null when nothing (the
 * same info). A reveal moves a topic only from a rumour (the trailer the
 * reader saw, revealed again by another outlet, is the same news); a rumour
 * never moves one.
 */
export function movedFrom(story, seen, { strict = false, plainYear = strict } = {}) {
  const said = new Set(seen.flatMap((t) => [...t.says]));
  const knew = new Set(seen.flatMap((t) => [...t.facts]));
  const known = new Set(seen.flatMap((t) => [...t.words]));
  const says = [...story.says].filter((k) => !said.has(k) && k !== "leaked" && (k !== "announced" || said.has("leaked")));
  if (says.length) return says.join(", ");
  // Against what the issue told, this year alone is an event's name ("The Game Awards 2026"), not news.
  const facts = [...story.facts].filter((f) => !knew.has(f) && !(plainYear && f === String(new Date().getUTCFullYear())));
  if (facts.length) return facts.join(", ");
  // Against what the issue told, new words are only another outlet's way of saying it: a new happening or a new fact moves it, nothing else.
  if (strict) return null;
  const fresh = [...story.subject].filter((w) => !known.has(w) && w.length > 3);
  return fresh.length >= 2 ? fresh.slice(0, 3).join(", ") : null;
}

/* ---------- the headlines ---------- */

/*
 * Marcos, 12 Dec, on the Knights of the Old Republic Remake's reveal at The
 * Game Awards, which no edition told that morning (Gematsu and VGC had it by
 * 4 am, both Random's outlets, and Random takes only the reader's topics):
 * "is the sort of thing it should have popped up". A headline is news every
 * outlet tells: a story whose subject (three words of it at least, the
 * game's name included) other outlets' stories carry within `hours`, from
 * `outlets` outlets or more, counting every story read, the dropped ones too
 * (a guide or a list on it says it is big as well). The game's own posts on
 * Steam don't count: they are one outlet's word.
 */
const subjectWords = (title) => new Set([...subjectOf(title, "radar")].filter((w) => w.length >= 3 && /[a-z]/.test(w)));
const sharedOf = (a, b) => [...a].filter((w) => b.has(w)).length;
/** What happened that makes another story on a headline news of its own. */
const APART = new Set(["dated", "out", "delayed", "patched", "ended"]);
/** Which outlets tell each story (its key → the outlets, its own included, and the stories on it). */
export function coverageOf(candidates, { now = Date.now(), hours = 36, shared = 3 } = {}) {
  const recent = candidates
    .filter((c) => c.published && !c.feed?.startsWith("steam-"))
    .filter((c) => {
      const t = Date.parse(c.published);
      return Number.isFinite(t) && t <= now + 3600000 && now - t <= hours * 3600000;
    })
    .map((c) => ({ c, s: subjectWords(c.title) }));
  const out = new Map();
  for (const a of recent) {
    const outlets = new Set([a.c.feed]);
    const on = [];
    for (const b of recent) {
      if (b === a) continue;
      let n = 0;
      for (const w of a.s) if (b.s.has(w)) n++;
      if (n < shared) continue;
      outlets.add(b.c.feed);
      on.push(b.c.key);
    }
    out.set(a.c.key, { outlets, on });
  }
  return out;
}

/**
 * The run's picks: candidates classified, the dropped left out, one story
 * told once (the same page, or titles that share half their words: the best
 * kept, the others' pages kept as its `also`), what the issue already tells
 * skipped, what the reader saw skipped unless it moved (`read`), then each
 * part ranked and given its share of the run by the reader's mix; a part with
 * too few leaves its room to Sources, then Random, each only as far as its
 * part of the issue stays within its points and the tolerance (roomOf):
 * `have`, what the week's issue holds of each part before the run, and the
 * run's picks together.
 */
export function pick(candidates, { rules: R, mix, topics = [], seen = [], before = [], read = [], now = Date.now(), full = false, limit = null, have = null, nodes = null }) {
  // `full`: the 7 pm edition holds more (editionOf); `limit`: the refresh adds as many as it rotated out, part by part.
  const room = roomOf(R, mix, { full, limit, have });
  const tally = { read: candidates.length, dropped: {}, twins: 0, told: 0, back: 0, saw: 0, moved: 0, headlines: [] };
  // The headlines: news three outlets or more tell (coverageOf, s2.json `headline`).
  const H = R.headline ?? null;
  const cov = H ? coverageOf(candidates, { now, hours: H.hours ?? 36, shared: H.shared ?? 3 }) : new Map();
  const live = [];
  for (const c of candidates) {
    let v = classify(c, R, now);
    if (v.drop) {
      tally.dropped[v.drop] = (tally.dropped[v.drop] ?? 0) + 1;
      continue;
    }
    if (c.published && now - Date.parse(c.published) > R.keepDays * DAY) {
      tally.dropped.old = (tally.dropped.old ?? 0) + 1;
      continue;
    }
    const cover = cov.get(c.key) ?? null;
    const n = cover?.outlets.size ?? 0;
    const headline = H && n >= (H.outlets ?? 3) && v.part !== "watched" ? n : 0;
    if (headline)
      v = { ...v, part: "sources", points: v.points + Math.min(H.most ?? 8, (n - 1) * (H.points ?? 2)), hits: [...v.hits, "headline"], importance: Math.max(v.importance, n >= 4 ? 3 : 2) };
    live.push({ c, v, w: words(c.title), also: [], cover, headline });
  }
  live.sort(rank);
  // One story, one entry: the first (best ranked) of its twins stands for them.
  let kept = [];
  const byKey = new Set();
  for (const s of live) {
    if (byKey.has(s.c.key)) {
      tally.twins++;
      continue;
    }
    const twin = kept.find((k) => (k.v.game ?? "") === (s.v.game ?? "") && jaccard(k.w, s.w) >= 0.5);
    if (twin) {
      tally.twins++;
      if (twin.also.length < 3) twin.also.push(s.c.url);
      if (!twin.c.image && s.c.image) twin.c = { ...twin.c, image: s.c.image };
      continue;
    }
    byKey.add(s.c.key);
    kept.push(s);
  }
  // A headline stands for the run's other stories on it, unless one tells a
  // new happening (a date, a launch, a delay, a patch, an end): the reveal,
  // its trailer and the outlets' takes on them are one entry, the rest its
  // other pages. The best ranked headline of a story stands; a followed
  // game's stories are Watched's own.
  const folded = new Set();
  for (const k of kept) {
    if (!k.headline || folded.has(k)) continue;
    const on = new Set(k.cover.on);
    const says = saysOf(k.c.title);
    for (const o of kept) {
      if (o === k || folded.has(o) || !on.has(o.c.key) || o.v.part === "watched") continue;
      if ([...saysOf(o.c.title)].some((x) => APART.has(x) && !says.has(x))) continue;
      folded.add(o);
      tally.twins++;
      if (k.also.length < 3) k.also.push(o.c.url);
      if (!k.c.image && o.c.image) k.c = { ...k.c, image: o.c.image };
    }
  }
  if (folded.size) kept = kept.filter((s) => !folded.has(s));
  // What the issue already tells (this week's and last week's, rotated out
  // or not): any page it was read from, nearly its title, or its topic with
  // nothing new happened and no new fact (Marcos, 9 Dec: "Each daily edition
  // ... cannot repeat news from yesterday"). The issue's titles are the
  // writer's and the candidates' the outlets', so a title alone misses the
  // same news told in other words: the topic catches it.
  const told = seenOf(seen).map((t) => ({ ...t, w: words(t.title) }));
  // Last week's issue (`before`, its last day left out: index.mjs) gets a
  // soft reset (Marcos, 9 Dec: "Weekly news get a soft reset. Or lighter
  // block on repeats since each week else may get new information."): its
  // pages and nearly its titles stay told, but its topics come back as an
  // update when they moved the way the reader's do, two new words of subject
  // included, if the story is newer than the one it follows (an outlet's old
  // post read again is no news: ZZZ's 3.4 programme, from 16 Nov, after
  // "3.4 is live" on 2 Dec); an older or undated one needs what this week's
  // need, a new happening or a new fact.
  const back = seenOf(before).map((t) => ({ ...t, w: words(t.title) }));
  // What the reader saw: its topic stays closed until it moves.
  const saw = seenOf(read);
  // A headline on a story the issue told: the writer's title says it in its
  // own words ("KOTOR Remake confirmed…"), so the outlets' own titles of the
  // pages it was read from are matched instead, three words of subject.
  const pages = new Map(candidates.map((c) => [canonical(c.url), c.title]));
  const toldBy = (list) =>
    list.flatMap((t) => [...t.urls].filter((u) => pages.has(u)).map((u) => ({ t, s: subjectWords(pages.get(u)) })));
  const toldPages = H ? toldBy(told) : [];
  const backPages = H ? toldBy(back) : [];
  const onPages = (s, list) => [...new Set(list.filter((p) => sharedOf(subjectWords(s.c.title), p.s) >= (H.shared ?? 3)).map((p) => p.t))];
  const fresh = kept.filter((s) => {
    const game = s.v.game ?? "radar";
    const story = { url: s.c.url, game, subject: subjectOf(s.c.title, game), says: saysOf(s.c.title), facts: factsOf(s.c.title) };
    const dup = [...told, ...back].some((t) => t.urls.has(s.c.url) || jaccard(t.w, s.w) >= 0.6);
    const onTold = dup ? [] : [...new Set([...told.filter((t) => sameTopic(story, t)), ...(s.headline ? onPages(s, toldPages) : [])])];
    const movedOn = onTold.length ? movedFrom(story, onTold, { strict: true }) : null;
    const onBack = dup || (onTold.length && !movedOn) ? [] : [...new Set([...back.filter((t) => sameTopic(story, t)), ...(s.headline ? onPages(s, backPages) : [])])];
    const since = onBack.map((t) => t.date).filter(Boolean).sort().at(-1);
    const day = s.c.published && Number.isFinite(Date.parse(s.c.published)) ? new Date(s.c.published).toISOString().slice(0, 10) : null;
    const movedBack = onBack.length ? movedFrom(story, onBack, { strict: !(day && since && day > since), plainYear: true }) : null;
    if (dup || (onTold.length && !movedOn) || (onBack.length && !movedBack)) {
      tally.told++;
      return false;
    }
    if (movedOn) s.update = { of: onTold[0].title, why: movedOn };
    else if (movedBack) {
      tally.back++;
      s.update = { of: onBack[0].title, why: movedBack };
    }
    if (!saw.length) return true;
    const on = saw.filter((t) => sameTopic(story, t));
    if (!on.length) return true;
    // What happened, and its numbers, are read from the title: an outlet's first lines restate the old ones.
    const moved = movedFrom(story, on);
    if (!moved) {
      tally.saw++;
      return false;
    }
    tally.moved++;
    s.update = { of: on[0].title, why: moved };
    return true;
  });
  const out = { watched: [], sources: [], random: [] };
  // Random's reserve: off the reader's topics, or past an outlet's spread. It
  // is taken only when the run would come up short otherwise (below).
  const spare = [];
  // The nodes (nodes.mjs): what the reader favors, node by node, moves a
  // story up or down by a few points (s2.json, nodes); a story with gore in
  // it loses what gore has lost. Random takes a story its nodes lift as much
  // as one that names a topic.
  const N = R.nodes ?? {};
  for (const s of fresh) {
    const ns = nodes ? nodes.score(nodes.of(s.c, s.v), { perLift: N.perLift ?? 10, most: N.most ?? 3 }) : { points: 0 };
    if (ns.points) {
      s.v = { ...s.v, points: s.v.points + ns.points };
      s.nodes = ns;
      tally.nodes = (tally.nodes ?? 0) + 1;
    }
    if (s.v.part === "random") {
      const tp = topicPoints(s.c, topics);
      if (tp.points < (R.random?.minPoints ?? 1) && ns.points < (N.randomPoints ?? 1)) {
        spare.push(s);
        continue;
      }
      s.topic = tp.points ? tp.topic : ns.top;
      s.v = { ...s.v, points: s.v.points + tp.points };
    }
    out[s.v.part]?.push(s);
  }
  // Each part ranked; Random takes at most `spread` from one outlet, so it reads as any top source.
  for (const part of Object.keys(out)) {
    const per = new Map();
    const most = part === "random" ? (R.random?.spread ?? 2) : Infinity;
    out[part] = out[part].sort(rank).filter((s) => {
      const n = per.get(s.c.feed) ?? 0;
      per.set(s.c.feed, n + 1);
      if (n < most) return true;
      spare.push(s);
      return false;
    });
  }
  spare.sort(rank);
  // Each part its share, as far as it has stories; what one leaves goes to
  // Sources, then Random, a story at a time, each only while its part of the
  // issue as it will stand (`have` and the run's picks) stays within its
  // points and the tolerance.
  const h = Object.fromEntries(PARTS.map((p) => [p, Math.max(0, have?.[p] ?? 0)]));
  const held = PARTS.reduce((a, p) => a + h[p], 0);
  const take = Object.fromEntries(PARTS.map((p) => [p, Math.min(out[p].length, room.want[p])]));
  let took = PARTS.reduce((a, p) => a + take[p], 0);
  const filled = {};
  for (const p of R.fill?.order ?? ["sources", "random"]) {
    while (took < room.size && take[p] < out[p].length && room.share[p] > 0 && h[p] + take[p] + 1 <= (room.share[p] + room.tolerance) * (held + took + 1)) {
      take[p]++;
      took++;
      filled[p] = (filled[p] ?? 0) + 1;
    }
  }
  // Still short: the run is filled all the same, Sources first, then Random,
  // then Random's reserve, past the weights (Marcos, 9 Dec: "If watched ...
  // doesn't have enough new content pull sources, if there the same happens,
  // pull random"). Each day's edition is new news (edition.mjs, added), so
  // what a run leaves empty stays empty.
  for (const p of R.fill?.order ?? ["sources", "random"]) {
    while (took < room.size && take[p] < out[p].length) {
      take[p]++;
      took++;
      filled[p] = (filled[p] ?? 0) + 1;
    }
  }
  for (const p of PARTS) out[p] = out[p].slice(0, take[p]);
  // The reserve in turns by outlet, the best of each first, so a short day
  // still reads as many sources, not one site's whole feed.
  const reserve = [];
  const per = new Map();
  for (const s of out.random) per.set(s.c.feed, (per.get(s.c.feed) ?? 0) + 1);
  const left = [...spare];
  while (reserve.length < room.size - took && left.length) {
    let best = 0;
    for (let i = 1; i < left.length; i++) if ((per.get(left[i].c.feed) ?? 0) < (per.get(left[best].c.feed) ?? 0)) best = i;
    const [s] = left.splice(best, 1);
    per.set(s.c.feed, (per.get(s.c.feed) ?? 0) + 1);
    reserve.push(s);
  }
  if (reserve.length) {
    out.random.push(...reserve);
    took += reserve.length;
    filled.reserve = reserve.length;
  }
  tally.filled = filled;
  tally.headlines = out.sources.filter((s) => s.headline).map((s) => ({ title: s.c.title, outlets: s.headline }));
  tally.short = room.size - took;
  return { picks: out, caps: room.want, room, tally };
}

const slug = (s) =>
  String(s)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/, "");

/** The feed's own lines, cut to what a card shows: a line for the dek, a short paragraph or two for the body. */
function excerpt(text, title) {
  const paras = (text ?? "")
    .split("\n")
    .map((p) => p.trim())
    .filter((p) => p.length > 40 && p.toLowerCase() !== title.toLowerCase());
  const first = paras[0] ?? "";
  const sentence = first.match(/^.{20,}?[.!?](?=\s|$)/)?.[0] ?? first;
  const dek = sentence.length <= 140 ? sentence : `${sentence.slice(0, 137).replace(/\s+\S*$/, "")}…`;
  const body = [];
  let room = 520;
  // The dek's paragraph is not said twice, unless it is all there is.
  for (const p of paras.length > 1 && first === sentence ? paras.slice(1) : paras) {
    if (room < 80) break;
    const cut = p.length <= room ? p : `${p.slice(0, room).replace(/\s+\S*$/, "")}…`;
    body.push(cut);
    room -= cut.length;
  }
  return { dek, body };
}

const TAG = { release: "release", reveal: "reveal", update: "update", trial: "demo" };

/** A pick as an entry of the brief (schema.mjs, Entry), worded from the feed's own lines. */
export function entryOf(s) {
  const { c, v } = s;
  const franchise = v.part === "watched" ? v.game : "radar";
  const f = BY_ID.get(franchise);
  const { dek, body } = excerpt(c.text, c.title);
  const tags = [...(s.topic ? [s.topic.toLowerCase()] : []), ...v.hits.map((h) => TAG[h]).filter(Boolean), ...(v.kind !== "game" ? [v.kind] : [])];
  return {
    id: `${(f?.code ?? "RDR").toLowerCase()}-${slug(c.title)}`,
    franchise,
    kind: v.kind,
    status: v.status,
    importance: v.importance,
    title: c.title,
    dek: dek || c.title,
    body: body.length ? body : [c.title],
    date: v.date,
    when: v.when,
    tags: [...new Set(tags)].slice(0, 3),
    genre: f?.genre ?? null,
    source: c.source,
    url: c.url,
    also: s.also,
    image: c.image ?? null,
    video: c.video ?? null,
  };
}
