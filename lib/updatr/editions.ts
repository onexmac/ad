import type { Cover, Item, NextUp } from "@/data/updatr/types";
import { rawEditions } from "@/data/updatr/index";
import franchiseList from "@/data/updatr/franchises.json";
import { fold, namesOf } from "./tells.mjs";

/**
 * Weekly editions (Nº = ISO week), written by scripts/updatr/edition.mjs and
 * listed in data/updatr/index.ts, newest first. Three runs a day update the
 * week's file: the 6 am edition, the 1 pm refresh (the stories the reader saw
 * rotate out for new ones: marked `away`, left out here) and the 7 pm full
 * edition (more of them, and the rotated ones back: what the archive keeps).
 * public/kit/updatr/latest.json mirrors the newest one so the app can pick up
 * an update without a reload.
 */
export type Edition = {
  year: number;
  week: number;
  /** The day of the last update. */
  date: string;
  updatedAt: string;
  items: Item[];
  suggestions: Item[];
  /** Each followed game's next season or update (the posters at the top). */
  next: NextUp[];
  /** The dates of the entries the reader follows that carry none of their own (scripts/updatr/s2/dates.mjs, dateWatched). */
  watching?: NextUp[];
  /** The cover's clip and the entry it is of, when the week has one. */
  cover?: Cover;
  /** Which of the day's editions wrote it last: the 7 pm full one runs to more pages a section. */
  run?: "morning" | "refresh" | "full";
  /** Its stories carry the day they came (Item.added): the issue is the day's own, older weeks add nothing. */
  daily?: boolean;
  /** The days of the week that brought news, oldest first (the two weeks under Saved mark them). */
  days?: string[];
};

/** What the live issue shows: not what the refresh rotated out. */
/**
 * No photo, no place (Marcos, 9 Dec: "S2 cannot feed articles without photos
 * onto the edition"): the run checks every picture (scripts/updatr/photocheck.mjs);
 * an entry that still came without one, from a week written before, is not shown.
 */
const live = (list: Item[] | undefined) => (list ?? []).filter((i) => !i.away && (!!i.image || !!i.mock));

/**
 * A day's issue is that day's news (Marcos, 9 Dec: "Each daily edition
 * (between times of the day is ok) cannot repeat news from yesterday"): of
 * the week's stories and magazine pieces, the ones that came today (`added`,
 * stamped by scripts/updatr/edition.mjs), and the cover's. The trailers and
 * Shorts keep their week's playlists. A week written before the stamp shows
 * as it was.
 */
const today = (r: Edition, list: Item[]) => list.filter((i) => i.reel || i.added === r.date || i.id === r.cover?.item);
const stamped = (r: Edition) => [...(r.items ?? []), ...(r.suggestions ?? [])].some((i) => i.added);

const NAMES = namesOf(franchiseList);

/**
 * One thing, once: a video a story of the issue already tells is that
 * story's, never a plate beside it (lib/updatr/tells.mjs). The edition run
 * folds before it writes; this folds what was written before it did.
 */
const asEdition = (raw: unknown): Edition => {
  const r = raw as Edition;
  const daily = stamped(r);
  const day = (list: Item[]) => (daily ? today(r, list) : list);
  const [items, suggestions] = fold([day(live(r.items)), day(live(r.suggestions))], NAMES) as [Item[], Item[]];
  const days = daily ? [...new Set([...live(r.items), ...live(r.suggestions)].map((i) => i.added).filter((d): d is string => !!d))].sort() : [];
  return {
    year: r.year,
    week: r.week,
    date: r.date,
    updatedAt: r.updatedAt,
    items,
    suggestions,
    next: r.next ?? [],
    ...(r.watching?.length ? { watching: r.watching } : {}),
    ...(r.cover ? { cover: r.cover } : {}),
    ...(r.run ? { run: r.run } : {}),
    ...(daily ? { daily } : {}),
    ...(days.length ? { days } : {}),
  };
};

export const editions: Edition[] = rawEditions.map(asEdition);

/** Newest version of every entry across these editions (follows find theirs here). */
export function catalog(list: Edition[]): Item[] {
  const seen = new Map<string, Item>();
  for (const ed of list) for (const it of [...ed.items, ...ed.suggestions]) if (!seen.has(it.id)) seen.set(it.id, it);
  return [...seen.values()];
}

/** Where the newest edition is published for the app to check. */
export const LATEST_URL = "/kit/updatr/latest.json";

/**
 * The newest edition on the server, or null if it can't be reached (the
 * artifact preview has no server). Never cached: this is the reader asking.
 */
export async function fetchLatest(signal: AbortSignal): Promise<Edition | null> {
  try {
    const res = await fetch(`${LATEST_URL}?t=${Date.now()}`, { cache: "no-store", signal });
    if (!res.ok) return null;
    return asEdition(await res.json());
  } catch (e) {
    if ((e as Error).name === "AbortError") throw e;
    return null;
  }
}

/** Is `b` newer than `a` (a later week, or the same week updated later)? */
export const newer = (a: Edition, b: Edition) =>
  b.year * 100 + b.week > a.year * 100 + a.week || (b.week === a.week && b.year === a.year && b.updatedAt > a.updatedAt);
