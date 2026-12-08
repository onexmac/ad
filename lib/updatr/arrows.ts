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

/**
 * The turning arrows (the reload: the update key by the menu's X, and the
 * cover's mark while a newer Updatr is out), on the same 16 grid: two arcs of
 * a circle round its centre, 140° each, drawn at the arrows' weight with butt
 * ends, each ending in a solid head that points on along the circle (stroked
 * chevrons blurred into blobs at a key's size). Angles in degrees, clockwise
 * from the right, as SVG turns.
 */
export const TURN = {
  c: 8,
  r: 4.3,
  arcs: [
    [195, 335],
    [15, 155],
  ] as const,
  /** A head: its base, across the circle at an arc's end, this far each side; its tip this far on. */
  headHalf: 1.9,
  headLen: 2.4,
};

const at = (deg: number, r = TURN.r) => [TURN.c + r * Math.cos((deg * Math.PI) / 180), TURN.c + r * Math.sin((deg * Math.PI) / 180)];
const f3 = (v: number) => Number(v.toFixed(3)).toString();

/** A head's three corners (base out, tip, base in), from the end of the arc that ends at `deg`. */
export function turnHead(deg: number): [number, number][] {
  const [x, y] = at(deg);
  const rad = (deg * Math.PI) / 180;
  const ux = Math.cos(rad);
  const uy = Math.sin(rad);
  return [
    [x + ux * TURN.headHalf, y + uy * TURN.headHalf],
    [x - uy * TURN.headLen, y + ux * TURN.headLen],
    [x - ux * TURN.headHalf, y - uy * TURN.headHalf],
  ];
}

export const TURN_ARCS = TURN.arcs
  .map(([a, b]) => {
    const [x0, y0] = at(a);
    const [x1, y1] = at(b);
    return `M${f3(x0)} ${f3(y0)}A${TURN.r} ${TURN.r} 0 0 1 ${f3(x1)} ${f3(y1)}`;
  })
  .join("");
export const TURN_HEADS = TURN.arcs.map(([, b]) => `M${turnHead(b).map(([x, y]) => `${f3(x)} ${f3(y)}`).join("L")}Z`).join("");
