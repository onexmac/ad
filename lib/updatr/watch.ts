"use client";

import { useSyncExternalStore } from "react";
import { localChange } from "./changed";

/**
 * Followed entries ("watching"): what the reader bookmarked to hear about,
 * mostly release dates. Kept on this device, and shared between the reader's
 * devices through the server (lib/updatr/sync.ts): each follow and unfollow
 * keeps its time, so the newer of two devices' answers is the one kept.
 */
const KEY = "updatr.watching.v1";
/** First visit: two upcoming releases are already followed, so the section isn't empty. */
const SEED = ["tf-12-3", "tfd-devnote"];

/**
 * A followed-ids store on this device, one per key. Updatr uses it for its
 * releases; other apps make their own with makeWatching(key, seed).
 * `onChange` hears a follow or unfollow made here (never one taken from a sync).
 */
type Stamp = { at: number; on: boolean };

export function makeWatching(key: string, seed: string[], onChange?: () => void) {
  let ids: string[] | null = null;
  // When each id was followed or unfollowed here (kept beside the list, which stays what it was).
  const STAMPS = `${key}.at`;
  let stamps: Record<string, Stamp> | null = null;
  function loadStamps(): Record<string, Stamp> {
    if (stamps) return stamps;
    try {
      stamps = JSON.parse(window.localStorage.getItem(STAMPS) || "{}") as Record<string, Stamp>;
    } catch {
      stamps = {};
    }
    return stamps;
  }
  function saveStamps(next: Record<string, Stamp>) {
    stamps = next;
    try {
      window.localStorage.setItem(STAMPS, JSON.stringify(next));
    } catch {}
  }
  const listeners = new Set<() => void>();
  const EMPTY: string[] = [];

  function load(): string[] {
    if (ids) return ids;
    try {
      const raw = window.localStorage.getItem(key);
      ids = raw ? (JSON.parse(raw) as string[]) : seed;
    } catch {
      ids = seed;
    }
    return ids;
  }

  function save(next: string[]) {
    ids = next;
    try {
      window.localStorage.setItem(key, JSON.stringify(next));
    } catch {}
    listeners.forEach((l) => l());
  }

  function subscribe(l: () => void) {
    listeners.add(l);
    const onStorage = (e: StorageEvent) => {
      if (e.key !== key) return;
      ids = null;
      l();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(l);
      window.removeEventListener("storage", onStorage);
    };
  }

  function useWatchingStore() {
    const list = useSyncExternalStore(subscribe, load, () => EMPTY);
    return {
      ids: list,
      has: (id: string) => list.includes(id),
      /** Follow or unfollow; returns whether it is followed now. */
      toggle: (id: string) => {
        const cur = load();
        const on = !cur.includes(id);
        // Newest follow first, so the section's undated tail reads latest-first.
        save(on ? [id, ...cur] : cur.filter((x) => x !== id));
        saveStamps({ ...loadStamps(), [id]: { at: Date.now(), on } });
        onChange?.();
        return on;
      },
    };
  }

  /** For a sync: every id this device has an answer for. A follow the app started with has time 0, so any real answer beats it. */
  function marks(): Record<string, Stamp> {
    const st = loadStamps();
    const out: Record<string, Stamp> = { ...st };
    for (const id of load()) out[id] = { at: st[id]?.on ? st[id].at : 0, on: true };
    return out;
  }

  /** Takes the shared answers as this device's own: the followed ones, newest first. */
  function setMarks(next: Record<string, Stamp>) {
    const order = new Map(load().map((id, i) => [id, i]));
    const on = Object.entries(next)
      .filter(([, m]) => m.on)
      .sort((a, b) => b[1].at - a[1].at || (order.get(a[0]) ?? 1e9) - (order.get(b[0]) ?? 1e9))
      .map(([id]) => id);
    saveStamps(Object.fromEntries(Object.entries(next).filter(([, m]) => m.at > 0)));
    save(on);
  }

  // marks and setMarks: Updatr's sync, each answer with its time. read, write and subscribe: outside React too (Noticss's sync reads and replaces the list).
  return Object.assign(useWatchingStore, { marks, setMarks, read: load, write: save, subscribe });
}

export const useWatching = makeWatching(KEY, SEED, localChange);
