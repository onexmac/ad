/**
 * LCL, Liquid Center Link (Eva lingo; Marcos, 18 Dec: "it is volume that centers").
 * The eye centres by volume: the ink's, and the space it makes around it,
 * weighed by area, never by the box. Rule: `docs/ux-playbook.md`, Principles 8.
 *
 * lcl(points) is a closed shape's area centre (shoelace). For a shape inside a
 * container (a cross in a key cap, a play triangle in a circle), put the inner
 * shape's core on the container's lcl, then look at it.
 *
 *   // the delete key's cap: flat body 8–21, point at 3
 *   lcl([[8, 6.5], [21, 6.5], [21, 17.5], [8, 17.5], [3, 12]]) // [13.18, 12]
 */
export type Pt = readonly [number, number];

export function lcl(points: readonly Pt[]): [number, number] {
  let a = 0, cx = 0, cy = 0;
  for (let i = 0; i < points.length; i++) {
    const [x0, y0] = points[i];
    const [x1, y1] = points[(i + 1) % points.length];
    const k = x0 * y1 - x1 * y0;
    a += k; cx += (x0 + x1) * k; cy += (y0 + y1) * k;
  }
  if (Math.abs(a) < 1e-9) {
    const n = points.length || 1;
    return [points.reduce((s, p) => s + p[0], 0) / n, points.reduce((s, p) => s + p[1], 0) / n];
  }
  return [cx / (3 * a), cy / (3 * a)];
}
