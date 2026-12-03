"use client";

import { useEffect, useSyncExternalStore } from "react";
import { emptyDoc, docOf, mergeDocs, sameDoc, tasteKey, type ReaderDoc, type TasteEvent } from "./reader";
import { onTaste, replaceSeen, replaceTasteEvents, seenList, tasteEvents } from "./taste";
import { useFollowing } from "./following";
import { onSectionOrder, readSectionOrder, saveSectionOrder } from "./order";

/*
 * The reader's devices in step (1.3.0). Every store works from its own copy in
 * this browser at once, as before; this trades the reader's document
 * (lib/noticss/reader.ts) with the portal in the background: on arrival, when
 * the page comes back into view, and a moment after any change.
 *
 * What was last agreed with the portal is kept here too (the shadow), so a
 * change made on this device, a removal above all, can be told apart from one
 * that came from another: a like no longer here but in the shadow was taken
 * back here, now.
 *
 * Linking a device: this one shows a code (`pairCode`), the other one types it
 * (`joinWith`), and both end up with one document. The overview of sections
 * holds the box that does it (components/noticss/b/Devices.tsx).
 */

const SHADOW = "noticss.sync.v1";
const LINKED = "noticss.linked.v1";
const BASE = "/kit/noticss/me";
/** After a change, wait this long for more before sending (ms). */
const SETTLE = 1500;
/** Coming back into view, pull again if the last pull is older than this (ms). */
const STALE = 30_000;

const read = <T,>(key: string, fallback: T): T => {
  try {
    const s = localStorage.getItem(key);
    return s ? (JSON.parse(s) as T) : fallback;
  } catch {
    return fallback;
  }
};
const write = (key: string, v: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {}
};
const shadow = (): ReaderDoc => docOf(read(SHADOW, null)) ?? emptyDoc();

/** This browser's stores as a document, against the shadow: what changed here gets the time it changed. */
function localDoc(): ReaderDoc {
  const before = shadow();
  const now = Date.now();
  const doc = emptyDoc();
  const here = new Set<string>();
  for (const e of tasteEvents()) {
    const k = tasteKey(e);
    here.add(k);
    doc.taste[k] = { at: e.at, ev: e };
  }
  for (const [k, t] of Object.entries(before.taste)) if (!here.has(k)) doc.taste[k] = t.ev ? { at: Math.max(now, t.at + 1) } : t;

  const ids = useFollowing.read();
  const on = new Set(ids);
  ids.forEach((id, i) => {
    const s = before.follow[id];
    doc.follow[id] = s?.on ? s : { at: now - i, on: true };
  });
  for (const [id, s] of Object.entries(before.follow)) if (!on.has(id)) doc.follow[id] = s.on ? { at: Math.max(now, s.at + 1), on: false } : s;

  const order = readSectionOrder();
  doc.order = JSON.stringify(order) === JSON.stringify(before.order.ids) ? before.order : { at: now, ids: order };
  doc.seen = [...new Set([...before.seen, ...seenList()])];
  return doc;
}

/** Puts a merged document into this browser's stores (only what differs) and keeps it as the shadow. */
function apply(doc: ReaderDoc) {
  quiet++;
  try {
    const events = Object.values(doc.taste)
      .flatMap((t) => (t.ev ? [t.ev] : []))
      .sort((a, b) => a.at - b.at) as TasteEvent[];
    if (JSON.stringify(events) !== JSON.stringify(tasteEvents())) replaceTasteEvents(events);
    const follow = Object.entries(doc.follow)
      .filter(([, s]) => s.on)
      .sort((a, b) => b[1].at - a[1].at)
      .map(([id]) => id);
    if (follow.join() !== useFollowing.read().join()) useFollowing.write(follow);
    if (JSON.stringify(doc.order.ids) !== JSON.stringify(readSectionOrder())) saveSectionOrder(doc.order.ids);
    if (doc.seen.length !== seenList().length) replaceSeen(doc.seen);
  } finally {
    quiet--;
  }
  write(SHADOW, doc);
}

/* ---------- talking to the portal ---------- */

let quiet = 0;
let chain: Promise<unknown> = Promise.resolve();
/** One exchange at a time, in order. */
const queue = <T,>(f: () => Promise<T>): Promise<T> => {
  const p = chain.then(f, f);
  chain = p.catch(() => {});
  return p;
};

async function call(path: string, init?: RequestInit) {
  const res = await fetch(path, { cache: "no-store", ...init, headers: { "content-type": "application/json", ...init?.headers } });
  if (!res.ok) throw new Error(`${res.status}`);
  return (await res.json()) as { doc?: unknown; code?: string; seconds?: number; state?: string };
}

let lastPull = 0;

/** Brings the portal's copy in, and sends ours if it knows less. */
const pull = () =>
  queue(async () => {
    lastPull = Date.now();
    const got = await call(BASE);
    const theirs = got.doc ? docOf(got.doc) : null;
    const mine = localDoc();
    const merged = theirs ? mergeDocs(mine, theirs) : mine;
    apply(merged);
    // Nothing kept yet and nothing to keep: no record on the portal for a reader who has marked nothing.
    if (!theirs && sameDoc(merged, emptyDoc())) return;
    if (!theirs || !sameDoc(merged, theirs)) await send(merged);
  });

/** Sends this browser's copy (the portal merges and answers with the result). */
async function send(doc: ReaderDoc = localDoc()) {
  const body = JSON.stringify(doc);
  const got = await call(BASE, { method: "PUT", body, keepalive: body.length < 60_000 });
  const theirs = got.doc ? docOf(got.doc) : null;
  // Whatever changed here meanwhile is merged in too.
  if (theirs) apply(mergeDocs(localDoc(), theirs));
}
const push = () => queue(() => (sameDoc(localDoc(), shadow()) ? Promise.resolve() : send()));

/* ---------- running it ---------- */

let users = 0;
let stop: (() => void) | null = null;

function start() {
  let timer = 0;
  const soon = () => {
    if (quiet) return;
    clearTimeout(timer);
    timer = window.setTimeout(() => void push().catch(() => {}), SETTLE);
  };
  const onShow = () => {
    if (document.visibilityState === "hidden") {
      clearTimeout(timer);
      void push().catch(() => {});
    } else if (Date.now() - lastPull > STALE) void pull().catch(() => {});
  };
  const offs = [onTaste(soon), useFollowing.subscribe(soon), onSectionOrder(soon)];
  document.addEventListener("visibilitychange", onShow);
  void pull().catch(() => {});
  return () => {
    clearTimeout(timer);
    offs.forEach((off) => off());
    document.removeEventListener("visibilitychange", onShow);
  };
}

/** Keeps this browser in step with the reader's other devices while mounted (off in the artifact, which has no portal). */
export function useReaderSync(on: boolean) {
  useEffect(() => {
    if (!on) return;
    if (users++ === 0) stop = start();
    return () => {
      if (--users === 0) {
        stop?.();
        stop = null;
      }
    };
  }, [on]);
}

/* ---------- linking ---------- */

const linkListeners = new Set<() => void>();
const setLinked = () => {
  write(LINKED, true);
  linkListeners.forEach((l) => l());
};

/** True once this browser has been linked with another device. */
export function useLinked(): boolean {
  return useSyncExternalStore(
    (l) => {
      linkListeners.add(l);
      return () => linkListeners.delete(l);
    },
    () => read(LINKED, false),
    () => false,
  );
}

/** A code for another device to type. Sends this browser's copy first, so the code has a reader behind it. */
export async function pairCode(): Promise<{ code: string; until: number }> {
  await queue(() => send());
  const got = await call(`${BASE}/pair`, { method: "POST" });
  return { code: got.code!, until: Date.now() + (got.seconds ?? 600) * 1000 };
}

/** Whether the code was typed on the other device yet. When it was, the other device's copy is brought in. */
export async function pairState(code: string): Promise<"waiting" | "used" | "gone"> {
  const got = await call(`${BASE}/pair?code=${encodeURIComponent(code)}`);
  const state = got.state === "used" || got.state === "waiting" ? got.state : "gone";
  if (state === "used") {
    setLinked();
    await pull();
  }
  return state;
}

/** Links this browser to the device showing `code`: false when the code is wrong or spent. */
export async function joinWith(code: string): Promise<boolean> {
  return queue(async () => {
    try {
      const got = await call(`${BASE}/join`, { method: "POST", body: JSON.stringify({ code, doc: localDoc() }) });
      const theirs = got.doc ? docOf(got.doc) : null;
      if (!theirs) return false;
      apply(mergeDocs(localDoc(), theirs));
      setLinked();
      return true;
    } catch {
      return false;
    }
  });
}
