import { ARROWS, ARROW_WEIGHT } from "@/lib/updatr/arrows";

/*
 * The app's icon, drawn live on a square of the accent: the house arrow's
 * up-right cut, sized and placed as scripts/updatr/icon.mjs draws the icon
 * itself (its ink spans MARK_SIZE of the square; its head's corner sits
 * MARK_INSET in from the top and from the right). The cover wears it (turning
 * into the reload while a newer Updatr is out, components/updatr/TurnMark.tsx),
 * and so do the menu's square and the update's call then
 * (components/updatr/NewVersion.tsx).
 */
const MARK_SIZE = 0.48;
const MARK_INSET = 0.17;
export const MARK_BOX = 100;
/** Where the arrow's 16 grid sits in the square: its offset and its scale. */
export const MARK_FIT = (() => {
  // The cut: a shaft from its tail to its tip, and a head of two bars meeting in a corner.
  const [tailX, , , , , headY, cornerX] = (ARROWS.out.match(/[\d.]+/g) ?? []).map(Number);
  // A square cap carries each end half a weight further: along a bar for the head, along the diagonal for the shaft.
  const half = ARROW_WEIGHT / 2;
  const x0 = tailX - half * Math.SQRT2;
  const x1 = cornerX + half;
  const y0 = headY - half;
  const k = (MARK_BOX * MARK_SIZE) / (x1 - x0);
  const x = MARK_BOX * (1 - MARK_INSET) - x1 * k;
  const y = MARK_BOX * MARK_INSET - y0 * k;
  return { x, y, k };
})();
/** The middle of the arrow's ink in the square, which it turns round. */
export const MARK_CORE = { x: MARK_BOX * (1 - MARK_INSET - MARK_SIZE / 2), y: MARK_BOX * (MARK_INSET + MARK_SIZE / 2) };
const MARK_CUT = `translate(${MARK_FIT.x.toFixed(2)} ${MARK_FIT.y.toFixed(2)}) scale(${MARK_FIT.k.toFixed(4)})`;

/** The arrow of the icon, filling its box (the box is the accent square). */
export function Mark({ className = "block h-full w-full" }: { className?: string }) {
  return (
    <svg viewBox={`0 0 ${MARK_BOX} ${MARK_BOX}`} fill="none" stroke="currentColor" strokeWidth={ARROW_WEIGHT} strokeLinecap="square" strokeLinejoin="miter" aria-hidden focusable="false" className={className}>
      <path transform={MARK_CUT} d={ARROWS.out} />
    </svg>
  );
}
