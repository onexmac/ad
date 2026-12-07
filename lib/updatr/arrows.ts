/**
 * The house arrows, as paths on a 16 grid. Hairlines with square caps and
 * mitred joints: components/updatr/Arrow.tsx draws them in the app, and the
 * app's icon is the `out` one at full size (scripts/updatr/icon.mjs).
 * - downRight: the ↘, a diagonal shaft whose head is a right-angle corner
 *   (Scandinavian signage). Points into what follows.
 * - out: the ↗ in the same cut (leaves the app).
 * - left / right: step through a strip.
 * - up: back out of an article from its end.
 */
export const ARROWS = {
  downRight: "M4 4L11.5 11.5M12 5.5V12H5.5",
  out: "M4 12L11.5 4.5M5.5 4H12V10.5",
  right: "M2 8H13.5M9.75 4.25L13.5 8L9.75 11.75",
  left: "M14 8H2.5M6.25 4.25L2.5 8L6.25 11.75",
  up: "M8 14V2.5M4.25 6.25L8 2.5L11.75 6.25",
  down: "M8 2V13.5M4.25 9.75L8 13.5L11.75 9.75",
} as const;

/** The stroke, in the grid's units. */
export const ARROW_WEIGHT = 1.5;
