/**
 * What Updatr keeps about its reader, in the shape the devices and the server
 * share: the taste log (verdicts, follows, reads), the followed entries and
 * the entries already opened. Plain data, and two rules:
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

export type Source = "verdict" | "follow" | "read";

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
};

export const EMPTY: SyncState = { v: 1, taste: {}, watch: {}, seen: [] };

const MAX_TASTE = 2000;
const MAX_WATCH = 500;
const MAX_SEEN = 1500;
const MAX_FEATURES = 24;

const ID = /^[a-z0-9][a-z0-9._:-]{0,79}$/i;
const FEATURE = /^[\p{L}\p{N}][\p{L}\p{N} ._:#+&'-]{0,59}$/u;
const SOURCES = new Set<string>(["verdict", "follow", "read"]);
/** A time a device could have written: not past tomorrow (0 is a follow the app starts with). */
const time = (v: unknown, now: number): number | null =>
  typeof v === "number" && Number.isFinite(v) && v >= 0 && v < now + 86_400_000 ? Math.floor(v) : null;

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);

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
  return { v: 1, taste: newest(taste, MAX_TASTE), watch: newest(watch, MAX_WATCH), seen };
}

/** Two states as one: per thing, the side that touched it last; what was opened on either. */
export function merge(a: SyncState, b: SyncState): SyncState {
  const taste: SyncState["taste"] = { ...a.taste };
  for (const [k, m] of Object.entries(b.taste)) if (!taste[k] || m.at > taste[k].at) taste[k] = m;
  const watch: SyncState["watch"] = { ...a.watch };
  for (const [k, m] of Object.entries(b.watch)) if (!watch[k] || m.at > watch[k].at) watch[k] = m;
  const seen = [...new Set([...a.seen, ...b.seen])].slice(-MAX_SEEN);
  return { v: 1, taste: newest(taste, MAX_TASTE), watch: newest(watch, MAX_WATCH), seen };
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
    ]);
  return flat(a) === flat(b);
}

/** What the daily research may know of the reader: entry ids only, newest first. */
export function digest(s: SyncState): { likes: string[]; dislikes: string[]; follows: string[] } {
  const verdicts = Object.entries(s.taste)
    .filter(([k, m]) => k.endsWith("|verdict") && !m.gone)
    .sort((a, b) => b[1].at - a[1].at)
    .map(([k, m]) => ({ id: k.slice(0, k.lastIndexOf("|")), like: !m.gone && m.label === 1 }));
  const follows = Object.entries(s.watch)
    .filter(([, m]) => m.on && m.at > 0)
    .sort((a, b) => b[1].at - a[1].at)
    .map(([id]) => id);
  return {
    likes: verdicts.filter((v) => v.like).map((v) => v.id).slice(0, 60),
    dislikes: verdicts.filter((v) => !v.like).map((v) => v.id).slice(0, 60),
    follows: follows.slice(0, 40),
  };
}
