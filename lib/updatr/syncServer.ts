import { createHash } from "node:crypto";
import { allow, redis } from "@/lib/kv";
import { clean, digest, merge, same, type SyncState } from "./syncState";

/**
 * Updatr's reader on the server (the portal's Redis, lib/kv.ts).
 *
 * A device has a key it made itself, a long random string kept on the device;
 * devices that share the key share a reader. The server never stores the key:
 * the reader's state lives under the key's SHA-256, so what is in the
 * database cannot be used to read or write a reader. No accounts, and nothing
 * here says who anyone is.
 *
 * The daily research follows one reader (`updatr:reader`): the one whose
 * device last brought something new (an opening, a like, a follow). It was
 * the first reader ever to sync, and the runs went on reading one that was
 * no longer used (Marcos, 9 Dec: "Something is off cuz I saw some"). A
 * device holding more than the followed reader takes over on its next sync.
 */
const SPACE = (ns: string) => `updatr:sync:${ns}`;
const READER = "updatr:reader";
const SPACES = "updatr:sync:spaces";

/** A reader not opened for this long is forgotten. */
const KEEP_SECONDS = 400 * 86_400;
/** Readers the database will hold: it is one person's app, with room for a few. */
const MAX_SPACES = 100;
const PER_MINUTE = 40;
/** The largest state a device may send (the taste log is the bulk of it). */
export const MAX_BODY = 900_000;

export const KEY = /^[A-Za-z0-9_-]{40,64}$/;
const spaceOf = (key: string) => createHash("sha256").update(key).digest("hex");

const parse = (raw: unknown): SyncState => {
  try {
    return clean(typeof raw === "string" ? JSON.parse(raw) : raw);
  } catch {
    return clean(null);
  }
};

/** How much a reader holds: its taste log and what it opened. */
const weight = (s: SyncState) => Object.keys(s.taste).length + s.seen.length;

export type SyncResult = { ok: true; state: SyncState; reader: boolean } | { ok: false; status: number; error: string };

/** A device's state in, the reader's merged state out; `reader`: this is the one the research follows. */
export async function sync(key: string, incoming: unknown, from: string): Promise<SyncResult> {
  if (!(await allow(`updatr:rate:${from}`, PER_MINUTE))) return { ok: false, status: 429, error: "slow down" };
  const ns = spaceOf(key);
  const [stored, following] = await redis([
    ["GET", SPACE(ns)],
    ["GET", READER],
  ]);
  if (stored == null) {
    const [count] = await redis([["INCR", SPACES]]);
    if (Number(count) > MAX_SPACES) {
      await redis([["DECR", SPACES]]);
      return { ok: false, status: 507, error: "full" };
    }
  }
  const before = parse(stored);
  const state = merge(before, clean(incoming));
  // A device that brought something new is the one in use, and so is one that
  // holds more than the reader followed now: the research follows it.
  let active = !same(before, state);
  if (!active && typeof following === "string" && following !== ns && /^[0-9a-f]{64}$/.test(following)) {
    const [theirs] = await redis([["GET", SPACE(following)]]);
    active = weight(parse(theirs)) < weight(state);
  }
  const [, , reader] = await redis([
    ["SET", SPACE(ns), JSON.stringify(state), "EX", KEEP_SECONDS],
    active ? ["SET", READER, ns] : ["SET", READER, ns, "NX"],
    ["GET", READER],
  ]);
  return { ok: true, state, reader: reader === ns };
}

/** What the research may know of the reader it follows: entry ids, newest first. Null when there is no reader yet. */
export async function readerDigest(): Promise<ReturnType<typeof digest> | null> {
  const [ns] = await redis([["GET", READER]]);
  if (typeof ns !== "string" || !/^[0-9a-f]{64}$/.test(ns)) return null;
  const [stored] = await redis([["GET", SPACE(ns)]]);
  return stored == null ? null : digest(parse(stored));
}
