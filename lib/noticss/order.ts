"use client";

import { useSyncExternalStore } from "react";

/*
 * The reader's own order of B's sections, set in the sections overview (press
 * and hold a section's title). Titulares always opens the paper; the rest
 * follow this order. A section the order does not know yet (a new lens) keeps
 * its default place, right after the one it follows by default.
 *
 * Kept in localStorage; the reader's devices share it (lib/noticss/sync.ts, 1.3.0).
 */

const KEY = "noticss.sectionOrder";
const listeners = new Set<() => void>();
let cache: string[] | null | undefined;

function read(): string[] | null {
  if (cache !== undefined) return cache;
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null");
    cache = Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : null;
  } catch {
    cache = null;
  }
  return cache;
}

/** Saves the order (section ids, Titulares excluded); null goes back to the default. */
export function saveSectionOrder(ids: string[] | null) {
  cache = ids;
  try {
    if (ids) localStorage.setItem(KEY, JSON.stringify(ids));
    else localStorage.removeItem(KEY);
  } catch {
    // Private mode or blocked storage: the order holds for this visit only.
  }
  listeners.forEach((l) => l());
}

/** For the sync: the order as saved, and a call on each change. */
export const readSectionOrder = (): string[] | null => (typeof window === "undefined" ? null : read());
export function onSectionOrder(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

export function useSectionOrder(): string[] | null {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    read,
    () => null,
  );
}

/** The sections in the reader's order: the first (Titulares) stays first. */
export function orderSections<T extends { id: string }>(list: T[], saved: string[] | null): T[] {
  if (!saved?.length || list.length < 3) return list;
  const [first, ...rest] = list;
  const rank = new Map(saved.map((id, i) => [id, i]));
  let last = -1;
  const keyed = rest.map((s, i) => {
    const r = rank.get(s.id);
    if (r !== undefined) last = r;
    return { s, k: r ?? last + 0.5, i };
  });
  keyed.sort((a, b) => a.k - b.k || a.i - b.i);
  return [first, ...keyed.map((x) => x.s)];
}
