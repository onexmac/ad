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
 * Sr. Cubo's app icon: one whole cubo in the keys' honey, laughing (Marcos, 19 Dec: "Let's change the iOS icon let's
 * have it be a whole cubo"), filling the icon to its edges, its outline the icon's own corner drawn in pixels (Marcos,
 * 19 Dec: "iOS icon has to follow in pixel form the apple radius"). 60 pixels square, three of the phone's to each
 * at its 180. iOS rounds the icon at about 22.37 % of its side; the cubo stands P pixels in from the edges (Marcos, 19 Dec:
 * "a little more padding between cubo and the borders of the iOS icon, keep the curves tho"), its corner the icon's
 * drawn in by that gap (harmonics: the same centre, R − P), its rows running out to that curve, its stairs the
 * outline, its bevels following them in.
 */
export function iconSvg() {
  // (60 across: iOS shows the icon at 180, three of its pixels to one of ours, every one the same size; 64 made them
  // 2.8 wide, some two and some three, and the stairs ragged: Marcos, 19 Dec, "The cube icon looks ragged")
  const N = 60, P = 4, R = N * 0.2237 - P + 0.6, k = SHADES.gold, tone = tones(k) as Record<string, string>;
  const inMask = (x: number, y: number) => {
    if (x < P || y < P || x >= N - P || y >= N - P) return false;
    const cx = Math.min(Math.max(x + 0.5, P + R), N - P - R), cy = Math.min(Math.max(y + 0.5, P + R), N - P - R);
    return Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= R - 0.5;
  };
  // each row as a cube's (the readout's, its flat front stretched to the height), laid between that row's ends on the
  // curve: its edge pixels at the ends, without the cube's own little cut corners, which the curve takes over
  const ROWS = [...ROWS_B.slice(0, 7), ...Array.from({ length: N - 2 * P - 18 + 9 }, () => ROWS_B[7]), ...ROWS_B.slice(16)];
  const pad = Array.from({ length: P }, () => ["", "", ""]);
  const grid = [...pad, ...ROWS, ...pad].map(([l, m, r], y) => {
    if (y < P || y >= N - P) return ".".repeat(N);
    let xl = 0; while (xl < N && !inMask(xl, y)) xl++;
    // (along the curve, only the outline: the bevels' little lights there left stray pixels in the stairs)
    const curved = xl > P, xr = N - 1 - xl, L = curved ? "D" : l.replace(/^\.+/, ""), Rr = curved ? "D" : r.replace(/\.+$/, "");
    return ".".repeat(xl) + L + m.repeat(Math.max(0, xr - xl + 1 - L.length - Rr.length)) + Rr + ".".repeat(xl);
  });
  // a pixel with the outside next to it (past the curve or the icon's edge) is the outline, so the stairs are drawn
  const out = (x: number, y: number) => !inMask(x, y) || grid[y][x] === ".";
  let body = `<rect width="${N}" height="${N}" fill="#15161c"/>`;
  for (let y = 0; y < N; y++) body += runs(N, y, (x) => {
    if (out(x, y)) return "";
    const edge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => out(x + dx, y + dy));
    return tone[edge ? "D" : grid[y][x]];
  });
  body += rects(lowFace("happy", N - 2 * P, N - 2 * P, 2), { ink: k.D, mouth: k.D, tongue: k.L, blush: k.L, tear: k.H }, P, P);
  return svg(N, N, body, true).replace("<svg ", `<svg xmlns="http://www.w3.org/2000/svg" `);
}

/** Flip, as a cubo (Marcos, 19 Dec: "instead of the flip button a cubo, on tap the boards flip and the cubo gets upside
 * down"): a standard cubo, one place tall and two across, in the keys' honey, drawn as the game draws one, its face in
 * its dark. Turned upside down by the page, not redrawn. */
export function flipCuboSvg(m: Mood = "smile") {
  const W = span(2, 16), k = SHADES.gold;
  return svg(W, 18, cube(W, k) + rects(lowFace(m, W), { ink: k.D, mouth: k.D, tongue: k.L, blush: k.L, tear: k.H }), true);
}

/** The photos cube (Marcos, 19 Dec: "a single cube (like the ones that are packages, but with a mountain and a sun
 * small as icon so it looks like the photo gallery icon"): a package cube in blue, sky, its front a little picture:
 * the sun up right in honey, a white-capped mountain in green rising from the foot. */
export function photoCubeSvg() {
  // the picture in the cube's own blues (Marcos, 19 Dec: "the mountain and the sun on blueish tones, to match the cube")
  const k = SHADES.blue;
  const art: R[] = [
    // traced from the photos icon Marcos sent (19 Dec, after cones and snow that weren't it: "No, why is it so hard for
    // you?"): a round sun high on the right, a wide rounded hill on the left and a lower one on the right, a notch
    // between them, on one flat foot
    // (a curve this small takes in-between pixels: the sun's corners and the hills' shoulders half way to the sky)
    [11, 6, 1, 1, "sun"], [10, 7, 3, 1, "sun"], [11, 8, 1, 1, "sun"],
    [10, 6, 1, 1, "sunE"], [12, 6, 1, 1, "sunE"], [10, 8, 1, 1, "sunE"], [12, 8, 1, 1, "sunE"],
    [5, 9, 2, 1, "hill"], [4, 9, 1, 1, "edge"], [7, 9, 1, 1, "edge"], [4, 10, 4, 1, "hill"], [8, 10, 1, 1, "edge"],
    [3, 11, 1, 1, "edge"], [4, 11, 5, 1, "hill"], [10, 11, 2, 1, "hill"], [12, 11, 1, 1, "edge"],
    [3, 12, 10, 1, "hill"], [13, 12, 1, 1, "edge"], [3, 13, 11, 2, "hill"],
  ];
  return svg(16, 18, cube(16, k) + rects(art.filter(([, , w, h]) => w && h), { sun: k.H, sunE: k.L, hill: k.D, edge: "#2f80df" }), true);
}

// ---- the driver (Marcos, 18 Dec: "a square cubo with a trucker hat"; the cap went on 19 Dec: "Mmm let's remove the
// cap"; then he went honey: "Let's make one of the same color as the flip button and put it there (a classic in game
// cubo)"): a cubo two places by two, as the cubos Sr. Cubo makes are, in the keys' honey, his face in its dark; orange
// once he gets anxious and red, blipping lit as a cubo glows, when time is pressing ("he blips like illuminated but in
// red when the time is pressing, when he starts to get tense he just gets orange"); seen as every cube is, a little from above, its top a face of
// its own; every pose is its own pixels, never a blurred scale. His faces are redrawn from the Weave sheet (18 Dec);
// looking about, his eyes stay the plain squares and the whole face goes where he looks (Marcos, 19 Dec: "it has to
// be just the standard square eyes but face moving to the sides as implying to look around").
export type DriverFace = "sleep" | "smile" | "blink" | "happy" | "confused" | "anxious" | "tense";
// his picture: room round the cube for his squash and hop, and his z's over him; under his foot, room for his glow.
// He's a standard cubo, one place tall and two across, as Sr. Cubo is (Marcos, 19 Dec: "1x2 like a standard cubo").
export const DRIVER = { w: 46, h: 38, cube: 34, cubeH: 18, foot: 3 };
export type DriverTone = "gold" | "orange" | "red";
// his faces, on a box 24 across centred on his front (Weave, 18 Dec, redrawn short for a cube one place tall): ink is
// his dark, as a cubo's; the eyes always on the box's rows 2 and 3, so they sit where a cubo's do
const SWEAT: R[] = [[22, 0, 1, 1, "sweat"], [21, 1, 2, 2, "sweat"], [22, 3, 1, 1, "sweat"]];
const driverFace = (f: DriverFace): R[] => {
  switch (f) {
    case "sleep": return [ink(3, 2), ink(4, 3, 2, 1), ink(6, 2), ink(17, 2), ink(18, 3, 2, 1), ink(20, 2), ink(11, 5, 2, 1), ink(10, 6, 4, 1)];
    case "smile": return [ink(4, 2, 2, 2), ink(18, 2, 2, 2), ink(9, 5), ink(14, 5), ink(10, 6, 4, 1)];
    case "blink": return [ink(4, 3, 2, 1), ink(18, 3, 2, 1), ink(9, 5), ink(14, 5), ink(10, 6, 4, 1)];
    case "happy": return [ink(3, 3), ink(4, 2, 2, 1), ink(6, 3), ink(17, 3), ink(18, 2, 2, 1), ink(20, 3),
      ink(9, 5, 6, 1), ink(10, 6, 4, 1), [11, 6, 2, 1, "tongue"], [0, 5, 2, 1, "blush"], [22, 5, 2, 1, "blush"]];
    case "confused": return [ink(3, 1), ink(4, 0, 2, 1), ink(6, 1), ink(4, 2, 2, 2), ink(17, 2, 2, 1), ink(19, 3, 2, 1), ink(17, 4, 4, 1),
      ink(8, 7), ink(9, 6), ink(10, 7), ink(11, 6), ink(12, 7), ink(13, 6), ink(14, 7), ink(15, 6)];
    case "anxious": return [ink(4, 2, 2, 2), ink(18, 2, 2, 2), ink(10, 6, 4, 1), ...SWEAT];
    case "tense": return [ink(3, 0, 2, 1), ink(5, 1, 2, 1), ink(19, 0, 2, 1), ink(17, 1, 2, 1), ink(4, 2, 2, 2), ink(18, 2, 2, 2),
      ink(6, 5, 12, 1), ink(5, 6), [6, 6, 12, 1, "tooth"], ink(9, 6), ink(12, 6), ink(15, 6), ink(18, 6), ink(6, 7, 12, 1), ...SWEAT];
  }
};
export type DriverPose = {
  face: DriverFace;
  squash?: number;                                      // his cube (never his face) + wider and shorter, − taller and narrower, pixels a side
  hop?: number;                                         // all of him up off the floor, pixels
  sway?: number;                                        // all of him over to a side, pixels
  lean?: number; rise?: number;                         // his face over to a side, and up, on his front, pixels
  tone?: DriverTone;                                    // his colour: honey, orange (anxious), red (tense)
  glow?: boolean;                                       // lit, as a cubo glows
};
/** The driver in a pose, as one picture of DRIVER.w × DRIVER.h. */
export function driverSvg(p: DriverPose) {
  // (one place tall, he squashes gently: a pixel out a side for every two, half that down, never below 14 tall)
  const { w: W, h: H } = DRIVER, sq = Math.round(p.squash ?? 0), cw = DRIVER.cube + sq, ch = Math.max(14, DRIVER.cubeH - Math.round(sq / 2));
  const hop = Math.round(p.hop ?? 0), lean = Math.round(p.lean ?? 0), rise = Math.round(p.rise ?? 0);
  const left = Math.round((W - cw) / 2) + Math.round(p.sway ?? 0), top = H - DRIVER.foot - ch - hop;
  const k = SHADES[p.tone ?? "gold"];
  const grid: string[] = new Array(W * H).fill("");
  const put = (x: number, y: number, c: string) => { if (x >= 0 && y >= 0 && x < W && y < H) grid[y * W + x] = c; };
  const tone = tones(k) as Record<string, string>;
  if (!p.glow) cubeChars(cw, ch, false).forEach((row, y) => { for (let x = 0; x < cw; x++) if (row[x] !== ".") { put(left + x, top + y, tone[row[x]]); } });
  // his face: its box 24 across in the middle of his front, its eyes where a cubo's are (two thirds down, a touch up),
  // moved where he looks, never off his front
  // (his face in his colour's dark, as a cubo's; his tongue and blush in its light, or its mid when he's lit)
  const pal: Record<string, string> = { ink: k.D, mouth: k.D, tongue: p.glow ? k.M : k.L, blush: p.glow ? k.M : k.L, tooth: "#ffffff", sweat: SWEAT_C };
  const fx = left + Math.max(3, Math.min(cw - 27, Math.floor((cw - 24) / 2) + lean)), fy = top + Math.max(5, Math.round((ch * 2) / 3) - 5 - rise);
  for (const [x, y, w, h, c] of driverFace(p.face)) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(fx + x + i, fy + y + j, pal[c] ?? c);
  // (lit as a cubo in the game is: Marcos, 19 Dec, "Now is too reddish, dude like the cubos from game")
  let body = p.glow ? `<g transform="translate(${left} ${top})">${glowCube(cw, ch, k)}</g>` : "";
  for (let y = 0; y < H; y++) body += runs(W, y, (x) => grid[y * W + x]);
  return svg(W, H, body, true);
}
const SWEAT_C = "#93caff";
