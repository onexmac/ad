import { GLYPH, HEAVY, REGULAR, SLANT, glyphPaths } from "@/lib/noticss/glyph";

/**
 * The paper's name with its own N (lib/noticss/glyph.ts) in place of the
 * font's, then "oticss" in Newsreader. The N is sized to the font's cap
 * height (0.67 em) and keeps its advance, so the word sets as one; the
 * italic N leans out over the next letter as an italic capital does, and
 * the spur drops a little below the baseline.
 */
export function Masthead({ italic = false, children = "oticss" }: { italic?: boolean; children?: string }) {
  const weight = italic ? REGULAR : HEAVY;
  const cap = 0.67; // Newsreader's cap height, in em
  const unit = cap / GLYPH.cap; // em per glyph unit
  const extra = italic ? SLANT * GLYPH.cap : 0;
  const t = italic ? `translate(0 ${GLYPH.cap}) skewX(-10) translate(0 ${-GLYPH.cap})` : undefined;
  return (
    <span aria-label={`N${children}`} role="img" className="whitespace-nowrap">
      <svg
        aria-hidden
        viewBox={`0 0 ${GLYPH.advance + extra} ${GLYPH.depth}`}
        style={{
          display: "inline-block",
          height: `${GLYPH.depth * unit}em`,
          width: `${(GLYPH.advance + extra) * unit}em`,
          // The baseline of the glyph (y = cap) sits on the text's baseline.
          verticalAlign: `${-(GLYPH.depth - GLYPH.cap) * unit}em`,
          // The italic N's top leans over the next letter, as a font's would.
          marginRight: `${-(extra * unit) - 0.02}em`,
          overflow: "visible",
        }}
      >
        <g fill="currentColor" transform={t}>
          {glyphPaths(weight).map((d) => (
            <path key={d} d={d} />
          ))}
        </g>
      </svg>
      <span aria-hidden>{children}</span>
    </span>
  );
}
