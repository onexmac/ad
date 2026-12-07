// Ninja Tower's letters: a five-pixel-tall face drawn into the game's own low-resolution canvas, so the type is made
// of the same pixels as the ninja. Each glyph is its rows, top to bottom, "#" for ink.
const RAW = {
  A: ".#.|#.#|###|#.#|#.#", B: "##.|#.#|##.|#.#|##.", C: ".##|#..|#..|#..|.##", D: "##.|#.#|#.#|#.#|##.",
  E: "###|#..|##.|#..|###", F: "###|#..|##.|#..|#..", G: ".##|#..|#.#|#.#|.##", H: "#.#|#.#|###|#.#|#.#",
  I: "###|.#.|.#.|.#.|###", J: "..#|..#|..#|#.#|.#.", K: "#.#|#.#|##.|#.#|#.#", L: "#..|#..|#..|#..|###",
  M: "#...#|##.##|#.#.#|#...#|#...#", N: "#..#|##.#|#.##|#..#|#..#", O: ".#.|#.#|#.#|#.#|.#.",
  P: "##.|#.#|##.|#..|#..", Q: ".#.|#.#|#.#|#.#|.##", R: "##.|#.#|##.|#.#|#.#", S: ".##|#..|.#.|..#|##.",
  T: "###|.#.|.#.|.#.|.#.", U: "#.#|#.#|#.#|#.#|###", V: "#.#|#.#|#.#|#.#|.#.", W: "#...#|#...#|#.#.#|##.##|#...#",
  X: "#.#|#.#|.#.|#.#|#.#", Y: "#.#|#.#|.#.|.#.|.#.", Z: "###|..#|.#.|#..|###",
  0: "###|#.#|#.#|#.#|###", 1: ".#.|##.|.#.|.#.|###", 2: "##.|..#|.#.|#..|###", 3: "##.|..#|.#.|..#|##.",
  4: "#.#|#.#|###|..#|..#", 5: "###|#..|##.|..#|##.", 6: ".##|#..|###|#.#|###", 7: "###|..#|.#.|.#.|.#.",
  8: "###|#.#|###|#.#|###", 9: "###|#.#|###|..#|##.",
  " ": "..|..|..|..|..", ".": ".|.|.|.|#", ",": ".|.|.|#|#", "!": "#|#|#|.|#", ":": ".|#|.|#|.", "'": "#|#|.|.|.",
  "+": "...|.#.|###|.#.|...", "-": "...|...|###|...|...", x: "...|#.#|.#.|#.#|...", "/": "..#|..#|.#.|#..|#..",
  "?": "##.|..#|.#.|...|.#.", "·": ".|.|#|.|.",
};

export const GLYPHS = {};
for (const [ch, s] of Object.entries(RAW)) {
  const rows = s.split("|");
  GLYPHS[ch] = { w: rows[0].length, rows };
}
export const FLAP = "ABCDEFGHIJKLMNOPRSTUVWXYZ0123456789";

const glyph = (ch) => GLYPHS[ch] || GLYPHS[ch.toUpperCase?.()] || GLYPHS["?"];

/** Width of a line of text at scale 1, in pixels (a pixel between letters). */
export function textWidth(str) {
  let w = 0;
  for (const ch of str) w += glyph(ch).w + 1;
  return Math.max(0, w - 1);
}

/**
 * Draws `str` with its top-left at (x, y), each pixel `s` canvas pixels. `align` is left, center or right of x.
 * `map(i, ch)` may swap a character as it is drawn (the flap-in board uses it); returning "" leaves the cell blank.
 */
export function drawText(g, str, x, y, s, color, align = "left", map) {
  const w = textWidth(str) * s;
  let cx = Math.round(align === "center" ? x - w / 2 : align === "right" ? x - w : x);
  y = Math.round(y);
  g.fillStyle = color;
  let i = 0;
  for (const ch0 of str) {
    const base = glyph(ch0);
    const ch = map ? map(i, ch0) : ch0;
    if (ch) {
      const gl = glyph(ch);
      const off = Math.floor((base.w - gl.w) / 2);   // a stand-in glyph sits centred in the real one's cell, so nothing shifts
      for (let r = 0; r < 5; r++) {
        const row = gl.rows[r];
        for (let c = 0; c < row.length; c++) if (row[c] === "#") g.fillRect(cx + (c + off) * s, y + r * s, s, s);
      }
    }
    cx += (base.w + 1) * s;
    i++;
  }
}
