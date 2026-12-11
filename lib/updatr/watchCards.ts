import type { Item, NextUp } from "@/data/updatr/types";

/*
 * The entries the reader follows, as cards beside the games' posters (Marcos,
 * 11 Dec: "I'm marking more watching items on update but the watched section
 * doesn't show them"). The cards up front were only each followed game's
 * next season; an entry marked to watch with the diamond's left now joins
 * them, the moment it is marked, when it has a date: its own (`when`, today
 * or ahead), or the one the edition run looked up for it
 * (scripts/updatr/s2/dates.mjs, dateWatched). One with no date stays off the
 * cards (Marcos, 7 Dec: "Only the ones where you have set dates") and on the
 * Watching list. A tap on its card opens the entry itself.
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

/** The cards of the followed entries that have a date, newest follow first: `find` an entry by id; `looked`, the edition's `watching`. */
export function watchCards(ids: string[], find: (id: string) => Item | undefined, looked: NextUp[], today: string): NextUp[] {
  const byItem = new Map(looked.filter((n) => n.item).map((n) => [n.item as string, n]));
  const out: NextUp[] = [];
  for (const id of ids) {
    const item = find(id);
    if (!item || item.mock) continue;
    const base = {
      franchise: item.franchise,
      source: item.source,
      item: id,
      ...(item.url ? { url: item.url } : {}),
      ...(item.video ? { video: item.video } : {}),
    };
    if (item.when && item.when >= today) {
      out.push({ ...base, label: shortOf(item.title), state: "dated", at: item.when, ...(item.image ? { image: item.image } : {}) });
      continue;
    }
    const n = byItem.get(id);
    if (!n || n.state === "tba") continue;
    if (n.at ? n.at.slice(0, 10) < today : !n.window) continue;
    out.push({ ...base, ...n, item: id, ...(item.image ?? n.image ? { image: item.image ?? n.image } : {}) });
  }
  return out;
}
