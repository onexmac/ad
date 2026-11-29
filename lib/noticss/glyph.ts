/**
 * The Noticss N: a custom serif capital for the masthead's first letter and
 * the app's icon. Drawn on Newsreader's grid (cap height 1340 of 2000 units,
 * advance 1500), y down, baseline at 1340.
 *
 * Hairline stems, an even, heavy diagonal that runs on past the baseline
 * into a sharp spur where it meets the right stem, bracketed serifs, and a
 * ball terminal hanging from the top-left serif: the paper's own mark.
 *
 * `stem` and `diag` set its weight (the diagonal's width is measured
 * across, along the baseline), so it can sit beside Newsreader at the weight
 * the masthead uses.
 */
export const GLYPH = { advance: 1500, cap: 1340, depth: 1384 } as const;

export type Weight = { stem: number; diag: number };
/** Beside Newsreader's display cut: 500 (A's upright masthead, the loader) and 400 (B's italic one). The icon uses MEDIUM. */
export const HEAVY: Weight = { stem: 122, diag: 330 };
export const MEDIUM: Weight = { stem: 88, diag: 268 };
export const REGULAR: Weight = { stem: 78, diag: 232 };

export function glyphPaths({ stem: sw, diag: dw }: Weight = MEDIUM): string[] {
  const L = 150; // the left stem's left edge
  const R = 1332; // the right stem's right edge
  const D = GLYPH.depth; // the spur's tip, below the baseline
  // The diagonal's right edge runs parallel to its left one and meets the right stem here.
  const meet = Math.round(((R - (L + dw)) * D) / (R - L));
  const ball = 56 + sw * 0.08;
  // The right stem stops inside the diagonal, where its left edge crosses the stem's.
  const stemEnd = Math.floor(((R - sw - L) * D) / (R - L)) - 4;
  return [
    // left stem
    `M${L} 20H${L + sw}V1300H${L}Z`,
    // bottom-left serif, bracketed into the stem
    `M${L - 110} 1340H${L + sw + 110}V1308C${L + sw + 44} 1306 ${L + sw} 1286 ${L + sw} 1236H${L}C${L} 1286 ${L - 44} 1306 ${L - 110} 1308Z`,
    // top-left serif, ending in a ball terminal that hangs below it
    `M${L - 58} 0H${L + sw}V30H${L - 58}Z`,
    `M${L - 54 - ball} ${18 + ball}a${ball} ${ball} 0 1 0 ${ball * 2} 0a${ball} ${ball} 0 1 0 ${-ball * 2} 0Z`,
    // the diagonal, even in weight, ending in the spur
    `M${L} 0H${L + dw}L${R} ${meet}V${D}Z`,
    // right stem
    `M${R - sw} 0H${R}V${stemEnd}H${R - sw}Z`,
    // top-right serif, bracketed
    `M${R - sw - 112} 0H${R + 112}V32C${R + 46} 34 ${R} 54 ${R} 104H${R - sw}C${R - sw} 54 ${R - sw - 46} 34 ${R - sw - 112} 32Z`,
  ];
}

/** Italic: the same letter slanted 10° about its baseline. */
export const SLANT = Math.tan((10 * Math.PI) / 180);

/** The whole glyph as an SVG string (for the icon, and anywhere outside React). */
export function glyphSvg({ weight = MEDIUM, italic = false, fill = "currentColor" }: { weight?: Weight; italic?: boolean; fill?: string } = {}) {
  const extra = italic ? SLANT * GLYPH.cap : 0;
  const t = italic ? ` transform="translate(0 ${GLYPH.cap}) skewX(-10) translate(0 ${-GLYPH.cap})"` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${GLYPH.advance + extra} ${GLYPH.depth}"><g fill="${fill}"${t}>${glyphPaths(weight)
    .map((d) => `<path d="${d}"/>`)
    .join("")}</g></svg>`;
}
