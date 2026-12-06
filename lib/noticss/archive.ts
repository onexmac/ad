import { rawEditions } from "@/data/noticss/index";
import { editionKey, paperFrom, storylinesFrom, type EntryRef, type RawEdition } from "./editions";

/*
 * The editions as files (data/noticss), the archive kept in git. The server
 * falls back to them when Upstash has no copy (lib/noticss/store.ts); the
 * artifact reads only them. Never imported by the app's client code: that is
 * what put every edition into the page's scripts before 1.2.6.
 */

const entries = rawEditions.map((e) => {
  const raw = e.raw as unknown as RawEdition;
  const slot = (e.slot ?? null) as EntryRef["slot"];
  return { ref: { key: editionKey({ date: raw.date, slot }), date: raw.date, slot, number: e.number } as EntryRef, raw };
});

const byKey = new Map(entries.map((e) => [e.ref.key, e.raw]));

/** Every edition in the archive, newest first. */
export const archiveIndex: EntryRef[] = entries.map((e) => e.ref).sort((a, b) => b.number - a.number);

/** An edition's raw file, or null. */
export const archiveRaw = (key: string): RawEdition | null => byKey.get(key) ?? null;

/** The paper for an edition (the latest when no key), from the files alone. */
export const archivePaper = (key?: string) => paperFrom(archiveIndex, archiveRaw, key);

/** Followed storylines' latest earlier versions, from the files alone. */
export const archiveStorylines = (ids: string[], before: string) => storylinesFrom(archiveIndex, archiveRaw, ids, before);
