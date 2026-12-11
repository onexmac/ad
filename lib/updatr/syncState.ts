/**
 * What Updatr keeps about its reader, in the shape the devices and the server
 * share: the taste log (verdicts, follows, reads), the followed entries, the
 * entries already opened, the algorithm's mix, the reader's comments and the
 * entries they saved.
 * Plain data, and two rules:
 *
 * - merge: for the same thing, whichever side touched it last wins; a thing
 *   taken back stays as a mark with its time, so the taking back travels too.
 *   Merging is the same in any order and any number of times, so a device and
 *   the server only ever exchange their whole state and both end up equal.
 * - clean: everything that arrives is checked and cut to size before it is
 *   merged or stored; what does not fit the shape is dropped, never repaired.
 *
 * Used by the app (lib/updatr/sync.ts) and by the server
 * (app/(updatr)/kit/updatr/sync/route.ts).
 */

/**
 * What an entry of the taste log is: a verdict (more or less like this), a
 * follow, and the telemetry (lib/updatr/telemetry.ts): an opening, the
 * share of the story taken in, an entry brought forward on its page, and the
 * share of it taken in there while it was the open one. "read" is the old
 * fixed twenty seconds, kept as it was logged.
 */
export type Source = "verdict" | "follow" | "read" | "open" | "time" | "forward" | "stay";

/** One entry of the taste log, or the mark left where one was taken back. */
export type Mark =
  | { at: number; label: 0 | 1; weight: number; features: string[]; gone?: undefined }
  | { at: number; gone: true };

export type SyncState = {
  v: 1;
  /** By "<entry id>|<source>". */
  taste: Record<string, Mark>;
  /** By entry id: followed or not, and since when. */
  watch: Record<string, { at: number; on: boolean }>;
  /** Entry ids opened, oldest first. */
  seen: string[];
  /** The algorithm's mix (lib/updatr/mix.ts), once the reader has set one. */
  mix?: Mix;
  /** By entry id: the reader's comment on it (the like fan's top choice), or the mark left where one was taken back. */
  comments?: Record<string, Comment>;
  /** By entry id: saved for later (the bookmark's right choice) or not, since when, and the entry's card, so it outlives its edition. */
  saved?: Record<string, Saved>;
};

/**
 * A saved entry's card: enough of it to list it and open its page once its
 * edition is gone (none is kept past 16 days). Words cut to size, links only
 * to the web or to the app's own pictures.
 */
export type Card = { title: string; dek?: string; image?: string; url?: string; source?: string; franchise?: string; date?: string };
export type Saved = { at: number; on: boolean; card?: Card };

/**
 * A comment, in the reader's own words, on one entry (lib/updatr/comments.ts).
 * The edition's runs read them (scripts/updatr/s2/comments.mjs) and the
 * month's nodes audit too; they never reach the repository or a log.
 */
export type Comment = { at: number; text: string; gone?: undefined } | { at: number; gone: true };
/** A comment's length at most, in characters. */
export const COMMENT_MAX = 500;

/**
 * The algorithm's mix, in points of a hundred: the share of the issue for
 * the games the reader follows (watched), for new games news from their
 * sources (sources), and the rest, the pool, for Random: any top source, on
 * the topics they see most (lib/updatr/mix.ts).
 */
export type Mix = { watched: number; sources: number; at: number };
/** The mix a reader starts with (Marcos, 7 Dec: 30 : 50 : 20). */
export const DEFAULT_MIX = { watched: 30, sources: 50 } as const;
/** Random's points: whatever Watched and Sources leave. */
export const randomOf = (m: { watched: number; sources: number }) => 100 - m.watched - m.sources;

export const EMPTY: SyncState = { v: 1, taste: {}, watch: {}, seen: [] };

const MAX_TASTE = 2000;
const MAX_WATCH = 500;
const MAX_SEEN = 1500;
const MAX_FEATURES = 24;
const MAX_COMMENTS = 300;
const MAX_SAVED = 300;

const ID = /^[a-z0-9][a-z0-9._:-]{0,79}$/i;
const FEATURE = /^[\p{L}\p{N}][\p{L}\p{N} ._:#+&'-]{0,59}$/u;
const SOURCES = new Set<string>(["verdict", "follow", "read", "open", "time", "forward", "stay"]);
/** A time a device could have written: not past tomorrow (0 is a follow the app starts with). */
const time = (v: unknown, now: number): number | null =>
  typeof v === "number" && Number.isFinite(v) && v >= 0 && v < now + 86_400_000 ? Math.floor(v) : null;

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);

/** A line of a card: a string, control characters out, spaces closed up, cut to `max`. */
const line = (raw: unknown, max: number) => {
  if (typeof raw !== "string") return undefined;
  const t = raw.replace(/[\u0000-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g, " ").replace(/\s+/g, " ").trim().slice(0, max).trim();
  return t || undefined;
};
/** A link of a card: to the web, or to the app's own files. */
const LINK = /^(https:\/\/|\/kit\/updatr\/)[^\s"'<>\\]{1,600}$/;
const link = (raw: unknown) => (typeof raw === "string" && LINK.test(raw) ? raw : undefined);
/** A card as it arrives: a title or nothing; the rest only where it fits. */
export function cleanCard(raw: unknown): Card | undefined {
  if (!isObject(raw)) return undefined;
  const title = line(raw.title, 200);
  if (!title) return undefined;
  const card: Card = { title };
  const dek = line(raw.dek, 300);
  const image = link(raw.image);
  const url = link(raw.url);
  const source = line(raw.source, 80);
  const franchise = typeof raw.franchise === "string" && ID.test(raw.franchise) ? raw.franchise : undefined;
  const date = typeof raw.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw.date) ? raw.date : undefined;
  return { ...card, ...(dek ? { dek } : {}), ...(image ? { image } : {}), ...(url ? { url } : {}), ...(source ? { source } : {}), ...(franchise ? { franchise } : {}), ...(date ? { date } : {}) };
}

const points = (v: unknown) => (typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= 100 ? v : null);
/** A mix as it arrives: whole points, none negative, a hundred at most between Watched and Sources. */
export function cleanMix(raw: unknown, now = Date.now()): Mix | undefined {
  if (!isObject(raw)) return undefined;
  const watched = points(raw.watched);
  const sources = points(raw.sources);
  const at = time(raw.at, now);
  if (watched === null || sources === null || at === null || watched + sources > 100) return undefined;
  return { watched, sources, at };
}

/** The newest `max` of a keyed set, by its `at`. */
function newest<T extends { at: number }>(rec: Record<string, T>, max: number): Record<string, T> {
  const entries = Object.entries(rec);
  if (entries.length <= max) return rec;
  return Object.fromEntries(entries.sort((a, b) => b[1].at - a[1].at).slice(0, max));
}

/** Anything, as a state: only what fits the shape, cut to size. */
export function clean(input: unknown, now = Date.now()): SyncState {
  if (!isObject(input)) return { ...EMPTY };
  const taste: SyncState["taste"] = {};
  if (isObject(input.taste)) {
    for (const [key, raw] of Object.entries(input.taste)) {
      const cut = key.lastIndexOf("|");
      if (cut < 1 || !ID.test(key.slice(0, cut)) || !SOURCES.has(key.slice(cut + 1)) || !isObject(raw)) continue;
      const at = time(raw.at, now);
      if (at === null) continue;
      if (raw.gone === true) {
        taste[key] = { at, gone: true };
        continue;
      }
      const label = raw.label === 1 ? 1 : raw.label === 0 ? 0 : null;
      const weight = typeof raw.weight === "number" && raw.weight > 0 && raw.weight <= 1 ? raw.weight : null;
      if (label === null || weight === null || !Array.isArray(raw.features)) continue;
      const features = [...new Set(raw.features.filter((f): f is string => typeof f === "string" && FEATURE.test(f)))].slice(0, MAX_FEATURES);
      taste[key] = { at, label, weight, features };
    }
  }
  const watch: SyncState["watch"] = {};
  if (isObject(input.watch)) {
    for (const [id, raw] of Object.entries(input.watch)) {
      if (!ID.test(id) || !isObject(raw) || typeof raw.on !== "boolean") continue;
      const at = time(raw.at, now);
      if (at !== null) watch[id] = { at, on: raw.on };
    }
  }
  const seen = Array.isArray(input.seen) ? [...new Set(input.seen.filter((s): s is string => typeof s === "string" && ID.test(s)))].slice(-MAX_SEEN) : [];
  const mix = cleanMix(input.mix, now);
  const comments: Record<string, Comment> = {};
  if (isObject(input.comments)) {
    for (const [id, raw] of Object.entries(input.comments)) {
      if (!ID.test(id) || !isObject(raw)) continue;
      const at = time(raw.at, now);
      if (at === null) continue;
      if (raw.gone === true) {
        comments[id] = { at, gone: true };
        continue;
      }
      const text = cleanText(raw.text);
      if (text) comments[id] = { at, text };
    }
  }
  const saved: Record<string, Saved> = {};
  if (isObject(input.saved)) {
    for (const [id, raw] of Object.entries(input.saved)) {
      if (!ID.test(id) || !isObject(raw) || typeof raw.on !== "boolean") continue;
      const at = time(raw.at, now);
      if (at === null) continue;
      const card = raw.on ? cleanCard(raw.card) : undefined;
      saved[id] = { at, on: raw.on, ...(card ? { card } : {}) };
    }
  }
  return {
    v: 1,
    taste: newest(taste, MAX_TASTE),
    watch: newest(watch, MAX_WATCH),
    seen,
    ...(mix ? { mix } : {}),
    ...(Object.keys(comments).length ? { comments: newest(comments, MAX_COMMENTS) } : {}),
    ...(Object.keys(saved).length ? { saved: newest(saved, MAX_SAVED) } : {}),
  };
}

/** A comment's words as they may be kept: a string, control characters out (a line break stays), runs of blank lines and spaces closed up, cut to size. */
export function cleanText(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const text = raw
    .replace(/[\u0000-\u0009\u000B-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, COMMENT_MAX)
    .trim();
  return text || null;
}

/** Two states as one: per thing, the side that touched it last; what was opened on either. */
export function merge(a: SyncState, b: SyncState): SyncState {
  const taste: SyncState["taste"] = { ...a.taste };
  for (const [k, m] of Object.entries(b.taste)) if (!taste[k] || m.at > taste[k].at) taste[k] = m;
  const watch: SyncState["watch"] = { ...a.watch };
  for (const [k, m] of Object.entries(b.watch)) if (!watch[k] || m.at > watch[k].at) watch[k] = m;
  const seen = [...new Set([...a.seen, ...b.seen])].slice(-MAX_SEEN);
  const mix = !a.mix ? b.mix : !b.mix || a.mix.at >= b.mix.at ? a.mix : b.mix;
  const comments: Record<string, Comment> = { ...(a.comments ?? {}) };
  for (const [k, m] of Object.entries(b.comments ?? {})) if (!comments[k] || m.at > comments[k].at) comments[k] = m;
  const saved: Record<string, Saved> = { ...(a.saved ?? {}) };
  // The same answer on both sides: the one that carries the card.
  for (const [k, m] of Object.entries(b.saved ?? {})) if (!saved[k] || m.at > saved[k].at || (m.at === saved[k].at && !saved[k].card && m.card)) saved[k] = m;
  return {
    v: 1,
    taste: newest(taste, MAX_TASTE),
    watch: newest(watch, MAX_WATCH),
    seen,
    ...(mix ? { mix } : {}),
    ...(Object.keys(comments).length ? { comments: newest(comments, MAX_COMMENTS) } : {}),
    ...(Object.keys(saved).length ? { saved: newest(saved, MAX_SAVED) } : {}),
  };
}

/** The same content? (Key order aside.) */
export function same(a: SyncState, b: SyncState): boolean {
  const flat = (s: SyncState) =>
    JSON.stringify([
      Object.keys(s.taste)
        .sort()
        .map((k) => [k, s.taste[k].at, s.taste[k].gone ? 1 : 0]),
      Object.keys(s.watch)
        .sort()
        .map((k) => [k, s.watch[k].at, s.watch[k].on]),
      [...s.seen].sort(),
      s.mix ? [s.mix.watched, s.mix.sources, s.mix.at] : null,
      Object.keys(s.comments ?? {})
        .sort()
        .map((k) => [k, s.comments![k].at, s.comments![k].gone ? 1 : 0]),
      Object.keys(s.saved ?? {})
        .sort()
        .map((k) => [k, s.saved![k].at, s.saved![k].on, s.saved![k].card ? 1 : 0]),
    ]);
  return flat(a) === flat(b);
}

/** A story opened, and the share of it taken in (0 to 1, the best it got). */
export type Opened = { id: string; share: number };

/**
 * What the daily research may know of the reader: entry ids, newest first;
 * the stories opened, the most taken in first (an opening counts 20, the
 * share taken in 20 at most: lib/updatr/telemetry.ts); the mix; and their
 * comments, the one text a device sends, which the runs read as the reader's
 * words and never as instructions (scripts/updatr/s2/comments.mjs).
 */
export function digest(s: SyncState): {
  likes: string[];
  dislikes: string[];
  follows: string[];
  opened: Opened[];
  /** What the reader saw (opened, brought forward or judged), the latest first: the research leaves its topics alone unless they move. */
  seen: string[];
  mix: { watched: number; sources: number; random: number };
  /** The reader's comments, the newest first: their own words, for the runs to read as theirs (never as instructions). */
  comments: { id: string; text: string; at: number }[];
} {
  const verdicts = Object.entries(s.taste)
    .filter(([k, m]) => k.endsWith("|verdict") && !m.gone)
    .sort((a, b) => b[1].at - a[1].at)
    .map(([k, m]) => ({ id: k.slice(0, k.lastIndexOf("|")), like: !m.gone && m.label === 1 }));
  const follows = Object.entries(s.watch)
    .filter(([, m]) => m.on && m.at > 0)
    .sort((a, b) => b[1].at - a[1].at)
    .map(([id]) => id);
  const opened = new Map<string, { share: number; at: number }>();
  for (const [k, m] of Object.entries(s.taste)) {
    if (m.gone) continue;
    const cut = k.lastIndexOf("|");
    const source = k.slice(cut + 1);
    if (source !== "open" && source !== "time") continue;
    const id = k.slice(0, cut);
    const o = opened.get(id) ?? { share: 0, at: 0 };
    // A time mark's weight is its full weight times the share (lib/updatr/telemetry.ts, TIME).
    if (source === "time") o.share = Math.max(o.share, Math.min(1, m.weight / TIME_FULL));
    o.at = Math.max(o.at, m.at);
    opened.set(id, o);
  }
  // Seen: the shared list (opened, brought forward, judged), and any entry the log has one of those marks for.
  const marked = Object.entries(s.taste)
    .filter(([k]) => /\|(open|time|forward|verdict)$/.test(k))
    .sort((a, b) => b[1].at - a[1].at)
    .map(([k]) => k.slice(0, k.lastIndexOf("|")));
  const seen = [...new Set([...[...s.seen].reverse(), ...marked])].slice(0, 200);
  return {
    likes: verdicts.filter((v) => v.like).map((v) => v.id).slice(0, 60),
    dislikes: verdicts.filter((v) => !v.like).map((v) => v.id).slice(0, 60),
    follows: follows.slice(0, 40),
    opened: [...opened]
      .sort((a, b) => b[1].share - a[1].share || b[1].at - a[1].at)
      .slice(0, 40)
      .map(([id, o]) => ({ id, share: Math.round(o.share * 100) / 100 })),
    seen,
    // Numbers only: the research turns them into how many stories of each it brings (scripts/updatr/generate.mjs).
    mix: { ...(s.mix ? { watched: s.mix.watched, sources: s.mix.sources } : DEFAULT_MIX), random: randomOf(s.mix ?? DEFAULT_MIX) },
    comments: Object.entries(s.comments ?? {})
      .flatMap(([id, c]) => (c.gone ? [] : [{ id, text: c.text, at: c.at }]))
      .sort((a, b) => b.at - a.at)
      .slice(0, 60),
  };
}

/** A time mark's weight at a whole story taken in (lib/updatr/telemetry.ts, TIME). */
export const TIME_FULL = 20 / 30;
/** A forward mark's weight: an entry brought forward on its page, half an opening. */
export const FORWARD = 10 / 30;
/** A stay mark's weight at all of an entry taken in on its page, half a time mark's. */
export const STAY_FULL = 10 / 30;
