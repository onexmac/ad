/**
 * The Cubes' telemetry (2.4.9): what the players' hands do, for finding where a gesture goes wrong.
 *
 * The app (lib/axis-cube/scene.js, tmSend) sends batches of gesture records to telemetry/route.ts. Each UTC day's
 * batches are one list in the same Redis as the high scores (lib/axis-cube/scores.ts), kept 30 days. Nothing about
 * who plays is kept: the install's random name, the visit's, the screen, the app's version and the records. The
 * address a batch came from only slows a flood: it is hashed, and its count lasts a minute. The summary page
 * (stats/page.tsx) reads them back (summarize).
 */
import { redis } from "./scores";

const DAY_KEY = (day: string) => `axis-cube:tm:${day}`;
const KEEP_DAYS = 30;
// the controls as tuned, sensitivity, turn force and momentum, on either scale (before 3.1.2, all three at 30)
const TUNED = [[30, 70, 50], [30, 30, 30]];
const PER_MINUTE = 20;                               // batches one address may send in a minute
const DAY_CAP = 20000;                               // batches a day, at most: past it the oldest go
const MAX_RECORDS = 250;                             // records a batch (the app sends 200 at most)

const KINDS = ["flip", "clack", "dial", "put", "tap", "refuse", "lost", "pick", "solve", "bug", "entry"] as const;   // bug: a report made with the bee. entry: a solve's way to the table (m: offer, open, open-lose, kept)
const OUTCOMES = ["ok", "back", "square", "caught"] as const;
const NUMS = { x: [-1, 2], y: [-1, 2], dx: [-5000, 5000], dy: [-5000, 5000], ms: [0, 864e5], a: [-50, 50], v: [-1e5, 1e5], s: [0, 1], c: [0, 1], q: [-50, 50], cut: [0, 1], t: [0, 1e9] } as const;
const WORDS = { p: 12, m: 10, ax: 1, r: 3 } as const;

export type Rec = { k: (typeof KINDS)[number]; o?: (typeof OUTCOMES)[number] } & Partial<Record<keyof typeof NUMS, number>> & Partial<Record<keyof typeof WORDS, string>>;
/** Frames in one state: how many, their ms in all, over 20 ms, over 34, over 50, the longest ms, under 12 ms. */
export type Frames = number[];
export type Batch = { id: string; sid: string; v: string; os: string; w: number; h: number; dpr: number; pwa: boolean; c: number[]; at: number; r: Rec[]; f?: Frames[]; rs?: number; boot?: number; nav?: number; hz?: number; sk?: number };

const word = (v: unknown, max: number) => (typeof v === "string" && v.length <= max && /^[a-z0-9_.-]*$/i.test(v) ? v : "");
const num = (v: unknown, lo: number, hi: number) => (typeof v === "number" && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : undefined);
const isKind = (v: unknown): v is Rec["k"] => typeof v === "string" && (KINDS as readonly string[]).includes(v);
const isOutcome = (v: unknown): v is NonNullable<Rec["o"]> => typeof v === "string" && (OUTCOMES as readonly string[]).includes(v);

/** A batch as the app sent it, or null: only known fields, every number in range, every word short and plain. */
export function checkBatch(raw: unknown): Batch | null {
  if (!raw || typeof raw !== "object") return null;
  const b = raw as Record<string, unknown>;
  const id = word(b.id, 24), sid = word(b.sid, 24);
  if (!id || !sid || !Array.isArray(b.r)) return null;
  const r: Rec[] = [];
  for (const x of b.r.slice(0, MAX_RECORDS)) {
    if (!x || typeof x !== "object") continue;
    const o = x as Record<string, unknown>;
    if (!isKind(o.k)) continue;
    const rec: Rec = { k: o.k };
    if (isOutcome(o.o)) rec.o = o.o;
    for (const [key, max] of Object.entries(WORDS) as [keyof typeof WORDS, number][]) { const w = word(o[key], max); if (w) rec[key] = w; }
    for (const [key, [lo, hi]] of Object.entries(NUMS) as [keyof typeof NUMS, readonly [number, number]][]) { const n = num(o[key], lo, hi); if (n !== undefined) rec[key] = n; }
    r.push(rec);
  }
  // the frames: choosing, in hand and still, a flip or a clack moving (scene.js, tmFrame)
  const f = Array.isArray(b.f) && b.f.length === 3 && b.f.every((x) => Array.isArray(x) && x.length === 7) ? (b.f as unknown[][]).map((x) => x.map((v) => num(v, 0, 1e9) ?? 0)) : undefined;
  if (!r.length && !(f && f.some((x) => x[0] > 0))) return null;
  return {
    f, rs: num(b.rs, 0, 2), boot: num(b.boot, 0, 6e5) || undefined, nav: num(b.nav, 0, 6e5) || undefined, hz: num(b.hz, 0, 500) || undefined, sk: num(b.sk, 0, 1) || undefined,
    id, sid, v: word(b.v, 12), os: word(b.os, 8),
    w: num(b.w, 0, 10000) ?? 0, h: num(b.h, 0, 10000) ?? 0, dpr: num(b.dpr, 0, 10) ?? 0, pwa: b.pwa === true,
    c: Array.isArray(b.c) ? b.c.slice(0, 3).map((n) => num(n, 0, 100) ?? 30) : [],
    at: Date.now(), r,
  };
}

const dayOf = (ms: number) => new Date(ms).toISOString().slice(0, 10);
async function hashOf(s: string) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return Array.from(new Uint8Array(d).slice(0, 8), (x) => x.toString(16).padStart(2, "0")).join("");
}

/** Keeps a batch in today's list; false if the address sent too many this minute. */
export async function addBatch(b: Batch, from: string): Promise<boolean> {
  const gate = `axis-cube:tm:rate:${await hashOf(from)}`;
  const [count] = await redis([["INCR", gate], ["EXPIRE", gate, 60]]);
  if (Number(count) > PER_MINUTE) return false;
  const key = DAY_KEY(dayOf(b.at));
  await redis([["RPUSH", key, JSON.stringify(b)], ["LTRIM", key, -DAY_CAP, -1], ["EXPIRE", key, KEEP_DAYS * 86400]]);
  return true;
}

/** The batches of the last `days` days, newest day first. */
export async function readBatches(days: number): Promise<Batch[]> {
  const keys = Array.from({ length: days }, (_, i) => DAY_KEY(dayOf(Date.now() - i * 86400000)));
  const got = await redis(keys.map((k) => ["LRANGE", k, 0, -1]));
  const out: Batch[] = [];
  for (const list of got) for (const s of Array.isArray(list) ? list : []) { try { out.push(JSON.parse(String(s)) as Batch); } catch { /* skipped */ } }
  return out;
}

/* ───────── the summary ───────── */

export type Rate = { n: number; back: number };      // gestures that ended, and how many of them sprang back
export type Summary = {
  players: number; visits: number; batches: number; records: number; days: number;
  kinds: Record<string, number>;
  flips: Rate & { ok: number; square: number; caught: number; flung: number };
  clacks: Rate & { ok: number };
  byPuzzle: { p: string; picks: number; solves: number; flips: Rate; clacks: Rate }[];
  byWidth: { band: string; flips: Rate; clacks: Rate }[];
  byStart: { m: string; flips: Rate }[];
  byAxis: { ax: string; flips: Rate }[];
  depth: { band: string; flipBack: number; flipOk: number; clackBack: number; clackOk: number }[];
  travel: { flipBack: number; flipOk: number; clackBack: number; clackOk: number };   // median px
  lost: { m: string; n: number; travel: number }[];
  refused: number;
  frustration: { moments: number; visits: number };
  spots: { cols: number; rows: number; flips: number[]; backs: number[]; lost: number[] };
  frames: { os: string; state: string; n: number; avg: number; over20: number; over34: number; over50: number; worst: number; fast: number }[];
  boots: { os: string; n: number; median: number; worst: number; nav: number }[];
  rates: { os: string; rate: string; n: number }[];
  scales: { os: string; scale: string; n: number }[];
  bugs: { at: number; sid: string; id: string; v: string; os: string; w: number; h: number; p: string; t: number; before: string[] }[];
  versions: { v: string; n: number }[];
  os: { os: string; n: number }[];
  pwa: number;
  tuned: number;                                     // installs with controls away from the feel as tuned (TUNED)
};

/** A record in a few words: what it was, how it ended, on which puzzle. */
export const recWord = (r: Rec) => [r.k, r.o, r.p].filter(Boolean).join(" ");
/** One visit, every record in the order it happened, with what its batches said of the phone. */
export function visitOf(batches: Batch[], sid: string) {
  const mine = batches.filter((b) => b.sid === sid).sort((a, b) => a.at - b.at);
  if (!mine.length) return null;
  const recs = mine.flatMap((b) => b.r).sort((a, b) => (a.t ?? 0) - (b.t ?? 0));
  const last = mine[mine.length - 1];
  return { sid, id: last.id, v: last.v, os: last.os, w: last.w, h: last.h, dpr: last.dpr, pwa: last.pwa, c: last.c, rs: last.rs, hz: last.hz, first: mine[0].at, last: last.at, batches: mine.length, recs };
}
const ended = (r: Rec) => r.o === "ok" || r.o === "back" || r.o === "square";
const rateOf = (rs: Rec[]): Rate => { const e = rs.filter(ended); return { n: e.length, back: e.filter((r) => r.o === "back").length }; };
const median = (xs: number[]) => { if (!xs.length) return 0; const s = [...xs].sort((a, b) => a - b); return Math.round(s[Math.floor(s.length / 2)]); };
const travelOf = (r: Rec) => Math.hypot(r.dx ?? 0, r.dy ?? 0);
const count = <T,>(xs: T[], key: (x: T) => string) => { const m = new Map<string, number>(); for (const x of xs) m.set(key(x), (m.get(key(x)) ?? 0) + 1); return m; };

export function summarize(batches: Batch[], days: number): Summary {
  const recs = batches.flatMap((b) => b.r.map((r) => ({ ...r, w: b.w })));
  const flips = recs.filter((r) => r.k === "flip"), clacks = recs.filter((r) => r.k === "clack" || r.k === "dial");
  const kinds = Object.fromEntries(count(recs, (r) => r.k));
  const puzzles = [...new Set(recs.map((r) => r.p).filter(Boolean) as string[])];
  const WIDTHS: [string, number, number][] = [["under 375", 0, 375], ["375 to 399", 375, 400], ["400 to 429", 400, 430], ["430 and up", 430, 1e9]];
  const DEPTHS: [string, number, number][] = [["0 to 0.1", 0, 0.1], ["0.1 to 0.2", 0.1, 0.2], ["0.2 to 0.3", 0.2, 0.3], ["0.3 to 0.5", 0.3, 0.5], ["0.5 and on", 0.5, 1e9]];
  const inDepth = (r: Rec, lo: number, hi: number) => { const a = Math.abs(r.a ?? 0); return a >= lo && a < hi && !r.s; };
  // frustration: three spring-backs within five seconds, in one visit
  let moments = 0; const sore = new Set<string>();
  const byVisit = new Map<string, Rec[]>();
  for (const b of batches) { const l = byVisit.get(b.sid) ?? []; l.push(...b.r); byVisit.set(b.sid, l); }
  for (const [sid, rs] of byVisit) {
    const backs = rs.filter((r) => (r.k === "flip" || r.k === "clack" || r.k === "dial") && r.o === "back").map((r) => r.t ?? 0).sort((a, b) => a - b);
    for (let i = 0; i + 2 < backs.length; i++) if (backs[i + 2] - backs[i] <= 5000) { moments++; sore.add(sid); i += 2; }
  }
  const COLS = 3, ROWS = 5, cell = (r: Rec) => Math.min(COLS - 1, Math.max(0, Math.floor((r.x ?? 0) * COLS))) + COLS * Math.min(ROWS - 1, Math.max(0, Math.floor((r.y ?? 0) * ROWS)));
  const grid = () => Array.from({ length: COLS * ROWS }, () => 0);
  const spots = { cols: COLS, rows: ROWS, flips: grid(), backs: grid(), lost: grid() };
  for (const r of flips.filter(ended)) { spots.flips[cell(r)]++; if (r.o === "back") spots.backs[cell(r)]++; }
  for (const r of recs.filter((r) => r.k === "lost")) spots.lost[cell(r)]++;
  const latestControls = new Map<string, number[]>(); for (const b of batches) latestControls.set(b.id, b.c);
  // the bug reports, each with its visit and the last gestures before it in that visit
  const bugs: Summary["bugs"] = [];
  for (const b of batches) for (const r of b.r) if (r.k === "bug") {
    const t = r.t ?? 0, mine = (byVisit.get(b.sid) ?? []).filter((x) => x.k !== "bug" && (x.t ?? 0) <= t).sort((x, y) => (x.t ?? 0) - (y.t ?? 0)).slice(-8);
    bugs.push({ at: b.at, sid: b.sid, id: b.id, v: b.v, os: b.os, w: b.w, h: b.h, p: r.p ?? "", t, before: mine.map(recWord) });
  }
  bugs.sort((x, y) => y.at - x.at);
  // the frames, by phone and by what was going on
  const STATES = ["choosing", "in hand, still", "flip or clack moving"], oses = [...new Set(batches.map((b) => b.os || "?"))].sort();
  const frames: Summary["frames"] = [];
  for (const os of oses) STATES.forEach((state, i) => {
    const t = [0, 0, 0, 0, 0, 0, 0];
    for (const b of batches) if ((b.os || "?") === os && b.f) { const x = b.f[i]; t[0] += x[0]; t[1] += x[1]; t[2] += x[2]; t[3] += x[3]; t[4] += x[4]; t[5] = Math.max(t[5], x[5]); t[6] += x[6]; }
    if (t[0]) frames.push({ os, state, n: t[0], avg: Math.round((10 * t[1]) / t[0]) / 10, over20: (100 * t[2]) / t[0], over34: (100 * t[3]) / t[0], over50: (100 * t[4]) / t[0], worst: t[5], fast: (100 * t[6]) / t[0] });
  });
  const boots = oses.map((os) => { const xs = batches.filter((b) => (b.os || "?") === os && b.boot).map((b) => b.boot as number); return { os, n: xs.length, median: median(xs), worst: xs.length ? Math.max(...xs) : 0, nav: median(batches.filter((b) => (b.os || "?") === os && b.nav).map((b) => b.nav as number)) }; }).filter((x) => x.n);
  const lastRate = new Map<string, string>(); for (const b of batches) if (b.hz) lastRate.set(b.id, `${b.os || "?"}|${b.hz}${b.sk ? " screen, drawn at half" : ""}`);
  const rates = [...count([...lastRate.values()], (x) => x)].map(([k, n]) => ({ os: k.split("|")[0], rate: k.split("|")[1], n })).sort((a, b) => a.os.localeCompare(b.os) || b.n - a.n);
  const lastScale = new Map<string, { os: string; rs: number }>(); for (const b of batches) if (b.rs) lastScale.set(b.id, { os: b.os || "?", rs: b.rs });
  const scales = [...count([...lastScale.values()], (x) => `${x.os}|${x.rs.toFixed(2)}`)].map(([k, n]) => ({ os: k.split("|")[0], scale: k.split("|")[1], n })).sort((a, b) => a.os.localeCompare(b.os) || b.scale.localeCompare(a.scale));
  return {
    players: new Set(batches.map((b) => b.id)).size, visits: byVisit.size, batches: batches.length, records: recs.length, days, kinds,
    flips: { ...rateOf(flips), ok: flips.filter((r) => r.o === "ok").length, square: flips.filter((r) => r.o === "square").length, caught: flips.filter((r) => r.o === "caught").length, flung: flips.filter((r) => r.s).length },
    clacks: { ...rateOf(clacks), ok: clacks.filter((r) => r.o === "ok").length },
    byPuzzle: puzzles.map((p) => ({ p, picks: recs.filter((r) => r.k === "pick" && r.p === p).length, solves: recs.filter((r) => r.k === "solve" && r.p === p).length, flips: rateOf(flips.filter((r) => r.p === p)), clacks: rateOf(clacks.filter((r) => r.p === p)) })).sort((a, b) => b.flips.n + b.clacks.n - a.flips.n - a.clacks.n),
    byWidth: WIDTHS.map(([band, lo, hi]) => ({ band, flips: rateOf(flips.filter((r) => r.w >= lo && r.w < hi)), clacks: rateOf(clacks.filter((r) => r.w >= lo && r.w < hi)) })),
    byStart: [...count(flips, (r) => r.m || "?").keys()].map((m) => ({ m, flips: rateOf(flips.filter((r) => (r.m || "?") === m)) })).sort((a, b) => b.flips.n - a.flips.n),
    byAxis: [["y", "sideways"], ["x", "up or down"], ["z", "roll (right face)"]].map(([ax, name]) => ({ ax: name, flips: rateOf(flips.filter((r) => r.ax === ax)) })),
    depth: DEPTHS.map(([band, lo, hi]) => ({
      band,
      flipBack: flips.filter((r) => r.o === "back" && inDepth(r, lo, hi)).length, flipOk: flips.filter((r) => r.o === "ok" && inDepth(r, lo, hi)).length,
      clackBack: clacks.filter((r) => r.o === "back" && inDepth(r, lo, hi)).length, clackOk: clacks.filter((r) => r.o === "ok" && inDepth(r, lo, hi)).length,
    })),
    travel: {
      flipBack: median(flips.filter((r) => r.o === "back").map(travelOf)), flipOk: median(flips.filter((r) => r.o === "ok").map(travelOf)),
      clackBack: median(clacks.filter((r) => r.o === "back").map(travelOf)), clackOk: median(clacks.filter((r) => r.o === "ok").map(travelOf)),
    },
    lost: [...count(recs.filter((r) => r.k === "lost"), (r) => r.m || "?")].map(([m, n]) => ({ m, n, travel: median(recs.filter((r) => r.k === "lost" && (r.m || "?") === m).map(travelOf)) })).sort((a, b) => b.n - a.n),
    refused: kinds.refuse ?? 0,
    frustration: { moments, visits: sore.size },
    spots, frames, boots, scales, rates, bugs,
    versions: [...count(batches, (b) => b.v || "?")].map(([v, n]) => ({ v, n })).sort((a, b) => b.v.localeCompare(a.v, undefined, { numeric: true })),
    os: [...count(batches, (b) => b.os || "?")].map(([os, n]) => ({ os, n })).sort((a, b) => b.n - a.n),
    pwa: new Set(batches.filter((b) => b.pwa).map((b) => b.id)).size,
    tuned: [...latestControls.values()].filter((c) => !TUNED.some((t) => t.every((v, i) => c[i] === v))).length,
  };
}
