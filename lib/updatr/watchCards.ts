import type { Item, NextUp } from "@/data/updatr/types";
import { windowDay, windowDays, windowIn } from "./window.mjs";

/*
 * The entries the reader follows, as cards beside the games' posters (Marcos,
 * 11 Dec: "I'm marking more watching items on update but the watched section
 * doesn't show them"). The cards up front were only each followed game's
 * next season; an entry marked to watch with the diamond's left now joins
 * them, the moment it is marked, when it has a date: its own (`when`, today
 * or ahead), or the one the edition run looked up for it
 * (scripts/updatr/s2/dates.mjs, dateWatched), or the window its own words
 * state ("heads to Xbox in Spring 2027", lib/updatr/window.mjs). Every one is
 * a card (Marcos, 16 Dec: "Watching posters should always show all the
 * watches"): one with no date yet says TBA, and one whose day has passed
 * says out now; they come after the dated ones (MagazineScreen). The games'
 * own seasons keep their rule (Marcos, 7 Dec: "Only the ones where you have
 * set dates"). The Watching list shows every one with its ETA, over as many
 * pages as it takes (Marcos, 11 Dec: "Watching can be many pages (all needed
 * to show all the currently watches with etas"). A tap on its card opens the
 * entry itself.
 */

/** A card's line: a title cut to what the card holds, at its first break when that reads whole. */
export function shortOf(title: string) {
  const full = title.replace(/\s+/g, " ").trim();
  // The name, without the news about it ("Spyro: A Realm Beyond dated April 2, 2027"): the card says the date.
  const name = full.replace(/\s+(?:is\s+|has\s+been\s+|gets\s+|sets\s+)?(?:officially\s+)?(?:dated|launches|launching|arrives|arriving|announced|confirmed|revealed|coming|releases|joins|lands|premieres|out)\b.*$/i, "");
  const t = name.length >= 4 ? name : full;
  if (t.length <= 28) return t;
  const head = t.split(/\s[–—-]\s|:\s|\s\|\s/)[0];
  if (head.length >= 6 && head.length <= 32) return head;
  return `${t.slice(0, 29).replace(/\s+\S*$/, "")}…`;
}

/** A followed entry's ETA: a day or a window, and where it came from (its own day, the run's look-up, its own words). */
export type Eta = { state: "dated" | "expected"; at?: string; window?: string; from: "own" | "looked" | "rule"; looked?: NextUp };

/** The last day a window can still mean, read against the day it was looked up. */
const windowEnd = (n: NextUp, today: string) => windowDays(n.window, n.checked ?? today)?.to ?? "9999-12-31";

/** When a followed entry is due, ahead of `today`: its own day; else the run's look-up; else a window its words state. Null when none is known (yet). */
export function etaOf(item: Item | undefined, looked: NextUp | undefined, today: string): Eta | null {
  if (item?.when && item.when >= today) return { state: "dated", at: item.when, from: "own" };
  if (looked && looked.state !== "tba" && (looked.at ? looked.at.slice(0, 10) >= today : !!looked.window && windowEnd(looked, today) >= today)) {
    return { state: looked.state, at: looked.at, window: looked.window, from: "looked", looked };
  }
  const rule = item ? windowIn(`${item.title}. ${item.dek ?? ""}`, item.date ?? today, today) : null;
  return rule ? { state: "expected", window: rule.window, from: "rule" } : null;
}

/** An ETA's day to sort by (YYYY-MM-DD). */
export const etaDay = (eta: Eta, today: string) => (eta.at ? eta.at.slice(0, 10) : (windowDay(eta.window, eta.looked?.checked ?? today) ?? "9999-12-31"));

/** A card of every followed entry, newest follow first: `find` an entry by id; `looked`, the edition's `watching`. Undated: state tba; passed: its day, behind today. */
export function watchCards(ids: string[], find: (id: string) => Item | undefined, looked: NextUp[], today: string): NextUp[] {
  const byItem = new Map(looked.filter((n) => n.item).map((n) => [n.item as string, n]));
  const out: NextUp[] = [];
  for (const id of ids) {
    const item = find(id);
    if (item?.mock) continue;
    const n = byItem.get(id);
    const eta = etaOf(item, n, today);
    if (!item) {
      // Its entry is gone from the editions and this device: the run's look-up still says what and when.
      if (n) out.push({ ...n, item: id });
      continue;
    }
    const base = {
      franchise: item.franchise,
      source: item.source,
      item: id,
      ...(item.url ? { url: item.url } : {}),
      ...(item.video ? { video: item.video } : {}),
    };
    if (!eta) {
      // No date ahead: its day passed (out now), or none yet (TBA).
      const passed = item.when ?? (n?.at ? n.at.slice(0, 10) : undefined);
      out.push({ ...base, label: shortOf(item.title), ...(passed && passed < today ? { state: "dated" as const, at: passed } : { state: "tba" as const }), ...(item.image ? { image: item.image } : {}) });
    } else if (eta.looked) out.push({ ...base, ...eta.looked, item: id, ...(item.image ?? eta.looked.image ? { image: item.image ?? eta.looked.image } : {}) });
    else out.push({ ...base, label: shortOf(item.title), state: eta.state, ...(eta.at ? { at: eta.at } : {}), ...(eta.window ? { window: eta.window } : {}), ...(item.image ? { image: item.image } : {}) });
  }
  return out;
}

/**
 * A line of the Watching list: the entry (or, gone from here, what the run
 * looked up for it), its ETA, and where it stands: ahead, with an ETA; being
 * looked up; looked up with none announced; or out, its day passed.
 */
export type WatchRow = { id: string; item?: Item; title: string; franchise: string; eta: Eta | null; status: "ahead" | "pending" | "none" | "out"; day?: string };

/** Every followed entry, those with an ETA soonest first, then those being looked up, then the undated, then what is out, newest first. */
export function watchRows(ids: string[], find: (id: string) => Item | undefined, looked: NextUp[], today: string): WatchRow[] {
  const byItem = new Map(looked.filter((n) => n.item).map((n) => [n.item as string, n]));
  const rows: WatchRow[] = [];
  for (const id of ids) {
    const item = find(id);
    const n = byItem.get(id);
    if (!item && !n) continue;
    const eta = etaOf(item, n, today);
    const passed = item?.when ?? (n?.at ? n.at.slice(0, 10) : undefined);
    const status = eta ? "ahead" : passed && passed < today ? "out" : n?.state === "tba" ? "none" : "pending";
    rows.push({ id, item, title: item?.title ?? n!.label, franchise: item?.franchise ?? n!.franchise, eta, status, day: eta ? etaDay(eta, today) : (passed ?? item?.date ?? undefined) });
  }
  const rank = { ahead: 0, pending: 1, none: 2, out: 3 } as const;
  return rows.sort(
    (a, b) =>
      rank[a.status] - rank[b.status] ||
      (a.status === "ahead" ? (a.day ?? "").localeCompare(b.day ?? "") || (a.eta?.state === "dated" ? 0 : 1) - (b.eta?.state === "dated" ? 0 : 1) : a.status === "out" ? (b.day ?? "").localeCompare(a.day ?? "") : 0),
  );
}
