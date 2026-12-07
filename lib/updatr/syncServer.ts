import { createHash } from "node:crypto";
import { allow, redis } from "@/lib/kv";
import { clean, digest, merge, type SyncState } from "./syncState";

/**
 * Updatr's reader on the server (the portal's Redis, lib/kv.ts).
 *
 * A device has a key it made itself, a long random string kept on the device;
 * devices that share the key share a reader. The server never stores the key:
 * the reader's state lives under the key's SHA-256, so what is in the
 * database cannot be used to read or write a reader. No accounts, and nothing
 * here says who anyone is.
 *
 * The first reader to sync is the one the daily research follows
 * (`updatr:reader`). It is one reader's app; if someone else got there first,
 * delete that key in the database and open the app.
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

export type SyncResult = { ok: true; state: SyncState; reader: boolean } | { ok: false; status: number; error: string };

/** A device's state in, the reader's merged state out; `reader`: this is the one the research follows. */
export async function sync(key: string, incoming: unknown, from: string): Promise<SyncResult> {
  if (!(await allow(`updatr:rate:${from}`, PER_MINUTE))) return { ok: false, status: 429, error: "slow down" };
  const ns = spaceOf(key);
  const [stored] = await redis([["GET", SPACE(ns)]]);
  if (stored == null) {
    const [count] = await redis([["INCR", SPACES]]);
    if (Number(count) > MAX_SPACES) {
      await redis([["DECR", SPACES]]);
      return { ok: false, status: 507, error: "full" };
    }
  }
  const state = merge(parse(stored), clean(incoming));
  const [, , reader] = await redis([
    ["SET", SPACE(ns), JSON.stringify(state), "EX", KEEP_SECONDS],
    ["SET", READER, ns, "NX"],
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
