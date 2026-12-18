// Sr. Cubo's look: little pixel cubes on black (Marcos, 18 Dec: "Remove abc. Let's keep working only on b"; the
// desktop window in chunky pixels, look A, left the tree then: it's in git history before this change).
//
// The look only draws: a square of a colour, Sr. Cubo in a mood, and what stands behind the tower (empty sockets), as SVG on its own grid (px a square, gap between, pad round the tower). Moving them is the tower's.
// Colours: the cubes' hues for Marcos's eyes (no purple, green clear of yellow and orange): orange a tad stronger,
// green a tad tealish, red a true red, pink a real pink, clear of red on the blue side (Marcos, 18 Dec: "let's try
// the pink be more pink").
import { FACES } from "../axis-cube/cubo.js";

export type Mood = "smile" | "blink" | "happy" | "sad";
export type Kind = "red" | "orange" | "yellow" | "green" | "blue" | "pink" | "cubo";
export type Square = Exclude<Kind, "cubo">;
type R = [number, number, number, number, string];

export type Skin = {
  px: number; gap: number; pad: number;                  // a square, the gap, the tower's padding, in its pixels
  py?: number;                                           // a place's height, when it isn't square
  belt?: boolean;                                        // each row on a belt that rolls with it
  square(kind: Square): string;
  cubo(m: Mood, glow?: boolean): string;
  // a cubo Sr. Cubo made: w × h places of one colour, his face on it
  block(kind: Square | "cubo", w: number, h: number, m: Mood, glow?: boolean): string;
  // a crate the truck comes with: a place nothing fills
  crate(): string;
  // what stands behind the tower, reaching `over` pixels above it and `under` below it
  ground(cols: number, rows: number): { svg: string; over: number; under: number };
};

const svg = (w: number, h: number, body: string, crisp: boolean) =>
  `<svg viewBox="0 0 ${w} ${h}"${crisp ? ' shape-rendering="crispEdges"' : ""} aria-hidden="true">${body}</svg>`;
const rects = (rs: R[], pal: Record<string, string>, dx = 0, dy = 0) =>
  rs.map(([x, y, w, h, c]) => `<rect x="${x + dx}" y="${y + dy}" width="${w}" height="${h}" fill="${pal[c] ?? c}"/>`).join("");

// ---- his faces in pixels: Cubo's (lib/axis-cube/cubo.js), on his face block of 21 × 10, and a sad one
const ink = (x: number, y: number, w = 1, h = 1): R => [x, y, w, h, "ink"];
const SAD: R[] = [ink(3, 4, 3, 1), ink(4, 5), ink(15, 4, 3, 1), ink(16, 5), ink(9, 6, 3, 1), ink(8, 7), ink(12, 7),
  [1, 6, 2, 2, "blush"], [18, 6, 2, 2, "blush"]];
const pixFace = (m: Mood): R[] => (m === "sad" ? SAD : ((FACES as unknown as Record<string, R[]>)[m] ?? []));

// ---- B: Cubes. Read pixel by pixel off the cube Marcos sent (18 Dec: "Do a pixel readout and decide on 4 shades of
// the same color to paint it"): its four greys 120 / 187 / 215 / 250 are four shades of one hue: dark (the outline,
// and Sr. Cubo's face), mid (the front), light (the top, the bevels), hi (the edge and the glints). The readout is
// 16 × 18, and so is each cube here, row for row ("Your blocks are smaller, or your lines thicker … to match the pixel
// size you had to make it bigger"): folded down to 12 its one-pixel lines had weighed a third more.
// Rows, left to right, the middle pixel stretched to the cube's width: . nothing, D dark, M mid, L light, H hi.
const ROWS_B = [
  ["..D", "D", "D.."],
  [".DH", "L", "HD."],
  ["DLL", "L", "LLD"],
  ["DHL", "L", "LHD"],
  ["DHH", "H", "HHD"],   // the edge where the top meets the front
  ["DHL", "M", "LHD"],
  ["DLM", "M", "MLD"],
  ...Array.from({ length: 9 }, () => ["DMM", "M", "MMD"]),
  ["DDM", "M", "MDD"],
  [".DD", "D", "DD."],
];
export type Shades = { D: string; M: string; L: string; H: string };
// mid is the hue's own colour; the others keep the readout's steps from it (dark ~0.64 of mid, light 1.15, hi 1.34)
export const SHADES: Record<Square | "cubo" | "crate" | "gold", Shades> = {
  red: { D: "#a3172b", M: "#ee3b4e", L: "#ff8c97", H: "#ffd3d8" },
  orange: { D: "#a84600", M: "#ff7a14", L: "#ffad66", H: "#ffe1c4" },
  yellow: { D: "#7f8400", M: "#d9e02a", L: "#f2f67a", H: "#fdfed2" },
  green: { D: "#0b7d59", M: "#2ad3a0", L: "#7de9c8", H: "#cff8ea" },
  blue: { D: "#1c5fc4", M: "#47a6ff", L: "#93caff", H: "#d6ebff" },
  pink: { D: "#a8137a", M: "#ff4fc4", L: "#ff9ade", H: "#ffd8f2" },
  cubo: { D: "#56709f", M: "#e0e7f4", L: "#eff3fa", H: "#ffffff" },   // (a tad lighter, Marcos, 18 Dec)
  crate: { D: "#3a3d4e", M: "#7d8296", L: "#a4a9bb", H: "#d3d6e0" },  // (a crate in the truck: grey, no colour's)
  gold: { D: "#7a4b0c", M: "#f6c453", L: "#fde6a6", H: "#ffffff" },   // (points rising: the keys' honey)
};
// a square's front is a little envelope, its flaps folded in (Marcos, 18 Dec: "the not sr. Cubo lets have a fold like a
// car board package"; "No the crest stays clean is at the front"; then, drawing it on a square: "Like a cute envelop
// subtle but the box crests has to cast some shadow and have Somme highlight soft"). The upper flap comes down from
// the front's top corners to a point at its middle; its edge catches a soft light and casts a soft shadow on the side
// flaps under it. The lower flap's creases rise from the foot's corners and go under the point, fainter. The top
// stays clean; Sr. Cubo has no fold. As drawn for a front 16 across: h light, c shadow, s faint crease.
const FLAP: [number, number][] = [[2, 6], [3, 7], [4, 8], [5, 9], [6, 10], [7, 11]];          // its left edge, top down
const FOLD: [number, number, "c" | "s" | "h"][] = [
  ...FLAP.flatMap(([x, y]) => [[x, y, "h"], [15 - x, y, "h"]] as [number, number, "h"][]),   // the flap's edge, lit
  ...FLAP.map(([x, y]) => [x, y + 1, "c"] as [number, number, "c"]),                          // its shadow just under
  ...FLAP.map(([x, y]) => [15 - x, y + 1, "c"] as [number, number, "c"]),
  [2, 15, "s"], [3, 14, "s"], [4, 13, "s"], [5, 12, "s"],                                     // the lower flap's creases
  [13, 15, "s"], [12, 14, "s"], [11, 13, "s"], [10, 12, "s"],
];
const mix = (a: string, b: string, t: number) => "#" + [1, 3, 5].map((i) => {
  const x = parseInt(a.slice(i, i + 2), 16), y = parseInt(b.slice(i, i + 2), 16);
  return Math.round(x + (y - x) * t).toString(16).padStart(2, "0");
}).join("");
// a cube's rows, w pixels across and h down: the readout's, its middle pixel stretched across, its front row down
const cubeRows = (w: number, h: number) =>
  [...ROWS_B.slice(0, 7), ...Array.from({ length: 9 + h - 18 }, () => ROWS_B[7]), ...ROWS_B.slice(16)].map(([l, m, r]) => l + m.repeat(w - 6) + r);
// a cube w pixels across and h down (18 a place): the readout's rows, its flat front stretched to the height
const tones = (k: Shades) => ({ ...k, c: mix(k.M, k.D, 0.38), s: mix(k.M, k.D, 0.28), h: mix(k.M, k.L, 0.5) });
// its rows as letters (. D M L H, and the fold's c s h; on a cube wider than a place, the fold in its middle)
const cubeChars = (w: number, h: number, fold: boolean) => cubeRows(w, h).map((row0, y) => {
  let row = row0;
  const dx = Math.floor((w - 16) / 2);
  if (fold) for (const [fx, fy, f] of FOLD) if (fy === y) row = row.slice(0, fx + dx) + f + row.slice(fx + dx + 1);
  return row;
});
function cube(w: number, k: Shades, fold = false, h = 18) {
  const tone = tones(k);
  let out = "";
  cubeChars(w, h, fold).forEach((row, y) => {
    for (let x = 0; x < w;) {
      const ch = row[x]; let n = 1;
      while (row[x + n] === ch) n++;
      if (ch !== ".") out += `<rect x="${x}" y="${y}" width="${n}" height="1" fill="${tone[ch as keyof typeof tone]}"/>`;
      x += n;
    }
  });
  return out;
}
// his face (Cubo's, lib/axis-cube/cubo.js) in his own four shades, low on the front as on the readout: eyes on rows
// 9 and 10 of 18 as on the readout, the mouth under them, centred across his two places
const CUBO_FACE = { ink: SHADES.cubo.D, mouth: SHADES.cubo.D, tongue: SHADES.cubo.L, blush: SHADES.cubo.L, tear: SHADES.cubo.H };
// the face sits low: its middle two thirds of the way down the cube, whatever the cube's size (Marcos, 18 Dec: "Face
// like to sit at 2/3 always lower from it's container cube"); the middle is the smile's (its ink on rows 3 to 7 of
// its block), so a blink or a grin doesn't move it
const FACE_MID = 5.5;
// (on a cube one place across, standing, 21 is wider than its 16: the eyes come in three each side, over the mouth's
// ends, and the blush goes)
const lowFace = (m: Mood, w: number, h = 18, k = 1): R[] => placeFace(pixFace(m), w, h, k);
const placeFace = (face: R[], w: number, h = 18, k = 1): R[] => {
  const dy = Math.round((h * 2) / 3 - FACE_MID * k), narrow = w < 21;
  return face.filter(([, , , , c]) => c !== "face" && !(narrow && c === "blush"))
    .map(([x, y, fw, fh, c]) => [narrow && y < 6 ? (x + fw / 2 < 10.5 ? x + 3 : x - 3) : x, y, fw, fh, c] as R)
    .map(([x, y, fw, fh, c]) => [x * k + Math.floor((w - 21 * k) / 2), y * k + dy, fw * k, fh * k, c] as R);
};
// a cubo glowing (Cargo on, it fits; Marcos, 18 Dec, on an electric blue cube: "a bit of pixel glow outside to make it
// glow, colors become brighter pixel gradient inside from almost white to the og color but brighter, it gotta feel like
// it's really glowing"; then "Gradient is the dithered approach and light of the cubes come from the center, like they
// have a lightbulb in there"; "more light than color … gradient should start after some rounded block of light (that
// way the borders all have a similar gradient, the bigger the cubo the brighter it'll look"): the outline in its own
// colour; inside, a rounded block of near white light, and from its edge out to the rim four steps to its own colour,
// each dithered into the next (a 4 × 4 ordered dither), on the front only; the top is another face ("the upper part is
// the 3d equivalent of another face so no gradient there"), flat in the first step, its edges white; round it three
// rings of that colour, fainter outward, round at the corners
const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
// the light white with a hint of its colour, out to the top face's own tint at the rim, no deeper (Marcos, 18 Dec:
// "a better hue of the light so it stays white but with a hint of the color … the farthest point of color should be
// the same as the top face")
const lightOf = (k: Shades) => {
  const light = mix("#ffffff", k.M, 0.08), top = mix("#ffffff", k.M, 0.32);
  return { top, bright: mix(k.M, "#ffffff", 0.18), LV: [0, 0.25, 0.5, 0.75, 1].map((t) => mix(light, top, t)) };
};
/** The light's colour at a pixel of a face from fx0, fy0 to fx1, fy1: a rounded block of it inset edge from every
 * side, and the steps out to the rim, dithered. */
function lightAt(LV: string[], f: [number, number, number, number], edge: number, rc: number) {
  const [fx0, fy0, fx1, fy1] = f, mx = (fx0 + fx1) / 2, my = (fy0 + fy1) / 2;
  const x0 = Math.min(fx0 + edge + rc, mx), x1 = Math.max(fx1 - edge - rc, mx);
  const y0 = Math.min(fy0 + edge + rc, my), y1 = Math.max(fy1 - edge - rc, my);
  return (px: number, py: number) => {
    const t = Math.min(1, Math.max(0, Math.hypot(Math.max(x0 - px, 0, px - x1), Math.max(y0 - py, 0, py - y1)) - rc) / edge);
    const L = t * (LV.length - 1), base = Math.min(LV.length - 2, Math.floor(L));
    return LV[(L - base) * 16 > BAYER[py % 4][px % 4] + 0.5 ? base + 1 : base];
  };
}
/** Three rings of a colour round a box W × H, a pixel each, fainter outward, round at the corners. */
function ringsRound(W: number, H: number, colour: string) {
  const ALPHA = [0.9, 0.8, 0.5, 0.25];
  let out = "";
  for (let y = -3; y < H + 3; y++) for (let x = -3; x < W + 3;) {
    const ring = (px: number) => {
      const dx = Math.max(0, -px, px - (W - 1)), dy = Math.max(0, -y, y - (H - 1));
      return dx || dy ? Math.ceil(Math.hypot(dx, dy) - 0.2) : 0;
    };
    const d = ring(x);
    let m = 1;
    while (x + m < W + 3 && ring(x + m) === d) m++;
    if (d >= 1 && d <= 3) out += `<rect x="${x}" y="${y}" width="${m}" height="1" fill="${colour}" fill-opacity="${ALPHA[d]}"/>`;
    x += m;
  }
  return out;
}
const runs = (W: number, y: number, col: (x: number) => string) => {
  let out = "";
  for (let x = 0; x < W;) {
    const c = col(x);
    let n = 1;
    while (x + n < W && col(x + n) === c) n++;
    if (c) out += `<rect x="${x}" y="${y}" width="${n}" height="1" fill="${c}"/>`;
    x += n;
  }
  return out;
};
function glowCube(W: number, H: number, k: Shades) {
  const { top, bright, LV } = lightOf(k);
  // the light on the front only, rows 5 to H − 2 (the top is another face, flat); its edge five pixels deep, the same
  // on every side and every cubo, so a bigger cubo holds more light and looks brighter
  const FY0 = 5, at = lightAt(LV, [1, FY0, W - 2, H - 2], 5, 3);
  let out = "";
  cubeRows(W, H).forEach((row, y) => {
    out += runs(W, y, (px) => {
      const ch = row[px];
      if (ch === ".") return "";
      if (ch === "D") return k.M;
      if (y < FY0) return ch === "H" ? "#ffffff" : top;     // the top: flat, lit, its edge white
      return at(px, y);
    });
  });
  let rings = ringsRound(W, H, bright);
  // and the cube's own cut corners, which would show the dark between the places, lit as the first ring
  for (const [x, y] of [[0, 0], [1, 0], [W - 2, 0], [W - 1, 0], [0, 1], [W - 1, 1], [0, H - 1], [W - 1, H - 1]])
    rings += `<rect x="${x}" y="${y}" width="1" height="1" fill="${bright}" fill-opacity="0.9"/>`;
  return `<g class="sc-glow">${rings}</g>` + out;
}
/** A key lit as the cubos glow (Marcos, 18 Dec: "the pressed state should copy what we develop for the cubos"): for a
 * key W × H pixels, its corners cut in stairs of tl, tr, br, bl, its fill inside the outline, as a picture for CSS,
 * and the rings round its shape, 3 pixels out, so a cut corner glows along its stairs. */
export function glowKey(W: number, H: number, k: Shades, cut: [number, number, number, number] = [1, 1, 1, 1]) {
  const { bright, LV } = lightOf(k), fw = W - 2, fh = H - 2, at = lightAt(LV, [0, 0, fw - 1, fh - 1], 3, 2);
  let fill = "";
  for (let y = 0; y < fh; y++) fill += runs(fw, y, (x) => at(x, y));
  const url = (w: number, h: number, body: string, vb = `0 0 ${w} ${h}`) =>
    `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='${vb}' shape-rendering='crispEdges'>${body}</svg>`)}")`;
  const [a, b, c, d] = cut;
  const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H &&
    x + y >= a && (W - 1 - x) + y >= b && (W - 1 - x) + (H - 1 - y) >= c && x + (H - 1 - y) >= d;
  const ALPHA = [0, 0.8, 0.5, 0.25];
  const ringAt = (x: number, y: number) => {
    if (inside(x, y)) return 0;
    let best = 9;
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++)
      if (inside(x + dx, y + dy)) best = Math.min(best, Math.ceil(Math.hypot(dx, dy) - 0.2));
    return best <= 3 ? best : 0;
  };
  let rings = "";
  for (let y = -3; y < H + 3; y++) for (let x = -3; x < W + 3;) {
    const r = ringAt(x, y);
    let n = 1;
    while (x + n < W + 3 && ringAt(x + n, y) === r) n++;
    if (r) rings += `<rect x='${x}' y='${y}' width='${n}' height='1' fill='${bright}' fill-opacity='${ALPHA[r]}'/>`;
    x += n;
  }
  return { fill: url(fw, fh, fill), rings: url(W + 6, H + 6, rings, `-3 -3 ${W + 6} ${H + 6}`) };
}
// a place across and down, in the look's pixels (the gap between places included)
const span = (n: number, px: number) => n * px + (n - 1) * 2;
const cubes: Skin = {
  px: 16, py: 18, gap: 2, pad: 2, belt: true,      // (two apart, so the belts show between them)
  square(kind) { return svg(16, 18, cube(16, SHADES[kind], true), true); },
  cubo(m, glow = false) {
    // (glowing, Cargo on: he is a cubo too, the smallest, one by two, and loads as one)
    return svg(33, 18, (glow ? glowCube(33, 18, SHADES.cubo) : cube(33, SHADES.cubo)) + rects(lowFace(m, 33), CUBO_FACE), true);
  },
  block(kind, w, h, m, glow = false) {
    // his face on the colour, in its own dark and light; twice the size on a cubo three across and two down or more
    const W = span(w, 16), H = span(h, 18), k = SHADES[kind], big = w >= 3 && h >= 2 ? 2 : 1;
    const pal = { ink: k.D, mouth: k.D, tongue: glow ? k.M : k.L, blush: glow ? k.L : k.L, tear: k.H };
    return svg(W, H, (glow ? glowCube(W, H, k) : cube(W, k, false, H)) + rects(lowFace(m, W, H, big), pal), true);
  },
  crate() { return svg(16, 18, cube(16, SHADES.crate, true), true); },
  // behind the tower: nothing drawn here; the tower lays a belt under each row (tower.css, .sc-belt)
  ground(cols, rows) {
    const { px, gap, pad } = cubes, py = cubes.py!, W = 2 * pad + cols * px + (cols - 1) * gap, H = 2 * pad + rows * py + (rows - 1) * gap;
    return { svg: svg(W, H, "", true), over: 0, under: 0 };
  },
};

export const LOOK = cubes;

/**
 * Sr. Cubo's app icon (Marcos, 18 Dec: "a sr. Cubo with the 😆 face and the blocks as iOS icon (mind the corners
 * radius that ought to be reflected on the pixels of the corner blocks)"): 64 pixels square, each a sixteenth of the
 * 1024 icon. Three rows of three places on their belts, Sr. Cubo across two of the middle row and a cube beside him, the two stretched out to a narrower margin,
 * with the face he makes when he's dragged ("I'm talking about the expression it makes when you drag it": happy, ^ ▽
 * ^, blushing), all whole, in the middle of the icon. iOS rounds the icon at about 22.37 % of its side; any block the
 * rounding cuts is drawn whole up to it: its pixels past the curve gone, and its outline running along the curve in
 * stairs, so the corner blocks wear the icon's own corner.
 */
export function iconSvg() {
  const N = 64, R = N * 0.2237 + 0.6;                   // (a touch inside iOS's own curve, so it never cuts the outline)
  const inMask = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= N || y >= N) return false;
    const cx = Math.min(Math.max(x + 0.5, R), N - R), cy = Math.min(Math.max(y + 0.5, R), N - R);
    return Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= R - 0.5;
  };
  // three places by three, whole (Marcos, 18 Dec: "as whole as possible, not cropped like your first try. Sr. Cubo
  // can be to one side and one block to the other so like a 3x3"), in the middle of the icon
  const COLS = [6, 24, 42], ROWS_Y = [3, 23, 43];
  type B = { x: number; y: number; w: number; k: Shades; fold: boolean };
  const S = SHADES, blocks: B[] = [];
  const kinds: (Square | null)[][] = [["pink", "yellow", "blue"], [null, null, null], ["orange", "blue", "green"]];
  ROWS_Y.forEach((y, r) => COLS.forEach((x, c) => { const k = kinds[r][c]; if (k) blocks.push({ x, y, w: 16, k: S[k], fold: true }); }));
  // the middle row cheats out to the sides (Marcos: "push cubo to the left and make the red box longer so it stretches
  // and extends itself to the same outer margin as cubo"): Sr. Cubo pushed left to the top and bottom rows' margin, the
  // red cube stretched right to the same margin
  const M = 3;
  blocks.push({ x: M, y: 23, w: 34, k: S.cubo, fold: false });
  blocks.push({ x: M + 34 + 2, y: 23, w: N - 2 * M - 34 - 2, k: S.red, fold: true });
  // the ground: the well, a belt under each row
  let body = `<rect width="${N}" height="${N}" fill="#15161c"/>`;
  for (const y of ROWS_Y) body += `<rect x="0" y="${y - 1}" width="${N}" height="20" fill="#22232b"/><rect x="0" y="${y - 1}" width="${N}" height="1" fill="#34364a"/><rect x="0" y="${y + 18}" width="${N}" height="1" fill="#121318"/>`;
  for (const b of blocks) {
    const rows = cubeChars(b.w, 18, b.fold), tone = tones(b.k) as Record<string, string>;
    const own = (x: number, y: number) => y >= 0 && y < 18 && x >= 0 && x < b.w && rows[y][x] !== "." && inMask(b.x + x, b.y + y);
    rows.forEach((row, y) => {
      let line = "";
      for (let x = 0; x < b.w; x++) {
        if (!own(x, y)) { line += "."; continue; }
        // a pixel on the cut (one of its sides gone to the curve or the icon's edge) is the outline
        const cut = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => {
          const nx = x + dx, ny = y + dy;
          return ny >= 0 && ny < 18 && nx >= 0 && nx < b.w && rows[ny][nx] !== "." && !inMask(b.x + nx, b.y + ny);
        });
        line += cut ? "D" : row[x];
      }
      for (let x = 0; x < b.w;) {
        const ch = line[x]; let n = 1;
        while (line[x + n] === ch) n++;
        if (ch !== ".") body += `<rect x="${b.x + x}" y="${b.y + y}" width="${n}" height="1" fill="${tone[ch]}"/>`;
        x += n;
      }
    });
  }
  // his face where the game puts it (lowFace, on his 33 across: half a pixel left, as 21 can't centre on 34)
  body += rects(lowFace("happy", 33), CUBO_FACE, M, 23);
  return svg(N, N, body, true).replace("<svg ", `<svg xmlns="http://www.w3.org/2000/svg" `);
}

// ---- the driver (Marcos, 18 Dec: "a square cubo with a trucker hat (red with front white not the visor that one
// red)"): a cubo two places by two in Sr. Cubo's white, his cap on top, red with a white front and a red visor, and
// his face low on his front as every cubo's. He sleeps while all goes as it should, wakes when Cargo is on, is happy
// when a cubo comes in, confused and shaking his head at a ship with nothing in it, anxious as time gets short,
// looking left, up and right, and 😬 when it's nearly gone (./driver.ts runs him).
export type DriverFace = "sleep" | "smile" | "blink" | "happy" | "confused" | "anxious" | "tense";
export const DRIVER = { w: 34, h: 46, cube: 8 };          // his picture; the cube under the cap from row 8
const SWEAT = "#93caff";
const sweat: R[] = [[20, 0, 1, 1, "sweat"], [19, 1, 2, 2, "sweat"]];
const DRIVER_FACES: Record<Exclude<DriverFace, "anxious">, R[]> = {
  // asleep: eyes shut in two little curves, his mouth a little open
  sleep: [ink(3, 4), ink(4, 5, 2, 1), ink(6, 4), ink(14, 4), ink(15, 5, 2, 1), ink(17, 4), ink(9, 7, 3, 1)],
  smile: pixFace("smile"), blink: pixFace("blink"), happy: pixFace("happy"),
  // confused: one eye wide under a raised brow, the other squinting, his mouth a wiggle
  confused: [ink(3, 0, 3, 1), ink(4, 2, 2, 2), ink(15, 3, 2, 1), ink(8, 7), ink(9, 6), ink(10, 7), ink(11, 6), ink(12, 7)],
  // 😬: eyes wide, brows up, his teeth clenched in a wide box, a drop of sweat
  tense: [ink(3, 0, 3, 1), ink(15, 0, 3, 1), ink(4, 2, 2, 2), ink(15, 2, 2, 2),
    ink(6, 5, 9, 1), ink(6, 9, 9, 1), ink(5, 6, 1, 3), ink(15, 6, 1, 3),
    [6, 6, 9, 1, "tooth"], [6, 8, 9, 1, "tooth"], ink(6, 7, 9, 1), ink(9, 6), ink(12, 6), ink(9, 8), ink(12, 8), ...sweat],
};
// anxious: worried brows, a tight little mouth, a drop of sweat, his eyes on where he looks (−1 0 left, 0 −1 up, 1 0
// right, 0 0 ahead)
const anxious = (dx: number, dy: number): R[] => [ink(3, 1, 2, 1), ink(5, 0), ink(15, 0), ink(16, 1, 2, 1),
  ink(4 + dx, 3 + dy, 2, 2), ink(15 + dx, 3 + dy, 2, 2), ink(9, 7, 3, 1), ...sweat];
// his cap, row by row on his 34 across: a domed crown, its outline dark red, its front a white panel, a light on its
// left; the visor under it, wider, bowed down in its middle, lit along its top and dark along its foot
function cap() {
  const R0 = SHADES.red, W = DRIVER.w;
  const CROWN = [[11, 22], [8, 25], [7, 26], [6, 27], [5, 28], [5, 28], [5, 28], [5, 28], [5, 28], [5, 28]];
  const PANEL = [null, [13, 20], [11, 22], [10, 23], [9, 24], [9, 24], [9, 24], [9, 24], [9, 24], [9, 24]];
  const VISOR = [[3, 30], [2, 31], [2, 31], [6, 27]];       // rows 10 to 13
  const crown = (x: number, y: number) => y >= 0 && y < CROWN.length && x >= CROWN[y][0] && x <= CROWN[y][1];
  const at = (x: number, y: number): string => {
    if (y >= 10) {
      const [x0, x1] = VISOR[y - 10];
      if (x < x0 || x > x1) return "";
      if (y === 13 || y === 12 && (x < 6 || x > 27) || x === x0 || x === x1) return R0.D;
      return y === 10 ? R0.L : R0.M;
    }
    if (!crown(x, y)) return "";
    if ([[1, 0], [-1, 0], [0, -1]].some(([dx, dy]) => !crown(x + dx, y + dy))) return R0.D;
    const pn = PANEL[y];
    if (pn && x >= pn[0] && x <= pn[1]) return y === 9 ? SHADES.cubo.L : "#ffffff";
    if ((y === 1 && x <= 11) || (y === 2 && x <= 9) || (y === 3 && x === 7)) return R0.L;
    return R0.M;
  };
  let out = "";
  for (let y = 0; y <= 13; y++) out += runs(W, y, (x) => at(x, y));
  return out;
}
export function driverSvg(f: DriverFace, look: [number, number] = [0, 0]) {
  const { w, h, cube: top } = DRIVER, ch = h - top;
  const face = f === "anxious" ? anxious(look[0], look[1]) : DRIVER_FACES[f];
  const pal = { ...CUBO_FACE, tooth: "#ffffff", sweat: SWEAT };
  return svg(w, h, `<g transform="translate(0 ${top})">${cube(w, SHADES.cubo, false, ch)}${rects(placeFace(face, w, ch), pal)}</g>` + cap(), true);
}
