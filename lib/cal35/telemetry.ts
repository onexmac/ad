// Cal35's telemetry: where the app drops frames, which renders run long, what breaks, how big the data gets.
//
// Events go to a ring buffer on the device (the last 1500) and, when the page runs as a Claude artifact with its
// database, out in batches: one document per batch under `telemetry/`, never one growing document. Claude reads
// them with db_query. Nothing personal goes in: kinds, timings, counts, sizes, the screen.
//
// Frames are watched only while something moves (a gesture, a spring, a flap): `busy(tag)` keeps a rAF loop alive
// for 700 ms after the last call. Each gesture closes with a summary (frames, janks, the worst frame), so a jittery
// drag reads as one line: g · bar-pull · 84 frames · 9 janks · worst 48 ms.

type Ev = [number, string, ...(string | number)[]]; // [ms since start, kind, …data]

const T0 = typeof performance !== "undefined" ? performance.now() : 0;
const now = () => Math.round(typeof performance !== "undefined" ? performance.now() - T0 : 0);
const RING = 1500;
const ring: Ev[] = [];
let queue: Ev[] = [];
const session = Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
let batch = 0;

type Db = { doc: (p: string) => { set: (d: unknown) => Promise<unknown> } } | null;
let db: Db = null;
let started = false;

export function log(kind: string, ...data: (string | number)[]) {
  const e: Ev = [now(), kind, ...data];
  ring.push(e);
  if (ring.length > RING) ring.splice(0, ring.length - RING);
  queue.push(e);
  if (queue.length >= 300) flush();
}

// ----- frames: only while something moves -----
let tags = new Set<string>();
let until = 0;
let raf = 0;
let last = 0;
type G = { tag: string; t: number; frames: number; jank: number; worst: number; sum: number };
const open = new Map<string, G>();

function loop(t: number) {
  const dt = last ? t - last : 0;
  last = t;
  if (dt) {
    for (const g of open.values()) {
      g.frames++;
      g.sum += dt;
      if (dt > 24) g.jank++;
      if (dt > g.worst) g.worst = dt;
    }
    if (dt > 34) log("jank", Math.round(dt), [...tags].join("+"));
  }
  if (t < until || open.size) raf = requestAnimationFrame(loop);
  else { raf = 0; last = 0; tags = new Set(); }
}

/** Something is moving: watch the frames for the next 700 ms. */
export function busy(tag: string) {
  if (typeof window === "undefined") return;
  tags.add(tag);
  until = performance.now() + 700;
  if (!raf) raf = requestAnimationFrame(loop);
}

/** A gesture starts: its frames are counted until `end`. */
export function begin(tag: string) {
  if (typeof window === "undefined") return;
  open.set(tag, { tag, t: now(), frames: 0, jank: 0, worst: 0, sum: 0 });
  busy(tag);
}
export function end(tag: string, note: string | number = "") {
  const g = open.get(tag);
  if (!g) return;
  open.delete(tag);
  busy(tag);
  log("g", tag, now() - g.t, g.frames, g.jank, Math.round(g.worst), note);
  stats.gestures++;
  stats.janks += g.jank;
  if (g.worst > stats.worst) stats.worst = Math.round(g.worst);
}

/** A finger is moving something now (saves wait). */
export const moving = () => open.size > 0;

/** A stretch of work that should be quick: logged when it isn't. */
export function time<T>(tag: string, fn: () => T, over = 4): T {
  const t = performance.now();
  const r = fn();
  const ms = performance.now() - t;
  if (ms > over) log("slow", tag, Math.round(ms * 10) / 10);
  return r;
}

/** React's Profiler: a commit over 6 ms is a dropped frame in the making. */
export function onRender(id: string, phase: string, actual: number) {
  if (actual > 6) log("render", id, phase, Math.round(actual * 10) / 10);
}

export const stats = { gestures: 0, janks: 0, worst: 0, errors: 0, docBytes: 0, chainEntries: 0 };

export function size(bytes: number, entries: number) {
  stats.docBytes = bytes;
  stats.chainEntries = entries;
  log("size", bytes, entries);
}

// ----- out: batches to the artifact's database -----
let flushing = false;
export function flush() {
  if (!db || flushing || !queue.length) return;
  const ev = queue;
  queue = [];
  flushing = true;
  const id = `${session}-${String(batch++).padStart(3, "0")}`;
  db.doc(`telemetry/${id}`)
    .set({ s: session, n: batch - 1, at: Date.now(), w: innerWidth, h: innerHeight, dpr: devicePixelRatio, ua: navigator.userAgent.slice(0, 160), ev: JSON.stringify(ev) })
    .catch(() => { queue = ev.concat(queue).slice(-RING); })
    .finally(() => { flushing = false; });
}

export function start() {
  if (started || typeof window === "undefined") return;
  started = true;
  log("start", innerWidth, innerHeight, devicePixelRatio);
  addEventListener("error", (e) => { stats.errors++; log("error", String(e.message).slice(0, 200), `${e.filename?.split("/").pop()}:${e.lineno}`); });
  addEventListener("unhandledrejection", (e) => { stats.errors++; log("error", String(e.reason).slice(0, 200), "promise"); });
  try {
    new PerformanceObserver((l) => l.getEntries().forEach((x) => log("long", Math.round(x.duration), [...tags].join("+")))).observe({ type: "longtask", buffered: true });
  } catch {}
  addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flush(); });
  addEventListener("pagehide", flush);
  window.setInterval(flush, 15000);
  const c = (window as unknown as { claude?: { use: (n: string) => Promise<Db> } }).claude;
  c?.use("db").then((d) => { db = d; flush(); }).catch(() => {});
}

/** The ring, for the bench: copy it out. */
export const dump = () => JSON.stringify({ session, stats, ev: ring });
