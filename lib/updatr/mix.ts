"use client";

import { useSyncExternalStore } from "react";
import { localChange } from "./changed";
import { DEFAULT_MIX, cleanMix, randomOf, type Mix } from "./syncState";

/*
 * The algorithm's mix (Marcos, 7 Dec: "after watching add a slider for the
 * algorithm. Random has to be a percentage (that you search any top source
 * from the topics you see most often in the system. So if I subtract points
 * from Watched it goes into random (that's the pool of points)").
 *
 * A hundred points across three parts of the issue:
 * - Watched: news on the games the reader follows;
 * - Sources: new games news from their sources (data/updatr/channels.json),
 *   picked by their taste;
 * - Random: the pool, whatever the other two leave. The daily research
 *   spends it on any top source, on the topics the reader sees most
 *   (scripts/updatr/reader.mjs).
 * Points taken from Watched or Sources go to the pool; points given to them
 * come out of it.
 *
 * Kept on this device, shared with the reader's others (lib/updatr/sync.ts)
 * and read by the research (lib/updatr/syncState.ts, digest). The issue takes
 * it from the next visit, the way the taste counts (useFrozenMix).
 */

const KEY = "updatr.mix.v1";
/** One bar of the slider, in points. */
export const STEP = 5;

export type Parts = { watched: number; sources: number; random: number };

/** undefined: not read yet; null: never set here. */
let mine: Mix | null | undefined;
let parts: Parts | null = null;
const listeners = new Set<() => void>();

function read(): Mix | null {
  if (mine !== undefined) return mine;
  try {
    mine = cleanMix(JSON.parse(window.localStorage.getItem(KEY) || "null")) ?? null;
  } catch {
    mine = null;
  }
  return mine;
}

const partsOf = (m: { watched: number; sources: number }): Parts => ({ watched: m.watched, sources: m.sources, random: randomOf(m) });
const DEFAULT_PARTS = partsOf(DEFAULT_MIX);

function store(next: Mix | null) {
  mine = next;
  parts = null;
  try {
    if (next) window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {}
  listeners.forEach((l) => l());
}

/** The mix as it stands: the reader's, else the default (30 : 50 : 20). */
export function currentMix(): Parts {
  if (typeof window === "undefined") return DEFAULT_PARTS;
  return (parts ??= partsOf(read() ?? DEFAULT_MIX));
}

/** Sets Watched and Sources (whole bars, never past what the pool holds); Random is the rest. */
export function setMix(watched: number, sources: number) {
  const bar = (v: number) => Math.round(Math.min(100, Math.max(0, v)) / STEP) * STEP;
  const w = bar(watched);
  const s = Math.min(bar(sources), 100 - w);
  const now = currentMix();
  if (w === now.watched && s === now.sources) return;
  store({ watched: w, sources: s, at: Date.now() });
  localChange();
}

/** Re-renders on every change; the mix as it stands. */
export function useMix(): Parts {
  return useSyncExternalStore(subscribe, currentMix, () => DEFAULT_PARTS);
}

function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY) return;
    mine = undefined;
    parts = null;
    l();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}

/* ---------- for the sync ---------- */

/** The mix as the devices share it (undefined: never set on this one). */
export const mixMark = (): Mix | undefined => read() ?? undefined;

/** Takes the shared mix as this device's own. */
export function setMixMark(m: Mix | undefined) {
  const have = read();
  if (!m || (have && have.at === m.at && have.watched === m.watched && have.sources === m.sources)) return;
  store(m);
}

/* ---------- the issue's parts ---------- */

const frozen = new Map<string, Parts>();

/** The mix for one edition and visit, fixed like the taste (lib/updatr/taste.ts, useFrozenTaste). */
export function useFrozenMix(key: string): Parts {
  return useSyncExternalStore(
    noop,
    () => {
      let f = frozen.get(key);
      if (!f) {
        f = currentMix();
        frozen.set(key, f);
      }
      return f;
    },
    () => DEFAULT_PARTS,
  );
}
const noop = () => () => {};

/**
 * How many stories each part gets, from how many the week has on the games
 * the reader follows. The issue keeps the size it has at the default mix
 * (what they follow as three tenths), so taking points from Watched leaves
 * some of it out (the cover's story stays: the cover is always a followed
 * game's), and giving it more makes the issue smaller rather than invent
 * news. The others take their shares of the same size.
 */
export function storiesFor(own: number, m: Parts) {
  const w = m.watched / 100;
  const size = own / Math.max(w, DEFAULT_MIX.watched / 100);
  return {
    own: Math.min(own, Math.max(own ? 1 : 0, Math.round(size * w))),
    sources: Math.round((size * m.sources) / 100),
    random: Math.round((size * m.random) / 100),
  };
}
