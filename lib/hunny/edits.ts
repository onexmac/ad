/**
 * The words changed in a book whose words can be changed (book.json `edit`; Hobbitaciones), kept in the portal's
 * Redis (lib/upstash.ts) so they reach every device and go back to the book's own text (Marcos, 14 Dec: "Yes both
 * ways. I'm going to be editing it straight from hunny").
 *
 * One hash a book, `hunny:edits:<book>`, a field a block: the reader's key for it (`<book>:<lang>:<unit>:<index>`),
 * its words as they are now (`md`), the words it had in the book as it was shipped (`was`, kept from the first
 * change, so the change lands only on that block and can be found in the text to fold it in), its kind (`k`) and
 * when (`at`). The reader lays a change over its block only while the block still has the words it replaced
 * (reader.ts, `changed`): once the text has the change folded in, the change rests.
 *
 * Read by anyone (the words are the book's, which is public); written by the reader's Save (edits/route.ts), slowed
 * by address. How the changes are folded back into the book: data/hunny/README.md, "A book edited in Hunny".
 */
import { kv } from "@/lib/upstash";

export type EditRec = { md: string; was: string; k: string; at: number };
export type EditIn = { key: string; book: string; md: string; was: string; k: string };

const KEY = (book: string) => `hunny:edits:${book}`;
const PER_MINUTE = 60; // saves one address may make in a minute
const MAX_WORDS = 20_000; // characters a block's words may run to
const MAX_BLOCKS = 5_000; // blocks a book may have changed

const ID = /^[a-z0-9-]{1,48}$/;
const BLOCK = /^([a-z0-9-]{1,48}):(en|es):([a-z0-9-]{1,24}):(\d{1,6})$/;

/** A change as the reader sent it, or null: a block's key that names the book, words of a sane length. */
export function checkEdit(raw: unknown): EditIn | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const key = typeof r.key === "string" ? r.key : "";
  const m = BLOCK.exec(key);
  if (!m || r.book !== m[1]) return null;
  const md = typeof r.md === "string" ? r.md : null;
  const was = typeof r.was === "string" ? r.was : null;
  if (md === null || was === null || md.length > MAX_WORDS || was.length > MAX_WORDS) return null;
  const k = typeof r.k === "string" && /^[a-z0-9]{1,8}$/.test(r.k) ? r.k : "p";
  return { key, book: m[1], md, was, k };
}

/** Every change kept for a book, by its block's key. */
export async function editsOf(book: string): Promise<Record<string, EditRec>> {
  if (!ID.test(book)) return {};
  const [flat] = (await kv([["HGETALL", KEY(book)]])) as [string[] | null];
  const out: Record<string, EditRec> = {};
  for (let i = 0; flat && i < flat.length; i += 2) {
    try {
      out[flat[i]] = JSON.parse(flat[i + 1]) as EditRec;
    } catch {
      /* not a change */
    }
  }
  return out;
}

/** Keeps a change, with the words the block first had. False when the address is going too fast or the book is
 *  full. */
export async function keepEdit(e: EditIn, from: string): Promise<boolean> {
  const gate = `hunny:edits:gate:${from}`;
  const [count, , had, n] = (await kv([["INCR", gate], ["EXPIRE", gate, 60], ["HGET", KEY(e.book), e.key], ["HLEN", KEY(e.book)]])) as [number, unknown, string | null, number];
  if (Number(count) > PER_MINUTE) return false;
  let was = e.was;
  if (had) {
    try {
      was = (JSON.parse(had) as EditRec).was ?? was;
    } catch {
      /* kept as sent */
    }
  } else if (Number(n) >= MAX_BLOCKS) return false;
  const rec: EditRec = { md: e.md, was, k: e.k, at: Date.now() };
  await kv([["HSET", KEY(e.book), e.key, JSON.stringify(rec)]]);
  return true;
}
