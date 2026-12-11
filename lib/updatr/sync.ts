"use client";

import { useEffect, useSyncExternalStore } from "react";
import { CHANGED } from "./changed";
import { PREVIEW } from "./lab";
import { clean, merge, same, type SyncState } from "./syncState";
import { mixMark, setMixMark } from "./mix";
import { commentMarks, setCommentMarks } from "./comments";
import { seenList, setSeen, setTasteMarks, tasteMarks } from "./taste";
import { useWatching } from "./watch";
import { savedMarks, setSavedMarks } from "./saved";

/*
 * The reader, shared between their devices. What a device keeps (the taste
 * log, the follows, what was opened, the algorithm's mix, the comments) is sent whole to the server, merged
 * there with what the other devices sent, and the result is taken back
 * (lib/updatr/syncState.ts has the rules; app/(updatr)/kit/updatr/sync is the
 * server). It happens when the app opens, a moment after anything changes,
 * and when the app comes back to the front.
 *
 * A device is known by a key it makes itself the first time, a long random
 * string kept here and nowhere else. Another device joins by taking the same
 * key: from a link (#pair=…) or pasted in. No account, no name.
 *
 * Everything works without it: with no server (a lab's preview), no database
 * or no network, the device keeps what it has, as it always did.
 */

const KEY_STORE = "updatr.sync.key.v1";
const ENDPOINT = "/kit/updatr/sync";
const KEY = /^[A-Za-z0-9_-]{40,64}$/;
/** After a change, wait this long for the next one before sending. */
const SETTLE_MS = 2500;
/** Coming back to the front: ask again if the last answer is older than this. */
const STALE_MS = 60_000;

export type SyncStatus =
  /** A lab's preview: there is no server behind it. */
  | { kind: "preview" }
  /** The server has no database, or this device cannot keep a key. */
  | { kind: "off" }
  | { kind: "busy"; at?: number; reader?: boolean }
  | { kind: "ok"; at: number; reader: boolean }
  | { kind: "error"; at?: number; reader?: boolean };

let status: SyncStatus = PREVIEW ? { kind: "preview" } : { kind: "busy" };
const listeners = new Set<() => void>();
const set = (next: SyncStatus) => {
  status = next;
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const SERVER: SyncStatus = { kind: "busy" };

/* ---------- the key ---------- */

function readKey(): string | null {
  try {
    const k = window.localStorage.getItem(KEY_STORE);
    return k && KEY.test(k) ? k : null;
  } catch {
    return null;
  }
}

function ensureKey(): string | null {
  const have = readKey();
  if (have) return have;
  try {
    const bytes = crypto.getRandomValues(new Uint8Array(32));
    const k = btoa(String.fromCharCode(...bytes))
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");
    window.localStorage.setItem(KEY_STORE, k);
    return readKey();
  } catch {
    return null;
  }
}

/* ---------- this device's state ---------- */

const collect = (): SyncState => {
  const mix = mixMark();
  const comments = commentMarks();
  const saved = savedMarks();
  return {
    v: 1,
    taste: tasteMarks(),
    watch: useWatching.marks(),
    seen: seenList(),
    ...(mix ? { mix } : {}),
    ...(Object.keys(comments).length ? { comments } : {}),
    ...(Object.keys(saved).length ? { saved } : {}),
  };
};

function apply(s: SyncState) {
  setTasteMarks(s.taste);
  useWatching.setMarks(s.watch);
  setSeen(s.seen);
  setMixMark(s.mix);
  setCommentMarks(s.comments);
  setSavedMarks(s.saved);
}

/* ---------- the exchange ---------- */

let inFlight: Promise<void> | null = null;
let again = false;
let dirty = false;
let lastTry = 0;

async function exchange(keepalive: boolean) {
  const key = ensureKey();
  if (!key) return set({ kind: "off" });
  const before = status.kind === "ok" || status.kind === "busy" || status.kind === "error" ? { at: status.at, reader: status.reader } : {};
  set({ kind: "busy", ...before });
  lastTry = Date.now();
  dirty = false;
  try {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({ state: collect() }),
      cache: "no-store",
      keepalive,
    });
    const out = (await res.json().catch(() => null)) as { live?: boolean; state?: unknown; reader?: boolean } | null;
    if (out?.live === false) return set({ kind: "off" });
    if (!res.ok || !out) throw new Error(`sync ${res.status}`);
    // Whatever was done here while the answer was on its way is kept: it merges in.
    const mine = collect();
    const merged = merge(mine, clean(out.state));
    if (!same(merged, mine)) apply(merged);
    set({ kind: "ok", at: Date.now(), reader: !!out.reader });
  } catch {
    dirty = true;
    set({ kind: "error", ...before });
  }
}

/** Exchange now. One at a time: a call during one asks for another right after it. */
export function syncNow(keepalive = false): Promise<void> {
  if (PREVIEW) return Promise.resolve();
  if (inFlight) {
    again = true;
    return inFlight;
  }
  inFlight = exchange(keepalive).finally(() => {
    inFlight = null;
    if (again) {
      again = false;
      void syncNow();
    }
  });
  return inFlight;
}

/* ---------- joining devices ---------- */

/** The link that joins another device to this reader. Whoever has it has the reader: it is for the reader's own devices. */
export function pairLink(): string | null {
  const k = ensureKey();
  return k ? `${window.location.origin}/kit/updatr#pair=${k}` : null;
}

/** Joins this device to the reader a link or a code names; what this device has merges in. False if it is neither. */
export function join(input: string): boolean {
  const m = input.trim().match(/([A-Za-z0-9_-]{40,64})$/);
  if (!m) return false;
  if (m[1] !== readKey()) {
    try {
      window.localStorage.setItem(KEY_STORE, m[1]);
    } catch {
      return false;
    }
    void syncNow();
  }
  return true;
}

/** A link opened on this device (#pair=…): the key leaves the address bar at once, and joining is asked first. */
function takePairLink() {
  const m = window.location.hash.match(/^#pair=([A-Za-z0-9_-]{40,64})$/);
  if (!m) return;
  window.history.replaceState(null, "", window.location.pathname + window.location.search);
  if (m[1] === readKey()) return;
  if (window.confirm("Join this device to your other Updatr? What you liked, follow and opened here is merged with it.")) join(m[1]);
}

/* ---------- in the app ---------- */

/** Keeps the reader in step while the app is up. Mounted once, by the magazine. */
export function useSyncLifecycle() {
  useEffect(() => {
    if (PREVIEW) return;
    takePairLink();
    void syncNow();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onChange = () => {
      dirty = true;
      clearTimeout(timer);
      timer = setTimeout(() => void syncNow(), SETTLE_MS);
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        // Leaving with something unsent: send it on the way out.
        if (dirty) {
          clearTimeout(timer);
          void syncNow(true);
        }
      } else if (Date.now() - lastTry > STALE_MS) void syncNow();
    };
    const onOnline = () => void syncNow();
    window.addEventListener(CHANGED, onChange);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("online", onOnline);
    return () => {
      clearTimeout(timer);
      window.removeEventListener(CHANGED, onChange);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("online", onOnline);
    };
  }, []);
}

export function useSyncStatus(): SyncStatus {
  return useSyncExternalStore(subscribe, () => status, () => SERVER);
}
