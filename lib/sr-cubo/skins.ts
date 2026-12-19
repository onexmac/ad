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
/** How far the icon's highlight line drops at its ends, in the icon's pixels. */
export const ICON_DROP = 3;
export function iconSvg(round = false, drop = ICON_DROP, rim = 0, look: { k?: Shades; lit?: boolean; border?: number; shine?: boolean; top?: number } = {}) {
  // (60 across: iOS shows the icon at 180, three of its pixels to one of ours, every one the same size; 64 made them
  // 2.8 wide, some two and some three, and the stairs ragged: Marcos, 19 Dec, "The cube icon looks ragged")
  // The cubo runs to the icon's edges, with no outline and no stairs: its outer curve is vector, iOS's own mask
  // (Marcos, 19 Dec: "remove the outer pixel border of the iOS icon. Let's do that part vector"). The line where the
  // top meets the front is vector too, edge to edge, flat across and bending down a little into each corner, the top in
  // light above it ("curve a little bit the highlight line of the face border so it feels right"; "In vector and all
  // the way"). Only his face is pixels. round: the icon's curve drawn here, for the icons no one masks (icon.png).
  // look (eva01, trying): k his colour (the keys' honey by default); lit: his front lit from inside, as a cubo glows
  // with Cargo on, the top flat and lit (Marcos, 19 Dec: "For the icon can we use sr. Cubo standard color?", "Let's try
  // him lighted")
  // border first, then him: his outline is laid down and he is drawn inside it, his box the icon's drawn in by the
  // border's width and his corners its curve less that width (harmonics), so his top, its line and its light are his
  // own shapes and none of them runs under the outline (Marcos, 19 Dec: "take into account the stroke, don't draw the
  // cubo and then stroke it, stroke goes before and then draw")
  const N = 60, P = 4, k = look.k ?? SHADES.gold, C = +(N * 0.2237).toFixed(3);
  const o = look.border ?? 0, M = N - 2 * o, R = +(C - o).toFixed(3), Y = o + (look.top ?? 4.5);
  const glow = look.lit ? lightOf(k) : null, at = glow ? lightAt(glow.LV, [o, o + 6, N - 1 - o, N - 1 - o], 16, 8) : null;
  // (the line's middle on the old pixel row; each end a quarter of an ellipse, the corner's width across, drop down)
  const line = `M${o} ${Y + drop}A${R} ${drop} 0 0 1 ${o + R} ${Y}H${N - o - R}A${R} ${drop} 0 0 1 ${N - o} ${Y + drop}`;
  let front = `<rect width="${N}" height="${N}" fill="${k.M}"/>`;
  if (at) { front = '<g shape-rendering="crispEdges">'; for (let y = 0; y < N; y++) front += runs(N, y, (x) => at(x, y)); front += "</g>"; }
  let pix = front
    + `<path d="${line}V0H${o}Z" fill="${glow ? glow.top : k.L}"/>`
    + `<path d="${line}" fill="none" stroke="${glow ? "#ffffff" : k.H}" stroke-width="1"/>`;
  // shine (eva01, trying): the light on his edges, as his pixel cube catches it. In its rows 1 to 6 the pixel just
  // inside his outline is white at each top corner, stays white down the side through the line where top meets front,
  // then goes to light and back into the front, while the top's own edge stays light: the corners are where the slab's
  // rounded edge turns toward the light. Drawn here as one white line hugging the inside of his curve, from where the
  // curve starts on top, round it and down each side, fading out below the line, so he reads as a tablet, a slab with
  // rounded edges (Marcos, 19 Dec: "it has to look like a tablet, also the pixel version has like some growing white
  // highlight at the corners")
  if (look.shine) {
    // (one white shape at each top corner, as Marcos drew it, 19 Dec: "All within my sketch, white", "Smooth radius",
    // "Not exactly try to infer what I'm trying to draw". Above the line the corner of the top is white inside a
    // smaller rounded corner of its own, from where his curve starts on top round and straight down to the line; below
    // it the white runs from the line down the side in one smooth fillet to a point, the line joining the two)
    // (Marcos, 19 Dec: "Does these two radiuses match?": they didn't, the fillet was a stretched curve; now it is
    // his own corner again, the same radius, sitting on the line: a true arc from the side up to where it lies flat
    // under the line)
    const sh = glow ? "#ffffff" : k.H, f = (n: number) => +n.toFixed(2), lb = Y + 0.5, cy = lb + R;
    const lineY = (x: number) => Y + drop - drop * Math.sqrt(Math.max(0, 1 - ((x - o - R) / R) ** 2));
    const jx = o + 5.7, mx = (jx + o + R) / 2;
    const corner = (m: number) => {
      const X = (x: number) => f(m < 0 ? N - x : x), sw = m < 0 ? 1 : 0;
      return `M${X(o + R)} ${o}A${R} ${R} 0 0 ${sw} ${X(o)} ${f(o + R)}V${f(cy)}`
        + `A${R} ${R} 0 0 ${1 - sw} ${X(o + R)} ${f(lb)}`
        + `L${X(o + R)} ${f(Y - 0.5)}L${X(mx)} ${f(lineY(mx) - 0.5)}L${X(jx)} ${f(lineY(jx) - 0.5)}V${f(o + 6)}`
        + `C${X(jx)} ${f(o + 2.5)} ${X(jx + 3)} ${f(o + 0.2)} ${X(o + R)} ${o}Z`;
    };
    pix += `<path d="${corner(1)}${corner(-1)}" fill="${sh}"/>`;
  }
  // (his face flat: the ink alone, no light cheeks under his eyes that read as shading: Marcos, 19 Dec, "Still has the
  // app icon with the face with shadows")
  // (with his own top, his face sits on his front, not on the whole tile: its core, a touch above the middle, on the
  // front's middle, from under the line to his foot, in whole pixels; the face as drawn spans 34 to 46. Marcos, 19
  // Dec: "Is his face where he ought to be after the front face measure?")
  const fy = look.top === undefined ? 0 : 2 * Math.round(((Y + 0.5 + N - o) / 2 - 1 - 40) / 2);
  pix += '<g shape-rendering="crispEdges">'
    + rects(lowFace("happy", N - 2 * P, N - 2 * P, 2).filter(([, , , , c]) => c !== "blush" && c !== "tear"), { ink: k.D, mouth: k.D, tongue: k.D }, P, P + fy) + "</g>";
  // rim: a hairline of his honey at the very edge, all round, for the icon iOS puts on a home screen. iOS 26 takes the
  // colour at a web icon's edge for its background and lifts every other shape off it as glass, with a bevel and a
  // shadow; with one colour all round the edge it finds nothing to lift and draws the icon as it is. Its own mask hides
  // most of the line. (Marcos, 19 Dec: "Why did you put a shadow on the icon face?", "Don't change the face. I just need
  // the shadow to be gone")
  if (rim) pix += `<rect x="${rim / 2}" y="${rim / 2}" width="${N - rim}" height="${N - rim}" fill="none" stroke="${glow ? glow.top : k.M}" stroke-width="${rim}"/>`;
  // border (eva01, trying): his outline round him, as the title screen draws him, in his dark: the whole icon his dark,
  // then him on it in his own box (above). One colour all round the edge, as iOS 26 needs (rim, above). (Marcos, 19
  // Dec: "Also can we have the border?", "Vector border")
  if (o) {
    pix = `<rect width="${N}" height="${N}" fill="${k.D}"/><clipPath id="sc-icon-b"><rect x="${o}" y="${o}" width="${M}" height="${M}" rx="${R}"/></clipPath>`
      + `<g clip-path="url(#sc-icon-b)">${pix}</g>`;
  }
  const body = round ? `<clipPath id="sc-icon-r"><rect width="${N}" height="${N}" rx="${C}"/></clipPath><g clip-path="url(#sc-icon-r)">${pix}</g>` : pix;
  return svg(N, N, body, false).replace("<svg ", `<svg xmlns="http://www.w3.org/2000/svg" `);
}

/** Flip, as a cubo (Marcos, 19 Dec: "instead of the flip button a cubo, on tap the boards flip and the cubo gets upside
 * down"): a standard cubo, one place tall and two across, in the keys' honey, drawn as the game draws one, its face in
 * its dark. Turned upside down by the page, not redrawn. */
export function flipCuboSvg(m: Mood = "smile") {
  const W = span(2, 16), k = SHADES.gold;
  return svg(W, 18, cube(W, k) + rects(lowFace(m, W), { ink: k.D, mouth: k.D, tongue: k.L, blush: k.L, tear: k.H }), true);
}

/** A key drawn as one of the game's blocks (Marcos, 19 Dec: "On/off is a single button in the ui, use our block visual
 * approach but for the buttons, on lighter, off dark"): the cube w pixels wide, in honey when on, in the wells' dark
 * when off; menu.ts writes the word on its front. */
export const KEY_OFF: Shades = { D: "#0e0d12", M: "#2c2a33", L: "#3d3a46", H: "#57535f" };
export function blockKeySvg(w: number, on: boolean) {
  return svg(w, 18, cube(w, on ? SHADES.gold : KEY_OFF), true);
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
    // (Marcos, 19 Dec: the square sun one pixel lower, one pixel off the mountain's right)
    [11, 7, 2, 2, "sun"],
    [5, 9, 2, 1, "hill"], [4, 10, 4, 1, "hill"], [4, 11, 5, 1, "hill"], [10, 11, 2, 1, "hill"],
    [3, 12, 10, 1, "hill"], [3, 13, 10, 2, "hill"],
  ];
  return svg(16, 18, cube(16, k) + rects(art.filter(([, , w, h]) => w && h), { sun: k.H, hill: k.D }), true);
}
