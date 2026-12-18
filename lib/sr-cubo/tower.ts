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
// the bands, top to bottom, when the tower is made: the cubes' five colours (no white: that's Sr. Cubo's)
const BANDS = ["red", "orange", "yellow", "green", "blue"] as const;
// where the three Sr. Cubos stand in a made tower (row, first column); each takes two squares' places
const CUBOS: [number, number][] = [[0, 2], [2, 0], [3, 2]];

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
    if (CUBOS.some(([cr, cc]) => cr === r && cc === c)) make("cubo", r, c, 2);
    else if (!CUBOS.some(([cr, cc]) => cr === r && cc === c - 1)) make(BANDS[r], r, c, 1);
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
  const named = (kind: "col" | "row", i: number, d: 1 | -1) => {
    if (kind === "row") return `SLIDE ROW ${i + 1} ${d > 0 ? "\u2192" : "\u2190"}`;
    const cols = colsOf(i);
    return `CLACK COL ${cols.map((c) => c + 1).join("\u2013")} ${d > 0 ? "\u2193" : "\u2191"}`;
  };

  function move(kind: "col" | "row", i: number, d: 1 | -1, quiet = false): boolean {
    const pl = plan(kind, i, d);
    if (!pl.ok) { if (!quiet) bonk(pl); return false; }
    if (!quiet) ui.say(true, named(kind, i, d));
    const t = performance.now();
    for (const p of pl.line) {
      const [r, c] = pl.to.get(p)!;
      // the ones pushed off the end go on out that way, shrinking, and come back on at the other end
      if (pl.wraps.includes(p)) p.pop = { phase: "out", t0: t, dx: pl.dx, dy: pl.dy, ox: slotX(p.c), oy: slotY(p.r) };
      p.r = r; p.c = c;
      if (p.kind === "cubo") mood(p, "happy", 700);
    }
    regrid();
    if (!quiet) { moves++; showCount(); clack(1, screen); haptic.select(); }
    kick();
    return true;
  }
  // he's in the way: the line nudges that way and back, and he looks sorry about it
  function bonk(pl: Plan) {
    for (const p of pl.line) {
      p.x.v += pl.dx * 260; p.y.v += pl.dy * 260;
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
    draw(!screen);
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
