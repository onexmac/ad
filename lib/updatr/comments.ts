"use client";

import { useSyncExternalStore } from "react";
import type { Item } from "@/data/updatr/types";
import { localChange } from "./changed";
import { cleanText, type Comment } from "./syncState";
import { markSeen } from "./taste";

/*
 * The reader's comments, one per entry, in their own words: the like fan's
 * top choice (components/updatr/LikeFan.tsx) opens a box to write one
 * (components/updatr/CommentBox.tsx). Kept on the device and shared with the
 * reader's other devices like the rest of what they do (lib/updatr/sync.ts);
 * the edition's next run reads them to steer the picks, and the month's nodes
 * audit reads the month's (Marcos, 9 Dec: "Those comments you gather them when
 * you come for the next daily edition to improve either on the next update we
 * make it on your monthly audit"). Writing again replaces it; sending it empty
 * takes it back, and the taking back travels too.
 */

const KEY = "updatr.comments.v1";

let marks: Record<string, Comment> | null = null;
const listeners = new Set<() => void>();

function load(): Record<string, Comment> {
  if (marks) return marks;
  try {
    const raw = JSON.parse(window.localStorage.getItem(KEY) || "{}") as Record<string, Comment>;
    marks = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  } catch {
    marks = {};
  }
  return marks;
}

function save(next: Record<string, Comment>) {
  marks = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {}
  listeners.forEach((l) => l());
}

/** The reader's comment on an entry, or null. */
export function commentOf(id: string): string | null {
  if (typeof window === "undefined") return null;
  const c = load()[id];
  return c && !c.gone ? c.text : null;
}

/** Writes the reader's comment on an entry; empty takes it back. Commenting is seeing. */
export function setComment(item: Item, raw: string) {
  const text = cleanText(raw);
  const had = commentOf(item.id);
  if ((text ?? null) === had) return;
  save({ ...load(), [item.id]: text ? { at: Date.now(), text } : { at: Date.now(), gone: true } });
  if (text) markSeen(item.id);
  localChange();
}

/* ---------- for the sync ---------- */

export const commentMarks = (): Record<string, Comment> => ({ ...load() });
export function setCommentMarks(next: Record<string, Comment> | undefined) {
  save({ ...(next ?? {}) });
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
let version = 0;
listeners.add(() => version++);
/** Re-renders when a comment changes, here or from another device. */
export function useComments() {
  return useSyncExternalStore(
    subscribe,
    () => version,
    () => 0,
  );
}
