// Sr. Cubo: the warehouse and the game played on it.
//
// The warehouse (Marcos, 18 Dec: "The puzzle tower thing will move like a 2d Rubik's cube I can clack and the bottom
// most square pops on top, same for the sides"): six across and eight tall, squares in the cubes' colours and pink,
// and three Sr. Cubos among them, each two squares wide. A tap moves its line a step toward the edge nearest the
// finger, the piece pushed off one end popping back on at the other; a swipe takes hold of a line and moves it as far
// as the finger goes. A piece wider or taller than a square goes round the ends whole, never split ("no half sr.
// Cubos"): its lines turn together, and the step that would cut it is as many steps as keep it whole.
//
// The game (Marcos, 18 Dec: "user has to make rectangles, a quick long press in sr. Cubo drags whatever color can
// become a new cubo (usually bigger if there's more than one then use the one closer to the touchpoint if they are the
// same size)"):
// - Hold Sr. Cubo a moment and he pulls in the biggest box of one colour round him (the nearest of the biggest), the
//   squares flying into him as he grows into a cubo of that colour. Bigger, more points.
// - Cargo on lights every cubo that fits in the truck and flashes red the ones that don't; a tap on a lit one loads it
//   (points), and the belts bring fresh squares into its places, a new Sr. Cubo among them while there are fewer than
//   three.
// - Flip brings the truck up from under the warehouse; Ship, on a slide, sends it: points, a bonus for how full it
//   was, and more time. The clock runs down; at nought the round is over.
//
// One element per piece, carried: one that goes off an end shrinks out past it and grows back in at the other; Sr.
// Cubo's own element becomes the cubo. Every piece rides springs (position, size). Pixel art: it moves in steps,
// snapped to its pixels, the picture changing every 33 ms, as Cubo moves in The Cubes.
import { mountVvv } from "../../components/vvv/plain";
import { best as bestSpot, copy, crates, emptyOcc, fill, free, kept, stencils, take, TRUCK, type Occ, type Spot, type Stencil } from "./cargo";
import { BACK, cubeDesk, GAP, TV_MS, type Release } from "./menu";
import { box, el, RADIUS } from "./pix";
import { buzz as haptic } from "./prefs";
import { LOOK, type Kind, type Mood, type Square } from "./skins";
import * as music from "./music";
import { audio, clack, wake } from "./sound";
import { mountTruck } from "./truck";
import { api, keep, kept as games, rival, tally, type Game as NetGame } from "./net";

// the warehouse's size: six by eight; the tutorial's is smaller (TOUR), the pixel kept as the full one's
const FULL_COLS = 6, FULL_ROWS = 8;
let COLS = FULL_COLS, ROWS = FULL_ROWS;
// the warehouse as it's made, top to bottom (seven of each colour), before it's mixed: the cubes' five colours and pink
// (no white: that's Sr. Cubo's), and the three Sr. Cubos (two places each)
const MADE: Kind[][] = [
  ["red", "red", "red", "red", "cubo", "cubo"],
  ["red", "red", "red", "orange", "orange", "orange"],
  ["orange", "orange", "orange", "orange", "yellow", "yellow"],
  ["cubo", "cubo", "yellow", "yellow", "yellow", "yellow"],
  ["yellow", "green", "green", "green", "green", "green"],
  ["green", "green", "blue", "blue", "blue", "blue"],
  ["blue", "blue", "cubo", "cubo", "blue", "pink"],
  ["pink", "pink", "pink", "pink", "pink", "pink"],
];
const SQUARES: Square[] = ["red", "orange", "yellow", "green", "blue", "pink"];
// the tutorial's warehouse, four by four (Marcos, 19 Dec: "Smaller board"): one to clack about on, Sr. Cubo in the
// middle; then one where he has a box to cube, two blue squares over him and nothing else of a colour beside them
const TOUR_A: Kind[][] = [
  ["pink", "yellow", "blue", "green"],
  ["orange", "cubo", "cubo", "red"],
  ["blue", "green", "pink", "yellow"],
  ["red", "orange", "green", "blue"],
];
const TOUR_B: Kind[][] = [
  ["green", "pink", "orange", "yellow"],
  ["red", "blue", "blue", "green"],
  ["orange", "cubo", "cubo", "pink"],
  ["yellow", "green", "red", "orange"],
];
const LONG = 380;                                        // a quick long press, ms
const TIME = 90;                                         // a round's clock, s
// points: a cubo made, 5 a place squared; loaded, 10 a place; shipped, 15 a place loaded and a bonus for how full
const madePts = (a: number) => 5 * a * a, loadPts = (a: number) => 10 * a;
const shipPts = (placed: number, f: number) => 15 * placed + Math.round(400 * f * f) + (f >= 1 ? 100 : 0);
const shipTime = (f: number) => Math.round(6 + 24 * f);

// springs (stiffness, damping, mass 1): a slide, a shrink out, the pop back in with a touch of overshoot
const SLIDE = [620, 38], OUT = [900, 58], POP = [430, 19], FLY = [300, 23], FALL = [520, 38];

type Spring = { v: number; x: number };
type Cell = {
  kind: Kind; built: boolean; el: HTMLElement;
  w: number; h: number; r: number; c: number;           // (how many places across and down it covers; its top left)
  x: Spring; y: Spring; s: Spring;
  pop: null | { phase: "out" | "in" | "drop"; t0: number; dx: number; dy: number; ox: number; oy: number };
  gone?: { x: number; y: number };                       // leaving: shrinking into this point, then taken out
  mood?: Mood; moodUntil?: number;
  glow?: boolean;                                        // lit: Cargo on, and it fits; in a Match, a cubo of mine
  foreign?: boolean;                                     // (a Match) a cubo the other side shipped me
  fly?: { x: number; y: number };                        // (a Match's merge) carried whole to here, over the rest
};

function mulberry(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** lab: what only a lab (eva01) carries, its bench tools (none in Options now: no jukebox, no trucks, no bot; Marcos, 19 Dec). */
export function mountTower(host: HTMLElement, release?: Release, lab: { bench?: boolean } = {}): { stop(): void } {
  const look = LOOK;
  const { frame, stop: unframe } = mountVvv(host, { fit: "tall", radius: RADIUS, gutter: 6, className: "sc sc-b" });
  const steps = true;                                     // pixel art: it moves in steps
  const ui = cubeDesk(frame, {
    start: () => begin(TV_MS), restart: () => begin(0), quit: () => { leaveVersus(); state = "title"; mind(); music.start(0); },
    match: (g) => startMatch(g), asyncRound: (g, r) => startRound(g, r),
    merge: () => mergeAll(), send: () => sendAll(), done: () => { if (state === "async") void endRound(); },
    tour: () => startTour(),
    allows: (k) => state !== "tour" || (k === "cargo" && tour === 4),
    cargo: (v) => { cargoOn = v; lit(); mind(); tourDid(v ? "cargo-on" : "cargo-off"); },
    flip: (v) => { flipped = v; if (v && cargoOn) { cargoOn = false; ui.lamp("cargo", false); lit(); } },
    ship, canShip: () => state === "tour" || (state === "play" && why() === ""),
    why: () => (state === "tour" ? "" : state === "play" ? why() : "empty"),
    refused: () => {},
    // (eva01's bench: straight to a truck, empty, with its song)
    jump: (n) => { if (state !== "play") return; view.leave(); occ = emptyOcc(); placed = 0; shipped = n - 1; setLevel(n); truckChanged(); music.start(n); },
    level: () => lvl,
  }, release);
  const { stage, tower } = ui;
  const ground = el("div", "sc-ground");
  tower.append(ground);
  const view = mountTruck(ui.truck, ui.orderBox);
  // a cubo moved in the truck (truck.ts): onto free places, off the open stencils but into one of its colour and size;
  // moved out of the stencil it filled, that stencil is open again
  view.movable((from, to, kind, commit) => {
    if (state !== "play" || !flipped) return false;
    const same = (a: Spot, b: Spot) => a.r === b.r && a.c === b.c && a.w === b.w && a.h === b.h;
    if (same(from, to)) { if (!commit) { haptic.error(); clack(0.6, steps); } return false; }
    const n = copy(occ); take(n, from, false);
    const was = sten.findIndex((s) => s.done && s.kind === kind && same(s, from));
    const st = sten.map((s, i) => (i === was ? { ...s, done: false } : s));
    const into = st.findIndex((s) => !s.done && s.kind === kind && same(s, to));
    if (into < 0 && !free(kept(n, st), to)) return false;
    if (!commit) return true;
    take(n, to); occ = n;
    if (was >= 0) { sten[was].done = false; view.stencilOpen(was); }
    if (into >= 0) { sten[into].done = true; view.stencilDone(into); }
    clack(1.5, steps); haptic.select();
    truckChanged();
    return true;
  });

  // ---- the pieces
  let cells: Cell[] = [];
  let grid: (Cell | undefined)[][] = [];
  const spring = (x = 0): Spring => ({ x, v: 0 });
  const face = (p: Cell) => p.kind === "cubo" || p.built;
  // what Cargo can load: a cubo he made (Sr. Cubo alone is no cubo: Marcos, 18 Dec, "Player cannot cargo single cubos")
  const loadable = (p: Cell) => !!p.built;
  function paint(p: Cell, m?: Mood) {
    if (m) p.mood = m;
    if (p.kind === "cubo") p.el.innerHTML = look.cubo(p.mood!, !!p.glow);
    else if (p.built) p.el.innerHTML = look.block(p.kind as Square, p.w, p.h, p.mood!, !!p.glow);
    else p.el.innerHTML = look.square(p.kind as Square);
  }
  const shape = (p: Cell) => {
    p.el.style.width = `${p.w * size + (p.w - 1) * gap}px`;
    p.el.style.height = `${p.h * sizeY + (p.h - 1) * gap}px`;
  };
  function make(kind: Kind, r: number, c: number, wait = -1) {
    const e = el("div", `sc-cell${kind === "cubo" ? " sc-cubo" : ""}`);
    const p: Cell = { kind, built: false, el: e, w: kind === "cubo" ? 2 : 1, h: 1, r, c, x: spring(slotX(c)), y: spring(slotY(r)), s: spring(1), pop: null };
    if (face(p)) p.mood = "smile";
    paint(p); shape(p);
    // (one that arrives later: hidden in its place until then, then it grows in)
    if (wait >= 0) { p.s.x = 0; p.pop = { phase: "in", t0: performance.now() + wait, dx: 0, dy: 0, ox: 0, oy: 0 }; }
    cells.push(p); tower.append(e);
    return p;
  }
  const live = () => cells.filter((p) => !p.gone);
  function regrid() {
    grid = Array.from({ length: ROWS }, () => Array<Cell | undefined>(COLS));
    for (const p of live()) for (let r = 0; r < p.h; r++) for (let c = 0; c < p.w; c++) grid[p.r + r][p.c + c] = p;
  }

  // ---- sizes: everything on the look's grid (u px to its unit), as big as the stage holds, a square at most 84 px;
  // pixel art in whole pixels of the display, the same pixel for the interface as for the warehouse
  // (a place is taller than wide: the cubes are 16 × 18, as Marcos's block is; step is across, stepY down)
  let size = 64, sizeY = 64, gap = 8, pad = 10, u = 3;
  const py = look.py ?? look.px;
  const step = () => size + gap, stepY = () => sizeY + gap;
  const stepOf = (col: boolean) => (col ? stepY() : step());
  const slotX = (c: number) => pad + c * step();
  const slotY = (r: number) => pad + r * stepY();
  // a belt under each row, rolling with it as the row goes (Marcos, 18 Dec: "behind the blocks there should be a
  // rugged kinda conveyor belt"), its arrows pointing the way it last went ("Conveyor should have like arrows where it
  // is going"; then "big in single line of them"): one big chevron a place, in the middle of the place, seen where a
  // place stands empty and between the squares
  const belts = Array.from({ length: FULL_ROWS }, () => { const b = el("div", "sc-belt"); ground.append(b); return b; });
  const rolled = Array<number>(FULL_ROWS).fill(0);           // how many steps each belt has rolled
  // which way its arrows point: the way the last slide went, as it set off; a slide that turns back on itself, or a
  // belt settling after it, doesn't turn them (Marcos, 18 Dec: "They don't change direction from initial slide unless
  // a new slide happens (mid slide don't count)")
  const beltAt = Array<number>(FULL_ROWS).fill(0), heading = Array<number>(FULL_ROWS).fill(1);
  const setOff = Array<number | null>(FULL_ROWS).fill(null);   // where the belt stood as the finger took it, till it's set
  const roll = (r: number, extra = 0, held = false) => {
    const b = belts[r];
    b.classList.toggle("sc-belt-held", held);
    const x = Math.round((rolled[r] * step() + extra) / u) * u;
    if (held) {
      if (setOff[r] === null) setOff[r] = beltAt[r];
      if (setOff[r] !== Infinity && Math.abs(x - setOff[r]!) >= 2 * u) {
        heading[r] = x < setOff[r]! ? -1 : 1; setOff[r] = Infinity;
      }
    } else setOff[r] = null;
    b.classList.toggle("sc-belt-l", heading[r] < 0);
    beltAt[r] = x;
    b.style.backgroundPositionX = `${x}px`;
  };
  // the pixel the stage has room for, with the bars round it drawn at pixel v
  const dpr = window.devicePixelRatio || 1;
  function fitsAt(v: number) {
    frame.style.setProperty("--u", `${v}px`);
    const w = Math.min(stage.clientWidth, 460) - 16, h = stage.clientHeight - 12;
    if (w <= 0 || h <= 0) return 0;
    // (as wide as the warehouse; the truck keeps its back size, Flip or not: menu.ts)
    // (the full warehouse's, whatever the one on now: the tutorial's smaller one keeps the game's pixel)
    const W = FULL_COLS * look.px + (FULL_COLS - 1) * look.gap + 2 * look.pad + 2 * ui.edge.u;
    // (the warehouse, and the truck standing whole above it at its back size, a gap between)
    const truckH = TRUCK.rows * py + (TRUCK.rows - 1) * look.gap + 2 * look.pad + 2 * ui.edge.u;
    const H = FULL_ROWS * py + (FULL_ROWS - 1) * look.gap + 2 * look.pad + 2 * ui.edge.u + BACK * truckH + GAP;
    const fit = Math.min(84 / look.px, (w - 2 * ui.edge.px) / W, (h - 2 * ui.edge.px) / H, frame.clientWidth / ui.uiW);
    // a pixel is a whole number of the display's pixels, so every one of them is the same size
    return Math.max(2, Math.floor(fit * dpr) / dpr);
  }
  function layout() {
    // the bars round the warehouse grow with the pixel, so a bigger pixel leaves less room for it: asked from where it
    // stood, it flipped between two sizes every frame on some screens (Marcos, 18 Dec: "Artifact is shaking the
    // screen"). So it is asked fresh each time: the room with the smallest bars says the most it could be, and it
    // steps down from there until a pixel fits with its own bars. The same frame always gives the same pixel.
    let v = fitsAt(2);
    if (!v) { frame.style.setProperty("--u", `${u}px`); return; }
    for (let n = fitsAt(v); n < v; n = fitsAt(v)) v = n;
    u = v;
    size = look.px * u; sizeY = py * u; gap = look.gap * u; pad = look.pad * u;
    tower.style.width = `${2 * pad + COLS * size + (COLS - 1) * gap}px`;
    tower.style.height = `${2 * pad + ROWS * sizeY + (ROWS - 1) * gap}px`;
    frame.style.setProperty("--u", `${u}px`);
    tower.style.setProperty("--cell", `${size}px`);
    tower.style.setProperty("--cell-h", `${sizeY}px`);
    tower.style.setProperty("--gap", `${gap}px`);
    belts.forEach((b, r) => {
      // each belt as tall as its row and half the gap above and below, so the belts meet rim to rim
      b.style.left = `${pad - u}px`; b.style.top = `${slotY(r) - gap / 2}px`;
      b.style.width = `${COLS * size + (COLS - 1) * gap + 2 * u}px`; b.style.height = `${sizeY + gap}px`;
      box(b, [2, 2, 2, 2], u); roll(r);
      b.hidden = r >= ROWS;
    });
    view.layout(size, sizeY, gap, pad);
    ui.fit(u, pad);
    for (const p of cells) { shape(p); if (!p.gone) { p.x.x = slotX(p.c); p.y.x = slotY(p.r); p.x.v = p.y.v = 0; } }
    draw(true);
  }
  const sizes = new ResizeObserver(layout);
  sizes.observe(stage);

  // ---- lines: a row or column, and every line a piece across them takes with it
  type Axis = "col" | "row";
  type Line = { axis: Axis; idx: number[]; cells: Cell[]; n: number };
  const uniq = (a: (Cell | undefined)[]) => [...new Set(a.filter(Boolean) as Cell[])];
  const mod = (a: number, n: number) => ((a % n) + n) % n;
  // the lines that turn with line i: it, and all of every piece standing partly on one of them, and so on (two Sr.
  // Cubos at odds, one on columns 1–2 and one on 2–3, take three columns with them)
  function linesOf(axis: Axis, ...i: number[]) {
    const set = new Set(i);
    for (let grew = true; grew;) {
      grew = false;
      for (const p of live()) {
        const a = axis === "col" ? p.c : p.r, e = axis === "col" ? p.w : p.h;
        const span = Array.from({ length: e }, (_, k) => a + k);
        if (e > 1 && span.some((k) => set.has(k)) && !span.every((k) => set.has(k))) { span.forEach((k) => set.add(k)); grew = true; }
      }
    }
    return [...set].sort((a, b) => a - b);
  }
  // wide (a double tap's): with it the next line on the finger's side (side −1 above or left, +1 below or right; at
  // the edge, the other side), as The Cubes turns two layers
  function lineOf(axis: Axis, i: number, side: 0 | 1 | -1 = 0): Line {
    let idx = linesOf(axis, i);
    if (side) {
      const n = axis === "col" ? COLS : ROWS;
      let j = side < 0 ? idx[0] - 1 : idx[idx.length - 1] + 1;
      if (j < 0 || j >= n) j = side < 0 ? idx[idx.length - 1] + 1 : idx[0] - 1;
      if (j >= 0 && j < n) idx = linesOf(axis, ...idx, j);
    }
    if (axis === "col") return { axis, idx, cells: uniq(grid.flatMap((row) => idx.map((c) => row[c]))), n: ROWS };
    return { axis, idx, cells: uniq(idx.flatMap((r) => grid[r])), n: COLS };
  }
  const posOf = (l: Line, p: Cell) => (l.axis === "col" ? p.r : p.c);
  const extOf = (l: Line, p: Cell) => (l.axis === "col" ? p.h : p.w);
  // a turn of k steps leaves every piece whole: none of it past the last place with the rest at the first
  const whole = (l: Line, k: number) => l.cells.every((p) => mod(posOf(l, p) + k, l.n) <= l.n - extOf(l, p));
  // the fewest steps one way that leave every piece whole (none: it can't turn)
  const stepFor = (l: Line, d: number) => { for (let m = 1; m < l.n; m++) if (whole(l, d * m)) return d * m; return 0; };
  // where k steps take each piece (round the end if it goes past it)
  function shift(l: Line, k: number) {
    const to = new Map<Cell, [number, number]>(), wraps: Cell[] = [];
    for (const p of l.cells) {
      const raw = posOf(l, p) + k;
      if (raw < 0 || raw + extOf(l, p) - 1 >= l.n) wraps.push(p);
      const at = mod(raw, l.n);
      to.set(p, l.axis === "col" ? [at, p.c] : [p.r, at]);
    }
    return { to, wraps };
  }
  function rollLine(l: Line, k: number) { if (l.axis === "row") for (const r of l.idx) { rolled[r] += k; if (k) heading[r] = Math.sign(k); roll(r); } }

  /** One move, as a tap or the mix makes it: the fewest steps that keep every piece whole. */
  function move(axis: Axis, i: number, d: 1 | -1, quiet = false, side: 0 | 1 | -1 = 0) {
    const l = lineOf(axis, i, side), k = stepFor(l, d);
    if (!k) { if (!quiet) { haptic.error(); clack(0.6, steps); } return 0; }
    const { to, wraps } = shift(l, k), t = performance.now(), dx = axis === "row" ? d : 0, dy = axis === "col" ? d : 0;
    for (const p of l.cells) {
      if (wraps.includes(p)) p.pop = { phase: "out", t0: t, dx, dy, ox: slotX(p.c), oy: slotY(p.r) };
      [p.r, p.c] = to.get(p)!;
      if (face(p) && !quiet) mood(p, "happy", 700);
    }
    regrid();
    rollLine(l, k);
    if (!quiet) { clack(1, steps); haptic.select(); }
    kick();
    return k;
  }
  function mood(p: Cell, m: Mood, ms: number) { paint(p, m); p.moodUntil = performance.now() + ms; }

  // ---- the springs, every frame while anything moves
  let raf = 0, last = 0, lastDraw = 0;
  function kick() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frameTick); } }
  function sp(s: Spring, to: number, [k, c]: number[], dt: number) { s.v += (-k * (s.x - to) - c * s.v) * dt; s.x += s.v * dt; }
  function frameTick(now: number) {
    raf = 0;
    // (a frame's time can come before the clack that woke it: then nothing has moved yet, so nothing has settled)
    let dt = Math.min(0.05, (now - last) / 1000);
    if (dt <= 0) { raf = requestAnimationFrame(frameTick); return; }
    last = now;
    let busy = false;
    const out: Cell[] = [];
    while (dt > 0) {
      const h = Math.min(dt, 1 / 240); dt -= h;
      for (const p of cells) {
        if (dragging && dragging.l.cells.includes(p)) continue;
        let tx = slotX(p.c), ty = slotY(p.r), ts = 1, sS = SLIDE, sP = SLIDE;
        const q = p.pop;
        if (p.gone) {
          // leaving: into its point, shrinking; taken out once it's gone
          tx = p.gone.x - (p.w * step() - gap) / 2; ty = p.gone.y - (p.h * stepY() - gap) / 2; ts = 0; sS = OUT;
          if (p.s.x < 0.04 && !out.includes(p)) out.push(p);
        } else if (p.fly) {
          // a Match's merge: carried whole over the warehouse to the cubo it crashes into, a touch bigger, lifted
          tx = p.fly.x; ty = p.fly.y; ts = 1.12; sS = FLY; sP = FLY;
        } else if (q && q.phase === "out") {
          // out past the end it was pushed off: from its old place, a half-square further on
          tx = q.ox + q.dx * step() * 0.6; ty = q.oy + q.dy * stepY() * 0.6;
          ts = 0; sS = OUT;
          if (p.s.x < 0.025 || now - q.t0 > 220) {
            // gone: the same square, at the other end, a half-square out, small, growing in
            p.x.x = slotX(p.c) - q.dx * step() * 0.6; p.y.x = slotY(p.r) - q.dy * stepY() * 0.6;
            p.x.v = p.y.v = 0; p.s.x = 0; p.s.v = 0;
            q.phase = "in"; q.t0 = now;
            clack(1.5, steps);
          }
        } else if (q && q.phase === "in") {
          if (now < q.t0) { ts = 0; p.s.x = 0; p.s.v = 0; p.x.x = tx; p.y.x = ty; }   // (not here yet)
          else { sS = POP; sP = POP; if (now - q.t0 > 700) p.pop = null; }
        } else if (q && q.phase === "drop") {
          // dropping in from over the warehouse: hidden till its turn, then whole, falling onto its place with a
          // little bounce and a clack as it lands (q.dx: landed)
          if (now < q.t0) { ts = 0; p.s.x = 0; p.s.v = 0; p.x.x = tx; p.y.x = ty - q.oy; p.y.v = 0; }
          else {
            if (p.s.x < 1) { p.s.x = 1; p.s.v = 0; }
            sP = FALL;
            if (!q.dx && p.y.x >= ty - 1) { q.dx = 1; clack(1.1 + 0.08 * (ROWS - p.r), steps); }
            if (now - q.t0 > 650) p.pop = null;
          }
        }
        sp(p.x, tx, sP, h); sp(p.y, ty, sP, h); sp(p.s, ts, sS, h);
        if (face(p) && p.moodUntil && now > p.moodUntil) { p.moodUntil = 0; paint(p, "smile"); }
        if (p.pop || p.gone || Math.abs(p.x.x - tx) > 0.3 || Math.abs(p.y.x - ty) > 0.3 || Math.abs(p.s.x - ts) > 0.003 ||
          Math.abs(p.x.v) + Math.abs(p.y.v) > 2 || Math.abs(p.s.v) > 0.02) busy = true;
      }
    }
    for (const p of out) { p.el.remove(); cells = cells.filter((q) => q !== p); }
    // (settled: everything to its place, but the line in the hand, which the finger holds where it is)
    if (!busy) for (const p of cells) if (!dragging?.l.cells.includes(p)) { p.x.x = slotX(p.c); p.y.x = slotY(p.r); p.s.x = 1; p.x.v = p.y.v = p.s.v = 0; }
    draw(!busy, now);
    if (busy || dragging || cells.some((c) => c.moodUntil)) raf = requestAnimationFrame(frameTick);
  }
  function draw(force = false, now = performance.now()) {
    // pixel art changes its picture in steps, every 33 ms, snapped to its dots (and its size in quarters), as Cubo moves
    if (steps && !force && now - lastDraw < 33) return;
    lastDraw = now;
    for (const p of cells) {
      let x = p.x.x, y = p.y.x, s = Math.max(0, p.s.x);
      if (steps) { x = Math.round(x / u) * u; y = Math.round(y / u) * u; s = Math.round(s * 4) / 4; }
      p.el.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${s})`;
      p.el.style.visibility = s <= 0.03 ? "hidden" : "";
      p.el.style.zIndex = p.fly ? "5" : p.gone ? "3" : p.pop ? "2" : face(p) ? "1" : "";
    }
  }

  // ---- the game: score, clock, the truck
  let state: "title" | "play" | "over" | "tour" | "outro" | "match" | "async" = "title";
  // the warehouse in the hand: the round, the tutorial, a Match or an Async round
  const playing = () => state === "play" || state === "tour" || state === "match" || state === "async";
  let points = 0, left = TIME, cargoOn = false, flipped = false, occ: Occ = emptyOcc(), placed = 0, shipped = 0;
  let rnd = mulberry(18122026);

  // ---- the levels (Marcos, 19 Dec): each truck is one; trucks 1 to 5 take anything, 6 to 20 come with an order slip
  // (colours by the truck's number: "No order slip just count colors", at least a cubo of each, any size), and from
  // 21 they come with stencils drawn in the bed, a cubo of that colour and that size in each (turned is fine), ten
  // stencil trucks, then a slip truck, then ten more ("On stencils every 10 levels it does one order slip and then 10
  // again")
  type LevelKind = "free" | "slip" | "stencil";
  const levelKind = (n: number): LevelKind => (n <= 5 ? "free" : n <= 20 ? "slip" : (n - 21) % 11 === 10 ? "slip" : "stencil");
  let lvl = 1, lkind: LevelKind = "free", order: Square[] = [], got = new Set<string>(), sten: Stencil[] = [];
  const someColours = (n: number) => { const pool = SQUARES.slice(); const out: Square[] = []; while (out.length < n && pool.length) out.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]); return out; };
  function setLevel(n: number) {
    lvl = n; lkind = levelKind(n); got = new Set();
    order = lkind === "slip" ? someColours(n <= 10 ? 1 : n <= 15 ? 2 : 3) : [];
    sten = lkind === "stencil" ? stencils(Math.min(3, 1 + Math.floor((n - 21) / 4) % 3 + (n > 50 ? 1 : 0)), someColours(3), rnd) : [];
    view.order(order, got); view.stencils(sten); ui.level(n, lkind);
  }
  // what holds a truck from shipping: nothing in it, the slip's colours not all in, a stencil not filled
  function why(): "" | "empty" | "order" | "stencil" {
    if (fill(occ) <= 0) return "empty";
    if (order.some((k) => !got.has(k))) return "order";
    if (sten.some((s) => !s.done)) return "stencil";
    return "";
  }
  // where a cubo goes: on a stencil truck, an open stencil of its colour and its size (as it is or turned) first; else
  // the best free place that keeps off the open stencils
  function placeFor(p: Cell): { spot: Spot; si: number } | null {
    if (!p.built) return null;
    const si = sten.findIndex((s) => !s.done && s.kind === p.kind && ((s.w === p.w && s.h === p.h) || (s.w === p.h && s.h === p.w)));
    if (si >= 0) return { spot: sten[si], si };
    const spot = bestSpot(kept(occ, sten), p.w, p.h);
    return spot ? { spot, si: -1 } : null;
  }
  const best = () => Number(localStorage.getItem("sr-cubo-best") || 0);
  function addPoints(n: number, x: number, y: number) {
    points += n; ui.score(points);
    // the points pop up over the finger, in the frame's terms
    const fr = frame.getBoundingClientRect(), tr = tower.getBoundingClientRect();
    ui.float([`+${n}`], tr.left - fr.left + x, tr.top - fr.top + y);
  }
  function truckChanged() {
    const f = fill(occ);
    view.gauge(f); ui.full(f >= 1); lit();
  }
  // Cargo on: the cubos that fit in the truck lit, the ones that don't in red (Marcos: "Bigger cubos that don't fit
  // flash a glow red when cargo button is on so user knows it won't fit")
  function lit() {
    for (const p of live()) {
      // (a Match: my cubos glow, always; the ones shipped to me never: Marcos, 19 Dec, "Opponent cubes don't glow, user
      // cubes glow")
      const on = cargoOn && loadable(p), fit = on && !!placeFor(p), glow = (on && fit) || (state === "match" && mine(p));
      p.el.classList.toggle("sc-lit", glow);
      if (!!p.glow !== glow) { p.glow = glow; paint(p); }
      p.el.classList.toggle("sc-nofit", on && !fit);
    }
  }

  // a hold on Sr. Cubo, or on a square that could go into a cubo with him, makes one: the box of one colour round him
  // that takes in what the finger is on (no bigger than the truck, turned or not), and the biggest such box, so
  // everything round him that squares up goes in with it (Marcos, 19 Dec: "Anything surrounding a cubo has to get
  // cubed if it forms a rectangle"). A cubo already made grows the same way: a hold on it, or on a square beside it,
  // and the squares and cubos of its colour that square up with it join it. Round Sr. Cubo the colour is the one
  // nearest the finger (the box whose middle is nearest it; within MARGIN of a place, the bigger of those); then, of
  // that colour, the biggest box, the same size, the nearest.
  const MARGIN = 0.35;
  type Box = { into: Cell; r: number; c: number; w: number; h: number; kind: Square; took: Cell[]; a: number; d: number };
  // every box round `into` (Sr. Cubo, or a cubo made) all one colour, that takes in something new and holds what the
  // finger is on; a cubo inside it must lie wholly inside
  function boxesOf(into: Cell, touched: Cell, tx: number, ty: number) {
    const out: Box[] = [];
    const R1 = into.r + into.h - 1, C1 = into.c + into.w - 1;
    for (let r0 = 0; r0 <= into.r; r0++) for (let r1 = R1; r1 < ROWS; r1++) {
      for (let c0 = 0; c0 <= into.c; c0++) for (let c1 = C1; c1 < COLS; c1++) {
        const w = c1 - c0 + 1, h = r1 - r0 + 1;
        // (two by two at the least: "2x2 is the smaller possible match")
        if (w < 2 || h < 2 || !((w <= TRUCK.cols && h <= TRUCK.rows) || (h <= TRUCK.cols && w <= TRUCK.rows))) continue;
        let kind: Kind | null = into.built ? into.kind : null, ok = true;
        const took: Cell[] = [];
        for (let r = r0; ok && r <= r1; r++) for (let c = c0; ok && c <= c1; c++) {
          const p = grid[r][c];
          if (p === into) continue;
          if (!p || p.kind === "cubo" || p.foreign || (kind && p.kind !== kind)) { ok = false; break; }
          if (p.built && (p.r < r0 || p.c < c0 || p.r + p.h - 1 > r1 || p.c + p.w - 1 > c1)) { ok = false; break; }
          kind = p.kind;
          if (!took.includes(p)) took.push(p);
        }
        if (!ok || !took.length || (touched !== into && !took.includes(touched))) continue;
        const d = Math.hypot(slotX(c0) + (w * step() - gap) / 2 - tx, slotY(r0) + (h * stepY() - gap) / 2 - ty);
        out.push({ into, r: r0, c: c0, w, h, kind: kind as Square, took, a: w * h, d });
      }
    }
    return out;
  }
  function boxFor(touched: Cell, tx: number, ty: number) {
    // (a cubo shipped to me is no hand and goes in no box: only a merge takes it)
    if (touched.foreign) return null;
    const intos = touched.kind === "cubo" || touched.built ? [touched]
      : live().filter((p) => p.kind === "cubo" || (p.built && !p.foreign && p.kind === touched.kind));
    const all = intos.flatMap((q) => boxesOf(q, touched, tx, ty)).sort((a, b) => a.d - b.d);
    if (!all.length) return null;
    const near = all.filter((b) => b.d - all[0].d < MARGIN * step());
    const kind = near.reduce((best, b) => (b.a > best.a ? b : best)).kind;
    return all.filter((b) => b.kind === kind).reduce((best, b) => (b.a > best.a || (b.a === best.a && b.d < best.d) ? b : best));
  }
  function merge(touched: Cell, tx: number, ty: number) {
    if (!allow("cube")) return false;
    const b = boxFor(touched, tx, ty);
    if (!b) {
      if (touched.kind === "cubo") { mood(touched, "sad", 700); haptic.error(); clack(0.6, steps); kick(); }
      return false;
    }
    const cubo = b.into;
    const cx = slotX(b.c) + (b.w * step() - gap) / 2, cy = slotY(b.r) + (b.h * stepY() - gap) / 2;
    // points for the places newly squared: a cubo it takes in was paid for when it was made
    const old = (cubo.built ? cubo.w * cubo.h : 0) + b.took.reduce((n, p) => n + (p.built ? p.w * p.h : 0), 0);
    // the squares (and cubos) fly into him, and he grows into the cubo: his own element, the colour's
    for (const p of b.took) p.gone = { x: cx, y: cy };
    Object.assign(cubo, { kind: b.kind, built: true, w: b.w, h: b.h, r: b.r, c: b.c });
    cubo.el.classList.remove("sc-cubo");
    shape(cubo); mood(cubo, "happy", 900);
    cubo.s.x = 0.5; cubo.s.v = 0;
    cubo.pop = { phase: "in", t0: performance.now(), dx: 0, dy: 0, ox: 0, oy: 0 };
    regrid(); lit();
    clack(1.4, steps); haptic.select();
    if (state !== "match") addPoints(madePts(b.a) - madePts(old), tx, ty);
    kick();
    tourDid("cube");
    if (state === "match") keys();
    return true;
  }
  // a lit cubo tapped: into the truck; the belts under it roll on, and bring fresh squares into its places
  function load(p: Cell, tx: number, ty: number) {
    const at = placeFor(p);
    if (!at) { haptic.error(); clack(0.6, steps); p.el.classList.remove("sc-nope"); void p.el.offsetWidth; p.el.classList.add("sc-nope"); return; }
    const { spot, si } = at;
    take(occ, spot); placed += spot.w * spot.h;
    if (si >= 0) { sten[si].done = true; view.stencilDone(si); }
    got.add(p.kind); view.order(order, got);
    view.add(spot, p.kind === "cubo" ? "cubo" : (p.kind as Square));
    const cx = slotX(p.c) + (p.w * step() - gap) / 2, cy = slotY(p.r) + (p.h * stepY() - gap) / 2;
    p.gone = { x: cx, y: cy - stepY() };
    addPoints(loadPts(p.w * p.h), tx, ty);
    clack(1.7, steps); haptic.select();
    refill(p.r, p.c, p.w, p.h);
    regrid(); truckChanged(); kick();
    tourDid("load");
  }
  function refill(r0: number, c0: number, w: number, h: number) {
    for (let r = r0; r < r0 + h; r++) { rolled[r] += heading[r]; roll(r); }
    const cubos = live().filter((p) => p.kind === "cubo").length;
    // a fresh Sr. Cubo now and then, a happy accident (Marcos, 18 Dec: "have them pop not as often"); always when none
    // is left, so the warehouse never runs out of hands
    let cr = -1;
    if (w >= 2 && (cubos === 0 || (cubos < 3 && rnd() < 0.3))) cr = r0 + Math.floor(rnd() * h);
    for (let r = r0; r < r0 + h; r++) for (let c = c0; c < c0 + w; c++) {
      const wait = 240 + (c - c0) * 40 + (r - r0) * 30;
      if (r === cr && c === c0) { make("cubo", r, c, wait); c++; continue; }
      make(SQUARES[Math.floor(rnd() * SQUARES.length)], r, c, wait);
    }
  }
  function ship() {
    if (state === "tour") { tourShip(); return; }
    const f = fill(occ);
    if (state !== "play" || why()) return;
    shipped++;
    // the cargo-sent jingle, then the next truck's own song (one a truck: truck n plays song n)
    music.shipped(shipped + 1);
    const pts = shipPts(placed, f), more = shipTime(f);
    left += more;
    points += pts; ui.score(points);
    const fr = frame.getBoundingClientRect(), tr = ui.truck.getBoundingClientRect();
    ui.float([`+${pts}`, `+${more}s`], tr.left - fr.left + tr.width / 2, tr.top - fr.top + tr.height / 2);
    ui.time(left);
    view.leave(() => { setLevel(shipped + 1); newTruck(); });
    occ = emptyOcc(); placed = 0;
    clack(0.8, steps); haptic.select();
    truckChanged();
  }
  // a fresh truck, now and then with two crates or four already in it, never where the rest can't be filled
  function newTruck() {
    const n = shipped && rnd() < 0.6 ? 1 + (rnd() < 0.2 ? 1 : 0) : 0;
    for (let k = 0; k < n; k++) dropCrate();
  }
  function dropCrate() {
    const two = crates(kept(occ, sten), rnd);
    if (!two.length) return;
    for (const s of two) { take(occ, s); view.add(s, "crate"); }
    clack(0.7, steps); truckChanged();
  }
  // the clock, only while the round is in play and nothing is up over it; two crates drop in now and then
  let clockT = 0, tickAt = performance.now(), crateIn = 20 + rnd() * 12;
  function tickClock() {
    const now = performance.now(), dt = (now - tickAt) / 1000;
    tickAt = now;
    music.hold((state === "play" || state === "async") && ui.busy());
    if ((state === "play" || state === "async") && !ui.busy() && now >= holdUntil) {
      left -= dt; crateIn -= dt;
      if (state === "play" && crateIn <= 0) { crateIn = 18 + rnd() * 14; if (fill(occ) < 0.8) dropCrate(); }
      ui.time(left);
      mind();
      if (state === "async" && left <= 0) void endRound();
      else if (left <= 0) {
        state = "over"; mind(); music.stop();
        const b = Math.max(best(), points);
        try { localStorage.setItem("sr-cubo-best", String(b)); } catch { /* (a private window keeps none) */ }
        haptic.error(); clack(0.5, steps);
        ui.over(points, b);
      }
    }
    clockT = window.setTimeout(tickClock, 200);
  }
  // a round: a fresh warehouse when asked (Restart, Play again), the score at nought, the full clock, an empty truck
  // the music's mood: calm, anxious from ANXIOUS seconds left, frenzy from TENSE (the clock in its red box)
  const ANXIOUS = 25, TENSE = 10;
  function mind() {
    if (state === "play" || state === "async") music.mood(left <= TENSE ? "frenzy" : left <= ANXIOUS ? "anxious" : "calm");
  }
  // (a new warehouse every round, mixed from a seed of its own: Marcos, 19 Dec, "I feel like solo starts with the
  // same board"; it did, the one made at load, on a fixed seed). after: how long till it shows (the set coming on)
  function begin(after: number) {
    build(Math.floor(Math.random() * 1e9));
    dropIn(after);
    points = 0; left = TIME; occ = emptyOcc(); placed = 0; shipped = 0; crateIn = 20 + rnd() * 12;
    view.leave(); setLevel(1); truckChanged();
    cargoOn = false; flipped = false; ui.lamp("cargo", false); ui.lamp("flip", false);
    ui.score(0); ui.time(left);
    tickAt = performance.now();
    state = "play";
    music.start(1);
    mind();
  }
  // the warehouse empty at first, then its cubes and cubos dropping in, the bottom row first and up a row at a time,
  // each a touch apart (Marcos, 19 Dec: "empty board appears first then cubes and cubos drop in"); the clock and the
  // finger wait for them
  let holdUntil = 0;
  function dropIn(after: number) {
    const now = performance.now() + after, ROW = 70;
    for (const p of live()) {
      const t0 = now + (ROWS - 1 - p.r) * ROW + Math.random() * 45;
      p.pop = { phase: "drop", t0, dx: 0, dy: 0, ox: 0, oy: (p.r + 2) * stepY() };
      p.s.x = 0; p.s.v = 0;
    }
    holdUntil = now + ROWS * ROW + 500;
    kick();
  }
  // the warehouse made and mixed: sixty moves from the bands, the same mix for the same seed
  function build(seed: number) {
    for (const p of cells) p.el.remove();
    cells = [];
    rnd = mulberry(seed);
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      if (MADE[r][c] !== "cubo") make(MADE[r][c], r, c);
      else if (MADE[r][c - 1] !== "cubo" || (c > 1 && MADE[r][c - 2] === "cubo")) make("cubo", r, c);
    }
    regrid();
    for (let k = 0; k < 60; k++) {
      const col = rnd() < 0.5;
      move(col ? "col" : "row", Math.floor(rnd() * (col ? COLS : ROWS)), rnd() < 0.5 ? 1 : -1, true);
    }
    for (const p of cells) { p.pop = null; p.x.x = slotX(p.c); p.y.x = slotY(p.r); if (face(p)) { p.moodUntil = 0; paint(p, "smile"); } }
    rolled.fill(0); belts.forEach((_, r) => roll(r));
    draw(true);
  }

  // ---- touch (Marcos, 18 Dec: "tapping from the left moves one step to the left, tapping to the right … you get the
  // idea, and swiping should allow the user to keep dragging until he let it go to move more than one at the time").
  // A tap moves its line one step toward the warehouse's edge nearest the finger; a swipe takes hold of its line and
  // the line follows the finger, pieces wrapping round the ends as they pass, a clack at every step; let go and it
  // lands on the nearest step that leaves every piece whole (a flick carries it on to the next one). Sr. Cubo held a
  // moment makes a cubo; with Cargo on, a tap on a cubo loads it.
  type Held = { l: Line; base: Map<Cell, number>; off: number; at: number; disp: Map<Cell, { rel: number; s: number }> };
  let dragging: null | Held = null;
  let down: null | { x: number; y: number; id: number; lx: number; ly: number; lt: number; v: number; hold: number; used: boolean; wide: boolean } = null;
  // a double tap (The Cubes'): a tap, then another tap or a drag close by right after it, takes two lines, the one
  // under the finger and the next on its side. So a tap waits that long before it moves its line, and no longer.
  const DOUBLE_MS = 260, DOUBLE_PX = 44;
  let tapped: null | { x: number; y: number; t: number; go: number } = null;
  // the side of its place the finger is on, across the line: −1 above or left of the middle, +1 below or right
  const sideOf = (axis: Axis, x: number, y: number) => {
    const { r, c } = cellAt(x, y);
    return (axis === "row" ? y < slotY(r) + sizeY / 2 : x < slotX(c) + size / 2) ? -1 : 1;
  };
  function tapMove(x: number, y: number, wide: boolean) {
    const { r, c } = cellAt(x, y);
    // a tap: its line one step toward the nearest edge
    const b = tower.getBoundingClientRect(), fx = x / b.width, fy = y / b.height;
    const edge = Math.min(fx, 1 - fx, fy, 1 - fy);
    const axis: Axis = edge === fx || edge === 1 - fx ? "row" : "col";
    const side = wide ? sideOf(axis, x, y) : 0;
    const k = edge === fx ? move("row", r, -1, false, side) : edge === 1 - fx ? move("row", r, 1, false, side)
      : edge === fy ? move("col", c, -1, false, side) : move("col", c, 1, false, side);
    if (k) tourDid("tap");
  }
  const at = (e: PointerEvent) => { const b = tower.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
  const cellAt = (x: number, y: number) => ({
    c: Math.max(0, Math.min(COLS - 1, Math.floor((x - pad + gap / 2) / step()))),
    r: Math.max(0, Math.min(ROWS - 1, Math.floor((y - pad + gap / 2) / stepY()))),
  });
  // the line in the hand is outlined in light, the rest stays put
  function held(l: Line, on: boolean) { for (const p of l.cells) p.el.classList.toggle("sc-held", on); }
  // lay the held line at its offset: a piece past an end shrinks out as it goes and grows in at the other end, whole
  function lay(g: Held) {
    const { l, base, off } = g, col = l.axis === "col", S = stepOf(col), L = l.n * S;
    for (const p of l.cells) {
      const e = extOf(l, p), half = (e * S) / 2;
      let rel = base.get(p)! + off - pad;
      rel = mod(rel + half, L) - half;
      const s = Math.max(0, 1 - Math.max(0, -rel, rel - (l.n - e) * S) / half);
      g.disp.set(p, { rel, s });
      if (col) { p.y.x = pad + rel; p.x.x = slotX(p.c); } else { p.x.x = pad + rel; p.y.x = slotY(p.r); }
      p.s.x = s; p.s.v = 0;
    }
    if (!col) for (const r of l.idx) roll(r, off, true);
  }
  // the title's song, from the first touch (iOS plays nothing before one)
  let titleSong = false;
  frame.addEventListener("pointerdown", () => { if ((state === "title" || state === "tour") && !titleSong) { titleSong = true; music.start(0); } }, { capture: true });
  // iOS lets sound out only on a touch's end (a press isn't enough), and the tutorial's first steps are taps and drags
  // on the board, so the audio wakes on every lift too (Marcos, 19 Dec: "where's the tutorial sound")
  for (const ev of ["pointerup", "touchend", "click"]) frame.addEventListener(ev, wake, { capture: true, passive: true });
  tower.addEventListener("pointerdown", (e) => {
    if (down || !playing() || flipped || merging || performance.now() < holdUntil) return;
    wake();
    const p = at(e);
    // (a tap waiting for its second: this is it if it's soon and close; if not, the first goes now)
    const t = tapped, wide = !!t && performance.now() - t.t < DOUBLE_MS && Math.hypot(p.x - t.x, p.y - t.y) < DOUBLE_PX;
    if (t) { clearTimeout(t.go); tapped = null; if (!wide) tapMove(t.x, t.y, false); }
    down = { x: p.x, y: p.y, id: e.pointerId, lx: p.x, ly: p.y, lt: e.timeStamp, v: 0, hold: 0, used: false, wide };
    tower.setPointerCapture(e.pointerId);
    // on Sr. Cubo, or a square that could go into a cubo with him, a moment's hold makes a cubo; on a cubo made, or
    // a square beside one, it grows
    const { r, c } = cellAt(p.x, p.y), under = grid[r][c];
    if (under && !wide) {
      const d = down;
      d.hold = window.setTimeout(() => { if (down === d && !dragging && (merge(under, p.x, p.y) || under.kind === "cubo")) d.used = true; }, LONG);
    }
  });
  tower.addEventListener("pointermove", (e) => {
    if (!down || e.pointerId !== down.id || down.used) return;
    const p = at(e), dx = p.x - down.x, dy = p.y - down.y;
    if (!dragging && !allow("move")) return;            // (the tutorial, on a step that isn't about lines)
    if (!dragging && Math.hypot(dx, dy) > 9) {
      clearTimeout(down.hold);
      const axis: Axis = Math.abs(dy) > Math.abs(dx) ? "col" : "row";
      const { r, c } = cellAt(down.x, down.y);
      const l = lineOf(axis, axis === "col" ? c : r, down.wide ? sideOf(axis, down.x, down.y) : 0);
      const base = new Map(l.cells.map((q) => [q, axis === "col" ? slotY(q.r) : slotX(q.c)] as [Cell, number]));
      for (const q of l.cells) { q.pop = null; q.x.v = q.y.v = 0; }
      dragging = { l, base, off: 0, at: 0, disp: new Map() };
      held(l, true);
      haptic.drag();
    }
    if (!dragging) return;
    const g = dragging, col = g.l.axis === "col";
    const dt = Math.max(1, e.timeStamp - down.lt);
    down.v = ((col ? p.y - down.ly : p.x - down.lx) / dt) * 1000;
    down.lx = p.x; down.ly = p.y; down.lt = e.timeStamp;
    g.off = col ? dy : dx;
    // a clack at every step the line passes, as a dial clicks
    const k = Math.round(g.off / stepOf(col));
    if (k !== g.at) { g.at = k; clack(1, steps); haptic.select(); }
    lay(g);
    draw(!steps);
    kick();
  });
  function up(e: PointerEvent) {
    if (!down || e.pointerId !== down.id) return;
    clearTimeout(down.hold);
    // (a finger that stopped before letting go has no flick left in it)
    const g = dragging, v = e.timeStamp - down.lt > 80 ? 0 : down.v, start = down;
    down = null; dragging = null;
    if (start.used) return;
    if (g) held(g.l, false);
    if (!g) {
      const { r, c } = cellAt(start.x, start.y), under = grid[r][c];
      // Cargo on: a tap on a cubo loads it
      if (cargoOn && under && loadable(under) && allow("load")) { load(under, start.x, start.y); return; }
      if (!allow("move")) { ui.coach("", "", "nudge"); return; }
      if (start.wide) { tapMove(start.x, start.y, true); return; }
      const go = window.setTimeout(() => { tapped = null; if (playing() && !flipped && !merging) tapMove(start.x, start.y, false); }, DOUBLE_MS);
      tapped = { x: start.x, y: start.y, t: performance.now(), go };
      return;
    }
    // land on the nearest step that leaves every piece whole; a flick carries it on its way
    const col = g.l.axis === "col", target = g.off / stepOf(col) + (Math.abs(v) > 450 ? 0.45 * Math.sign(v) : 0);
    let k = 0, near = Infinity;
    for (let c = Math.round(target) - g.l.n; c <= Math.round(target) + g.l.n; c++) {
      const d = Math.abs(c - target);
      if (whole(g.l, c) && d < near) { near = d; k = c; }
    }
    if (k !== g.at) { clack(1, steps); haptic.select(); }
    const now = performance.now();
    if (k) {
      const { to } = shift(g.l, k);
      for (const p of g.l.cells) [p.r, p.c] = to.get(p)!;
      regrid();
      tourDid("drag");
    }
    if (col) { /* (columns have no belt) */ } else for (const r of g.l.idx) { rolled[r] += k; roll(r); }
    // each piece carries on from where the finger left it, on the springs; one that's further from its place than
    // most of a step is round the wrong end: it goes on out that end and pops back on at the other
    for (const p of g.l.cells) {
      const d = g.disp.get(p);
      if (!d) continue;
      const slot = col ? slotY(p.r) - pad : slotX(p.c) - pad, far = d.rel - slot;
      if (col) { p.y.x = pad + d.rel; p.y.v = v; } else { p.x.x = pad + d.rel; p.x.v = v; }
      p.s.x = d.s;
      if (Math.abs(far) > stepOf(col) * 0.75) {
        const dir = Math.sign(far);
        p.pop = { phase: "out", t0: now, dx: col ? 0 : dir, dy: col ? dir : 0, ox: col ? slotX(p.c) : pad + d.rel, oy: col ? pad + d.rel : slotY(p.r) };
      }
      if (k && face(p)) mood(p, "happy", 700);
    }
    kick();
  }
  tower.addEventListener("pointerup", up);
  tower.addEventListener("pointercancel", (e) => {
    if (!down || e.pointerId !== down.id) return;
    clearTimeout(down.hold);
    down = null;
    if (dragging) held(dragging.l, false);
    if (dragging?.l.axis === "row") for (const r of dragging.l.idx) roll(r);
    if (dragging) for (const p of dragging.l.cells) if (Math.abs((dragging.disp.get(p)?.rel ?? 0) + pad - (dragging.l.axis === "col" ? slotY(p.r) : slotX(p.c))) > stepOf(dragging.l.axis === "col") * 0.75) p.s.x = 0;
    dragging = null; kick();
  });

  // ---- they blink now and then
  const blink = () => {
    const faces = cells.filter((c) => face(c) && !c.gone && c.mood === "smile" && !c.moodUntil);
    const who = faces[Math.floor(Math.random() * faces.length)];
    if (who) { mood(who, "blink", 150); kick(); }
    blinking = window.setTimeout(blink, 1400 + Math.random() * 2200);
  };
  let blinking = window.setTimeout(blink, 1600);

  // ---- the tutorial (Marcos, 19 Dec: "first timers start with the tutorial, skip button as slider at the bottom
  // right (that way we teach them the slider). I want an interactive tutorial in which the player get instructions
  // easy to follow like you clack, 'this is a clack. nice!' Smaller board, we teach them clacks, merge (we call it to
  // cube), cargo, and at last we change the skip and light up with a glow that comes and goes for the ship. After that
  // shipboard crunches itself into pieces until it becomes an horizontal line and a white text on a black screen says
  // good luck, title screen appears next"). On a four by four warehouse, one thing at a time, each told on the bar on
  // over it and praised when done: a clack (a tap), a drag, to cube (hold Sr. Cubo), Cargo, and Ship. Then (Marcos, 19
  // Dec: "Don't show the flip button, just the skip (but as text not a button). After we cubed then pop in and glow
  // on/off the cargo button, on press glow the cube, teach the player to pack the cubo into the cargo (cargo not
  // visible) (cargo button gets disabled), and then swap the skip into the ship glowing button"): the truck stays
  // hidden all through, Flip too; the foot has only SKIP, in words, a tap away; once cubed, Cargo pops in
  // and glows, coming and going; on, the cubo glows and a tap packs it; then Cargo goes dim and SKIP turns into the
  // Ship key, glowing. The rest waits its turn: what isn't the step's does nothing, and the words give a shake.
  let tour = 0, tourT = 0;                                // the step (1 clack, 2 drag, 3 cube, 4 cargo, 5 ship; 0 between)
  const TOURED = "sr-cubo-toured";
  function allow(what: "move" | "cube" | "load") {
    if (state === "play" || state === "match" || state === "async") return true;
    if (state !== "tour") return false;
    return what === "move" ? tour === 1 || tour === 2 : what === "cube" ? tour === 3 : tour === 4;
  }
  // a board laid as it's written (Sr. Cubo two entries), at once, or the old one shrinking out and this one growing in
  function setBoard(rows: Kind[][], grow = false) {
    if (grow) for (const p of live()) p.gone = { x: slotX(p.c) + (p.w * step() - gap) / 2, y: slotY(p.r) + (p.h * stepY() - gap) / 2 };
    else { for (const p of cells) p.el.remove(); cells = []; }
    ROWS = rows.length; COLS = rows[0].length;
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const k = rows[r][c], wait = grow ? 260 + (r + c) * 45 : -1;
      if (k !== "cubo") make(k, r, c, wait);
      else if (rows[r][c - 1] !== "cubo" || (c > 1 && rows[r][c - 2] === "cubo")) make("cubo", r, c, wait);
    }
    regrid(); rolled.fill(0);
    layout();
    kick();
  }
  function startTour() {
    clearTimeout(tourT);
    state = "tour"; tour = 1;
    setBoard(TOUR_A);
    points = 0; occ = emptyOcc(); placed = 0; shipped = 0;
    view.leave(); setLevel(1); truckChanged();
    cargoOn = false; flipped = false; ui.lamp("cargo", false); ui.lamp("flip", false);
    ui.tour(true); ui.tvOn();
    // with the sound still shut (the first visit), a tap first: iOS opens the sound on a tap, never on a drag, and the
    // tutorial opens with drags (Marcos, 19 Dec: "There's no sound in the tutorial, everywhere else yes")
    const a = audio();
    if (a && a.state !== "running") {
      tour = 0;
      ui.coach("TAP TO START", "AND THE SOUND COMES ON");
      let x = 0, y = 0;
      const down = (e: PointerEvent) => { x = e.clientX; y = e.clientY; };
      const up = (e: PointerEvent) => {
        if (Math.hypot(e.clientX - x, e.clientY - y) > 12) return;
        wake();
        frame.removeEventListener("pointerdown", down, true); frame.removeEventListener("pointerup", up, true);
        if (state === "tour" && tour === 0) { tour = 1; clack(1.3, steps); ui.coach("DRAG A LINE", "IT FOLLOWS YOUR FINGER"); }
      };
      frame.addEventListener("pointerdown", down, true); frame.addEventListener("pointerup", up, true);
    } else ui.coach("DRAG A LINE", "IT FOLLOWS YOUR FINGER");
    mind();
  }
  // what the player just did: praised, and on to the next step once the praise has been read
  function tourDid(what: "tap" | "drag" | "cube" | "cargo-on" | "cargo-off" | "load") {
    if (state !== "tour") return;
    // the drag first, then the tap (Marcos, 19 Dec: "let's start with the drag slide tutorial, then we tell you can also
    // tap. That way we trigger audio")
    if (tour === 1 && what === "drag") praise(2, "SMOOTH. NICE!", "DRAG IT AS FAR AS YOU LIKE");
    else if (tour === 2 && what === "tap") praise(3, "THIS IS A CLACK", "NICE! A STEP, A CLACK");
    else if (tour === 3 && what === "cube") praise(4, "YOU CUBED IT!", "BIGGER CUBOS, MORE POINTS");
    else if (tour === 4 && what === "cargo-on") { ui.beckon(null); ui.coach("TAP THE LIT CUBO", "PACK IT IN THE TRUCK"); }
    else if (tour === 4 && what === "cargo-off") { ui.beckon("cargo"); ui.coach("TURN CARGO ON", "THE KEY DOWN LEFT"); }
    else if (tour === 4 && what === "load") {
      cargoOn = false; ui.lamp("cargo", false); ui.cargoKey("off"); lit(); mind();
      praise(5, "PACKED. NICE!", "THE TRUCK TAKES IT AWAY");
    }
  }
  function praise(next: number, big: string, small: string) {
    tour = 0;
    ui.coach(big, small, "ok");
    tourT = window.setTimeout(() => {
      tour = next;
      if (next === 2) ui.coach("YOU CAN ALSO TAP", "NEAR AN EDGE: A STEP THAT WAY");
      if (next === 3) { setBoard(TOUR_B, true); ui.coach("HOLD SR. CUBO", "HE CUBES THE COLOUR ROUND HIM"); }
      if (next === 4) { ui.cargoKey("in"); ui.beckon("cargo"); ui.coach("TURN CARGO ON", "THE KEY DOWN LEFT"); }
      if (next === 5) { ui.shipKey("SHIP"); ui.beckon("ship"); ui.coach("SLIDE SHIP", "SEND THE TRUCK OFF"); }
    }, 1500);
  }
  // Ship (or Skip, before its step): the truck off with its jingle, then the warehouse crunches out
  function tourShip() {
    clearTimeout(tourT);
    const shipping = tour === 5;
    state = "outro"; tour = 0;
    ui.beckon(null);
    if (shipping) {
      music.shipped(0);
      view.leave(); occ = emptyOcc(); placed = 0; truckChanged();
      ui.coach("SHIPPED!", "THAT'S THE GAME", "ok");
    }
    tourT = window.setTimeout(() => crunch(), shipping ? 1100 : 150);
  }
  // the pieces fall in on the middle line, the outer rows first, and the screen folds down into a line (menu.ts)
  function crunch(word = "GOOD LUCK") {
    const mid = slotY(0) + (ROWS * stepY() - gap) / 2, half = ROWS / 2;
    for (const p of live()) {
      const d = Math.abs(p.r + p.h / 2 - half);
      window.setTimeout(() => { p.gone = { x: slotX(p.c) + (p.w * step() - gap) / 2, y: mid }; clack(0.7 + 0.1 * d, steps); kick(); }, 70 * (half - d));
    }
    tourT = window.setTimeout(() => ui.outro(() => {
      try { localStorage.setItem(TOURED, "1"); } catch { /* (a private window keeps none) */ }
      net = null; ui.mode(null);
      cargoOn = false; flipped = false; ui.lamp("cargo", false); ui.lamp("flip", false);
      ROWS = FULL_ROWS; COLS = FULL_COLS;
      build(18122026); layout();
      occ = emptyOcc(); placed = 0; points = 0; view.leave(); setLevel(1); truckChanged();
      ui.score(0); ui.time(TIME); ui.tour(false);
    }, word), 70 * half + 380);
  }

  // ---- Match and Async (Marcos, 19 Dec), two players whose phones met through their cube codes (menu.ts, qrc.ts);
  // the other side is the portal's server (net.ts), or, where it can't be reached (eva01, in a chat), a bot.
  // Match ("Match has two buttons below one says merge the other says ship. Ship sends cubes to your opponent, merge
  // combines same size cubes on your board with what your opponent sent you to free up space again. Opponent cubes
  // don't glow, user cubes glow"): no truck, no clock; the cubos I make glow; Ship sends them all to the other side,
  // where they land in its warehouse as cubos of its own that don't glow and take squares' places; Merge sends each of
  // mine crashing into one of theirs of the same size, the two gone and the places refilled. The bar at the foot shows
  // how full each warehouse is, mine from the left, theirs from the right; past meeting it's the share of the two.
  // Out of ways to cube ("once you lose all potential ways to cubo you lose"), or with no room for what lands, I lose.
  // Async ("a turn based approach. I try to make the biggest cubos and try to cubo all the board. The board with the
  // most points wins. First to win three rounds wins. Boards have to be the same for both players"): a round each on
  // the same warehouse (the game's seed and the round's), no refills, the clock; points as cubos are made.
  let net: NetGame | null = null, round = 0, mineFill = 0, theirFill = 0, from = 0, vsT = 0, merging = false;
  let botNext = 0, botMerge = 0, vsAt = 0, seen = 0;
  const AREA = FULL_ROWS * FULL_COLS;
  function mine(p: Cell) { return p.built && !p.foreign; }
  const foreignArea = () => live().filter((p) => p.foreign).reduce((n, p) => n + p.w * p.h, 0);
  const centre = (p: { r: number; c: number; w: number; h: number }) => ({ x: slotX(p.c) + (p.w * step() - gap) / 2, y: slotY(p.r) + (p.h * stepY() - gap) / 2 });
  function fresh(seed: number) {
    ROWS = FULL_ROWS; COLS = FULL_COLS;
    build(seed); layout();
    cargoOn = false; flipped = false; ui.lamp("cargo", false); ui.lamp("flip", false);
  }
  // each cubo of mine with one of theirs the same size (turned is fine), the biggest first
  function pairsOf() {
    const own = live().filter(mine).sort((a, b) => b.w * b.h - a.w * a.h), theirs = live().filter((p) => p.foreign), out: [Cell, Cell][] = [];
    for (const o of own) {
      const i = theirs.findIndex((f) => (f.w === o.w && f.h === o.h) || (f.w === o.h && f.h === o.w));
      if (i >= 0) out.push([o, theirs.splice(i, 1)[0]]);
    }
    return out;
  }
  function keys() { ui.matchKeys(pairsOf().length > 0, live().some(mine)); }
  function startMatch(g: NetGame) {
    clearTimeout(vsT);
    net = g; state = "match";
    fresh(g.seed); dropIn(TV_MS);
    mineFill = theirFill = 0; from = 0; merging = false;
    botNext = 8; botMerge = 7; vsAt = holdUntil; seen = 0;
    ui.mode("match", `VS ${rival(g)}`, g.bot ? "THE BOT" : "MATCH");
    ui.tug(0, 0); keys(); lit();
    music.start(1 + (g.seed % 90)); music.mood("calm");
    vsT = window.setTimeout(vsTick, 1000 + Math.max(0, holdUntil - performance.now()));
  }
  // every second: what came in, how full the other side is, how full I am; the bot plays its turn
  async function vsTick() {
    if (state !== "match" || !net) return;
    const g = net;
    if (g.bot) bot();
    else {
      const r = await api.match(g.id, from);
      if (state !== "match" || net !== g) return;
      if (r) {
        if (r.cubos.length) { from += r.cubos.length; receive(r.cubos); }
        if (r.them) {
          theirFill = r.them.fill; seen = performance.now();
          if (r.them.out) { endMatch(true); return; }
        }
      }
      // (gone quiet for half a minute after showing up: they left)
      if (seen && performance.now() - seen > 30000) { endMatch(true); return; }
    }
    if (state !== "match") return;
    mineFill = foreignArea() / AREA;
    if (!stuck()) { if (!g.bot) void api.state(g.id, mineFill, false); }
    else { endMatch(false); return; }
    if (g.bot && theirFill >= 1) { endMatch(true); return; }
    ui.tug(mineFill, theirFill); keys();
    music.mood(mineFill >= 0.7 ? "frenzy" : mineFill >= 0.45 ? "anxious" : "calm");
    vsT = window.setTimeout(vsTick, 1000);
  }
  // the bot: ships a cubo now and then (two, later on, and sooner), and merges some of what it gets
  function bot() {
    const t = (performance.now() - vsAt) / 1000;
    if (--botNext <= 0) {
      const cs: [number, number, number][] = [];
      for (let k = t > 90 ? 2 : 1; k > 0; k--) {
        const x = rnd(), [w, h] = x < 0.6 ? [2, 2] : x < 0.9 ? (rnd() < 0.5 ? [2, 3] : [3, 2]) : [3, 3];
        cs.push([w, h, Math.floor(rnd() * SQUARES.length)]);
      }
      receive(cs);
      botNext = Math.max(4, 11 - t / 20) + Math.floor(rnd() * 3);
    }
    if (--botMerge <= 0) { theirFill = Math.max(0, theirFill - (4 + Math.floor(rnd() * 4)) / AREA); botMerge = 5 + Math.floor(rnd() * 4); }
  }
  // out of ways to cube: no cubo of mine to ship or merge, and no Sr. Cubo, or no colour with two squares left to
  // take in with him
  function stuck() {
    if (live().some(mine)) return false;
    if (!live().some((p) => p.kind === "cubo")) return true;
    return SQUARES.every((k) => live().filter((p) => p.kind === k && !p.built).length < 2);
  }
  // cubos shipped to me: each in a place of loose squares, anywhere it fits, turned if it must; they drop in from above
  function receive(cs: [number, number, number][]) {
    if (state !== "match") return;
    for (const [w0, h0, k] of cs) {
      const spots: [number, number, number, number][] = [];
      for (const [w, h] of w0 === h0 ? [[w0, h0]] : [[w0, h0], [h0, w0]]) for (let r = 0; r + h <= ROWS; r++) for (let c = 0; c + w <= COLS; c++) {
        let ok = true;
        for (let i = r; ok && i < r + h; i++) for (let j = c; j < c + w; j++) { const p = grid[i][j]; if (!p || p.kind === "cubo" || p.built || p.fly) { ok = false; break; } }
        if (ok) spots.push([r, c, w, h]);
      }
      // (no room for it: the warehouse is over full)
      if (!spots.length) { endMatch(false); return; }
      const [r, c, w, h] = spots[Math.floor(rnd() * spots.length)], at = centre({ r, c, w, h });
      for (let i = r; i < r + h; i++) for (let j = c; j < c + w; j++) grid[i][j]!.gone = at;
      const p = make(SQUARES[k % SQUARES.length], r, c);
      Object.assign(p, { built: true, foreign: true, w, h, mood: "smile" as Mood });
      p.el.classList.add("sc-foreign");
      shape(p); paint(p);
      p.y.x = slotY(r) - stepY() * 2; p.s.x = 0.3;
      regrid();
    }
    clack(0.7, steps); haptic.error(); ui.quake(); kick(); keys();
    mineFill = foreignArea() / AREA; ui.tug(mineFill, theirFill);
  }
  // Ship: every cubo of mine off the top and over to them; the belts bring fresh squares in
  function sendAll() {
    if (state !== "match" || !net || merging) return;
    const own = live().filter(mine);
    if (!own.length) { haptic.error(); clack(0.6, steps); return; }
    const out: [number, number, number][] = [];
    for (const p of own) {
      out.push([p.w, p.h, SQUARES.indexOf(p.kind as Square)]);
      p.gone = { x: centre(p).x, y: -stepY() * 3 };
      refill(p.r, p.c, p.w, p.h);
    }
    regrid(); lit(); kick(); keys();
    clack(1.7, steps); haptic.select();
    if (net.bot) theirFill = Math.min(1, theirFill + out.reduce((n, [w, h]) => n + w * h, 0) / AREA);
    else void api.ship(net.id, out);
    ui.tug(mineFill, theirFill);
  }
  // Merge: each cubo of mine that has one of theirs its size flies over the rest and crashes into it, one after the
  // other; the two burst, and the belts bring fresh squares into both places
  function mergeAll() {
    if (state !== "match" || merging) return;
    const ps = pairsOf();
    if (!ps.length) { haptic.error(); clack(0.6, steps); return; }
    merging = true;
    ps.forEach(([o, f], i) => window.setTimeout(() => crash(o, f), i * 320));
    window.setTimeout(() => { merging = false; if (state === "match") keys(); }, ps.length * 320 + 520);
  }
  function crash(o: Cell, f: Cell) {
    if (state !== "match") return;
    const at = centre(f);
    o.fly = { x: at.x - (o.w * step() - gap) / 2, y: at.y - (o.h * stepY() - gap) / 2 };
    o.pop = null;
    f.el.classList.remove("sc-brace"); void f.el.offsetWidth; f.el.classList.add("sc-brace");
    clack(1.2, steps); haptic.drag(); kick();
    window.setTimeout(() => {
      if (state !== "match") return;
      const [a, b] = [{ r: o.r, c: o.c, w: o.w, h: o.h }, { r: f.r, c: f.c, w: f.w, h: f.h }];
      o.fly = undefined; o.gone = at; f.gone = at;
      ui.burst(at.x, at.y, f.w * step() - gap, f.h * stepY() - gap, [o.kind as Square, f.kind as Square]);
      clack(2.2, steps); haptic.select(); ui.quake();
      refill(a.r, a.c, a.w, a.h); refill(b.r, b.c, b.w, b.h);
      regrid(); lit(); kick();
      mineFill = foreignArea() / AREA; ui.tug(mineFill, theirFill);
    }, 400);
  }
  function endMatch(win: boolean) {
    if (state !== "match" || !net) return;
    clearTimeout(vsT);
    if (!net.bot) void api.state(net.id, mineFill, !win);
    state = "outro"; merging = false;
    if (win) { music.shipped(0); haptic.select(); } else { haptic.error(); }
    tourT = window.setTimeout(() => crunch(win ? "YOU WIN" : "YOU LOSE"), 500);
  }
  // Async: a round on the game's own warehouse for this round, the clock, points as cubos are made
  function startRound(g: NetGame, r: number) {
    clearTimeout(vsT);
    net = g; round = r; state = "async";
    fresh(g.seed + r * 7919); dropIn(TV_MS);
    points = 0; left = TIME; ui.score(0); ui.time(left); tickAt = performance.now();
    ui.mode("async", `VS ${rival(g)}`, `ROUND ${r + 1}`);
    music.start(1 + ((g.seed + r) % 90));
    mind();
  }
  // the round over (the clock, or Done): the points in, the other side's if they've played it, the rounds won
  async function endRound() {
    if (state !== "async" || !net) return;
    const g = net, r = round, pts = points;
    state = "over"; music.stop(); clack(0.5, steps);
    let mineL: number[], theirsL: number[];
    if (g.bot) {
      const k = games().find((x) => x.game.id === g.id) ?? { game: g, bot: { mine: [], theirs: [] } };
      k.bot = k.bot ?? { mine: [], theirs: [] };
      k.bot.mine[r] = pts;
      // (the bot plays as well as you did, give or take a third)
      k.bot.theirs[r] = Math.round((pts ? pts * (0.7 + Math.random() * 0.6) : 40 + Math.random() * 120) / 5) * 5;
      keep(k); mineL = k.bot.mine; theirsL = k.bot.theirs;
    } else {
      await api.score(g.id, r, pts);
      const s = await api.async(g.id);
      mineL = s?.mine ?? [pts]; theirsL = s?.theirs ?? [];
      keep({ game: g });
    }
    const t = tally(mineL, theirsL);
    ui.roundOver({ round: r, mine: pts, theirs: theirsL[r] ?? null, me: t.me, they: t.they, done: t.done, next: !t.done && mineL.length <= theirsL.length },
      () => startRound(g, mineL.length));
  }
  // leaving a game for the title: a Match given up tells the other side; the warehouse back to the round's
  function leaveVersus() {
    clearTimeout(vsT);
    if (state === "match" && net && !net.bot) void api.state(net.id, mineFill, true);
    if (net) { net = null; merging = false; ui.mode(null); fresh(18122026); }
  }

  // the warehouse starts mixed, the same mix every time (a fresh one on Restart)
  build(18122026);
  ui.score(0); ui.time(TIME); truckChanged();
  layout();
  tickClock();
  // first timers start with the tutorial; eva01, the lab, always does
  let toured = false;
  try { toured = !!localStorage.getItem(TOURED); } catch { /* (none kept: a first timer) */ }
  if (lab.bench || !toured) startTour();

  return {
    stop() { clearTimeout(tourT); ui.stop(); sizes.disconnect(); cancelAnimationFrame(raf); raf = 0; clearTimeout(blinking); clearTimeout(clockT); unframe(); },
  };
}
