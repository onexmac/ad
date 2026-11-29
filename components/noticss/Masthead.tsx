import { WORDMARK } from "@/lib/noticss/wordmark";

/**
 * The paper's name: the Noticss wordmark (lib/noticss/wordmark.ts), set as
 * text would be. Its cap height is `cap` em of the surrounding font size and
 * its baseline sits on the line's, so it takes the masthead's place without
 * changing the layout around it. Read as "Noticss".
 */
export function Masthead({ cap = 0.74 }: { cap?: number }) {
  const [x, y, w, h] = WORDMARK.box;
  const unit = cap / (WORDMARK.base - WORDMARK.cap); // em per wordmark unit
  return (
    <svg
      role="img"
      aria-label="Noticss"
      viewBox={`${x} ${y} ${w} ${h}`}
      style={{ display: "inline-block", height: `${h * unit}em`, width: `${w * unit}em`, verticalAlign: "baseline", overflow: "visible" }}
    >
      <path d={WORDMARK.d} fill="currentColor" fillRule="evenodd" />
    </svg>
  );
}
