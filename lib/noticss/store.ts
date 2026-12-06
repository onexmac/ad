import { kvCachedGet, kvLive } from "@/lib/upstash";
import { archiveIndex, archiveRaw } from "./archive";
import { paperFrom, POOL_EDITIONS, storylinesFrom, type Earlier, type EntryRef, type Paper, type RawEdition } from "./editions";
import { signPhotos } from "./sign";

/*
 * Where the server reads editions (1.2.6). The pipeline publishes each edition
 * to Upstash as it makes it (app/(noticss)/kit/noticss/store/route.ts), so it is
 * live without a deploy; the files in data/noticss stay the archive in git, and
 * the fallback for any edition Upstash does not have (or when it is not
 * reachable). Upstash's copy wins when both have one: it is the one the
 * pipeline last published (a photos run updates it).
 *
 * Every read goes through Next's data cache under one tag, which a publish
 * revalidates; an hour is the safety net if that call never comes.
 *
 * Keys: noticss:index (the list, JSON: [{ key, date, slot, number }], newest
 * first) and noticss:edition:<key> (an edition's raw file, as in data/noticss).
 */

export const EDITIONS_TAG = "noticss-editions";
export const INDEX_KEY = "noticss:index";
export const editionKeyOf = (key: string) => `noticss:edition:${key}`;
/** How far back a followed storyline is looked for (editions). */
const STORYLINE_REACH = 30;

const read = async (key: string): Promise<string | null> => {
  if (!kvLive) return null;
  try {
    return await kvCachedGet(key, { tags: [EDITIONS_TAG], revalidate: 3600 });
  } catch {
    return null;
  }
};

/** A well-formed list entry, or null. */
export function entryOf(v: unknown): EntryRef | null {
  if (!v || typeof v !== "object") return null;
  const e = v as Record<string, unknown>;
  const slot = e.slot === "manana" || e.slot === "tarde" ? e.slot : null;
  if (typeof e.key !== "string" || typeof e.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(e.date) || typeof e.number !== "number") return null;
  return { key: e.key, date: e.date, slot, number: e.number };
}

/** Every edition, newest first: the archive's and Upstash's together. */
export async function editionIndex(): Promise<EntryRef[]> {
  const all = new Map(archiveIndex.map((e) => [e.key, e]));
  const s = await read(INDEX_KEY);
  if (s) {
    try {
      for (const v of JSON.parse(s) as unknown[]) {
        const e = entryOf(v);
        if (e) all.set(e.key, e);
      }
    } catch {}
  }
  return [...all.values()].sort((a, b) => b.number - a.number);
}

async function rawOf(key: string): Promise<RawEdition | null> {
  const s = await read(editionKeyOf(key));
  if (s) {
    try {
      return JSON.parse(s) as RawEdition;
    } catch {}
  }
  return archiveRaw(key);
}

async function rawsOf(list: EntryRef[]) {
  const got = await Promise.all(list.map(async (e) => [e.key, await rawOf(e.key)] as const));
  return new Map(got);
}

/** The paper for an edition, the latest when no key; null when there is no such edition. */
export async function paperOf(key?: string): Promise<Paper | null> {
  const index = await editionIndex();
  const at = key ? index.findIndex((e) => e.key === key) : 0;
  if (at < 0 || !index[at]) return null;
  // The edition and the ones its pool draws from (two more in case one is missing).
  const raws = await rawsOf(index.slice(at, at + 1 + POOL_EDITIONS + 2));
  // Its photos through the portal's resizer (lib/noticss/sign.ts, 1.3.4).
  return signPhotos(paperFrom(index, (k) => raws.get(k) ?? null, index[at].key));
}

/** Followed storylines' latest versions before an edition. */
export async function storylinesOf(ids: string[], before: string): Promise<Earlier> {
  const index = await editionIndex();
  const at = index.findIndex((e) => e.key === before);
  if (at < 0 || !ids.length) return {};
  const raws = await rawsOf(index.slice(at + 1, at + 1 + STORYLINE_REACH));
  return signPhotos(storylinesFrom(index, (k) => raws.get(k) ?? null, ids, before));
}
