"use client";

import type { Item } from "@/data/updatr/types";
import { localChange } from "./changed";
import { cleanCard, type Card, type Saved } from "./syncState";
import { makeWatching } from "./watch";

/**
 * Saved entries (Marcos, 11 Dec): what the bookmark's right choice keeps for
 * later, apart from watching an entry's date (its left choice). They are
 * listed on the page after the cover (components/updatr/Saved.tsx), the last
 * saved nearest the editions under them. Kept on this device and shared
 * between the reader's devices (lib/updatr/sync.ts), the same way as the
 * followed ones.
 */
export const useSaved = makeWatching("updatr.saved.v1", [], localChange);

/**
 * A copy of each saved or watched entry on this device, so it outlives its
 * edition (none is kept past 16 days: scripts/updatr/edition.mjs, prune).
 * A saved one's card also travels in the sync.
 */
const CARDS = "updatr.cards.v1";
const MAX_CARDS = 300;
let cards: Record<string, Item> | null = null;
const listeners = new Set<() => void>();

function load(): Record<string, Item> {
  if (cards) return cards;
  try {
    cards = JSON.parse(window.localStorage.getItem(CARDS) || "{}") as Record<string, Item>;
  } catch {
    cards = {};
  }
  return cards;
}

function save(next: Record<string, Item>) {
  const ids = Object.keys(next);
  // The oldest kept go first once there are too many (insertion order is the order they were kept).
  cards = ids.length > MAX_CARDS ? Object.fromEntries(ids.slice(-MAX_CARDS).map((id) => [id, next[id]])) : next;
  try {
    window.localStorage.setItem(CARDS, JSON.stringify(cards));
  } catch {}
  listeners.forEach((l) => l());
}

/** Keep an entry's copy (a later version of it replaces the earlier). */
export function keepCard(item: Item) {
  const rest = { ...load() };
  delete rest[item.id];
  save({ ...rest, [item.id]: item });
}

/** The kept copy of an entry, if this device has one. */
export const cardOf = (id: string): Item | undefined => load()[id];

/** An entry as a sync card: what it takes to list it and open its page. */
export function toCard(item: Item): Card | undefined {
  return cleanCard({ title: item.title, dek: item.dek, image: item.image, url: item.url, source: item.source, franchise: item.franchise, date: item.date ?? undefined });
}

/** A card from another device, as an entry: its page is its words and its picture, with its source. */
function fromCard(id: string, c: Card): Item {
  return {
    id,
    franchise: c.franchise ?? "",
    kind: "article",
    status: "out",
    title: c.title,
    dek: c.dek ?? "",
    body: c.dek ? [c.dek] : [],
    date: c.date ?? null,
    source: c.source ?? "",
    ...(c.url ? { url: c.url } : {}),
    ...(c.image ? { image: c.image } : {}),
  };
}

/** For a sync: every saved answer with its time, the saved ones with their cards. */
export function savedMarks(): Record<string, Saved> {
  const out: Record<string, Saved> = {};
  for (const [id, m] of Object.entries(useSaved.marks())) {
    const item = m.on ? cardOf(id) : undefined;
    const card = item ? toCard(item) : undefined;
    out[id] = { at: m.at, on: m.on, ...(card ? { card } : {}) };
  }
  return out;
}

/** Takes the shared answers as this device's own, and keeps the cards of the saved ones it has no copy of. */
export function setSavedMarks(next: Record<string, Saved> | undefined) {
  if (!next) return;
  const have = load();
  const add: Record<string, Item> = {};
  for (const [id, m] of Object.entries(next)) if (m.on && m.card && !have[id]) add[id] = fromCard(id, m.card);
  if (Object.keys(add).length) save({ ...have, ...add });
  useSaved.setMarks(Object.fromEntries(Object.entries(next).map(([id, m]) => [id, { at: m.at, on: m.on }])));
}
