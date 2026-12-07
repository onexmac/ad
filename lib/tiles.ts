/**
 * How a tile comes in: the squares of the portal's indices
 * (components/tech-index/tiles.tsx) spring in one by one, in a random order.
 * The pieces of an Updatr page (components/updatr/looks/kit.tsx) come the
 * same way, on the same spring, a step apart, each rising into its place
 * from a smaller size than a tile's.
 */

/** A little overshoot on the scale. */
export const IN_SCALE = { type: "spring", stiffness: 360, damping: 21, mass: 0.9 } as const;
/** The fade is quick. */
export const IN_FADE = { duration: 0.24, ease: [0.2, 0.8, 0.3, 1] } as const;
/** The size a tile starts from. */
export const IN_FROM = 0.86;
/** Seconds between tiles. */
export const IN_STEP = 0.045;

/** A random order. */
export function shuffle<T>(list: T[]): T[] {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
