"use client";

import { useEffect, useRef } from "react";
import type { Item } from "@/data/updatr/types";
import { recordOpen, recordStay, recordTime } from "./taste";

/*
 * Telemetry (Marcos, 7 Dec: "Let's add telemetry"): what the reader does with
 * a story beyond a verdict, as two weaker examples in the taste log
 * (lib/updatr/taste.ts, WEIGHTS), which the devices share and the daily
 * research reads (lib/updatr/syncState.ts, digest):
 *
 * - open: the story was opened.
 * - time: how much of it they took in, as a share of the story's own length,
 *   never in seconds ("be smart time is percentages of time, because
 *   otherwise a long video will carry a ton of weight"). Two measures, and
 *   the larger counts:
 *   - reading: the time the article was in front of them (the app in view,
 *     its video not playing) over the time its words take to read, plus a
 *     look at the picture;
 *   - watching: of its video, the share played, from the player's own clock
 *     (a jump ahead is not watching).
 *
 * One visit at a time: it starts when a story opens and is logged when it
 * closes, or when the app is put away mid-visit.
 *
 * And on the pages, without opening anything (Marcos, 8 Dec: "Do you have
 * telemetry on what i expand, not only what I play or open? How long i stay
 * watching a screen with certain post open?"), weaker again:
 *
 * - forward: an entry brought forward by a tap (a plate on a sheet, a paper
 *   in a stack), not the one a page opens on;
 * - stay: how long its page stayed on screen while it was the open one, as a
 *   share of what there is to take in there (useStay): a picture and its
 *   caption, or a trailer rolling in place, of which the share played.
 */

/** Words read per second (about 240 a minute). */
const WORDS_PER_SECOND = 4;
/** The look at the picture and the title before the words start. */
const LOOK_SECONDS = 4;
/** One step of the player's clock longer than this is a jump, not watching. */
const MAX_STEP = 3;

type Visit = {
  item: Item;
  /** Reading: seconds counted so far, and since when the clock runs (null: stopped). */
  read: number;
  since: number | null;
  /** Watching: seconds played, the video's length, the player's last time and whether it plays. */
  watched: number;
  duration: number;
  last: number | null;
  playing: boolean;
};

let visit: Visit | null = null;

const words = (item: Item) => [item.title, item.dek, ...(item.body ?? [])].join(" ").split(/\s+/).filter(Boolean).length;

/** Seconds the story's words take to read, with the look at the picture. */
export const readingSeconds = (item: Item) => LOOK_SECONDS + words(item) / WORDS_PER_SECOND;

const clockOn = (v: Visit) => typeof document !== "undefined" && document.visibilityState === "visible" && !v.playing;

function tick(v: Visit) {
  if (v.since !== null) v.read += (performance.now() - v.since) / 1000;
  v.since = clockOn(v) ? performance.now() : null;
}

/** The share of the story taken in so far: the larger of the reading and the watching. */
export function shareOf(v: Pick<Visit, "item" | "read" | "watched" | "duration">) {
  const reading = Math.min(1, v.read / readingSeconds(v.item));
  const watching = v.duration > 0 ? Math.min(1, v.watched / v.duration) : 0;
  return Math.max(reading, watching);
}

function onVisibility() {
  if (!visit) return;
  tick(visit);
  // Put away mid-visit: log what there is now (the best share stands, so logging again later is safe).
  if (document.visibilityState === "hidden") recordTime(visit.item, shareOf(visit));
}

/** A story opened: logged at once, and its clock starts. */
export function beginVisit(item: Item) {
  endVisit();
  recordOpen(item);
  visit = { item, read: 0, since: null, watched: 0, duration: 0, last: null, playing: false };
  tick(visit);
  document.addEventListener("visibilitychange", onVisibility);
}

/** The story closed: the share taken in is logged. */
export function endVisit() {
  const v = visit;
  if (!v) return;
  visit = null;
  document.removeEventListener("visibilitychange", onVisibility);
  tick(v);
  recordTime(v.item, shareOf(v));
}

/**
 * The player's clock for the open story (components/updatr/Detail.tsx): its
 * time, its length and whether it plays. A step forward while playing is
 * watching; a longer step is a jump.
 */
export function videoClock(itemId: string, time: number | undefined, duration: number | undefined, playing: boolean | undefined) {
  const v = visit;
  if (!v || v.item.id !== itemId) return;
  if (typeof duration === "number" && duration > 0) v.duration = duration;
  if (typeof time === "number" && Number.isFinite(time)) {
    if (v.last !== null && v.playing) {
      const step = time - v.last;
      if (step > 0 && step <= MAX_STEP) v.watched += step;
    }
    v.last = time;
  }
  if (typeof playing === "boolean" && playing !== v.playing) {
    tick(v);
    v.playing = playing;
    tick(v);
  }
}

/** Less than this on a page is passing by, not staying. */
const STAY_FROM = 2;

/** Seconds a picture and its caption take to take in, on its page. */
export const glanceSeconds = (item: Item) => LOOK_SECONDS + item.title.split(/\s+/).filter(Boolean).length / WORDS_PER_SECOND;

/**
 * Telemetry: an entry staying on screen as its page's open one (`active`:
 * open, its page in view, not away in its article). The seconds count while
 * the app is in view, and the share is logged when it stops being active, or
 * when the app is put away. `share` turns the seconds into the share taken
 * in (a rolling trailer: the share of it played); by default, over the time
 * its picture and caption take.
 */
export function useStay(item: Item | undefined, active: boolean, share?: (seconds: number) => number) {
  const shareOf = useRef(share);
  useEffect(() => {
    shareOf.current = share;
  });
  useEffect(() => {
    if (!item || !active) return;
    let seconds = 0;
    let since: number | null = null;
    const tick = () => {
      if (since !== null) seconds += (performance.now() - since) / 1000;
      since = document.visibilityState === "visible" ? performance.now() : null;
    };
    const log = () => {
      if (seconds < STAY_FROM) return;
      recordStay(item, shareOf.current ? shareOf.current(seconds) : seconds / glanceSeconds(item));
    };
    const onVisibility = () => {
      tick();
      if (document.visibilityState === "hidden") log();
    };
    tick();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      tick();
      log();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item?.id, active]);
}
