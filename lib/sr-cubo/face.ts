// Sr. Cubo's face, in each skin. A and B draw it as a vector on a 100 × 100 square; C is Cubo's own pixel face
// (lib/axis-cube/cubo.js: FACES, blockRects) on a block 21 of his pixels square, so the tower's Sr. Cubo is the same
// fellow as The Cubes' Cubo. Moods: smile, blink, happy (his line just clacked), wow (he's popping round the end).
import { FACES, blockRects } from "../axis-cube/cubo.js";

export type Mood = "smile" | "blink" | "happy" | "wow";

// ---- A and B: vector. Ink and blush come from the skin's tokens (currentColor is the ink).
const V: Record<Mood, string> = {
  smile:
    '<circle cx="35" cy="46" r="6.5" fill="currentColor"/><circle cx="65" cy="46" r="6.5" fill="currentColor"/>' +
    '<circle cx="37.2" cy="43.6" r="2" class="sc-glint"/><circle cx="67.2" cy="43.6" r="2" class="sc-glint"/>' +
    '<path d="M43 60 Q50 67 57 60" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round"/>',
  blink:
    '<path d="M28 47 H42 M58 47 H72" stroke="currentColor" stroke-width="4.5" stroke-linecap="round"/>' +
    '<path d="M43 60 Q50 67 57 60" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round"/>',
  happy:
    '<path d="M28 50 Q35 38 42 50 M58 50 Q65 38 72 50" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>' +
    '<path d="M40 58 H60 Q60 73 50 73 Q40 73 40 58 Z" fill="currentColor"/><path d="M44 67.5 Q50 63 56 67.5 Q53 72 50 72 Q47 72 44 67.5 Z" class="sc-tongue"/>',
  wow:
    '<circle cx="35" cy="45" r="8" fill="currentColor"/><circle cx="65" cy="45" r="8" fill="currentColor"/>' +
    '<circle cx="37.6" cy="42" r="2.6" class="sc-glint"/><circle cx="67.6" cy="42" r="2.6" class="sc-glint"/>' +
    '<ellipse cx="50" cy="64" rx="5" ry="6" fill="currentColor"/>',
};
const BLUSH = '<ellipse cx="23" cy="60" rx="7.5" ry="4.5" class="sc-blush"/><ellipse cx="77" cy="60" rx="7.5" ry="4.5" class="sc-blush"/>';

export function vectorFace(m: Mood): string {
  return `<svg viewBox="0 0 100 100" aria-hidden="true">${BLUSH}${V[m]}</svg>`;
}

// ---- C: pixels. A block is 21 × 21; the face (21 × 10 in cubo.js) sits 5 down, a touch above the middle (core).
export const PX = 21;
type R = [number, number, number, number, string];
const rect = ([x, y, w, h, c]: R, fill: Record<string, string>, dx = 0, dy = 0) =>
  `<rect x="${x + dx}" y="${y + dy}" width="${w}" height="${h}" fill="${fill[c] ?? c}"/>`;

/** A pixel block in fill (with its ring and glint); Sr. Cubo's carries his face in mood m. */
export function pixelBlock(fill: Record<string, string>, kind: string, m?: Mood): string {
  const body = (blockRects(PX, PX, kind, true) as R[]).map((r) => rect(r, fill)).join("");
  // Cubo has no "wow": his worried face (big glossy eyes) reads as one when he's flying round the end
  const face = m ? ((FACES as unknown as Record<string, R[]>)[m === "wow" ? "worried" : m] ?? []).map((r) => rect(r, fill, 0, 5)).join("") : "";
  return `<svg viewBox="0 0 ${PX} ${PX}" shape-rendering="crispEdges" aria-hidden="true">${body}${face}</svg>`;
}
