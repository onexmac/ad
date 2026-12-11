"use client";

import { useSyncExternalStore } from "react";
import type { Franchise, NextUp } from "@/data/updatr/types";
import { usePicture } from "@/lib/updatr/picture";

/*
 * The posters at the top of the issue: each followed game's next season or
 * update. A poster says three things and no more: the picture, what is coming
 * (a season's number or an update's name) and when.
 *
 * When, as far as the sources go:
 * - weeks away (more than 14 days): the date;
 * - closer, and official: the days left (the hours on the last day) and the
 *   time it goes live, in Costa Rica;
 * - an estimate carries a small EST.; nothing announced is TBA.
 * On the server there is no clock: a poster shows its date until the page is
 * on the device, never a count that would be wrong by the time it is read.
 *
 * How a poster looks is the stylesheet's (globals.css, "Posters"): each game's
 * own face and colours in the app's look, the UI's own in the other looks.
 */

const DAY = 86_400_000;
const CR = "America/Costa_Rica";
/** Closer than this, an official date becomes a count. */
const COUNT_DAYS = 14;

let tick: ReturnType<typeof setInterval> | null = null;
const listeners = new Set<() => void>();
function subscribe(l: () => void) {
  listeners.add(l);
  if (!tick) tick = setInterval(() => listeners.forEach((f) => f()), 30_000);
  return () => {
    listeners.delete(l);
    if (!listeners.size && tick) {
      clearInterval(tick);
      tick = null;
    }
  };
}
/** The current minute, on the device; null on the server. */
export function useNow(): number | null {
  return useSyncExternalStore(subscribe, () => Math.floor(Date.now() / 60_000) * 60_000, () => null);
}

const pad = (n: number) => String(n).padStart(2, "0");
const fmt = (opts: Intl.DateTimeFormatOptions, tz: string) => new Intl.DateTimeFormat("en-US", { ...opts, timeZone: tz });
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

export type When = {
  /** The one thing to read: "JAN 13", "05 DAYS", "LATE JAN", "TBA", "OUT NOW". */
  big: string;
  /** With a count: the time it goes live ("11:00"). */
  time?: string;
  est: boolean;
};

/** "Late January" → "LATE JAN". */
const shortWindow = (w: string) =>
  w
    .split(/\s+/)
    .map((x) => (MONTHS.includes(x.slice(0, 3).toLowerCase()) && x.length > 3 ? x.slice(0, 3) : x))
    .join(" ")
    .toUpperCase();

/** What a poster's date says, now. */
export function whenOf(n: NextUp, now: number | null): When {
  const est = n.state === "expected";
  if (n.state === "tba") return { big: "TBA", est: false };
  if (!n.at) return { big: shortWindow(n.window ?? "Soon"), est };
  const timed = n.at.includes("T");
  // A bare date is the day as announced; read it in UTC so it never shifts a day.
  const tz = timed ? CR : "UTC";
  const target = timed ? Date.parse(n.at) : Date.parse(`${n.at}T12:00:00-06:00`);
  const day = fmt({ month: "short", day: "2-digit" }, tz).format(target).toUpperCase();
  const time = timed ? fmt({ hour: "2-digit", minute: "2-digit", hour12: false }, CR).format(target) : undefined;
  if (now !== null && target <= now) return { big: "OUT NOW", est: false };
  if (now !== null && n.state === "dated") {
    const left = target - now;
    if (timed && left < DAY) return { big: `${pad(Math.ceil(left / 3_600_000))} HRS`, time, est: false };
    const days = Math.round(left / DAY);
    if (days <= COUNT_DAYS) return { big: `${pad(days)} ${days === 1 ? "DAY" : "DAYS"}`, time, est: false };
  }
  return { big: day, est };
}

/**
 * A window such as "Late January" as a sortable day (YYYY-MM-DD): early, mid
 * and late are the 5th, 15th and 25th, and the month is the next one on or
 * after `ref`'s. Only for ordering; never shown.
 */
function windowDay(window: string, ref: string): string | null {
  const w = window.toLowerCase();
  const m = MONTHS.findIndex((x) => w.includes(x));
  if (m < 0) return null;
  const day = w.includes("early") ? 5 : w.includes("late") ? 25 : 15;
  const [y, rm] = ref.split("-").map(Number);
  const year = m + 1 < rm ? y + 1 : y;
  return `${year}-${pad(m + 1)}-${pad(day)}`;
}

/**
 * Soonest first, `ref` being today (YYYY-MM-DD), an estimate by its day or its
 * window's; on the same day the official date first; what is not announced
 * last. By the date before the state since the followed entries joined the
 * games' cards (lib/updatr/watchCards.ts): an official April date no longer
 * goes ahead of a January estimate.
 */
export function orderNext(list: NextUp[], ref: string): NextUp[] {
  const rank = (n: NextUp) => (n.state === "dated" ? 0 : n.state === "expected" ? 1 : 2);
  const key = (n: NextUp) => (n.at ? n.at.slice(0, 10) : n.window ? (windowDay(n.window, ref) ?? "9999") : "9999");
  return [...list].sort((a, b) => key(a).localeCompare(key(b)) || rank(a) - rank(b));
}

/**
 * Demo dates, for a lab's bench: the same posters with made-up official
 * dates, so each state of the date can be seen (hours left, days left, a
 * date weeks away, an estimate, not announced).
 */
export function demoNext(list: NextUp[], now: number): NextUp[] {
  const iso = (ms: number) => new Date(Math.floor(ms / 60_000) * 60_000).toISOString().replace(/\.\d{3}Z$/, "Z");
  const plan: Partial<NextUp>[] = [
    { state: "dated", at: iso(now + 7 * 3_600_000), window: undefined },
    { state: "dated", at: iso(now + 5 * DAY + 2 * 3_600_000), window: undefined },
    { state: "dated", at: iso(now + 23 * DAY), window: undefined },
    { state: "expected", at: undefined, window: "Late January" },
    { state: "tba", at: undefined, window: undefined },
  ];
  return list.map((n, i) => ({ ...n, ...plan[i % plan.length] }));
}

/**
 * More posters than a page of cards holds, for a lab's bench: the same ones
 * and then the same again, last first, so the page they run on to can be seen
 * in a week that follows too few games to need it.
 */
export const moreNext = (list: NextUp[]): NextUp[] => [...list, ...list.slice().reverse()];

/** One poster: the picture, what is coming and when. A link to its source. */
export function Poster({ n, franchise }: { n: NextUp; franchise?: Franchise }) {
  const now = useNow();
  const when = whenOf(n, now);
  const game = franchise?.name ?? n.franchise;
  return (
    <a
      href={n.url}
      target="_blank"
      rel="noreferrer"
      data-brand={n.franchise}
      aria-label={`${game}: ${n.label}. ${when.est ? "Expected " : ""}${when.big.toLowerCase()}${when.time ? `, at ${when.time}` : ""}.`}
      className="poster"
    >
      <PosterArt src={n.image} game={game} />
      <span className="poster-text">
        <span className="poster-label">{n.label}</span>
        <span className="poster-date">
          {when.big}
          {when.est ? <small>Est.</small> : null}
          {when.time ? <small>{when.time}</small> : null}
        </span>
      </span>
    </a>
  );
}

/** A poster's picture; one that fails tries once through our server (lib/updatr/picture.ts), then shows the game's name. */
function PosterArt({ src, game }: { src?: string | null; game: string }) {
  const { src: picSrc, onError: picError, ref: picRef } = usePicture(src);
  return picSrc ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img ref={picRef} src={picSrc} alt="" draggable={false} referrerPolicy="no-referrer" decoding="async" onError={picError} className="poster-art" />
  ) : (
    <span className="poster-art poster-blank">{game}</span>
  );
}
