/**
 * The Cubes' high scores, one five for everybody (app/(axis-cube)/kit/axis-cube/scores/route.ts).
 *
 * They are kept in a Redis database on Upstash, connected to this Vercel project from its Storage tab, which gives
 * the project its address and key as environment variables: MAGI_KV_REST_API_URL and MAGI_KV_REST_API_TOKEN, as it
 * was connected (the unprefixed KV_ and UPSTASH_REDIS_REST_ names work too). Nothing about it is in this repo. Until
 * one is connected the route says so ({ live: false }) and the app keeps its fives on the device, as it always has.
 *
 * Each puzzle is a sorted set of its times in hundredths of a second, each member the initials, the time and a
 * random tag (so two equal entries are two entries), trimmed to its best fifty. Rush's board is kept in
 * points, not time, the more the better: its set holds them as negative numbers, so that its best come first too and
 * everything below reads it as it reads the others. Easy Mode's holds stages and time in one number (KEYS).
 */

const env = (...names: string[]) => names.map((n) => process.env[n]).find(Boolean) || "";
const URL_ = env("MAGI_KV_REST_API_URL", "KV_REST_API_URL", "UPSTASH_REDIS_REST_URL");
const TOKEN = env("MAGI_KV_REST_API_TOKEN", "KV_REST_API_TOKEN", "UPSTASH_REDIS_REST_TOKEN");
export const live = !!(URL_ && TOKEN);

export const PUZZLES = ["axis", "cube3", "cube2", "ghost", "puppet", "cube4", "crazy", "sq1", "mirror", "skewb"] as const;
export type Puzzle = (typeof PUZZLES)[number];
// and Rush Mode's (Marcos, 7 Dec: "Rush mode has to have global top 10, only difference it doesn't count seconds")
// and Easy Mode's (4.7.0; Marcos, 17 Dec: "the leaderboard is how far and how less time it took. Of course more
// stages even with more time has a better rating"): one number, the stages short of 100 and then the hundredths,
// (100 - stages) * 1e8 + cs, so that the least is best, as a puzzle's time is
export const KEYS = [...PUZZLES, "rush", "easy"] as const;
export type Key = (typeof KEYS)[number];
export type Row = [number, string];                 // hundredths of a second (Rush: points), initials
export type Boards = Record<Key, Row[]>;

// No hand solves a mix (12 to 24 turns) faster than this, on a phone: a time under it was not played.
const FLOOR: Record<Puzzle, number> = { axis: 500, cube3: 500, cube2: 200, ghost: 500, puppet: 300, cube4: 1000, crazy: 500, sq1: 500, mirror: 500, skewb: 200 };
const CEIL = (99 * 3600 + 59 * 60 + 59) * 100 + 99;   // 99:59:59.99, the clock's last
const PTS_CEIL = 999999;                             // Rush: as many points as its board has figures for
const EASY_OF = 30;                                  // Easy: its stages (lib/axis-cube/rush.js, EASY_STAGES)
const easyOk = (v: number) => { const st = 100 - Math.floor(v / 1e8), cs = v % 1e8; return st >= 1 && st <= EASY_OF && cs >= 100 && cs <= 99999999; };
const KEEP = 50, SHOW = 10;                          // the top ten go out: the screen shows them in two pages of five
const PER_MINUTE = 6;                                // entries one address may send in a minute
const setOf = (p: Key) => `axis-cube:top:${p}`;
const sign = (k: Key) => (k === "rush" ? -1 : 1);   // Rush's points kept negative: the most first

export async function redis(commands: (string | number)[][]): Promise<unknown[]> {
  const res = await fetch(`${URL_}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(commands),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`redis ${res.status}`);
  const out = (await res.json()) as { result?: unknown; error?: string }[];
  return out.map((r) => {
    if (r.error) throw new Error(r.error);
    return r.result;
  });
}

const rowsOf = (flat: unknown, k: Key): Row[] => {
  const a = Array.isArray(flat) ? (flat as string[]) : [];
  const rows: Row[] = [];
  for (let i = 0; i + 1 < a.length; i += 2) rows.push([Math.round(Number(a[i + 1])) * sign(k), String(a[i]).split(":")[0]]);
  return rows;
};

// The house's own times, as on any arcade (MAC), were kept to the second; they get their hundredths, as every other
// entry has. Done once, by whichever request claims it first.
const HOUSE: [Puzzle, number, number][] = [["cube3", 928800, 928837], ["cube2", 89600, 89641], ["cube2", 144300, 144319]];
const HOUSE_DONE = "axis-cube:fix:house-cc";
let houseDone = false;
async function houseOnce() {
  if (houseDone) return;
  houseDone = true;
  try {
    const [claimed] = await redis([["SET", HOUSE_DONE, "1", "NX"]]);
    if (claimed !== "OK") return;
    const found = await redis(HOUSE.map(([p, was]) => ["ZRANGEBYSCORE", setOf(p), was, was]));
    const cmds: (string | number)[][] = [];
    HOUSE.forEach(([p, was, now], i) => {
      const m = (Array.isArray(found[i]) ? (found[i] as string[]) : []).find((x) => x.startsWith("MAC:"));
      if (m) cmds.push(["ZREM", setOf(p), m], ["ZADD", setOf(p), now, `MAC:${now}:${m.split(":")[2] || "h"}`]);
    });
    if (cmds.length) await redis(cmds);
  } catch {
    houseDone = false;
    await redis([["DEL", HOUSE_DONE]]).catch(() => null);   // not done: the next request tries again
  }
}

export async function readBoards(): Promise<Boards> {
  await houseOnce();
  const got = await redis(KEYS.map((p) => ["ZRANGE", setOf(p), 0, SHOW - 1, "WITHSCORES"]));
  return Object.fromEntries(KEYS.map((p, i) => [p, rowsOf(got[i], p)])) as Boards;
}

// tag: the entry's own, made by the app when its initials go in (3.0.8). The app sends an entry again if it never
// heard back; kept under the same tag, it is still one entry. A puzzle's comes with its time (cs, hundredths); Rush's
// with its points (pts), one at least.
export type Entry = { key: Key; v: number; ini: string; tag?: string };   // v: the time, or the points
export function checkEntry(body: unknown): Entry | null {
  if (!body || typeof body !== "object") return null;
  const { key, cs, pts, ini, tag } = body as Record<string, unknown>;
  if (typeof key !== "string" || !(KEYS as readonly string[]).includes(key)) return null;
  const v = key === "rush" ? pts : cs;
  if (typeof v !== "number" || !Number.isInteger(v)) return null;
  if (key === "rush" ? v < 1 || v > PTS_CEIL : key === "easy" ? !easyOk(v) : v < FLOOR[key as Puzzle] || v > CEIL) return null;
  if (typeof ini !== "string" || !/^[A-Z]{1,3}$/.test(ini)) return null;
  return { key: key as Key, v, ini, tag: typeof tag === "string" && /^[a-z0-9]{6,12}$/.test(tag) ? tag : undefined };
}

/**
 * Keeps an entry, unless its address has sent too many this minute (false). Its place among the kept, 1 the best (0
 * past the best fifty): a time out of the top ten shows it where its rank would be (3.0.5).
 */
export async function addEntry(e: Entry, from: string): Promise<number | false> {
  const gate = `axis-cube:rate:${from}`;
  const [count] = await redis([["INCR", gate], ["EXPIRE", gate, 60]]);
  if (Number(count) > PER_MINUTE) return false;
  const tag = e.tag || Math.random().toString(36).slice(2, 8), member = `${e.ini}:${e.v}:${tag}`;
  const [, , rank] = await redis([
    ["ZADD", setOf(e.key), e.v * sign(e.key), member],
    ["ZREMRANGEBYRANK", setOf(e.key), KEEP, -1],
    ["ZRANK", setOf(e.key), member],
  ]);
  return typeof rank === "number" ? rank + 1 : 0;
}
