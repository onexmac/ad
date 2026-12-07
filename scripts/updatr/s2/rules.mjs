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
const WHEN_WORDS = /\b(releas|launch|out\b|available|arriv|begin|start|live|coming|drops?\b|kicks? off|lands?\b)/i;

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
  // A point from the title, or a followed game's own post on Steam (its studio's word on it is news).
  if (!drop && !titlePoints && !c.feed?.startsWith("steam-")) drop = "no signal";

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

/** How many stories a part may give in one run, at the reader's points for it. */
export function capsOf(R, mix) {
  const scaled = (n, points, base) => Math.round((n * points) / base);
  return {
    watched: mix.watched > 0 ? Math.max(3, scaled(R.perRun.watched, mix.watched, 30)) : 0,
    sources: mix.sources > 0 ? Math.max(2, scaled(R.perRun.sources, mix.sources, 70)) : 0,
    random: mix.random > 0 ? Math.max(3, scaled(R.perRun.random, mix.random, 70)) : 0,
  };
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

/**
 * The run's picks: candidates classified, the dropped left out, one story
 * told once (the same page, or titles that share half their words: the best
 * kept, the others' pages kept as its `also`), what the issue already tells
 * skipped, then each part ranked and capped by the reader's mix.
 */
export function pick(candidates, { rules: R, mix, topics = [], seen = [], now = Date.now() }) {
  const caps = capsOf(R, mix);
  const tally = { read: candidates.length, dropped: {}, twins: 0, told: 0 };
  const live = [];
  for (const c of candidates) {
    const v = classify(c, R, now);
    if (v.drop) {
      tally.dropped[v.drop] = (tally.dropped[v.drop] ?? 0) + 1;
      continue;
    }
    if (c.published && now - Date.parse(c.published) > R.keepDays * DAY) {
      tally.dropped.old = (tally.dropped.old ?? 0) + 1;
      continue;
    }
    live.push({ c, v, w: words(c.title), also: [] });
  }
  live.sort(rank);
  // One story, one entry: the first (best ranked) of its twins stands for them.
  const kept = [];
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
  // What the issue already tells (this week's and last week's): its page, or nearly its title.
  const told = seen.map((e) => ({ url: e.url ? canonical(e.url) : "", w: words(e.title ?? "") }));
  const fresh = kept.filter((s) => {
    const dup = told.some((t) => (t.url && t.url === s.c.url) || jaccard(t.w, s.w) >= 0.6);
    if (dup) tally.told++;
    return !dup;
  });
  const out = { watched: [], sources: [], random: [] };
  for (const s of fresh) {
    if (s.v.part === "random") {
      const tp = topicPoints(s.c, topics);
      if (tp.points < (R.random?.minPoints ?? 1)) continue;
      s.topic = tp.topic;
      s.v = { ...s.v, points: s.v.points + tp.points };
    }
    out[s.v.part]?.push(s);
  }
  // Each part ranked and capped; Random takes at most `spread` from one outlet, so it reads as any top source.
  for (const part of Object.keys(out)) {
    const per = new Map();
    const most = part === "random" ? (R.random?.spread ?? 2) : Infinity;
    out[part] = out[part]
      .sort(rank)
      .filter((s) => {
        const n = per.get(s.c.feed) ?? 0;
        per.set(s.c.feed, n + 1);
        return n < most;
      })
      .slice(0, caps[part]);
  }
  return { picks: out, caps, tally };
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
