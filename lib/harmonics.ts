/**
 * harmonics (Eva lingo): the radius of a corner that sits inside another one.
 * The sync between pilot and Eva: the inner corner is drawn from the outer,
 * never on its own. Rule and worked numbers: `docs/ux-playbook.md`, Principles 9.
 *
 *   R    the outer corner's radius
 *   gap  everything between the two edges: the outer border plus the padding
 *   own  the inner element's own radius (its other corners). Defaults to R / 2.
 *
 * 1. Share the centre: near the corner the two arcs are concentric, R − gap.
 * 2. Count the border: it is part of the gap.
 * 3. The exception: the corner never drops below half of R (or below its own
 *    radius, if that is smaller), and it climbs back to its own radius, which
 *    it reaches when the gap is 2R. Past that it keeps its own.
 *
 *   harmonics(12, 4)       // 8: concentric
 *   harmonics(12, 1 + 8)   // 6: never below half
 *   harmonics(12, 24, 12)  // 12: far enough, its own
 *
 * A circle or pill is already as round as it gets: it is fine when its radius is at least this (rounder reads
 * well); only a smaller one looks off (Marcos, 29 Nov). Then move it, make it taller, or solve for the outer:
 * R = own + gap.
 */
export function harmonics(R: number, gap: number, own = R / 2): number {
  if (R <= 0 || gap >= 2 * R) return own;
  const floor = Math.min(R / 2, own);
  const climb = (own * (gap - R / 2)) / (1.5 * R);
  return Math.max(R - gap, floor, climb);
}
