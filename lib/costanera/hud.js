// Costanera: the HUD, drawn the way the arcade boards drew it: on a small canvas, a 5×7 bitmap font, hard pixels,
// a dark outline round everything so it reads on sky and on road. Top left the course map and your position; top right
// the rev bar, the speed in big red figures, the race clock and the gear; in the middle the countdown and the calls.
const F = {
  "0": ".###.#...##..###.#.###..##...#.###.",
  "1": "..#...##....#....#....#....#...###.",
  "2": ".###.#...#....#...#...#...#...#####",
  "3": "#####...#...#.....#.....##...#.###.",
  "4": "...#...##..#.#.#..#.#####...#....#.",
  "5": "######....####.....#....##...#.###.",
  "6": "..##..#...#....####.#...##...#.###.",
  "7": "#####....#...#...#...#....#....#...",
  "8": ".###.#...##...#.###.#...##...#.###.",
  "9": ".###.#...##...#.####....#...#..##..",
  "A": ".###.#...##...#######...##...##...#",
  "B": "####.#...##...#####.#...##...#####.",
  "C": ".###.#...##....#....#....#...#.###.",
  "D": "###..#..#.#...##...##...##..#.###..",
  "E": "######....#....####.#....#....#####",
  "F": "######....#....####.#....#....#....",
  "G": ".###.#...##....#.####...##...#.####",
  "H": "#...##...##...#######...##...##...#",
  "I": ".###...#....#....#....#....#...###.",
  "J": "..###...#....#....#....#.#..#..##..",
  "K": "#...##..#.#.#..##...#.#..#..#.#...#",
  "L": "#....#....#....#....#....#....#####",
  "M": "#...###.###.#.##.#.##...##...##...#",
  "N": "#...##...###..##.#.##..###...##...#",
  "O": ".###.#...##...##...##...##...#.###.",
  "P": "####.#...##...#####.#....#....#....",
  "Q": ".###.#...##...##...##.#.##..#..##.#",
  "R": "####.#...##...#####.#.#..#..#.#...#",
  "S": ".#####....#.....###.....#....#####.",
  "T": "#####..#....#....#....#....#....#..",
  "U": "#...##...##...##...##...##...#.###.",
  "V": "#...##...##...##...##...#.#.#...#..",
  "W": "#...##...##...##.#.##.#.##.#.#.#.#.",
  "X": "#...##...#.#.#...#...#.#.#...##...#",
  "Y": "#...##...#.#.#...#....#....#....#..",
  "Z": "#####....#...#...#...#...#....#####",
  "'": "..#....#...........................",
  "\"": ".#.#..#.#..........................",
  ".": "................................#..",
  ":": ".......#....#.........#....#.......",
  "!": "..#....#....#....#....#.........#..",
  "-": "................###................",
  "/": "....#....#...#...#...#...#....#....",
  "+": ".......#....#..#####..#....#.......",
  " ": "...................................",
};
// glyph strings are 7 rows of 5, read left to right; a short string pads with blanks
const GLYPH = {};
for (const [k, v] of Object.entries(F)) {
  const s = v.padEnd(35, ".");
  const rows = [];
  for (let y = 0; y < 7; y++) rows.push([...s.slice(y * 5, y * 5 + 5)].map((ch) => ch === "#"));
  GLYPH[k] = rows;
}
const norm = (ch) => ({ Á: "A", É: "E", Í: "I", Ó: "O", Ú: "U", Ñ: "N" })[ch] ?? ch;

export function textWidth(str, scale = 1) {
  return str.length * 6 * scale - scale;
}
/** Text in the bitmap font, with a one-pixel outline (`outline` null for none). */
export function drawText(g, str, x, y, { scale = 1, color = "#fff", outline = "#0b1020", align = "left" } = {}) {
  str = String(str).toUpperCase();
  const w = textWidth(str, scale);
  if (align === "center") x -= Math.floor(w / 2);
  if (align === "right") x -= w;
  x = Math.round(x);
  y = Math.round(y);
  const pass = (col, ox, oy) => {
    g.fillStyle = col;
    let cx = x;
    for (const raw of str) {
      const gl = GLYPH[norm(raw)] ?? GLYPH[" "];
      for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) if (gl[r][c]) g.fillRect(cx + c * scale + ox, y + r * scale + oy, scale, scale);
      cx += 6 * scale;
    }
  };
  if (outline) for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]]) pass(outline, ox, oy);
  pass(color, 0, 0);
  return w;
}

const ord = (n) => (n === 1 ? "ST" : n === 2 ? "ND" : n === 3 ? "RD" : "TH");
const clock = (t) => {
  t = Math.max(0, t);
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  const c = Math.floor((t * 100) % 100);
  return `${String(m).padStart(2, "0")}'${String(s).padStart(2, "0")}"${String(c).padStart(2, "0")}`;
};
export { clock, ord };

export class Hud {
  constructor(canvas, course) {
    this.cv = canvas;
    this.g = canvas.getContext("2d");
    this.course = course;
    // the course as a map, fit into its box
    const pts = [];
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (let i = 0; i < course.N; i += 8) {
      const x = -course.X[i], z = -course.Z[i];
      pts.push([x, z]);
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minZ = Math.min(minZ, z);
      maxZ = Math.max(maxZ, z);
    }
    this.map = { pts, minX, maxX, minZ, maxZ };
    this.blink = 0;
  }
  size(w, h) {
    if (this.cv.width !== w || this.cv.height !== h) {
      this.cv.width = w;
      this.cv.height = h;
    }
    this.w = w;
    this.h = h;
  }
  mapPoint(x, z, box) {
    const { minX, maxX, minZ, maxZ } = this.map;
    const sx = box.w / Math.max(1, maxX - minX);
    const sz = box.h / Math.max(1, maxZ - minZ);
    const s = Math.min(sx, sz);
    const ox = box.x + (box.w - (maxX - minX) * s) / 2;
    const oz = box.y + (box.h - (maxZ - minZ) * s) / 2;
    return [Math.round(ox + (-x - minX) * s), Math.round(oz + (-z - minZ) * s)];
  }

  draw(st, dt) {
    const g = this.g;
    const W = this.w;
    this.blink += dt;
    g.clearRect(0, 0, W, this.h);
    const top = 5;

    // the course map
    const box = { x: 5, y: top + 2, w: 34, h: 56 };
    g.fillStyle = "#0b1020";
    for (const [x, z] of this.map.pts) {
      const [px, py] = this.mapPoint(-x, -z, box);
      g.fillRect(px - 2, py - 2, 4, 4);
    }
    g.fillStyle = "#ffffff";
    for (const [x, z] of this.map.pts) {
      const [px, py] = this.mapPoint(-x, -z, box);
      g.fillRect(px - 1, py - 1, 2, 2);
    }
    // the finish: a chequer at the end
    {
      const n = this.course.N - 1;
      const [fx, fy] = this.mapPoint(this.course.X[n], this.course.Z[n], box);
      g.fillStyle = "#0b1020";
      g.fillRect(fx - 3, fy - 3, 6, 6);
      g.fillStyle = "#fff";
      g.fillRect(fx - 2, fy - 2, 2, 2);
      g.fillRect(fx, fy, 2, 2);
    }
    for (const r of st.rivals) {
      const [rx, ry] = this.mapPoint(r.x, r.z, box);
      g.fillStyle = "#0b1020";
      g.fillRect(rx - 2, ry - 2, 4, 4);
      g.fillStyle = r.paint;
      g.fillRect(rx - 1, ry - 1, 2, 2);
    }
    {
      const [px, py] = this.mapPoint(st.x, st.z, box);
      g.fillStyle = "#0b1020";
      g.fillRect(px - 3, py - 3, 6, 6);
      g.fillStyle = this.blink % 0.5 < 0.32 ? "#ff2a1f" : "#ffd23a";
      g.fillRect(px - 2, py - 2, 4, 4);
    }

    // position
    const py = box.y + box.h + 6;
    const pw = drawText(g, String(st.pos), 5, py, { scale: 3, color: "#ffd23a" });
    drawText(g, ord(st.pos), 5 + pw + 2, py + 8, { scale: 1, color: "#ffd23a" });
    drawText(g, `/${st.total}`, 5 + pw + 2, py, { scale: 1, color: "#ffffff" });
    // distance left
    drawText(g, `${(Math.max(0, st.left) / 1000).toFixed(1)}KM`, 5, py + 26, { color: "#ffffff" });

    // the rev bar: segments rising to the right, green to yellow to red
    const segs = 18;
    const bx = W - 5 - segs * 4;
    for (let k = 0; k < segs; k++) {
      const f = k / (segs - 1);
      const h = 4 + Math.round(f * f * 9);
      const x = bx + k * 4;
      const y = top + 14 - h;
      const lit = f <= st.rev + 0.001;
      g.fillStyle = "#0b1020";
      g.fillRect(x - 1, y - 1, 5, h + 2);
      g.fillStyle = !lit ? "#3a3f4a" : f < 0.6 ? "#7cdc2c" : f < 0.85 ? "#ffd23a" : "#ff3a24";
      g.fillRect(x, y, 3, h);
    }
    // speed
    const sy = top + 18;
    drawText(g, "KM/H", W - 5, sy + 15, { color: "#ffffff", align: "right" });
    drawText(g, String(Math.round(st.kmh)).padStart(3, " "), W - 5 - textWidth("KM/H") - 3, sy, { scale: 3, color: "#ff3a24", align: "right" });
    drawText(g, clock(st.time), W - 5, sy + 25, { scale: 1, color: "#ffffff", align: "right" });
    drawText(g, st.gear === "R" ? "R" : `${st.gear}`, W - 5, sy + 37, { color: "#9ad7ff", align: "right" });
    drawText(g, "GEAR", W - 5 - 9, sy + 37, { color: "#9ad7ff", align: "right" });

    // the calls in the middle
    const cy = Math.round(this.h * 0.3);
    if (st.call) {
      const { text, sub, color = "#ffd23a", big = 4 } = st.call;
      drawText(g, text, W / 2, cy, { scale: big, color, align: "center" });
      if (sub && this.blink % 1 < 0.7) drawText(g, sub, W / 2, cy + big * 7 + 8, { scale: 1, color: "#ffffff", align: "center" });
    }
    if (st.board) {
      // the result board after the finish
      const lines = st.board;
      const bh = 14 + lines.length * 10;
      const by = cy + 40;
      g.fillStyle = "rgba(11,16,32,.78)";
      g.fillRect(16, by, W - 32, bh);
      lines.forEach((l, n) => {
        drawText(g, l.pos, 24, by + 8 + n * 10, { color: l.me ? "#ffd23a" : "#fff", outline: null });
        drawText(g, l.name, 44, by + 8 + n * 10, { color: l.me ? "#ffd23a" : l.paint, outline: null });
        drawText(g, l.time, W - 24, by + 8 + n * 10, { color: l.me ? "#ffd23a" : "#fff", outline: null, align: "right" });
      });
    }
  }
}
