import { ARROWS, ARROW_WEIGHT } from "@/lib/updatr/arrows";

/**
 * Hairline arrows, drawn rather than typed: arrow characters (↘ ↗) fall back
 * to colour emoji on iOS when the font lacks them. Square caps, mitred joints.
 * The cuts themselves are in lib/updatr/arrows.ts.
 */
export function Arrow({
  dir,
  className,
  weight = ARROW_WEIGHT,
}: {
  dir: keyof typeof ARROWS;
  className?: string;
  weight?: number;
}) {
  return (
    <svg
      viewBox="0 0 16 16"
      width="0.85em"
      height="0.85em"
      fill="none"
      stroke="currentColor"
      strokeWidth={weight}
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden
      focusable="false"
      className={className}
      // Sits on the baseline like a typed glyph.
      style={{ display: "inline-block", verticalAlign: "-0.12em", flexShrink: 0 }}
    >
      <path d={ARROWS[dir]} />
    </svg>
  );
}
