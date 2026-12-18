// Sr. Cubo's pixel letters: five pixels tall, three across (M, N, O and W wider, I, dot and colon narrower), a pixel
// between letters. B draws its whole interface with them on the tower's own pixel (Marcos, 18 Dec: "all pixel (same
// size pixels (chunky ones)"), so a letter's pixel is a square's pixel; C writes its titles and its lanes' big
// letters with them. Only the letters the labs use are here.
const G: Record<string, string> = {
  A: ".#.|#.#|###|#.#|#.#", B: "##.|#.#|##.|#.#|##.", C: ".##|#..|#..|#..|.##", D: "##.|#.#|#.#|#.#|##.",
  E: "###|#..|##.|#..|###", F: "###|#..|##.|#..|#..", G: ".##|#..|#.#|#.#|.##", H: "#.#|#.#|###|#.#|#.#",
  I: "#|#|#|#|#", K: "#.#|#.#|##.|#.#|#.#", L: "#..|#..|#..|#..|###", M: "#...#|##.##|#.#.#|#...#|#...#",
  N: "#..#|##.#|#.##|#..#|#..#", O: ".##.|#..#|#..#|#..#|.##.", P: "##.|#.#|##.|#..|#..", R: "##.|#.#|##.|#.#|#.#",
  S: ".##|#..|.#.|..#|##.", T: "###|.#.|.#.|.#.|.#.", U: "#.#|#.#|#.#|#.#|###", V: "#.#|#.#|#.#|#.#|.#.",
  W: "#...#|#...#|#.#.#|##.##|#...#", X: "#.#|#.#|.#.|#.#|#.#", Y: "#.#|#.#|.#.|.#.|.#.",
  "0": "###|#.#|#.#|#.#|###", "1": ".#.|##.|.#.|.#.|###", "2": "##.|..#|.#.|#..|###", "3": "##.|..#|.#.|..#|##.",
  "4": "#.#|#.#|###|..#|..#", "5": "###|#..|##.|..#|##.", "6": ".##|#..|###|#.#|###", "7": "###|..#|.#.|.#.|.#.",
  "8": "###|#.#|###|#.#|###", "9": "###|#.#|###|..#|##.", ".": ".|.|.|.|#", ":": ".|#|.|#|.", " ": "..|..|..|..|..",
};

/** The pixels of a line of text: [x, y] of each lit one, and how wide it is. */
export function glyphs(text: string): { w: number; px: [number, number][] } {
  const px: [number, number][] = [];
  let x = 0;
  for (const ch of text.toUpperCase()) {
    const rows = (G[ch] ?? G[" "]).split("|");
    rows.forEach((row, y) => [...row].forEach((c, i) => { if (c === "#") px.push([x + i, y]); }));
    x += rows[0].length + 1;
  }
  return { w: Math.max(0, x - 1), px };
}

/** The same as SVG rects (scale s, at x0, y0), merged along each row. */
export function textRects(text: string, fill: string, x0 = 0, y0 = 0, s = 1) {
  const { px } = glyphs(text);
  const lit = new Set(px.map(([x, y]) => `${x},${y}`));
  let out = "";
  for (const [x, y] of px) {
    if (lit.has(`${x - 1},${y}`)) continue;                 // (a run starts here)
    let n = 1;
    while (lit.has(`${x + n},${y}`)) n++;
    out += `<rect x="${x0 + x * s}" y="${y0 + y * s}" width="${n * s}" height="${s}" fill="${fill}"/>`;
  }
  return out;
}

/**
 * A label: a span holding the text as SVG, its pixels sized by the page's --u (CSS sets the span's size from --pw and
 * --ph). A shadow colour drops a copy a pixel down and right, as the Chunks' titles have one.
 */
export function pixLabel(text: string, fill: string, shadow = "", cls = "") {
  const { w } = glyphs(text), sh = shadow ? 1 : 0;
  const span = document.createElement("span");
  span.className = `sc-px ${cls}`.trim();
  span.style.setProperty("--pw", String(w + sh));
  span.style.setProperty("--ph", String(5 + sh));
  span.setAttribute("aria-label", text);
  span.innerHTML = `<svg viewBox="0 0 ${w + sh} ${5 + sh}" shape-rendering="crispEdges" aria-hidden="true">${sh ? textRects(text, shadow, 1, 1) : ""}${textRects(text, fill)}</svg>`;
  return span;
}
