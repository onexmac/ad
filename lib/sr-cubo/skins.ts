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

// ---- B: Cubes. Each square a little cube seen from a touch above, built the way Marcos pointed at (18 Dec: "it's
// not like it has gradient, it's a cube"): its top face a lighter tint, a pixel narrower each side; a white line
// where the top meets the front; the front one flat colour; all of it in an outline of its own hue gone dark. Sharp,
// not the reference's blur (18 Dec: "Just because the image is blurry it doesn't mean sr. Cubo has to be … Sharper,
// not as rounded"): straight sides, only the outline's own corner pixel left out. No faces on the squares ("No faces
// for the other cubes"); Sr. Cubo is the same cube, white, in his blue, with Cubo's face low on his front, under a
// top of its own colour ("the upper part isn't part of the front face (it's trying to be a cube)").
type Cube = { o: string; top: string; edge: string; front: string };
const CUBE: Record<Square | "cubo", Cube> = {
  red: { o: "#a3172b", top: "#ff97a1", edge: "#ffffff", front: "#ee3b4e" },
  orange: { o: "#a84600", top: "#ffb878", edge: "#ffffff", front: "#ff7a14" },
  yellow: { o: "#7f8400", top: "#fafca8", edge: "#ffffff", front: "#e6ec34" },
  green: { o: "#0b7d59", top: "#93f2d4", edge: "#ffffff", front: "#2ad3a0" },
  blue: { o: "#1c5fc4", top: "#abd8ff", edge: "#ffffff", front: "#47a6ff" },
  pink: { o: "#a8137a", top: "#ffaee5", edge: "#ffffff", front: "#ff4fc4" },
  cubo: { o: RING, top: "#a9c6f7", edge: "#ffffff", front: "#eef1f8" },
};
function cube(w: number, k: Cube) {
  const r: R[] = [
    [1, 0, w - 2, 1, "o"],                                    // straight sides; only the corner pixel left out
    [0, 1, 1, 10, "o"], [w - 1, 1, 1, 10, "o"],
    [1, 1, 1, 2, "o"], [w - 2, 1, 1, 2, "o"], [2, 1, w - 4, 2, "top"],   // the top face: a pixel narrower each side
    [2, 1, 1, 1, "w"], [w - 3, 1, 1, 1, "w"],                 // its corners catch the light
    [1, 3, w - 2, 1, "edge"],                                 // the edge where it meets the front
    [1, 4, w - 2, 7, "front"],                                // the front, one colour
    [1, 11, w - 2, 1, "o"],
  ];
  return rects(r, { o: k.o, top: k.top, edge: k.edge, front: k.front, w: "#ffffff" });
}
// his face on the front alone (rows 4 to 10), low: the eyes a row under where A has them, the mouth where it was
const lowFace = (m: Mood): R[] =>
  pixFace(m).filter(([, , , , c]) => c !== "face").map(([x, y, w, h, c]) => [x + 2, y + (y < 6 ? 3 : 2), w, h, c] as R);
const B_INK = { ink: "#2b2d3a", mouth: "#d0605a", tongue: "#ff9aa6", blush: "#ffb0bf", tear: "#8fdcff" };
const cubes: Skin = {
  id: "b", px: 12, gap: 1, pad: 2,
  square(kind) { return svg(12, 12, cube(12, CUBE[kind]), true); },
  cubo(m) {
    return svg(25, 12, cube(25, CUBE.cubo) + rects(lowFace(m), B_INK), true);
  },
  // an empty socket at every place, a shade up from the dark well
  ground(cols, rows) {
    const { px, gap, pad } = cubes, W = 2 * pad + cols * px + (cols - 1) * gap, H = 2 * pad + rows * px + (rows - 1) * gap;
    let out = "";
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x = pad + c * (px + gap), y = pad + r * (px + gap);
      out += `<path d="M${x + 1} ${y}h${px - 2}v1h1v${px - 2}h-1v1h-${px - 2}v-1h-1v-${px - 2}h1z" fill="#23242d"/>`;
    }
    return { svg: svg(W, H, out, true), over: 0, under: 0 };
  },
};

export const SKINS: Record<SkinId, Skin> = { a: pixel, b: cubes };
