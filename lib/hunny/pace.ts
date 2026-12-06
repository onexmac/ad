/**
 * Hunny's reading speeds, gathered to learn from (Marcos, 3 Dec: "we need it to train data on reading speed").
 *
 * The reader (lib/hunny/reader.ts, pace) times stretches of forward reading and sends them in batches to
 * pace/route.ts. Each stretch is one record: the book, its language and chapter, the words passed and the
 * milliseconds they took, and how the page was set (the way of reading, the type's size, face and spacing, the
 * column's width). They are kept in the portal's Redis (lib/upstash.ts), one list a UTC day, for 400 days.
 *
 * Nothing about who reads is kept: the install's random name (so one reader's stretches can be told from
 * another's), the app's version and the screen's size. The address a batch came from only slows a flood: it is
 * hashed, and its count lasts a minute.
 */
import { kv } from "@/lib/upstash";

const DAY_KEY = (day: string) => `hunny:pace:${day}`;
const KEEP_DAYS = 400;
const PER_MINUTE = 12; // batches one address may send in a minute
const DAY_CAP = 20000; // batches a day, at most: past it the oldest go
const MAX_RECORDS = 60; // records a batch (the reader sends 12 at a time, more when it has been offline)

export type PaceRec = { b: string; l: string; u: string; w: number; ms: number; wpm: number; m: string; s: number; f: string; ld: number; cw: number; at: number };
export type PaceBatch = { id: string; v: string; w: number; h: number; at: number; r: PaceRec[] };

const word = (v: unknown, max: number) => (typeof v === "string" && v.length <= max && /^[a-z0-9 _.·-]*$/i.test(v) ? v : "");
const num = (v: unknown, lo: number, hi: number) => (typeof v === "number" && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : undefined);

/** A batch as the reader sent it, or null: only known fields, every number in range, every word short and plain,
 *  and only stretches that are reading (the same bounds the reader keeps: 60 to 650 words a minute). */
export function checkBatch(raw: unknown): PaceBatch | null {
  if (!raw || typeof raw !== "object") return null;
  const b = raw as Record<string, unknown>;
  const id = word(b.id, 24);
  if (!id || !Array.isArray(b.r)) return null;
  const r: PaceRec[] = [];
  for (const x of b.r.slice(0, MAX_RECORDS)) {
    if (!x || typeof x !== "object") continue;
    const o = x as Record<string, unknown>;
    const w = num(o.w, 1, 20000);
    const ms = num(o.ms, 1000, 36e5);
    const book = word(o.b, 12);
    const unit = word(o.u, 12);
    if (!w || !ms || !book || !unit) continue;
    const wpm = Math.round((w / ms) * 60000);
    if (wpm < 60 || wpm > 650) continue;
    r.push({
      b: book, l: word(o.l, 2), u: unit, w: Math.round(w), ms: Math.round(ms), wpm,
      m: word(o.m, 8), s: num(o.s, 8, 60) ?? 0, f: word(o.f, 12), ld: num(o.ld, 0, 4) ?? 0, cw: num(o.cw, 0, 4000) ?? 0, at: num(o.at, 0, 1e14) ?? 0,
    });
  }
  if (!r.length) return null;
  return { id, v: word(b.v, 20), w: num(b.w, 0, 10000) ?? 0, h: num(b.h, 0, 10000) ?? 0, at: Date.now(), r };
}

const dayOf = (ms: number) => new Date(ms).toISOString().slice(0, 10);
async function hashOf(s: string) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return Array.from(new Uint8Array(d).slice(0, 8), (x) => x.toString(16).padStart(2, "0")).join("");
}

/** Keeps a batch in today's list; false if the address sent too many this minute. */
export async function addBatch(b: PaceBatch, from: string): Promise<boolean> {
  const gate = `hunny:pace:rate:${await hashOf(from)}`;
  const [count] = await kv([["INCR", gate], ["EXPIRE", gate, 60]]);
  if (Number(count) > PER_MINUTE) return false;
  const key = DAY_KEY(dayOf(b.at));
  await kv([["RPUSH", key, JSON.stringify(b)], ["LTRIM", key, -DAY_CAP, -1], ["EXPIRE", key, KEEP_DAYS * 86400]]);
  return true;
}

/** What has been gathered in the last `days` days, in short: readers, stretches, minutes read, and the middle speed
 *  in each language. The records themselves are read from Redis (hunny:pace:<day>), not from here. */
export async function summary(days = 30) {
  const keys = Array.from({ length: days }, (_, i) => DAY_KEY(dayOf(Date.now() - i * 86400e3)));
  const lists = (await kv(keys.map((k) => ["LRANGE", k, 0, -1]))) as string[][];
  const ids = new Set<string>();
  const by: Record<string, number[]> = {};
  let n = 0;
  let ms = 0;
  for (const list of lists)
    for (const row of list ?? []) {
      try {
        const b = JSON.parse(row) as PaceBatch;
        ids.add(b.id);
        for (const r of b.r) {
          n++;
          ms += r.ms;
          (by[r.l || "?"] ??= []).push(r.wpm);
        }
      } catch {}
    }
  const mid = (a: number[]) => a.sort((x, y) => x - y)[Math.floor(a.length / 2)];
  return { days, readers: ids.size, stretches: n, minutes: Math.round(ms / 60000), wpm: Object.fromEntries(Object.entries(by).map(([l, a]) => [l, mid(a)])) };
}
