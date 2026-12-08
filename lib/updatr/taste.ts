"use client";

import { useSyncExternalStore } from "react";
import { kindLabel, type Item, type Kind } from "@/data/updatr/types";
import franchiseList from "@/data/updatr/franchises.json";
import { localChange } from "./changed";
import { DEFAULT_MIX, FORWARD, STAY_FULL, TIME_FULL, type Mark, type Source } from "./syncState";

/*
 * Taste: what the reader likes, learned on this device. The same model as
 * Noticss (lib/noticss/taste.ts), with Updatr's features.
 *
 * Every entry is a bag of features: its franchise, its kind, whether it is
 * upcoming, its tags, its outlet, and the words of its title. A verdict (more
 * like this, or less) is one labelled example; following an entry, opening it
 * and the share of it taken in are weaker ones, and bringing it forward on its
 * page and staying on it there weaker still (WEIGHTS; the telemetry is
 * lib/updatr/telemetry.ts). The model is a logistic regression over
 * those features, retrained from the whole log on every change, so a verdict
 * taken back is forgotten exactly. A suggestion's score is the chance of a
 * like, plus a bonus for what the model has not seen yet, so it keeps
 * exploring instead of narrowing to one game.
 *
 * Kept in localStorage, and shared between the reader's devices through the
 * server (lib/updatr/sync.ts): the log is plain data, and a verdict taken
 * back leaves a mark with its time so the taking back travels too.
 */

const KEY = "updatr.taste.v1";
const SEEN_KEY = "updatr.seen.v1";
const MAX_EVENTS = 2000;

export type Verdict = "like" | "dislike";

type Event = { id: string; at: number; label: 0 | 1; weight: number; source: Source; features: string[] };
/** `gone`: when an entry of the log was taken back, by "<id>|<source>". */
type State = { events: Event[]; gone?: Record<string, number> };
const MAX_GONE = 1000;
const keyOf = (id: string, source: Source) => `${id}|${source}`;

const names = Object.fromEntries((franchiseList as { id: string; name: string }[]).map((f) => [f.id, f.name]));
const genres = Object.fromEntries((franchiseList as { id: string; genre?: string }[]).filter((f) => f.genre).map((f) => [f.id, f.genre!]));

/* ---------- features ---------- */

const STOP = new Set(
  "with from that this into over your their have will when what about after before more most than then they them there these those which while where year season update updates part new now out live final event events".split(
    " ",
  ),
);

const plain = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

/** Content words of a title, cut to a crude stem so "skins" and "skin" meet. */
function words(text: string): string[] {
  const out = new Set<string>();
  for (const w of plain(text).split(/[^a-z0-9]+/)) {
    if (w.length < 4 || STOP.has(w) || /^\d+$/.test(w)) continue;
    out.add(w.slice(0, 6));
  }
  return [...out].slice(0, 10);
}

const host = (url?: string) => {
  if (!url) return null;
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
};

export function featuresOf(item: Item): string[] {
  const f = new Set<string>([`fr:${item.franchise}`, `kind:${item.kind}`]);
  if (item.when && item.status === "upcoming") f.add("dated");
  for (const t of item.tags ?? []) f.add(`tag:${plain(t)}`);
  const h = host(item.url);
  if (h) f.add(`src:${h}`);
  words(item.title).forEach((w) => f.add(`w:${w}`));
  return [...f];
}

/* ---------- the model ---------- */

type Model = { bias: number; w: Map<string, number>; seen: Map<string, number> };

const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));

function train(events: Event[]): Model {
  const w = new Map<string, number>();
  const seen = new Map<string, number>();
  let bias = 0;
  for (const e of events) for (const f of e.features) seen.set(f, (seen.get(f) ?? 0) + e.weight);
  if (!events.length) return { bias, w, seen };
  // A few passes of stochastic gradient descent, oldest to newest, with a
  // light L2 pull toward zero so one verdict never dominates.
  const lr = 0.35;
  const l2 = 0.004;
  for (let pass = 0; pass < 12; pass++) {
    for (const e of events) {
      const scale = 1 / Math.sqrt(e.features.length || 1);
      let z = bias;
      for (const f of e.features) z += (w.get(f) ?? 0) * scale;
      const g = (e.label - sigmoid(z)) * e.weight;
      bias += lr * 0.2 * g;
      for (const f of e.features) {
        const v = w.get(f) ?? 0;
        w.set(f, v + lr * (g * scale - l2 * v));
      }
    }
  }
  return { bias, w, seen };
}

function chanceIn(m: Model, features: string[]) {
  const scale = 1 / Math.sqrt(features.length || 1);
  let z = m.bias;
  for (const f of features) z += (m.w.get(f) ?? 0) * scale;
  return sigmoid(z);
}

function noveltyIn(m: Model, features: string[]) {
  if (!features.length) return 1;
  let s = 0;
  for (const f of features) s += m.seen.get(f) ?? 0;
  return 1 / Math.sqrt(1 + s / features.length);
}

/** The reason shown with a suggestion: the strongest liked feature a person can read. */
function reasonIn(m: Model, features: string[]): string | null {
  let best: { f: string; v: number } | null = null;
  for (const f of features) {
    if (f.startsWith("w:")) continue;
    const v = m.w.get(f) ?? 0;
    if (v > 0.25 && (!best || v > best.v)) best = { f, v };
  }
  if (!best) return null;
  const at = best.f.indexOf(":");
  const k = at < 0 ? best.f : best.f.slice(0, at);
  const v = best.f.slice(at + 1);
  if (k === "fr") return names[v] ?? v;
  if (k === "kind") return kindLabel[v as Kind] ?? v;
  if (k === "dated") return "release dates";
  if (k === "tag") return `#${v}`;
  if (k === "src") return v;
  return null;
}

/* ---------- the store ---------- */

let state: State | null = null;
/** The model as the log stands now, trained again after a change (likelihood, below; unlike the frozen one). */
let live: Model | null = null;
const listeners = new Set<() => void>();

function load(): State {
  if (state) return state;
  try {
    const raw = window.localStorage.getItem(KEY);
    state = raw ? (JSON.parse(raw) as State) : { events: [] };
  } catch {
    state = { events: [] };
  }
  return state;
}

function save(next: State) {
  live = null;
  const gone = Object.entries(next.gone ?? {});
  state = {
    events: next.events.slice(-MAX_EVENTS),
    gone: Object.fromEntries(gone.length > MAX_GONE ? gone.sort((a, b) => b[1] - a[1]).slice(0, MAX_GONE) : gone),
  };
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {}
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY) return;
    state = null;
    live = null;
    l();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}

/** Sets (or, with null, takes back) the reader's verdict on an entry. */
export function setVerdict(item: Item, verdict: Verdict | null) {
  put(item, "verdict", verdict ? { label: verdict === "like" ? 1 : 0, weight: WEIGHTS.verdict } : null);
  // Judged is seen: its title was read.
  if (verdict) markSeen(item.id);
}

/** Writes (or, with null, takes back) one entry of the log, and tells the sync a change was made here. */
function put(item: Item, source: Source, what: { label: 0 | 1; weight: number } | null) {
  const st = load();
  const key = keyOf(item.id, source);
  const had = st.events.some((e) => e.id === item.id && e.source === source);
  if (!what && !had) return;
  const events = st.events.filter((e) => !(e.id === item.id && e.source === source));
  const gone = { ...st.gone };
  if (what) {
    events.push({ id: item.id, at: Date.now(), ...what, source, features: featuresOf(item) });
    delete gone[key];
  } else gone[key] = Date.now();
  save({ events, gone });
  localChange();
}

/**
 * How much each kind of example counts (Marcos, 7 Dec: "liking or dislike
 * series more weight. But also factor which articles I open. And (even less
 * weight) how much time I spend on them", at 30 : 20 : 20): a verdict 1; an
 * opening 2/3; the share of a story taken in, 2/3 for all of it, and so, on
 * the stories people half read, less than an opening. A follow stays at 0.6.
 * What the reader does on the page, without opening anything (Marcos, 8 Dec:
 * "Do you have telemetry on what i expand, not only what I play or open? How
 * long i stay watching a screen with certain post open?"), counts half as
 * much again: bringing an entry forward 1/3, the way an opening is 2/3; and
 * staying on it while it is the open one, 1/3 for all there is to take in
 * there, the way the share of a story is 2/3 (lib/updatr/syncState.ts).
 */
export const WEIGHTS = { verdict: 1, open: 20 / 30, time: TIME_FULL, follow: 0.6, forward: FORWARD, stay: STAY_FULL } as const;
/** Less of a story than this taken in says nothing. */
const MIN_SHARE = 0.05;

/** Telemetry: an entry opened. Once per entry: opened again says nothing new. */
export function recordOpen(item: Item) {
  if (load().events.some((e) => e.id === item.id && e.source === "open")) return;
  put(item, "open", { label: 1, weight: WEIGHTS.open });
}

/** Telemetry: the share of an entry taken in, 0 to 1. The best it ever got stands. */
export function recordTime(item: Item, share: number) {
  const s = Math.min(1, Math.max(0, share));
  if (!(s >= MIN_SHARE)) return;
  const had = load().events.find((e) => e.id === item.id && e.source === "time");
  if (had && had.weight >= WEIGHTS.time * s - 1e-9) return;
  put(item, "time", { label: 1, weight: WEIGHTS.time * s });
}

/** Telemetry: an entry brought forward on its page by a tap. Once per entry, like an opening. */
export function recordForward(item: Item) {
  // Brought forward is seen (Marcos, 8 Dec: "if the user saw the article (taped or got at least expanded)").
  markSeen(item.id);
  if (load().events.some((e) => e.id === item.id && e.source === "forward")) return;
  put(item, "forward", { label: 1, weight: WEIGHTS.forward });
}

/** Telemetry: how much of an entry was taken in on its page while it was the open one, 0 to 1. The best it ever got stands. */
export function recordStay(item: Item, share: number) {
  const s = Math.min(1, Math.max(0, share));
  if (!(s >= MIN_SHARE)) return;
  const had = load().events.find((e) => e.id === item.id && e.source === "stay");
  if (had && had.weight >= WEIGHTS.stay * s - 1e-9) return;
  put(item, "stay", { label: 1, weight: WEIGHTS.stay * s });
}

export type Logged = { id: string; at: number; opened: boolean; share: number; forward: boolean; stay: number };

/** For the workshop's readout: what the telemetry logged, newest first (a share is 0 until one is logged). */
export function telemetryLog(): Logged[] {
  const out = new Map<string, Logged>();
  for (const e of load().events) {
    if (e.source !== "open" && e.source !== "time" && e.source !== "forward" && e.source !== "stay") continue;
    const o = out.get(e.id) ?? { id: e.id, at: 0, opened: false, share: 0, forward: false, stay: 0 };
    o.at = Math.max(o.at, e.at);
    if (e.source === "open") o.opened = true;
    if (e.source === "time") o.share = Math.min(1, e.weight / WEIGHTS.time);
    if (e.source === "forward") o.forward = true;
    if (e.source === "stay") o.stay = Math.min(1, e.weight / WEIGHTS.stay);
    out.set(e.id, o);
  }
  return [...out.values()].sort((a, b) => b.at - a.at);
}

/* ---------- the live model, for guessing what comes next ---------- */

/**
 * The chance the reader takes to an entry, from everything logged so far,
 * this visit included: what the pages warm up ahead of the reader
 * (components/updatr/looks/hyperion.tsx, TrailersPage).
 */
export function likelihood(item: Item): number {
  if (!live) live = train(load().events);
  return chanceIn(live, featuresOf(item));
}

/** A weaker signal: a followed entry (0.6), or, as it was logged before the telemetry, one read for twenty seconds (0.3). Once per entry. */
export function nudge(item: Item, source: "follow" | "read", on: boolean) {
  // Read once is read: the same entry read again says nothing new.
  if (on && source === "read" && load().events.some((e) => e.id === item.id && e.source === "read")) return;
  put(item, source, on ? { label: 1, weight: source === "follow" ? WEIGHTS.follow : 0.3 } : null);
}

/* ---------- for the sync ---------- */

/** The log as the devices share it (lib/updatr/syncState.ts). */
export function tasteMarks(): Record<string, Mark> {
  const st = load();
  const out: Record<string, Mark> = {};
  for (const [k, at] of Object.entries(st.gone ?? {})) out[k] = { at, gone: true };
  for (const e of st.events) out[keyOf(e.id, e.source)] = { at: e.at, label: e.label, weight: e.weight, features: e.features };
  return out;
}

/** Takes the shared log as this device's own (what the server and this device agreed on). */
export function setTasteMarks(marks: Record<string, Mark>) {
  const events: Event[] = [];
  const gone: Record<string, number> = {};
  for (const [k, m] of Object.entries(marks)) {
    const cut = k.lastIndexOf("|");
    if (m.gone) gone[k] = m.at;
    else events.push({ id: k.slice(0, cut), source: k.slice(cut + 1) as Source, at: m.at, label: m.label, weight: m.weight, features: m.features });
  }
  // The model reads the log oldest to newest.
  save({ events: events.sort((a, b) => a.at - b.at), gone });
}

export function verdictOf(id: string): Verdict | null {
  const e = load().events.findLast((x) => x.id === id && x.source === "verdict");
  return e ? (e.label ? "like" : "dislike") : null;
}

/** Re-renders on every change. */
export function useTaste() {
  return useSyncExternalStore(subscribe, () => load().events.length + (load().events.at(-1)?.at ?? 0), () => 0);
}

/* ---------- seen ---------- */

let seenIds: Set<string> | null = null;

function seenSet() {
  if (seenIds) return seenIds;
  try {
    seenIds = new Set(JSON.parse(window.localStorage.getItem(SEEN_KEY) || "[]") as string[]);
  } catch {
    seenIds = new Set();
  }
  return seenIds;
}

/**
 * An entry the reader saw: opened it, brought it forward on its page
 * (recordForward) or judged it (setVerdict). In its own issue it is suggested
 * after the rest; in the issues after it, never again (pickSuggestions), and
 * the research leaves out another outlet's story on it unless it is an update
 * (scripts/updatr/s2/rules.mjs, the reader's seen; the list reaches it
 * through the sync's digest).
 */
export function markSeen(id: string) {
  const s = seenSet();
  if (s.has(id)) return;
  s.add(id);
  try {
    window.localStorage.setItem(SEEN_KEY, JSON.stringify([...s].slice(-1500)));
  } catch {}
  localChange();
}

/** For the sync: what was opened, oldest first; and taking the shared list as this device's own. */
export const seenList = () => [...seenSet()];
export function setSeen(ids: string[]) {
  seenIds = new Set(ids.slice(-1500));
  try {
    window.localStorage.setItem(SEEN_KEY, JSON.stringify([...seenIds]));
  } catch {}
}

/* ---------- a frozen view, for building the issue ---------- */

export type FrozenTaste = {
  chance: (f: string[]) => number;
  novelty: (f: string[]) => number;
  reasonOf: (f: string[]) => string | null;
  disliked: (id: string) => boolean;
  seen: (id: string) => boolean;
};

const frozen = new Map<string, FrozenTaste>();

/**
 * The model as it stands, fixed: the issue is built from it once per edition
 * and visit, so a verdict never reshuffles the page under the reader's
 * finger. It counts from the next edition, or the next visit.
 */
function freeze(): FrozenTaste {
  const m = train(load().events);
  const disliked = new Set(load().events.filter((e) => e.source === "verdict" && e.label === 0).map((e) => e.id));
  const seen = new Set(seenSet());
  return {
    chance: (f) => chanceIn(m, f),
    novelty: (f) => noveltyIn(m, f),
    reasonOf: (f) => reasonIn(m, f),
    disliked: (id) => disliked.has(id),
    seen: (id) => seen.has(id),
  };
}

const noop = () => () => {};

/** The frozen taste for one edition (null on the server, where there is none). */
export function useFrozenTaste(key: string): FrozenTaste | null {
  return useSyncExternalStore(
    noop,
    () => {
      let f = frozen.get(key);
      if (!f) {
        f = freeze();
        frozen.set(key, f);
      }
      return f;
    },
    () => null,
  );
}

/* ---------- suggestions ---------- */

/**
 * The share of the issue that comes from beyond what the reader follows, at
 * the default mix: new games news from the sources they chose
 * (data/updatr/channels.json), picked by their taste. Seven in ten (Marcos,
 * 7 Dec: "30 (the watched games):70 new content (only from the selected
 * sources)"); it was 0.5, and before that 0.3. The reader moves it with the
 * algorithm's slider (lib/updatr/mix.ts).
 */
export const SUGGESTED_SHARE = 1 - DEFAULT_MIX.watched / 100;
/** The franchise the research files that other half under (data/updatr/franchises.json: beyond the list). */
export const BEYOND = "radar";

/**
 * `target` stories picked from the pools it is given (this week's suggestions
 * and earlier weeks'), minus what the week already carries and anything
 * turned down. Scored by taste: the chance of a like, a bonus for the
 * unexplored, a touch of importance; older weeks discounted, entries already
 * opened pushed back. Before the model has anything (or on the server), the
 * pool's own order and importance decide.
 */
export function pickSuggestions(
  own: Item[],
  pools: { items: Item[]; week?: number; age: number }[],
  taste: FrozenTaste | null,
  target: number,
): Item[] {
  if (target <= 0) return [];
  const have = new Set(own.map((i) => i.id));
  const taken = new Set<string>();
  const scored: { item: Item; score: number; week?: number; reason: string | null }[] = [];
  for (const { items, week, age } of pools) {
    for (const it of items) {
      if (have.has(it.id) || taken.has(it.id) || it.mock) continue;
      if (taste?.disliked(it.id)) continue;
      // Seen in an earlier issue, never shown again (Marcos, 8 Dec: "Don't show it on following issues").
      if (age > 0 && taste?.seen(it.id)) continue;
      // An earlier week's release that already happened is no suggestion.
      if (age > 0 && it.status !== "upcoming" && it.status !== "live") continue;
      taken.add(it.id);
      const f = featuresOf(it);
      const like = taste ? taste.chance(f) : 0.5;
      const explore = taste ? 0.22 * taste.novelty(f) : 0;
      const score = like + explore + 0.04 * (it.importance ?? 1) - 0.06 * age - (taste?.seen(it.id) ? 0.3 : 0);
      scored.push({ item: it, score, week, reason: taste ? taste.reasonOf(f) : null });
    }
  }
  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, target)
    .map((s) => ({ ...s.item, suggested: { reason: s.reason, week: s.week } }));
}

/**
 * The topics the reader sees most: the genres of the games and the tags of
 * what they liked, followed, opened and took in, by the weight of each
 * (WEIGHTS), the most first. What Random searches for (lib/updatr/mix.ts):
 * topics, not the games themselves, which are Watched's. The research counts
 * them the same way from the tracker's own words (scripts/updatr/reader.mjs).
 */
export function topTopics(max = 6): string[] {
  const sum = new Map<string, number>();
  const add = (t: string, w: number) => sum.set(t, (sum.get(t) ?? 0) + w);
  for (const e of load().events) {
    if (e.label !== 1) continue;
    for (const f of e.features) {
      if (f.startsWith("fr:") && genres[f.slice(3)]) add(genres[f.slice(3)], e.weight);
      else if (f.startsWith("tag:")) add(f.slice(4), e.weight);
    }
  }
  return [...sum]
    .sort((a, b) => b[1] - a[1])
    .slice(0, max)
    .map(([t]) => t);
}

export const __test = { train, words };
