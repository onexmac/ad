// Sr. Cubo's face, in each skin. He is two squares wide and one tall (Marcos, 18 Dec: "Sr. Cubo are always 1x2"),
// Cubo's face block from The Cubes, and he is kawaii the way it is: the features low on his face, the eyes far
// apart, the mouth small between and a little under them ("look at the placement of his eyes compared to his face
// in the og"). A and B draw him as a vector on a 200 × 100 face; C is Cubo's own pixel face (lib/axis-cube/cubo.js:
// FACES, blockRects), drawn at twice its size on a block two squares and a gap wide.
// Moods: smile, blink, happy (his line just clacked), sad (he's in the way: that move can't be made).
import { FACES, blockRects } from "../axis-cube/cubo.js";

export type Mood = "smile" | "blink" | "happy" | "sad";

// ---- A and B: vector. currentColor is the ink; mouth, blush and glints come from the skin's tokens.
// placed as in Marcos's pictures of him (18 Dec): the eyes at 60% of his height and a quarter in from each side,
// the mouth under and between them, a little over a quarter of his width; blushing only when he's sorry
const MOUTH = '<path d="M74 68 Q100 88 126 68" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>';
const V: Record<Mood, string> = {
  smile: '<circle cx="54" cy="60" r="6.5" fill="currentColor"/><circle cx="146" cy="60" r="6.5" fill="currentColor"/>' + MOUTH,
  blink: '<path d="M46 61 H62 M138 61 H154" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>' + MOUTH,
  happy:
    '<path d="M46 63 Q54 52 62 63 M138 63 Q146 52 154 63" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>' +
    '<path d="M74 72 H126 Q124 90 100 90 Q76 90 74 72 Z" class="sc-mouth" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/>',
  sad:
    '<ellipse cx="38" cy="73" rx="13" ry="8" class="sc-blush"/><ellipse cx="162" cy="73" rx="13" ry="8" class="sc-blush"/>' +
    '<path d="M47 58 H62 A7.5 7.5 0 0 1 47 58 Z M138 58 H153 A7.5 7.5 0 0 1 138 58 Z" fill="currentColor"/>' +
    '<path d="M89 79 Q100 72 111 79" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round"/>',
};

export function vectorFace(m: Mood): string {
  return `<svg viewBox="0 0 200 100" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${V[m]}</svg>`;
}

// ---- C: pixels. A square is 21 of them; Sr. Cubo two squares and the 2-pixel gap between, 44 by 21.
export const PX = 21, PX_GAP = 2;
type R = [number, number, number, number, string];
const ink = (x: number, y: number, w = 1, h = 1): R => [x, y, w, h, "ink"];
// Cubo has no sad face; this one is drawn on his grid as the vector one is: lids half shut, a small frown, blushing
const SAD: R[] = [ink(3, 4, 3, 1), ink(4, 5), ink(15, 4, 3, 1), ink(16, 5), ink(9, 6, 3, 1), ink(8, 7), ink(12, 7),
  [1, 6, 2, 2, "blush"], [18, 6, 2, 2, "blush"]];
const rect = ([x, y, w, h, c]: R, fill: Record<string, string>) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill[c] ?? c}"/>`;

/** A pixel square in its colour (ring, fill, glint), PX by PX. */
export function pixelBlock(fill: Record<string, string>, kind: string): string {
  const body = (blockRects(PX, PX, kind, true) as R[]).map((r) => rect(r, fill)).join("");
  return `<svg viewBox="0 0 ${PX} ${PX}" shape-rendering="crispEdges" aria-hidden="true">${body}</svg>`;
}

/** Sr. Cubo in pixels: Cubo's face block, two squares wide, his face (21 × 10) at twice its size, a touch low. */
export function pixelCubo(fill: Record<string, string>, m: Mood): string {
  const W = 2 * PX + PX_GAP;
  const body = (blockRects(W, PX, "face", true) as R[]).map((r) => rect(r, fill)).join("");
  const rects = m === "sad" ? SAD : ((FACES as unknown as Record<string, R[]>)[m] ?? []);
  const face = rects.map((r) => rect(r, fill)).join("");
  return `<svg viewBox="0 0 ${W} ${PX}" shape-rendering="crispEdges" aria-hidden="true">${body}<g transform="translate(1 0) scale(2)">${face}</g></svg>`;
}
