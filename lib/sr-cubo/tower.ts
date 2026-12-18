// Sr. Cubo's tower (Marcos, 18 Dec: "The puzzle tower thing will move like a 2d Rubik's cube I can clack and the
// bottom most square pops on top, same for the sides, let's put three Sr. Cubos scattered among normal squares on a
// multicolor column"). A tower of squares, four across and five up, in the cubes' colours, with three Sr. Cubos among
// them. A tap on a column clacks it: everything in it slides down a square, and the bottom one pops back on at the
// top. A swipe moves a line the way it goes: a column up or down, a row left or right, the square pushed off one end
// popping back on at the other. The rules of the game come later; this is the toy.
//
// Sr. Cubo is two squares wide and one tall, as Cubo's face is (Marcos, 18 Dec: "Sr. Cubo are always 1x2 they block
// his two columns going down or up"), and he moves as Cubo's face does in The Cubes (lib/axis-cube/cubo.js):
// - His two columns turn together, and he with them; he never goes round an end himself, a square does. With him in
//   the bottom row his columns don't go down (nor up from the top): he's in the way, and he says so.
// - His row turns by his width, two squares, so he stays on his own pair of columns; he crosses the tower and the two
//   squares on the other side come round the end. The way he has no room to go, he's in the way.
// - So every Sr. Cubo stands on the same pairs of columns, 1–2 or 3–4, never at odds with another ("They cannot be at
//   odds with each other or they would block 3 rows in a row"); a row with two of them can't turn.
//
// One element per square, carried: the square that goes off the end shrinks out past it, and the same element grows
// back in at the other end, a touch past full size and back. Every square rides springs (position, size, lean), so
// a swipe hands its speed to them and a clack on top of a clack carries on from where things are.
//
// Three skins over one engine: A (modern, bright, no strokes), B (pastel, black strokes, cartoony), C (Cube OS, pixel
// art). C moves in steps, as Cubo does: positions snap to its pixels and the picture changes every 33 ms.
import { mountVvv } from "../../components/vvv/plain";
import { harmonics } from "../harmonics";
import { haptic } from "../histok/haptic";
import { vectorFace, pixelBlock, pixelCubo, PX, type Mood } from "./face";
import { clack, wake } from "./sound";

export type Skin = "a" | "b" | "c";
const COLS = 4, ROWS = 5;
// the bands, top to bottom, when the tower is made: the cubes' five colours (no white: that's Sr. Cubo's)
const BANDS = ["red", "orange", "yellow", "green", "blue"] as const;
type Kind = (typeof BANDS)[number] | "cubo";
// where the three Sr. Cubos stand in a made tower (row, first column); each takes two squares' places
const CUBOS: [number, number][] = [[0, 2], [2, 0], [3, 2]];

// C's pixel colours: each square a pastel fill in a ring of its own hue, darker (Cubo's blocks are drawn that way)
const PIX: Record<Kind, Record<string, string>> = {
  red: { ring: "#b8354b", red: "#ff8194", shine: "#ffd9df" },
  orange: { ring: "#c4602a", orange: "#ffb27d", shine: "#ffe6d3" },
  yellow: { ring: "#8f9c19", yellow: "#eef78a", shine: "#fbffe0" },
  green: { ring: "#1c8c55", green: "#62d49c", shine: "#d4f5e4" },
  blue: { ring: "#2f72c4", blue: "#88c4ff", shine: "#e2f1ff" },
  cubo: { ring: "#5b8fe6", face: "#ffffff", shine: "#ffffff", ink: "#141418", mouth: "#c0645a", tongue: "#ff9aa6", blush: "#ffb3c4", tear: "#8fdcff" },
};

// springs (stiffness, damping, mass 1): a slide, a shrink out, the pop back in with a touch of overshoot, the lean
const SLIDE = [620, 38], OUT = [900, 58], POP = [430, 19], LEAN = [300, 14];

type Spring = { v: number; x: number };
type Cell = {
  id: number; kind: Kind; el: HTMLElement; home: [number, number];
  w: 1 | 2; r: number; c: number;                       // (w: how many columns it covers; c: its first)
  x: Spring; y: Spring; s: Spring; rot: Spring;
  pop: null | { phase: "out" | "in"; t0: number; dx: number; dy: number; ox: number; oy: number };
  mood?: Mood; moodUntil?: number;
};

function mulberry(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// C's pixel boxes: each corner cut in stairs of u (tl, tr, br, bl: how many), as a clip path
function stairs(k: number | [number, number, number, number], u: number) {
  const [a, b, c, d] = typeof k === "number" ? [k, k, k, k] : k;
  // a corner's steps, from the left edge up to the top edge, in the top-left corner's terms
  const tl = (n: number) => { const p: [number, number][] = [[0, n * u]]; for (let i = 1; i <= n; i++) p.push([i * u, (n - i + 1) * u], [i * u, (n - i) * u]); return p; };
  const px = (v: number) => `${v}px`, fromR = (v: number) => `calc(100% - ${v}px)`;
  const pts = [
    ...tl(a).map(([x, y]) => `${px(x)} ${px(y)}`),
    ...tl(b).map(([x, y]) => `${fromR(y)} ${px(x)}`),
    ...tl(c).map(([x, y]) => `${fromR(x)} ${fromR(y)}`),
    ...tl(d).map(([x, y]) => `${px(y)} ${fromR(x)}`),
  ];
  return `polygon(${pts.join(",")})`;
}

const el = (tag: string, cls = "", text = "") => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

export function mountTower(host: HTMLElement, skin: Skin): { stop(): void } {
  const RADIUS = 28, GUTTER = 6;
  const { frame, stop: unframe } = mountVvv(host, { fit: "tall", radius: RADIUS, gutter: GUTTER, className: `sc sc-${skin}` });
  const pixel = skin === "c";

  // ---- the page: a head, the tower on its stage, the bar at the foot
  const page = el("div", "sc-page");
  const head = el("header", "sc-head");
  if (skin === "a") {
    head.append(el("h1", "sc-title", "Sr. Cubo"));
    head.querySelector("h1")!.append(el("span", "sc-dot", "."));
    head.append(el("p", "sc-sub", "Tap a column to clack it. Swipe a row or a column to slide it."));
  } else if (skin === "b") {
    const t = el("h1", "sc-title", "Sr. Cubo");
    head.append(t, el("p", "sc-sub", "Tap to clack ↓ · swipe to slide"));
  } else {
    const bar = el("div", "sc-titlebar");
    bar.append(el("span", "sc-title", "SR.CUBO"), el("span", "sc-tag", "TOWER 01"));
    head.append(bar, el("p", "sc-sub", "TAP: CLACK   SWIPE: SLIDE"));
  }
  const stage = el("main", "sc-stage");
  const panel = el("div", "sc-panel");
  const tower = el("div", "sc-tower");
  panel.append(tower);
  stage.append(panel);
  const foot = el("footer", "sc-bar");
  const mix = el("button", "sc-key sc-key-l", pixel ? "MIX" : "Mix");
  const count = el("div", "sc-count");
  const reset = el("button", "sc-key sc-key-r", pixel ? "RESET" : "Reset");
  foot.append(mix, count, reset);
  page.append(head, stage, foot);
  frame.append(page);

  // the keys at the bar's ends sit in the frame's bottom corners: that corner is the frame's curve drawn in by their
  // distance from its sides and foot (harmonics on each axis); their other corners keep their own
  const KEY_IN = 12, KEY_OWN = skin === "a" ? 22 : skin === "b" ? 12 : 0;
  if (pixel) {
    // in pixels: the corner a key turns to the frame is the frame's curve drawn in by its distance (20 px from the
    // side, 21 from the foot: 8 and 7 px), in 4 px stairs, two of them; the ring inside steps one less
    const st = Math.round(Math.max(harmonics(RADIUS, 20, 4), harmonics(RADIUS, 21, 4)) / 4);
    mix.style.setProperty("--out", stairs([1, 1, 1, st], 4)); mix.style.setProperty("--in", stairs([0, 0, 0, st - 1], 4));
    reset.style.setProperty("--out", stairs([1, 1, st, 1], 4)); reset.style.setProperty("--in", stairs([0, 0, st - 1, 0], 4));
  } else if (skin !== "a") {
    const k = `${harmonics(RADIUS, KEY_IN, KEY_OWN)}px`;
    mix.style.borderRadius = `${KEY_OWN}px ${KEY_OWN}px ${KEY_OWN}px ${k}`;
    reset.style.borderRadius = `${KEY_OWN}px ${KEY_OWN}px ${k} ${KEY_OWN}px`;
  }

  // ---- the squares, and the Sr. Cubos (two slots of the grid each)
  const cells: Cell[] = [];
  let grid: Cell[][] = [];
  const spring = (x = 0): Spring => ({ x, v: 0 });
  function paint(cell: Cell, m?: Mood) {
    if (cell.kind !== "cubo") return;
    if (m) cell.mood = m;
    cell.el.innerHTML = pixel ? pixelCubo(PIX.cubo, cell.mood!) : vectorFace(cell.mood!);
  }
  const make = (kind: Kind, r: number, c: number, w: 1 | 2) => {
    const e = el("div", `sc-cell sc-${kind}`);
    const cell: Cell = { id: cells.length, kind, el: e, home: [r, c], w, r, c, x: spring(), y: spring(), s: spring(1), rot: spring(), pop: null };
    if (kind === "cubo") paint(cell, "smile");
    else if (pixel) e.innerHTML = pixelBlock(PIX[kind], kind);
    cells.push(cell); tower.append(e);
  };
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    if (CUBOS.some(([cr, cc]) => cr === r && cc === c)) make("cubo", r, c, 2);
    else if (!CUBOS.some(([cr, cc]) => cr === r && cc === c - 1)) make(BANDS[r], r, c, 1);
  }
  function regrid() {
    grid = Array.from({ length: ROWS }, () => Array<Cell>(COLS));
    for (const cell of cells) for (let k = 0; k < cell.w; k++) grid[cell.r][cell.c + k] = cell;
  }
  regrid();

  // ---- sizes: the biggest square the stage holds, the tower's padding and gaps from it
  let size = 64, gap = 8, pad = 10, u = 3;
  const step = () => size + gap;
  const slotX = (c: number) => pad + c * step();
  const slotY = (r: number) => pad + r * step();
  function layout() {
    const w = Math.min(stage.clientWidth, 460) - 32, h = stage.clientHeight - 24;
    if (w <= 0 || h <= 0) return;
    // the panel's padding and the gaps scale with the square; the panel's corner is drawn from the squares' (harmonics)
    const fit = (gp: number, pd: number, edge: number) => Math.floor(Math.min((w - 2 * pd - 2 * edge - (COLS - 1) * gp) / COLS, (h - 2 * pd - 2 * edge - (ROWS - 1) * gp) / ROWS));
    if (pixel) {
      // C: everything on Cubo's pixel grid; a square is 21 of them, the gap 2, the padding 3, the window's ring 2
      u = Math.max(2, Math.floor(fit(0, 0, 0) / (PX + 2)));
      while (u > 2 && (COLS * PX + (COLS - 1) * 2 + 6 + 4) * u > w) u--;
      size = PX * u; gap = 2 * u; pad = 3 * u;
      panel.style.setProperty("--u", `${u}px`);
      panel.style.clipPath = stairs(3, u);
      tower.style.clipPath = stairs(2, u);
    } else {
      // A: 16 px squares in 10 px of padding make a 26 px panel; B: 12 px squares, a 3 px line and 9 px of padding, 24
      const own = skin === "a" ? 16 : 12, inner = skin === "a" ? 10 : 9, line = skin === "a" ? 0 : 3;
      gap = skin === "a" ? 10 : 9; pad = inner;
      size = Math.min(92, fit(gap, pad, line));
      const R = own + inner + line;                       // concentric: the squares' corner + everything between
      panel.style.borderRadius = `${R}px`;
      tower.style.setProperty("--cell-r", `${harmonics(R, inner + line, own)}px`);
    }
    tower.style.width = `${2 * pad + COLS * size + (COLS - 1) * gap}px`;
    tower.style.height = `${2 * pad + ROWS * size + (ROWS - 1) * gap}px`;
    tower.style.setProperty("--cell", `${size}px`);
    tower.style.setProperty("--gap", `${gap}px`);
    for (const cell of cells) { cell.x.x = slotX(cell.c); cell.y.x = slotY(cell.r); cell.x.v = cell.y.v = 0; }
    draw(true);
  }
  const sizes = new ResizeObserver(layout);
  sizes.observe(stage);

  // ---- moves
  let moves = 0;
  const showCount = () => (count.innerHTML = pixel ? `MOVES <b>${String(moves).padStart(3, "0")}</b>` : `<b>${String(moves).padStart(3, "0")}</b> moves`);
  showCount();

  type Plan = { ok: boolean; line: Cell[]; to: Map<Cell, [number, number]>; wraps: Cell[]; dx: number; dy: number };
  const uniq = (a: Cell[]) => [...new Set(a.filter(Boolean))];
  // the columns that turn with column i: his two, if a Sr. Cubo stands on its pair; else just i
  const colsOf = (i: number) => {
    const p = i - (i % 2);
    return grid.some((row) => row[p].kind === "cubo") ? [p, p + 1] : [i];
  };
  /** What a move would do: a column (d +1 down, −1 up) or a row (d +1 right, −1 left). Nothing changes yet. */
  function plan(kind: "col" | "row", i: number, d: 1 | -1): Plan {
    const to = new Map<Cell, [number, number]>(), wraps: Cell[] = [];
    if (kind === "col") {
      const cols = colsOf(i);
      const line = uniq(grid.flatMap((row) => cols.map((c) => row[c])));
      const ok = !line.some((p) => p.w === 2 && (p.r + d < 0 || p.r + d >= ROWS));
      for (const p of line) {
        const r = p.r + d;
        if (r < 0 || r >= ROWS) wraps.push(p);
        to.set(p, [(r + ROWS) % ROWS, p.c]);
      }
      return { ok, line, to, wraps, dx: 0, dy: d };
    }
    const line = uniq(grid[i]);
    const cubos = line.filter((p) => p.w === 2);
    const by = cubos.length ? 2 * d : d;                  // his row turns by his width
    const ok = cubos.length < 2 && cubos.every((p) => p.c + by >= 0 && p.c + by + 2 <= COLS);
    for (const p of line) {
      const c = p.c + by;
      if (c < 0 || c >= COLS) wraps.push(p);
      to.set(p, [p.r, (c + COLS) % COLS]);
    }
    return { ok, line, to, wraps, dx: d, dy: 0 };
  }

  function move(kind: "col" | "row", i: number, d: 1 | -1, quiet = false): boolean {
    const pl = plan(kind, i, d);
    if (!pl.ok) { if (!quiet) bonk(pl); return false; }
    const t = performance.now();
    for (const p of pl.line) {
      const [r, c] = pl.to.get(p)!;
      // the ones pushed off the end go on out that way, shrinking, and come back on at the other end
      if (pl.wraps.includes(p)) p.pop = { phase: "out", t0: t, dx: pl.dx, dy: pl.dy, ox: slotX(p.c), oy: slotY(p.r) };
      p.r = r; p.c = c;
      if (p.kind === "cubo") { p.rot.v += (kind === "row" ? d : -d * 0.6) * 90; mood(p, "happy", 700); }   // he leans with it
    }
    regrid();
    if (!quiet) { moves++; showCount(); clack(1, pixel); haptic.select(); }
    kick();
    return true;
  }
  // he's in the way: the line nudges that way and back, and he looks sorry about it
  function bonk(pl: Plan) {
    for (const p of pl.line) {
      p.x.v += pl.dx * 260; p.y.v += pl.dy * 260;
      if (p.kind === "cubo") { mood(p, "sad", 900); p.rot.v -= (pl.dx || pl.dy * 0.6) * 60; }
    }
    clack(0.55, pixel); haptic.error(); kick();
  }
  function mood(cell: Cell, m: Mood, ms: number) { paint(cell, m); cell.moodUntil = performance.now() + ms; }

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
    while (dt > 0) {
      const h = Math.min(dt, 1 / 240); dt -= h;
      for (const cell of cells) {
        if (dragging && dragging.line.includes(cell)) continue;
        let tx = slotX(cell.c), ty = slotY(cell.r), ts = 1, sS = SLIDE, sP = SLIDE;
        const p = cell.pop;
        if (p && p.phase === "out") {
          // out past the end it was pushed off: from its old place, a half-square further on
          tx = p.ox + p.dx * step() * 0.6; ty = p.oy + p.dy * step() * 0.6;
          ts = 0; sS = OUT;
          if (cell.s.x < 0.025 || now - p.t0 > 220) {
            // gone: the same square, at the other end, a half-square out, small, growing in
            cell.x.x = slotX(cell.c) - p.dx * step() * 0.6; cell.y.x = slotY(cell.r) - p.dy * step() * 0.6;
            cell.x.v = cell.y.v = 0; cell.s.x = 0; cell.s.v = 0;
            p.phase = "in"; p.t0 = now;
            clack(1.5, pixel);
          }
        } else if (p && p.phase === "in") {
          sS = POP; sP = POP;
          if (now - p.t0 > 700) cell.pop = null;
        }
        sp(cell.x, tx, sP, h); sp(cell.y, ty, sP, h); sp(cell.s, ts, sS, h); sp(cell.rot, 0, LEAN, h);
        if (cell.kind === "cubo" && cell.moodUntil && now > cell.moodUntil) { cell.moodUntil = 0; paint(cell, "smile"); }
        if (cell.pop || Math.abs(cell.x.x - tx) > 0.3 || Math.abs(cell.y.x - ty) > 0.3 || Math.abs(cell.s.x - ts) > 0.003 ||
          Math.abs(cell.x.v) + Math.abs(cell.y.v) > 2 || Math.abs(cell.s.v) > 0.02 || Math.abs(cell.rot.x) > 0.2 || Math.abs(cell.rot.v) > 2) busy = true;
      }
    }
    if (!busy) for (const cell of cells) { cell.x.x = slotX(cell.c); cell.y.x = slotY(cell.r); cell.s.x = 1; cell.rot.x = 0; cell.x.v = cell.y.v = cell.s.v = cell.rot.v = 0; }
    draw(!busy, now);
    if (busy || dragging || cells.some((c) => c.moodUntil)) raf = requestAnimationFrame(frameTick);
  }
  function draw(force = false, now = performance.now()) {
    // C changes its picture in steps, every 33 ms, snapped to its pixels (and its size in quarters), as Cubo moves
    if (pixel && !force && now - lastDraw < 33) return;
    lastDraw = now;
    for (const cell of cells) {
      let x = cell.x.x, y = cell.y.x, s = Math.max(0, cell.s.x), r = cell.rot.x;
      if (pixel) { x = Math.round(x / u) * u; y = Math.round(y / u) * u; s = Math.round(s * 4) / 4; r = 0; }
      cell.el.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${s}) rotate(${r}deg)`;
      cell.el.style.visibility = s <= 0.03 ? "hidden" : "";
      cell.el.style.zIndex = cell.pop ? "2" : cell.kind === "cubo" ? "1" : "";
    }
  }

  // ---- touch: a tap clacks its column down; a swipe slides its line the way it goes, the line following the finger
  let dragging: null | { axis: "col" | "row"; i: number; line: Cell[]; off: number } = null;
  let down: null | { x: number; y: number; t: number; r: number; c: number; id: number; lx: number; ly: number; lt: number; v: number } = null;
  const at = (e: PointerEvent) => { const b = tower.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
  const cellAt = (x: number, y: number) => ({
    c: Math.max(0, Math.min(COLS - 1, Math.floor((x - pad + gap / 2) / step()))),
    r: Math.max(0, Math.min(ROWS - 1, Math.floor((y - pad + gap / 2) / step()))),
  });
  tower.addEventListener("pointerdown", (e) => {
    if (down) return;
    wake();
    const p = at(e), { r, c } = cellAt(p.x, p.y);
    down = { x: p.x, y: p.y, t: e.timeStamp, r, c, id: e.pointerId, lx: p.x, ly: p.y, lt: e.timeStamp, v: 0 };
    tower.setPointerCapture(e.pointerId);
  });
  tower.addEventListener("pointermove", (e) => {
    if (!down || e.pointerId !== down.id) return;
    const p = at(e), dx = p.x - down.x, dy = p.y - down.y;
    if (!dragging && Math.hypot(dx, dy) > 9) {
      const axis = Math.abs(dy) > Math.abs(dx) ? "col" : "row";
      const i = axis === "col" ? down.c : down.r;
      dragging = { axis, i, line: plan(axis, i, 1).line, off: 0 };
      for (const cell of dragging.line) cell.pop = null;
      haptic.drag();
    }
    if (!dragging) return;
    const g = dragging;
    const d = g.axis === "col" ? dy : dx;
    const dt = Math.max(1, e.timeStamp - down.lt);
    down.v = ((g.axis === "col" ? p.y - down.ly : p.x - down.lx) / dt) * 1000;
    down.lx = p.x; down.ly = p.y; down.lt = e.timeStamp;
    // the line follows, against a little friction, at most a half-square, and the squares that will go round the end
    // shrink; the way Sr. Cubo is in the way, it hardly gives at all
    const pl = plan(g.axis, g.i, d >= 0 ? 1 : -1);
    const max = step() * (pl.ok ? 0.5 : 0.12), off = max * Math.tanh(d / (step() * 0.8));
    g.off = off;
    for (const cell of g.line) {
      if (g.axis === "col") { cell.y.x = slotY(cell.r) + off; cell.x.x = slotX(cell.c); cell.y.v = down.v; }
      else { cell.x.x = slotX(cell.c) + off; cell.y.x = slotY(cell.r); cell.x.v = down.v; }
      cell.s.x = pl.ok && pl.wraps.includes(cell) ? 1 - 0.7 * Math.abs(off) / max : 1; cell.s.v = 0;
    }
    draw(true);
  });
  function up(e: PointerEvent) {
    if (!down || e.pointerId !== down.id) return;
    const g = dragging, v = down.v;
    down = null; dragging = null;
    if (!g) { move("col", cellAt(at(e).x, at(e).y).c, 1); return; }   // a tap: the bottom square pops on top
    const go = Math.abs(g.off) > step() * 0.22 || Math.abs(v) > 500 || (Math.abs(g.off) > step() * 0.08 && !plan(g.axis, g.i, g.off > 0 ? 1 : -1).ok);
    const dir = (Math.abs(g.off) > step() * 0.04 ? Math.sign(g.off) : Math.sign(v)) as 1 | -1;
    if (go && dir) move(g.axis, g.i, dir);
    else kick();                                          // not far enough: back on the springs
  }
  tower.addEventListener("pointerup", up);
  tower.addEventListener("pointercancel", (e) => { if (down && e.pointerId === down.id) { down = null; dragging = null; kick(); } });

  // ---- Mix: a run of clacks, clack clack clack; Reset: every square home, the bands as they were made
  const rnd = mulberry(18122026);
  function randomMove(rng = rnd) {
    for (let tries = 0; tries < 20; tries++) {             // (only moves that can be made: Sr. Cubo has his say)
      const col = rng() < 0.5;
      if (move(col ? "col" : "row", Math.floor(rng() * (col ? COLS : ROWS)), rng() < 0.5 ? 1 : -1, true)) return;
    }
  }
  let mixing = 0;
  mix.addEventListener("click", () => {
    wake(); haptic.select();
    clearTimeout(mixing);
    let left = 18;
    const one = () => { randomMove(Math.random); clack(1, pixel); if (--left > 0) mixing = window.setTimeout(one, 70); };
    one();
    moves = 0; showCount();
  });
  reset.addEventListener("click", () => {
    wake(); haptic.select(); clearTimeout(mixing);
    for (const cell of cells) { [cell.r, cell.c] = cell.home; cell.pop = null; cell.s.v -= 4; if (cell.kind === "cubo") mood(cell, "happy", 800); }
    regrid();
    moves = 0; showCount(); clack(0.8, pixel); kick();
  });

  // ---- he blinks now and then
  const blink = () => {
    const cubos = cells.filter((c) => c.kind === "cubo" && c.mood === "smile" && !c.moodUntil);
    const who = cubos[Math.floor(Math.random() * cubos.length)];
    if (who) { mood(who, "blink", 150); kick(); }
    blinking = window.setTimeout(blink, 1400 + Math.random() * 2200);
  };
  let blinking = window.setTimeout(blink, 1600);

  // the tower starts mixed, the same mix every time (so A, B and C open on the same puzzle)
  for (let k = 0; k < 24; k++) randomMove();
  for (const cell of cells) { cell.pop = null; cell.rot.v = 0; if (cell.kind === "cubo") { cell.moodUntil = 0; paint(cell, "smile"); } }
  layout();

  // taken down whole (the labs' A B C switch lays the tower again in the other look)
  return {
    stop() { sizes.disconnect(); cancelAnimationFrame(raf); raf = 0; clearTimeout(blinking); clearTimeout(mixing); unframe(); },
  };
}
