// Sr. Cubo's two looks, both pixel art (Marcos, 18 Dec: "Remove a, … c is now b and redo it again, check careful the
// design of the ref I gave you"):
//
//   A  Pixel: an old desktop's window in one size of chunky pixel, the window and its letters too. A square is 12 of
//      them; Sr. Cubo is Cubo's own pixel face (21 × 10) in a block of 25 × 12. Empty sockets in the well mark every
//      place, so a line in the hand shows how far it has gone.
//   B  Cubes: each square a little pixel cube (a lighter top face, a white edge, a flat front, an outline of its own
//      hue), packed as tight as A, on black.
//
// A skin only draws: a square of a colour, Sr. Cubo in a mood, and what stands behind the tower (empty sockets), as SVG on its own grid (px a square, gap between, pad round the tower). Moving them is the tower's.
// Colours: the cubes' hues for Marcos's eyes (no purple, green clear of yellow and orange): orange a tad stronger,
// green a tad tealish, red a true red, pink a real pink, clear of red on the blue side (Marcos, 18 Dec: "let's try
// the pink be more pink").
import { FACES, blockRects } from "../axis-cube/cubo.js";

export type Mood = "smile" | "blink" | "happy" | "sad";
export type Kind = "red" | "orange" | "yellow" | "green" | "blue" | "pink" | "cubo";
export type SkinId = "a" | "b";
type Square = Exclude<Kind, "cubo">;
type R = [number, number, number, number, string];

export type Skin = {
  id: SkinId;
  px: number; gap: number; pad: number;                  // a square, the gap, the tower's padding, in its pixels
  py?: number;                                           // a place's height, when it isn't square
  belt?: boolean;                                        // each row on a belt that rolls with it (B)
  square(kind: Square): string;
  cubo(m: Mood): string;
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

const INK = "#1d1d1b", RING = "#5b8fe6";
// ---- A: Pixel. Each square an ink ring in stairs, its pastel, a glint and a shaded foot.
const PASTEL: Record<Square, string> = { red: "#ff6672", orange: "#ff9640", yellow: "#eef68a", green: "#55d8b8", blue: "#8cc6ff", pink: "#ff7fd0" };
const SHADE: Record<Square, string> = { red: "#e2444f", orange: "#e8741d", yellow: "#c9d356", green: "#2fb592", blue: "#5ea4ea", pink: "#e64fb3" };
const B_FACE = { ring: RING, face: "#fffdf6", shine: "#ffffff", ink: INK, mouth: "#d0605a", tongue: "#ff9aa6", blush: "#ffb0bf", tear: "#8fdcff" };
const pixel: Skin = {
  id: "a", px: 12, gap: 1, pad: 2,
  square(kind) {
    const r = [...(blockRects(12, 12, kind, true) as R[]), [2, 10, 8, 1, "shade"], [1, 9, 1, 1, "shade"], [10, 9, 1, 1, "shade"]] as R[];
    return svg(12, 12, rects(r, { ring: INK, [kind]: PASTEL[kind], shine: "#ffffff", shade: SHADE[kind] }), true);
  },
  cubo(m) {
    return svg(25, 12, rects(blockRects(25, 12, "face", true) as R[], B_FACE) + rects(pixFace(m), B_FACE, 2, 1), true);
  },
  // an empty socket at every place: the well's colour a shade down, in the squares' stairs
  ground(cols, rows) {
    const { px, gap, pad } = pixel, W = 2 * pad + cols * px + (cols - 1) * gap, H = 2 * pad + rows * px + (rows - 1) * gap;
    let out = "";
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x = pad + c * (px + gap), y = pad + r * (px + gap);
      out += `<path d="M${x + 1} ${y}h${px - 2}v1h1v${px - 2}h-1v1h-${px - 2}v-1h-1v-${px - 2}h1z" fill="#e2d2a8"/><rect x="${x + 1}" y="${y + 1}" width="${px - 2}" height="1" fill="#d6c494"/>`;
    }
    return { svg: svg(W, H, out, true), over: 0, under: 0 };
  },
};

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
export const SHADES: Record<Square | "cubo", Shades> = {
  red: { D: "#a3172b", M: "#ee3b4e", L: "#ff8c97", H: "#ffd3d8" },
  orange: { D: "#a84600", M: "#ff7a14", L: "#ffad66", H: "#ffe1c4" },
  yellow: { D: "#7f8400", M: "#d9e02a", L: "#f2f67a", H: "#fdfed2" },
  green: { D: "#0b7d59", M: "#2ad3a0", L: "#7de9c8", H: "#cff8ea" },
  blue: { D: "#1c5fc4", M: "#47a6ff", L: "#93caff", H: "#d6ebff" },
  pink: { D: "#a8137a", M: "#ff4fc4", L: "#ff9ade", H: "#ffd8f2" },
  cubo: { D: "#56709f", M: "#e0e7f4", L: "#eff3fa", H: "#ffffff" },   // (a tad lighter, Marcos, 18 Dec)
};
// a square's front is a cardboard box's end, its flaps folded in (Marcos, 18 Dec: "the not sr. Cubo lets have a fold
// like a car board package"; then, drawing it: "No the crest stays clean is at the front"; then: "upper fret wraps above
// the lower, … a softer tone and a small highlight color and shadow (hints of both)"). The upper flap comes down from
// the front's top corners and laps over the lower one: its lip catches a hint of light, and casts a hint of shadow on
// the lower flap, whose creases run up from the foot's corners and go under it. The creases are a softer tone, between
// the mid and the dark; the top stays clean; Sr. Cubo has no fold. As drawn for a front 16 across.
// c crease, s shadow, h highlight
const FOLD: [number, number, "c" | "s" | "h"][] = [
  [3, 6, "c"], [4, 7, "c"], [4, 8, "c"], [5, 9, "c"], [5, 10, "c"],                 // the upper flap's edges
  [12, 6, "c"], [11, 7, "c"], [11, 8, "c"], [10, 9, "c"], [10, 10, "c"],
  [5, 11, "h"], [6, 11, "h"], [7, 11, "h"], [8, 11, "h"], [9, 11, "h"], [10, 11, "h"],   // its cut edge, in the light
  [5, 12, "c"], [6, 12, "c"], [7, 12, "c"], [8, 12, "c"], [9, 12, "c"], [10, 12, "c"],   // its shadow on the lower
  [6, 13, "s"], [7, 13, "s"], [8, 13, "s"], [9, 13, "s"],
  [4, 13, "c"], [3, 14, "c"], [3, 15, "c"], [11, 13, "c"], [12, 14, "c"], [12, 15, "c"], // the lower flap's, going under
];
const mix = (a: string, b: string, t: number) => "#" + [1, 3, 5].map((i) => {
  const x = parseInt(a.slice(i, i + 2), 16), y = parseInt(b.slice(i, i + 2), 16);
  return Math.round(x + (y - x) * t).toString(16).padStart(2, "0");
}).join("");
function cube(w: number, k: Shades, fold = false) {
  const tone = { ...k, c: mix(k.M, k.D, 0.45), s: mix(k.M, k.D, 0.16), h: mix(k.M, k.L, 0.45) };
  let out = "";
  ROWS_B.forEach(([l, m, r], y) => {
    let row = l + m.repeat(w - 6) + r;
    if (fold) for (const [fx, fy, f] of FOLD) if (fy === y) row = row.slice(0, fx) + f + row.slice(fx + 1);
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
const lowFace = (m: Mood, w: number): R[] =>
  pixFace(m).filter(([, , , , c]) => c !== "face").map(([x, y, fw, h, c]) => [x + (w - 21) / 2, y + 6, fw, h, c] as R);
const cubes: Skin = {
  id: "b", px: 16, py: 18, gap: 2, pad: 2, belt: true,      // (two apart, so the belts show between them)
  square(kind) { return svg(16, 18, cube(16, SHADES[kind], true), true); },
  cubo(m) {
    return svg(33, 18, cube(33, SHADES.cubo) + rects(lowFace(m, 33), CUBO_FACE), true);
  },
  // behind the tower: nothing drawn here; the tower lays a belt under each row (tower.css, .sc-belt)
  ground(cols, rows) {
    const { px, gap, pad } = cubes, py = cubes.py!, W = 2 * pad + cols * px + (cols - 1) * gap, H = 2 * pad + rows * py + (rows - 1) * gap;
    return { svg: svg(W, H, "", true), over: 0, under: 0 };
  },
};

export const SKINS: Record<SkinId, Skin> = { a: pixel, b: cubes };
