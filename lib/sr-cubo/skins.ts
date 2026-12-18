// Sr. Cubo's three looks (Marcos, 18 Dec: "B should be a A version but with the ui in pixel art as well, all pixel
// (same size pixels (chunky ones). A will be no pixel, smooth vector cubes on the character and the ui. And c
// something like this image", the Chunks' title screen):
//
//   A  Vector: an old desktop's window, drawn smooth. Pastel squares in ink outlines with hard offset shadows, Sr.
//      Cubo's face as a vector, placed as in Cubo's own (eyes low and far apart, a small mouth between).
//   B  Pixel: A again, every bit of it in one size of chunky pixel, the window and its letters too. A square is 12
//      of them; Sr. Cubo is Cubo's own pixel face (21 × 10) in a block of 25 × 12.
//   C  Chunks: glossy pixel jelly-cubes with a light lid and a dark outline, standing in golden lanes that spell CUBO
//      in big letters, on black.
//
// A skin only draws: a square of a colour, Sr. Cubo in a mood, and for C the lanes behind the tower, as SVG on its own
// grid (px a square, gap between, pad round the tower). Moving them is the tower's (./tower.ts).
// Colours: the cubes' hues for Marcos's eyes (no purple, green clear of yellow and orange): orange a tad stronger,
// green a tad tealish, red a true red so pink keeps clear of it on the blue side (Marcos, 18 Dec).
import { FACES, blockRects } from "../axis-cube/cubo.js";
import { textRects } from "./pixfont";

export type Mood = "smile" | "blink" | "happy" | "sad";
export type Kind = "red" | "orange" | "yellow" | "green" | "blue" | "pink" | "cubo";
export type SkinId = "a" | "b" | "c";
type Square = Exclude<Kind, "cubo">;
type R = [number, number, number, number, string];

export type Skin = {
  id: SkinId;
  pixel: boolean;                                         // drawn on a grid of whole pixels that it moves on in steps
  px: number; gap: number; pad: number;                  // a square, the gap, the tower's padding, in its units
  square(kind: Square): string;
  cubo(m: Mood): string;
  ground?(cols: number, rows: number): string;           // what stands behind the tower (C's lanes)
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

// ---- A: Vector. The face as in Marcos's pictures of him (18 Dec): eyes at 60% of his height and a quarter in from
// each side, the mouth under and between them; blushing only when he's sorry. On a face of 200 × 100.
const MOUTH = '<path d="M74 68 Q100 88 126 68" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>';
const V: Record<Mood, string> = {
  smile: '<circle cx="54" cy="60" r="6.5" fill="currentColor"/><circle cx="146" cy="60" r="6.5" fill="currentColor"/>' + MOUTH,
  blink: '<path d="M46 61 H62 M138 61 H154" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>' + MOUTH,
  happy: '<path d="M46 63 Q54 52 62 63 M138 63 Q146 52 154 63" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>' +
    '<path d="M74 72 H126 Q124 90 100 90 Q76 90 74 72 Z" fill="#d0605a" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/>',
  sad: '<ellipse cx="38" cy="73" rx="13" ry="8" fill="#ffb0bf"/><ellipse cx="162" cy="73" rx="13" ry="8" fill="#ffb0bf"/>' +
    '<path d="M47 58 H62 A7.5 7.5 0 0 1 47 58 Z M138 58 H153 A7.5 7.5 0 0 1 138 58 Z" fill="currentColor"/>' +
    '<path d="M89 79 Q100 72 111 79" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round"/>',
};
const PASTEL: Record<Square, string> = { red: "#ff6672", orange: "#ff9640", yellow: "#eef68a", green: "#55d8b8", blue: "#8cc6ff", pink: "#ffa3da" };
const INK = "#1d1d1b", RING = "#5b8fe6";
const vector: Skin = {
  id: "a", pixel: false, px: 20, gap: 2, pad: 3,
  square(kind) {
    return svg(20, 20, `<rect x="2.2" y="2.2" width="17.8" height="17.8" rx="4.6" fill="${INK}"/>` +
      `<rect x="0.9" y="0.9" width="17.4" height="17.4" rx="4" fill="${PASTEL[kind]}" stroke="${INK}" stroke-width="1.8"/>` +
      '<path d="M4.4 9.4 V4.8 Q4.4 4.4 4.8 4.4 H10.4" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.6" stroke-linecap="round"/>', false);
  },
  cubo(m) {
    return svg(42, 20, `<rect x="2.2" y="2.2" width="39.8" height="17.8" rx="4.6" fill="${INK}"/>` +
      `<rect x="0.9" y="0.9" width="39.4" height="17.4" rx="4" fill="#fffdf6" stroke="${INK}" stroke-width="1.8"/>` +
      `<rect x="3.2" y="3.2" width="34.8" height="12.8" rx="2.2" fill="none" stroke="${RING}" stroke-width="1.6"/>` +
      `<svg x="3.2" y="3.2" width="34.8" height="12.8" viewBox="0 10 200 80" color="${INK}">${V[m]}</svg>`, false);
  },
};

// ---- B: Pixel. A in chunky pixels: each square an ink ring in stairs, its pastel, a glint and a shaded foot.
const SHADE: Record<Square, string> = { red: "#e2444f", orange: "#e8741d", yellow: "#c9d356", green: "#2fb592", blue: "#5ea4ea", pink: "#ef7cc0" };
const B_FACE = { ring: RING, face: "#fffdf6", shine: "#ffffff", ink: INK, mouth: "#d0605a", tongue: "#ff9aa6", blush: "#ffb0bf", tear: "#8fdcff" };
const pixel: Skin = {
  id: "b", pixel: true, px: 12, gap: 1, pad: 2,
  square(kind) {
    const r = [...(blockRects(12, 12, kind, true) as R[]), [2, 10, 8, 1, "shade"], [1, 9, 1, 1, "shade"], [10, 9, 1, 1, "shade"]] as R[];
    return svg(12, 12, rects(r, { ring: INK, [kind]: PASTEL[kind], shine: "#ffffff", shade: SHADE[kind] }), true);
  },
  cubo(m) {
    return svg(25, 12, rects(blockRects(25, 12, "face", true) as R[], B_FACE) + rects(pixFace(m), B_FACE, 2, 1), true);
  },
};

// ---- C: Chunks. A jelly cube: dark outline in stairs, a light lid over its body, a shaded foot, a glint on the lid.
type Jelly = { o: string; b: string; l: string; d: string; h: string };
const JELLY: Record<Square | "cubo", Jelly> = {
  red: { o: "#5e0c1a", b: "#ef3b4d", l: "#ff8590", d: "#b41f33", h: "#ffd2d6" },
  orange: { o: "#5e2500", b: "#ff7a14", l: "#ffae62", d: "#c95200", h: "#ffe2c4" },
  yellow: { o: "#4d4a00", b: "#eaf03a", l: "#f8fb9a", d: "#b8bd12", h: "#fdffe0" },
  green: { o: "#073f30", b: "#2ad3a0", l: "#82f0cc", d: "#12a277", h: "#dcfff2" },
  blue: { o: "#0f366e", b: "#47a6ff", l: "#9dd2ff", d: "#2274d4", h: "#e4f3ff" },
  pink: { o: "#651447", b: "#ff78c6", l: "#ffb6e1", d: "#dc479f", h: "#ffe6f4" },
  cubo: { o: RING, b: "#eeeef3", l: "#ffffff", d: "#c4c6d3", h: "#ffffff" },
};
function jelly(w: number, h: number, j: Jelly) {
  const r = [...(blockRects(w, h, "b", false) as R[]),
    [2, 1, w - 4, 1, "l"], [1, 2, w - 2, 2, "l"],            // the lid
    [1, h - 3, w - 2, 1, "d"], [2, h - 2, w - 4, 1, "d"],    // the foot
    [2, 2, 3, 1, "h"], [2, 3, 1, 1, "h"]] as R[];             // the glint
  return rects(r, { ring: j.o, b: j.b, l: j.l, d: j.d, h: j.h });
}
const C_FACE = { ink: "#363948", mouth: "#d0605a", tongue: "#ff9aa6", blush: "#ffb0bf", tear: "#8fdcff", face: JELLY.cubo.b };
// the lanes: sand gold (a golden lane under orange and yellow cubes would lose them for Marcos), chevrons near
// each end, a big letter in the middle, a lit top and a shaded foot
const LANE = { body: "#f0cd78", top: "#f9e3ad", foot: "#c99d46", chev: "#fbe7b8", chevShade: "#d8ad57", letter: "#f6dc9c" };
const chunks: Skin = {
  id: "c", pixel: true, px: 12, gap: 3, pad: 2,
  square(kind) { return svg(12, 12, jelly(12, 12, JELLY[kind]), true); },
  cubo(m) { return svg(27, 12, jelly(27, 12, JELLY.cubo) + rects(pixFace(m), C_FACE, 3, 1), true); },
  ground(cols, rows) {
    const { px, gap, pad } = chunks, W = 2 * pad + cols * px + (cols - 1) * gap, H = 2 * pad + rows * px + (rows - 1) * gap;
    const word = "CUBO", lw = px + 2;
    let out = "";
    for (let c = 0; c < cols; c++) {
      const x = pad + c * (px + gap) - 1;
      out += `<rect x="${x}" y="0" width="${lw}" height="${H}" fill="${LANE.body}"/>` +
        `<rect x="${x}" y="0" width="${lw}" height="1" fill="${LANE.top}"/><rect x="${x}" y="${H - 2}" width="${lw}" height="2" fill="${LANE.foot}"/>`;
      for (const y of [4, 10, H - 16, H - 10]) {
        const v = (col: string, dy: number) => [[2, 0, 2], [lw - 4, 0, 2], [4, 1, 2], [lw - 6, 1, 2], [6, 2, lw - 12]]
          .map(([vx, vy, vw]) => `<rect x="${x + vx}" y="${y + vy + dy}" width="${vw}" height="1" fill="${col}"/>`).join("");
        out += v(LANE.chevShade, 1) + v(LANE.chev, 0);
      }
      out += textRects(word[c % word.length], LANE.letter, x + Math.floor((lw - 9) / 2), Math.floor((H - 15) / 2), 3);
    }
    return svg(W, H, out, true);
  },
};

export const SKINS: Record<SkinId, Skin> = { a: vector, b: pixel, c: chunks };
