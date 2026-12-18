// Sr. Cubo's tower (Marcos, 18 Dec: "The puzzle tower thing will move like a 2d Rubik's cube I can clack and the
// bottom most square pops on top, same for the sides, let's put three Sr. Cubos scattered among normal squares on a
// multicolor column"). A tower of squares, four across and five up, in the cubes' colours and pink, with three Sr.
// Cubos among them. A tap moves its line a step toward the edge nearest the finger, the square pushed off one end
// popping back on at the other; a swipe takes hold of a line and moves it as far as the finger goes. The rules of the
// game come later; this is the toy.
//
// Sr. Cubo is two squares wide and one tall, as Cubo's face is (Marcos, 18 Dec: "Sr. Cubo are always 1x2 they block
// his two columns going down or up"):
// - His two columns turn together, and he with them; he never goes round an end himself, a square does. With him in
//   the bottom row his columns don't go down (nor up from the top): he's in the way, and he says so.
// - His row turns a step at a time, as any row (Marcos, 18 Dec: "horizontally I should be able to move one step"), as
//   far as the side he's heading for; the squares come round the ends past him.
// - So two Sr. Cubos can end up at odds, one on columns 1–2 and the other on 2–3: then a column under either takes
//   all three with it (the tower's way of saying "They cannot be at odds with each other or they would block 3 rows
//   in a row").
//
// One element per square, carried: the square that goes off the end shrinks out past it, and the same element grows
// back in at the other end, a touch past full size and back. Every square rides springs (position, size), so a swipe
// hands its speed to them and a clack on top of a clack carries on from where things are.
//
// Three pixel looks over one engine (./skins.ts; Marcos, 18 Dec: "Let's explore abc but with different pixel art
// approaches"): A, an old desktop's window, fine pixels, moving smoothly; B, a dot-matrix device, every pixel an LED;
// C, NERV's MAGI terminal in neon. B and C are screens: they move in steps, snapped to their pixels, the picture
// changing every 33 ms, as Cubo moves in The Cubes.
import { mountVvv } from "../../components/vvv/plain";
import { harmonics } from "../harmonics";
import { haptic } from "../histok/haptic";
import { SKINS, GLOW, type Kind, type Mood, type SkinId } from "./skins";
import { clack, mute, wake } from "./sound";

export type Skin = SkinId;
const COLS = 4, ROWS = 5;
// the tower as it's made, top to bottom: the cubes' five colours and pink (Marcos, 18 Dec: "we could add a figure
// color pink to see if we can have more"; no white: that's Sr. Cubo's), and the three Sr. Cubos (S S, two squares'
// places each)
const MADE: Kind[][] = [
  ["red", "red", "cubo", "cubo"],
  ["orange", "orange", "orange", "orange"],
  ["cubo", "cubo", "yellow", "yellow"],
  ["green", "green", "cubo", "cubo"],
  ["pink", "pink", "blue", "blue"],
];

// springs (stiffness, damping, mass 1): a slide, a shrink out, the pop back in with a touch of overshoot
const SLIDE = [620, 38], OUT = [900, 58], POP = [430, 19];

type Spring = { v: number; x: number };
type Cell = {
  id: number; kind: Kind; el: HTMLElement; home: [number, number];
  w: 1 | 2; r: number; c: number;                       // (w: how many columns it covers; c: its first)
  x: Spring; y: Spring; s: Spring;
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

// C's boxes: each corner cut at 45° (tl, tr, br, bl: how far, in px), as a clip path
function chamfer([a, b, c, d]: [number, number, number, number]) {
  const p = (v: number) => `${v}px`, r = (v: number) => `calc(100% - ${v}px)`;
  return `polygon(${p(a)} 0,${r(b)} 0,100% ${p(b)},100% ${r(c)},${r(c)} 100%,${p(d)} 100%,0 ${r(d)},0 ${p(a)})`;
}

type Chrome = {
  stage: HTMLElement; panel: HTMLElement; tower: HTMLElement;
  mix: HTMLElement; reset: HTMLElement;
  count(n: number): void;
  say(ok: boolean, what: string): void;                  // (C reads out the deliberation; A and B keep quiet)
  edge: { u: number; px: number };                        // what the panel adds round the tower on each side
  fit(u: number, pad: number): void;                      // the panel's corners, once the pixel is known
};

const RADIUS = 28;
const three = (n: number) => String(n).padStart(3, "0");

// ---- A: Desktop. A cream window on a green desktop, ink outlines, hard shadows; the tower in a well.
function desktop(frame: HTMLElement): Chrome {
  const page = el("div", "sc-page"), win = el("div", "sc-win");
  const bar = el("header", "sc-titlebar"), dots = el("span", "sc-dots");
  dots.append(el("i"), el("i"), el("i"));
  bar.append(dots, el("span", "sc-stripes"), el("span", "sc-title", "SR.CUBO"), el("span", "sc-stripes"), el("span", "sc-tag", "TOWER"));
  const stage = el("main", "sc-stage"), panel = el("div", "sc-panel"), tower = el("div", "sc-tower");
  panel.append(tower); stage.append(panel);
  const foot = el("footer", "sc-bar"), mix = el("button", "sc-key sc-key-l", "MIX"), reset = el("button", "sc-key sc-key-r", "RESET");
  const count = el("div", "sc-count");
  foot.append(mix, count, reset);
  win.append(bar, stage, foot); page.append(win); frame.append(page);
  // the window, 14 px in from the frame's sides and foot: its foot's corners are the frame's curve drawn in (28 − 14);
  // its top keeps its own 12 (vvt: the frame has no top curve). The keys sit 10 px inside its 3 px ring
  const WIN_IN = 14, LINE = 3, KEY_IN = 10, KEY_OWN = 6;
  const wr = harmonics(RADIUS, WIN_IN, 12);
  win.style.borderRadius = `12px 12px ${wr}px ${wr}px`;
  const kr = `${harmonics(wr - LINE, KEY_IN, KEY_OWN)}px`, o = `${KEY_OWN}px`;
  mix.style.borderRadius = `${o} ${o} ${o} ${kr}`; reset.style.borderRadius = `${o} ${o} ${kr} ${o}`;
  return {
    stage, panel, tower, mix, reset,
    count: (n) => (count.innerHTML = `MOVES <b>${three(n)}</b>`),
    say() {},
    edge: { u: 0, px: LINE },
    // the well's corner holds the squares' stepped corner (a pixel) out past the tower's padding and its own ring
    fit: (u, pad) => { panel.style.borderRadius = `${Math.round(u + pad + LINE)}px`; },
  };
}

// ---- B: Device. A dot-matrix screen in a white pixel bezel with screws; the keys and the readout in Cube OS.
function device(frame: HTMLElement): Chrome {
  const page = el("div", "sc-page"), head = el("header", "sc-head");
  const snd = el("button", "sc-snd");
  snd.append(el("span", "", "ON"), el("span", "", "OFF"));
  let off = false;
  const showSnd = () => snd.querySelectorAll("span").forEach((s, i) => s.classList.toggle("on", (i === 1) === off));
  snd.addEventListener("click", () => { off = !off; mute(off); showSnd(); haptic.select(); if (!off) { wake(); clack(1, true); } });
  showSnd();
  head.append(el("span", "sc-label", "SR.CUBO"), el("span", "sc-tag", "TOWER 01"), el("span", "sc-fill"), el("span", "sc-tag", "SND"), snd);
  const stage = el("main", "sc-stage"), panel = el("div", "sc-panel"), screen = el("div", "sc-screen"), tower = el("div", "sc-tower");
  for (const k of ["tl", "tr", "br", "bl"]) screen.append(el("span", `sc-screw sc-${k}`));
  screen.append(tower); panel.append(screen); stage.append(panel);
  const foot = el("footer", "sc-bar"), mix = el("button", "sc-key sc-key-l", "MIX"), reset = el("button", "sc-key sc-key-r", "RESET");
  const count = el("div", "sc-count");
  foot.append(mix, count, reset);
  page.append(head, stage, foot); frame.append(page);
  pixelKeys(mix, reset);
  return {
    stage, panel, tower, mix, reset,
    count: (n) => (count.innerHTML = `MOVES <b>${three(n)}</b>`),
    say() {},
    edge: { u: 4, px: 0 },                                // a pixel of bezel, three of dark round the dots
    // concentric stairs: the bezel steps three pixels, the dark inside it two, the dots inside that one
    fit: (u) => { panel.style.clipPath = stairs(3, u); screen.style.clipPath = stairs(2, u); tower.style.clipPath = stairs(1, u); },
  };
}
// the keys at the bar's ends sit in the frame's bottom corners: the corner a key turns to the frame is its curve drawn in
// by the key's distance (20 px from the side, 21 from the foot), in stairs of 4 px; the ring inside steps one less
function pixelKeys(mix: HTMLElement, reset: HTMLElement) {
  const st = Math.round(Math.max(harmonics(RADIUS, 20, 4), harmonics(RADIUS, 21, 4)) / 4);
  mix.style.setProperty("--out", stairs([1, 1, 1, st], 4)); mix.style.setProperty("--in", stairs([0, 0, 0, st - 1], 4));
  reset.style.setProperty("--out", stairs([1, 1, st, 1], 4)); reset.style.setProperty("--in", stairs([0, 0, st - 1, 0], 4));
}

// ---- C: MAGI. Neon on black under scanlines: the link box, the tower in a teal rim, the deliberation and its verdict.
function magiOs(frame: HTMLElement): Chrome {
  const page = el("div", "sc-page"), head = el("header", "sc-head"), link = el("div", "sc-box");
  link.append(el("p", "sc-small", "DIRECT LINK CONNECTION :"), el("p", "sc-big", "SR.CUBO \u2014 TOWER 01"), el("p", "sc-small", "ACCESS MODE : PLAYER"));
  head.append(link);
  const stage = el("main", "sc-stage"), panel = el("div", "sc-panel"), rim = el("div", "sc-rim"), tower = el("div", "sc-tower");
  panel.append(rim, tower); stage.append(panel);
  const row = el("section", "sc-delib"), box = el("div", "sc-box"), motion = el("p", "sc-motion", "MOTION : STANDBY");
  box.append(el("p", "sc-small", "RESULT OF THE DELIBERATION"), motion);
  const kanji = el("div", "sc-kanji", "\u5f85\u6a5f");     // 待機, standing by
  row.append(box, kanji);
  const foot = el("footer", "sc-bar"), mix = el("button", "sc-key sc-key-l", "MIX"), reset = el("button", "sc-key sc-key-r", "RESET");
  const count = el("div", "sc-count");
  foot.append(mix, count, reset);
  page.append(head, stage, row, foot); frame.append(page);
  // the keys' corners in the frame's: cut at 45° by the frame's curve drawn in, the rest by their own 6
  const k = Math.round(Math.max(harmonics(RADIUS, 20, 6), harmonics(RADIUS, 21, 6))), o = 6, i = (v: number) => Math.max(0, v - 1);
  mix.style.setProperty("--out", chamfer([o, o, o, k])); mix.style.setProperty("--in", chamfer([i(o), i(o), i(o), i(k)]));
  reset.style.setProperty("--out", chamfer([o, o, k, o])); reset.style.setProperty("--in", chamfer([i(o), i(o), i(k), i(o)]));
  return {
    stage, panel, tower, mix, reset,
    count: (n) => (count.innerHTML = `CODE : <b>${three(n)}</b>`),
    say(ok, what) {
      motion.textContent = `MOTION : ${what}`;
      kanji.textContent = ok ? "\u627f\u8a8d" : "\u5426\u5b9a";        // 承認 approved, 否定 denied
      kanji.className = `sc-kanji ${ok ? "sc-yes" : "sc-no"}`;
    },
    edge: { u: 0, px: 2 },
    // the rim's corners cut by the squares' stepped corner (a pixel) and the padding round them
    fit: (u, pad) => {
      const c = u + pad;
      rim.style.setProperty("--out", chamfer([c, c, c, c]));
      rim.style.setProperty("--in", chamfer([c - 1, c - 1, c - 1, c - 1]));
    },
  };
}

export function mountTower(host: HTMLElement, skin: Skin): { stop(): void } {
  const look = SKINS[skin];
  const { frame, stop: unframe } = mountVvv(host, { fit: "tall", radius: RADIUS, gutter: 6, className: `sc sc-${skin}` });
  const screen = skin !== "a";                            // B and C are screens: they step
  const ui = skin === "a" ? desktop(frame) : skin === "b" ? device(frame) : magiOs(frame);
  const { stage, tower, mix, reset } = ui;

  // ---- the squares, and the Sr. Cubos (two slots of the grid each)
  const cells: Cell[] = [];
  let grid: Cell[][] = [];
  const spring = (x = 0): Spring => ({ x, v: 0 });
  function paint(cell: Cell, m?: Mood) {
    if (cell.kind !== "cubo") return;
    if (m) cell.mood = m;
    cell.el.innerHTML = look.cubo(cell.mood!);
  }
  const make = (kind: Kind, r: number, c: number, w: 1 | 2) => {
    const e = el("div", `sc-cell sc-${kind}`);
    e.style.color = GLOW[skin][kind];
    const cell: Cell = { id: cells.length, kind, el: e, home: [r, c], w, r, c, x: spring(), y: spring(), s: spring(1), pop: null };
    if (kind === "cubo") paint(cell, "smile");
    else e.innerHTML = look.square(kind);
    cells.push(cell); tower.append(e);
  };
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    if (MADE[r][c] !== "cubo") make(MADE[r][c], r, c, 1);
    else if (MADE[r][c - 1] !== "cubo" || (c > 1 && MADE[r][c - 2] === "cubo")) make("cubo", r, c, 2);
  }
  function regrid() {
    grid = Array.from({ length: ROWS }, () => Array<Cell>(COLS));
    for (const cell of cells) for (let k = 0; k < cell.w; k++) grid[cell.r][cell.c + k] = cell;
  }
  regrid();

  // ---- sizes: everything on the skin's pixel grid (u px a pixel), as big as the stage holds, a square at most 84 px
  let size = 64, gap = 8, pad = 10, u = 3;
  const step = () => size + gap;
  const slotX = (c: number) => pad + c * step();
  const slotY = (r: number) => pad + r * step();
  function layout() {
    const w = Math.min(stage.clientWidth, 460) - 32, h = stage.clientHeight - 24;
    if (w <= 0 || h <= 0) return;
    const W = COLS * look.px + (COLS - 1) * look.gap + 2 * look.pad + 2 * ui.edge.u;
    const H = ROWS * look.px + (ROWS - 1) * look.gap + 2 * look.pad + 2 * ui.edge.u;
    const fit = Math.min(84 / look.px, (w - 2 * ui.edge.px) / W, (h - 2 * ui.edge.px) / H);
    const dpr = window.devicePixelRatio || 1;
    // a screen's dots are whole pixels of the display; the desktop's can fall between them
    u = screen ? Math.max(2, Math.floor(fit)) : Math.max(1, Math.floor(fit * dpr) / dpr);
    size = look.px * u; gap = look.gap * u; pad = look.pad * u;
    tower.style.width = `${2 * pad + COLS * size + (COLS - 1) * gap}px`;
    tower.style.height = `${2 * pad + ROWS * size + (ROWS - 1) * gap}px`;
    frame.style.setProperty("--u", `${u}px`);
    tower.style.setProperty("--cell", `${size}px`);
    tower.style.setProperty("--gap", `${gap}px`);
    ui.fit(u, pad);
    for (const cell of cells) { cell.x.x = slotX(cell.c); cell.y.x = slotY(cell.r); cell.x.v = cell.y.v = 0; }
    draw(true);
  }
  const sizes = new ResizeObserver(layout);
  sizes.observe(stage);

  // ---- moves
  let moves = 0;
  const showCount = () => ui.count(moves);
  showCount();

  type Axis = "col" | "row";
  type Line = { axis: Axis; i: number; cells: Cell[]; n: number; kmin: number; kmax: number; cols: number[] };
  const uniq = (a: Cell[]) => [...new Set(a.filter(Boolean))];
  const mod = (a: number, n: number) => ((a % n) + n) % n;
  // the columns that turn with column i: it, and both of every Sr. Cubo standing on one of them, and so on (two Sr.
  // Cubos at odds, one on columns 1–2 and one on 2–3, take three columns with them)
  function colsOf(i: number) {
    const set = new Set([i]);
    for (let grew = true; grew;) {
      grew = false;
      for (const p of cells) if (p.w === 2 && (set.has(p.c) || set.has(p.c + 1)) && !(set.has(p.c) && set.has(p.c + 1))) { set.add(p.c); set.add(p.c + 1); grew = true; }
    }
    return [...set].sort((a, b) => a - b);
  }
  /** A line and how far it may turn, in steps (kmin..kmax): squares go round the end, Sr. Cubo never does. */
  function lineOf(axis: Axis, i: number): Line {
    let kmin = -99, kmax = 99;
    if (axis === "col") {
      const cols = colsOf(i);
      const line = uniq(grid.flatMap((row) => cols.map((c) => row[c])));
      for (const p of line) if (p.w === 2) { kmin = Math.max(kmin, -p.r); kmax = Math.min(kmax, ROWS - 1 - p.r); }
      return { axis, i, cells: line, n: ROWS, kmin, kmax, cols };
    }
    const line = uniq(grid[i]), cubos = line.filter((p) => p.w === 2);
    if (cubos.length > 1) kmin = kmax = 0;                // two of them fill the row: it can't turn
    for (const p of cubos) { kmin = Math.max(kmin, -p.c); kmax = Math.min(kmax, COLS - 2 - p.c); }
    return { axis, i, cells: line, n: COLS, kmin, kmax, cols: [] };
  }
  // where k steps take each piece of the line (a square round the end if it goes past it)
  function shift(l: Line, k: number) {
    const to = new Map<Cell, [number, number]>(), wraps: Cell[] = [];
    for (const p of l.cells) {
      const raw = (l.axis === "col" ? p.r : p.c) + k;
      if (p.w === 1 && (raw < 0 || raw >= l.n)) wraps.push(p);
      const at = p.w === 2 ? raw : mod(raw, l.n);
      to.set(p, l.axis === "col" ? [at, p.c] : [p.r, at]);
    }
    return { to, wraps };
  }
  const named = (l: Line, k: number) => {
    const times = Math.abs(k) > 1 ? ` \u00d7${Math.abs(k)}` : "";
    if (l.axis === "row") return `SLIDE ROW ${l.i + 1} ${k > 0 ? "\u2192" : "\u2190"}${times}`;
    return `CLACK COL ${l.cols.map((c) => c + 1).join("\u2013")} ${k > 0 ? "\u2193" : "\u2191"}${times}`;
  };

  /** One step, as a tap or Mix makes it: the squares pushed off the end shrink out past it and pop back on. */
  function move(axis: Axis, i: number, d: 1 | -1, quiet = false): boolean {
    const l = lineOf(axis, i);
    if (d < l.kmin || d > l.kmax) { if (!quiet) bonk(l, d); return false; }
    if (!quiet) ui.say(true, named(l, d));
    const { to, wraps } = shift(l, d), t = performance.now(), dx = axis === "row" ? d : 0, dy = axis === "col" ? d : 0;
    for (const p of l.cells) {
      if (wraps.includes(p)) p.pop = { phase: "out", t0: t, dx, dy, ox: slotX(p.c), oy: slotY(p.r) };
      [p.r, p.c] = to.get(p)!;
      if (p.kind === "cubo") mood(p, "happy", 700);
    }
    regrid();
    if (!quiet) { moves++; showCount(); clack(1, screen); haptic.select(); }
    kick();
    return true;
  }
  // he's in the way: the line nudges that way and back, and he looks sorry about it
  function bonk(l: Line, d: number) {
    for (const p of l.cells) {
      if (l.axis === "row") p.x.v += d * 260; else p.y.v += d * 260;
      if (p.kind === "cubo") mood(p, "sad", 900);
    }
    ui.say(false, "DENIED : SR.CUBO");
    clack(0.55, screen); haptic.error(); kick();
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
        if (dragging && dragging.l.cells.includes(cell)) continue;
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
            clack(1.5, screen);
          }
        } else if (p && p.phase === "in") {
          sS = POP; sP = POP;
          if (now - p.t0 > 700) cell.pop = null;
        }
        sp(cell.x, tx, sP, h); sp(cell.y, ty, sP, h); sp(cell.s, ts, sS, h);
        if (cell.kind === "cubo" && cell.moodUntil && now > cell.moodUntil) { cell.moodUntil = 0; paint(cell, "smile"); }
        if (cell.pop || Math.abs(cell.x.x - tx) > 0.3 || Math.abs(cell.y.x - ty) > 0.3 || Math.abs(cell.s.x - ts) > 0.003 ||
          Math.abs(cell.x.v) + Math.abs(cell.y.v) > 2 || Math.abs(cell.s.v) > 0.02) busy = true;
      }
    }
    if (!busy) for (const cell of cells) { cell.x.x = slotX(cell.c); cell.y.x = slotY(cell.r); cell.s.x = 1; cell.x.v = cell.y.v = cell.s.v = 0; }
    draw(!busy, now);
    if (busy || dragging || cells.some((c) => c.moodUntil)) raf = requestAnimationFrame(frameTick);
  }
  function draw(force = false, now = performance.now()) {
    // a screen changes its picture in steps, every 33 ms, snapped to its dots (and its size in quarters), as Cubo moves
    if (screen && !force && now - lastDraw < 33) return;
    lastDraw = now;
    for (const cell of cells) {
      let x = cell.x.x, y = cell.y.x, s = Math.max(0, cell.s.x);
      if (screen) { x = Math.round(x / u) * u; y = Math.round(y / u) * u; s = Math.round(s * 4) / 4; }
      cell.el.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${s})`;
      cell.el.style.visibility = s <= 0.03 ? "hidden" : "";
      cell.el.style.zIndex = cell.pop ? "2" : cell.kind === "cubo" ? "1" : "";
    }
  }

  // ---- touch (Marcos, 18 Dec: "tapping from the left moves one step to the left, tapping to the right … you get the
  // idea, and swiping should allow the user to keep dragging until he let it go to move more than one at the time").
  // A tap moves its line one step toward the tower's edge nearest the finger: near the left, its row goes left; near
  // the foot, its column goes down. A swipe takes hold of its line and the line follows the finger as far as it goes,
  // squares wrapping round the ends as they pass, a clack at every step; let go and it lands on the nearest step (a
  // flick carries it on to the next). Where Sr. Cubo stops it, it gives a little and no more.
  let dragging: null | { l: Line; base: Map<Cell, number>; off: number; d: number; at: number } = null;
  let down: null | { x: number; y: number; id: number; lx: number; ly: number; lt: number; v: number } = null;
  const at = (e: PointerEvent) => { const b = tower.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
  const cellAt = (x: number, y: number) => ({
    c: Math.max(0, Math.min(COLS - 1, Math.floor((x - pad + gap / 2) / step()))),
    r: Math.max(0, Math.min(ROWS - 1, Math.floor((y - pad + gap / 2) / step()))),
  });
  // the line's offset for a finger d px along it: one to one within reach, against a stiff spring past it
  function reach(l: Line, d: number) {
    const lo = l.kmin * step(), hi = l.kmax * step(), give = step() * 0.12;
    if (d > hi) return hi + give * Math.tanh((d - hi) / (step() * 0.8));
    if (d < lo) return lo - give * Math.tanh((lo - d) / (step() * 0.8));
    return d;
  }
  // lay the held line at offset off: a square past an end shrinks out as it goes, and grows in at the other end
  function lay(g: NonNullable<typeof dragging>) {
    const { l, base, off } = g, L = l.n * step(), col = l.axis === "col";
    for (const p of l.cells) {
      let rel = base.get(p)! + off - pad, s = 1;
      if (p.w === 1) {
        rel = mod(rel + step() / 2, L) - step() / 2;
        const out = Math.max(0, -rel, rel - (l.n - 1) * step());
        s = Math.max(0, 1 - (2 * out) / step());
      }
      if (col) { p.y.x = pad + rel; p.x.x = slotX(p.c); } else { p.x.x = pad + rel; p.y.x = slotY(p.r); }
      p.s.x = s; p.s.v = 0;
    }
  }
  tower.addEventListener("pointerdown", (e) => {
    if (down) return;
    wake();
    const p = at(e);
    down = { x: p.x, y: p.y, id: e.pointerId, lx: p.x, ly: p.y, lt: e.timeStamp, v: 0 };
    tower.setPointerCapture(e.pointerId);
  });
  tower.addEventListener("pointermove", (e) => {
    if (!down || e.pointerId !== down.id) return;
    const p = at(e), dx = p.x - down.x, dy = p.y - down.y;
    if (!dragging && Math.hypot(dx, dy) > 9) {
      const axis: Axis = Math.abs(dy) > Math.abs(dx) ? "col" : "row";
      const { r, c } = cellAt(down.x, down.y);
      const l = lineOf(axis, axis === "col" ? c : r);
      const base = new Map(l.cells.map((q) => [q, axis === "col" ? slotY(q.r) : slotX(q.c)] as [Cell, number]));
      for (const q of l.cells) { q.pop = null; q.x.v = q.y.v = 0; }
      dragging = { l, base, off: 0, d: 0, at: 0 };
      haptic.drag();
    }
    if (!dragging) return;
    const g = dragging, col = g.l.axis === "col";
    const dt = Math.max(1, e.timeStamp - down.lt);
    down.v = ((col ? p.y - down.ly : p.x - down.lx) / dt) * 1000;
    down.lx = p.x; down.ly = p.y; down.lt = e.timeStamp;
    g.d = col ? dy : dx;
    g.off = reach(g.l, g.d);
    // a clack at every step the line passes, as a dial clicks
    const k = Math.round(g.off / step());
    if (k !== g.at) { g.at = k; clack(1, screen); haptic.select(); }
    lay(g);
    draw(!screen);
    kick();
  });
  function up(e: PointerEvent) {
    if (!down || e.pointerId !== down.id) return;
    // (a finger that stopped before letting go has no flick left in it)
    const g = dragging, v = e.timeStamp - down.lt > 80 ? 0 : down.v, start = down;
    down = null; dragging = null;
    if (!g) {
      // a tap: its line one step toward the nearest edge
      const b = tower.getBoundingClientRect();
      const fx = start.x / b.width, fy = start.y / b.height, { r, c } = cellAt(start.x, start.y);
      const edge = Math.min(fx, 1 - fx, fy, 1 - fy);
      if (edge === fx) move("row", r, -1);
      else if (edge === 1 - fx) move("row", r, 1);
      else if (edge === fy) move("col", c, -1);
      else move("col", c, 1);
      return;
    }
    // land on the nearest step; a flick carries on to the next one its way
    const raw = g.off / step();
    let k = Math.round(raw);
    if (Math.abs(v) > 450 && Math.sign(v) === Math.sign(raw - k) && Math.abs(raw - k) > 0.12) k += Math.sign(v);
    k = Math.max(g.l.kmin, Math.min(g.l.kmax, k));
    const pushed = g.d > g.l.kmax * step() + step() * 0.08 || g.d < g.l.kmin * step() - step() * 0.08;
    if (k !== g.at) { clack(1, screen); haptic.select(); }
    if (k) {
      const { to } = shift(g.l, k), rest = g.off - k * step(), col = g.l.axis === "col";
      for (const p of g.l.cells) {
        [p.r, p.c] = to.get(p)!;
        // it carries on from where the finger left it, the little that's left of a step, on the springs
        const slot = col ? slotY(p.r) : slotX(p.c), out = p.w === 1 ? Math.max(0, -(slot - pad + rest), slot - pad + rest - (g.l.n - 1) * step()) : 0;
        if (col) { p.y.x = slot + rest; p.y.v = v; } else { p.x.x = slot + rest; p.x.v = v; }
        p.s.x = Math.max(0, 1 - (2 * out) / step());
        if (p.kind === "cubo") mood(p, "happy", 700);
      }
      regrid();
      moves += Math.abs(k); showCount();
      ui.say(true, named(g.l, k));
    }
    if (pushed) {                                          // he was in the way of going further
      for (const p of g.l.cells) if (p.kind === "cubo") mood(p, "sad", 900);
      if (!k) ui.say(false, "DENIED : SR.CUBO");
      clack(0.55, screen); haptic.error();
    }
    kick();
  }
  tower.addEventListener("pointerup", up);
  tower.addEventListener("pointercancel", (e) => {
    if (!down || e.pointerId !== down.id) return;
    down = null;
    if (dragging) for (const p of dragging.l.cells) p.s.x = Math.max(p.s.x, 0);
    dragging = null; kick();
  });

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
    const one = () => { randomMove(Math.random); clack(1, screen); if (--left > 0) mixing = window.setTimeout(one, 70); };
    one();
    moves = 0; showCount(); ui.say(true, "MIX");
  });
  reset.addEventListener("click", () => {
    wake(); haptic.select(); clearTimeout(mixing);
    for (const cell of cells) { [cell.r, cell.c] = cell.home; cell.pop = null; cell.s.v -= 4; if (cell.kind === "cubo") mood(cell, "happy", 800); }
    regrid();
    moves = 0; showCount(); ui.say(true, "RESET"); clack(0.8, screen); kick();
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
  for (const cell of cells) { cell.pop = null; if (cell.kind === "cubo") { cell.moodUntil = 0; paint(cell, "smile"); } }
  layout();

  // taken down whole (the labs' A B C switch lays the tower again in the other look)
  return {
    stop() { sizes.disconnect(); cancelAnimationFrame(raf); raf = 0; clearTimeout(blinking); clearTimeout(mixing); unframe(); },
  };
}
