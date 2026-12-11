import type { Franchise, Item, NextUp } from "@/data/updatr/types";
import { MONTHS, weekday } from "./format";

/*
 * A poster as a page (Marcos, 8 Dec: "the poster updates should open a
 * summary of the update, not only sent me to the steam, i should be able to
 * see video sources"). A tap on a followed game's poster opens it the way a
 * story opens (components/updatr/Detail.tsx): its picture flies in and, when
 * the update has a video (scripts/updatr/posters.mjs), the video plays in its
 * place. The words are the poster's own facts put in sentences, nothing more:
 * what is coming, when, by whose word, what is live meanwhile, the story it
 * was read from, and every page it rests on, the video's first.
 */

/** The page of a game's poster: one per game; a followed entry's card is that entry. */
export const posterId = (n: NextUp) => n.item ?? `next-${n.franchise}`;

const CR = "America/Costa_Rica";

/** "Thursday 22 January 2027", and the time in Costa Rica when the source gives one. */
function longDate(at: string) {
  const day = at.slice(0, 10);
  const [y, m, d] = day.split("-").map(Number);
  const time = at.includes("T")
    ? new Intl.DateTimeFormat("en-US", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: CR }).format(Date.parse(at))
    : null;
  return `${weekday(day)} ${d} ${MONTHS[m - 1]} ${y}${time ? `, ${time} Costa Rica time` : ""}`;
}

/** When, by whose word, in one sentence. */
function whenSentence(n: NextUp) {
  if (n.state === "tba") return "Nothing is announced yet";
  if (!n.at) return `Expected ${n.window ? n.window.toLowerCase() : "soon"}, by ${n.source}'s estimate`;
  return n.state === "dated" ? `Official: ${longDate(n.at)}, as ${n.source} has it` : `Expected ${longDate(n.at)}, by ${n.source}'s estimate`;
}

export function posterItem(n: NextUp, f: Franchise | undefined, stories: Item[]): Item {
  const game = f?.name ?? n.franchise;
  const what = n.name ? `${n.label}: ${n.name}` : n.label;
  const told = n.asked ? stories.find((s) => s.id === n.asked) : undefined;
  const ahead = n.at ? Date.parse(n.at.includes("T") ? n.at : `${n.at}T12:00:00-06:00`) > Date.now() : true;
  const live = n.now && !/not checked/i.test(n.now) ? n.now : null;
  const body = [
    // The when is the dek, right above: the body does not say it twice.
    `${game}'s ${n.label}${n.name ? `, ${n.name},` : ""} is next.`,
    ...(live ? [`Live now: ${live}.`] : []),
    ...(told ? [`Read from ${told.source}'s "${told.title}". ${told.dek}`] : []),
    n.video
      ? `Its video: "${n.video.title ?? what}"${n.video.by ? `, on ${n.video.by}'s channel` : ""}.`
      : `No video of it yet: the page takes the first one that names it, from ${game}'s own channel or the outlets', the run it goes up.`,
  ];
  return {
    id: posterId(n),
    franchise: n.franchise,
    kind: "game",
    status: n.at && !ahead ? "live" : "upcoming",
    title: what,
    dek: `${whenSentence(n)}.`,
    body,
    date: told?.date ?? null,
    ...(n.at && n.state !== "tba" ? { when: n.at.slice(0, 10) } : {}),
    source: n.source,
    ...(n.url ? { url: n.url } : {}),
    ...(n.image ? { image: n.image } : {}),
    ...(n.video ? { video: n.video } : {}),
    also: n.also ?? [],
    tags: ["next"],
  };
}
