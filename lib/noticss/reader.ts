/*
 * The reader's state as one document (1.3.0), the same on every device the
 * reader links: what the taste learned from (lib/noticss/taste.ts), the topics
 * followed (following.ts), the order of the sections (order.ts) and the
 * storylines already opened. The browser keeps its own copy and works from it
 * at once; lib/noticss/sync.ts trades it with the portal in the background,
 * which keeps it in Upstash (app/(noticss)/kit/noticss/me).
 *
 * Merging never loses a change: every item carries when it last changed, and
 * the latest wins, item by item. Something removed (a like taken back, a
 * topic unfollowed) stays as a mark with its time, so a device that still has
 * it learns it is gone. Marks older than half a year are dropped.
 *
 * Shared by the browser and the server: no React here.
 */

export type TasteSource = "verdict" | "follow" | "read";
/** One labelled example the taste learns from. Explicit verdicts weigh 1; implicit signals less. */
export type TasteEvent = { id: string; at: number; label: 0 | 1; weight: number; source: TasteSource; features: string[] };

export type ReaderDoc = {
  v: 1;
  /** By `<source>|<id>`: the example, or none when taken back. */
  taste: Record<string, { at: number; ev?: TasteEvent }>;
  /** By storyline id: followed or not, since when. */
  follow: Record<string, { at: number; on: boolean }>;
  /** The sections' order (null: the paper's own), since when. */
  order: { at: number; ids: string[] | null };
  /** Storylines opened (only ever added to). */
  seen: string[];
};

/** A linking code's letters and digits: none that can be mistaken for another (no 0/O, 1/I/L, 2/Z, 5/S, 8/B). */
export const CODE_LETTERS = "ACDEFHJKMNPRTUVWXY34679";
export const CODE_LENGTH = 6;

export const MAX_TASTE = 2000;
const MAX_FOLLOW = 500;
const MAX_ORDER = 40;
export const MAX_SEEN = 1500;
const MARK_DAYS = 183;

export const emptyDoc = (): ReaderDoc => ({ v: 1, taste: {}, follow: {}, order: { at: 0, ids: null }, seen: [] });
export const tasteKey = (e: Pick<TasteEvent, "id" | "source">) => `${e.source}|${e.id}`;

const later = <T extends { at: number }>(a: T | undefined, b: T | undefined) => (!a ? b : !b ? a : b.at > a.at ? b : a);

/** Two copies as one: item by item, the latest change wins. */
export function mergeDocs(a: ReaderDoc, b: ReaderDoc): ReaderDoc {
  const out = emptyDoc();
  const old = Date.now() - MARK_DAYS * 86400_000;
  for (const k of new Set([...Object.keys(a.taste), ...Object.keys(b.taste)])) {
    const t = later(a.taste[k], b.taste[k])!;
    if (t.ev || t.at > old) out.taste[k] = t;
  }
  for (const k of new Set([...Object.keys(a.follow), ...Object.keys(b.follow)])) {
    const f = later(a.follow[k], b.follow[k])!;
    if (f.on || f.at > old) out.follow[k] = f;
  }
  out.order = later(a.order, b.order)!;
  out.seen = [...new Set([...a.seen, ...b.seen])].slice(-MAX_SEEN);
  return trim(out);
}

/** Within its caps: the newest examples, the newest follows. */
function trim(d: ReaderDoc): ReaderDoc {
  const t = Object.entries(d.taste);
  if (t.length > MAX_TASTE) d.taste = Object.fromEntries(t.sort((x, y) => y[1].at - x[1].at).slice(0, MAX_TASTE));
  const f = Object.entries(d.follow);
  if (f.length > MAX_FOLLOW) d.follow = Object.fromEntries(f.sort((x, y) => y[1].at - x[1].at).slice(0, MAX_FOLLOW));
  return d;
}

/** The same content, whatever order its keys came in. */
export function sameDoc(a: ReaderDoc, b: ReaderDoc): boolean {
  return canonical(a) === canonical(b);
}
const canonical = (d: ReaderDoc) =>
  JSON.stringify([
    Object.entries(d.taste).sort(([x], [y]) => (x < y ? -1 : 1)),
    Object.entries(d.follow).sort(([x], [y]) => (x < y ? -1 : 1)),
    d.order,
    [...d.seen].sort(),
  ]);

/* ---------- reading one from outside ---------- */

const str = (v: unknown, max: number): v is string => typeof v === "string" && v.length > 0 && v.length <= max;
const time = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0 && v < 4e12;

function eventOf(v: unknown): TasteEvent | null {
  if (!v || typeof v !== "object") return null;
  const e = v as Record<string, unknown>;
  if (!str(e.id, 200) || !time(e.at) || (e.label !== 0 && e.label !== 1)) return null;
  if (e.source !== "verdict" && e.source !== "follow" && e.source !== "read") return null;
  if (typeof e.weight !== "number" || !(e.weight > 0 && e.weight <= 1)) return null;
  if (!Array.isArray(e.features)) return null;
  const features = e.features.filter((f): f is string => str(f, 80)).slice(0, 40);
  return { id: e.id, at: e.at, label: e.label, weight: e.weight, source: e.source, features };
}

/** A well-formed document from untrusted JSON (the other device's, or the store's), within its caps; null if it is not one. */
export function docOf(v: unknown): ReaderDoc | null {
  if (!v || typeof v !== "object") return null;
  const d = v as Record<string, unknown>;
  if (d.v !== 1) return null;
  const out = emptyDoc();
  if (d.taste && typeof d.taste === "object") {
    for (const [k, t] of Object.entries(d.taste as Record<string, unknown>).slice(0, MAX_TASTE * 2)) {
      if (!t || typeof t !== "object" || k.length > 220) continue;
      const { at, ev } = t as { at: unknown; ev?: unknown };
      if (!time(at)) continue;
      if (ev === undefined) {
        out.taste[k] = { at };
        continue;
      }
      const e = eventOf(ev);
      if (e && tasteKey(e) === k) out.taste[k] = { at: e.at, ev: e };
    }
  }
  if (d.follow && typeof d.follow === "object") {
    for (const [k, f] of Object.entries(d.follow as Record<string, unknown>).slice(0, MAX_FOLLOW * 2)) {
      if (!str(k, 200) || !f || typeof f !== "object") continue;
      const { at, on } = f as { at: unknown; on: unknown };
      if (time(at) && typeof on === "boolean") out.follow[k] = { at, on };
    }
  }
  if (d.order && typeof d.order === "object") {
    const { at, ids } = d.order as { at: unknown; ids: unknown };
    if (time(at) && (ids === null || (Array.isArray(ids) && ids.length <= MAX_ORDER && ids.every((x) => str(x, 60)))))
      out.order = { at, ids: ids as string[] | null };
  }
  if (Array.isArray(d.seen)) out.seen = d.seen.filter((x): x is string => str(x, 200)).slice(-MAX_SEEN);
  return trim(out);
}
