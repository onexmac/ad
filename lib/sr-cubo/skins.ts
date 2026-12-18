// Sr. Cubo's three looks, all pixel art, each a different way of drawing pixels (Marcos, 18 Dec: "Let's explore abc
// but with different pixel art approaches", with six references):
//
//   A  Desktop: an old desktop's window, cream and ink, thick outlines and hard offset shadows (the Slack and Framer
//      cards). Fine pixels: a square is 20 of them, so Cubo's face (21 × 10) is drawn at twice its size.
//   B  Device: a dot-matrix screen on black, every pixel an LED, lit or dark (split aux, the ON/OFF panel, the
//      cassette deck's VOL). Coarse pixels: a square is 10 dots and the gap 1, so Sr. Cubo is exactly Cubo's face
//      block, 21 × 10, dot for dot.
//   C  MAGI: NERV's terminal, neon outlines glowing on black, scanlines, the verdict in kanji (the MAGI screen).
//      Coarse pixels, 10 to a square, each square a lit ring round a dim fill.
//
// A skin only draws: a square of a colour, and Sr. Cubo in a mood, as SVG on its own grid of pixels. Moving them is
// the tower's (./tower.ts). Sr. Cubo's faces are Cubo's (lib/axis-cube/cubo.js: FACES, blockRects), plus a sad one.
import { FACES, blockRects } from "../axis-cube/cubo.js";

export type Mood = "smile" | "blink" | "happy" | "sad";
export type Kind = "red" | "orange" | "yellow" | "green" | "blue" | "pink" | "cubo";
export type SkinId = "a" | "b" | "c";
type R = [number, number, number, number, string];

const ink = (x: number, y: number, w = 1, h = 1): R => [x, y, w, h, "ink"];
// Cubo has no sad face; this one is drawn on his grid (21 × 10): lids half shut, a small frown, blushing. It's
// Marcos's picture of him in the way (18 Dec).
const SAD: R[] = [ink(3, 4, 3, 1), ink(4, 5), ink(15, 4, 3, 1), ink(16, 5), ink(9, 6, 3, 1), ink(8, 7), ink(12, 7),
  [1, 6, 2, 2, "blush"], [18, 6, 2, 2, "blush"]];
const face = (m: Mood): R[] => (m === "sad" ? SAD : ((FACES as unknown as Record<string, R[]>)[m] ?? []));
const block = (w: number, h: number, fill: string, shine = true) => blockRects(w, h, fill, shine) as R[];

const svg = (w: number, h: number, body: string, crisp = true) =>
  `<svg viewBox="0 0 ${w} ${h}"${crisp ? ' shape-rendering="crispEdges"' : ""} aria-hidden="true">${body}</svg>`;
const rects = (rs: R[], pal: Record<string, string>, dx = 0, dy = 0) =>
  rs.map(([x, y, w, h, c]) => `<rect x="${x + dx}" y="${y + dy}" width="${w}" height="${h}" fill="${pal[c] ?? c}"/>`).join("");
// a slab with its corners stepped in a pixel
const slab = (x: number, y: number, w: number, h: number, c: string): R[] => [[x + 1, y, w - 2, h, c], [x, y + 1, w, h - 2, c]];

export type Skin = {
  id: SkinId;
  px: number; gap: number; pad: number;                  // a square, the gap and the tower's padding, in its pixels
  square(kind: Exclude<Kind, "cubo">): string;
  cubo(m: Mood): string;
};

// ---- A: Desktop. Pastels in ink rings, a light edge top-left, each block casting a pixel of hard shadow.
// (Marcos, 18 Dec, colourblind: "orange a tad stronger and green a tad tealish", and pink: red is a true red, so pink
// keeps clear of it on the blue side)
const A_FILL: Record<string, string> = { red: "#ff6672", orange: "#ff9640", yellow: "#eef68a", green: "#55d8b8", blue: "#8cc6ff", pink: "#ffa3da" };
const A_PAL = { ink: "#1d1d1b", hi: "rgba(255,255,255,0.6)", white: "#fffdf6", cubo: "#5b8fe6", mouth: "#d0605a", tongue: "#ff9aa6", blush: "#ffb0bf", face: "#fffdf6", tear: "#8fdcff" };
const desktop: Skin = {
  id: "a", px: 20, gap: 2, pad: 3,
  square(kind) {
    const w = 20;
    return svg(w, w, rects([...slab(1, 1, w - 1, w - 1, "ink"), ...slab(0, 0, w - 1, w - 1, "ink"), ...slab(1, 1, w - 3, w - 3, kind),
      [2, 2, w - 7, 1, "hi"], [2, 3, 1, w - 9, "hi"]], { ...A_PAL, [kind]: A_FILL[kind] }));
  },
  cubo(m) {
    const W = 42, H = 20;
    const body = rects([...slab(1, 1, W - 1, H - 1, "ink"), ...slab(0, 0, W - 1, H - 1, "ink"), ...slab(1, 1, W - 3, H - 3, "cubo"),
      ...slab(2, 2, W - 5, H - 5, "white"), [3, 3, 6, 1, "hi"]], A_PAL);
    return svg(W, H, `${body}<g transform="scale(2)">${rects(face(m), A_PAL)}</g>`);
  },
};

// ---- B: Device. Every pixel a round LED; the dark ones are drawn by the screen itself (tower.css), the lit ones
// here. Sr. Cubo's features are dark LEDs in his lit face.
const B_LIT: Record<string, [string, string]> = {             // fill, ring
  red: ["#ff6b7a", "#e0283f"], orange: ["#ffa052", "#f2650f"], yellow: ["#f1fb8a", "#bccb2a"],
  green: ["#5ee6c4", "#14ae8a"], blue: ["#8ccaff", "#3d8ae0"], pink: ["#ffa8de", "#f05cb6"],
};
const B_PAL = { face: "#f6f6f0", ring: "#6f9cff", shine: "#ffffff", ink: "", mouth: "#ff6f6a", tongue: "#ffa0ac", blush: "#ffa8bc", tear: "#8fdcff" };
function leds(rs: R[], pal: Record<string, string>) {
  const at = new Map<string, string>();                    // (later rects over earlier, pixel by pixel)
  for (const [x, y, w, h, c] of rs) for (let i = x; i < x + w; i++) for (let j = y; j < y + h; j++) at.set(`${i},${j}`, pal[c] ?? c);
  let out = "";
  for (const [k, fill] of at) { if (!fill) continue; const [i, j] = k.split(",").map(Number); out += `<circle cx="${i + 0.5}" cy="${j + 0.5}" r="0.42" fill="${fill}"/>`; }
  return out;
}
const device: Skin = {
  id: "b", px: 10, gap: 1, pad: 2,
  square(kind) {
    const [fill, ring] = B_LIT[kind];
    return svg(10, 10, leds(block(10, 10, kind), { ring, [kind]: fill, shine: "#ffffff" }), false);
  },
  cubo(m) {
    return svg(21, 10, leds([...block(21, 10, "face"), ...face(m)], B_PAL), false);
  },
};

// ---- C: MAGI. A lit ring round a dim fill, in neon; Sr. Cubo in white, his face lit in it.
const C_NEON: Record<string, string> = { red: "#ff3b4e", orange: "#ff8424", yellow: "#ecff5c", green: "#33f0a6", blue: "#4cc3ff", pink: "#ff70d0" };
// Sr. Cubo in white light: the tealish green would take MAGI's teal for him
const C_PAL = { ring: "#effffa", face: "rgba(239,255,250,0.13)", ink: "#ffffff", mouth: "#ff9a40", tongue: "#ff4d5e", blush: "rgba(255,77,94,0.85)", tear: "#4cc3ff" };
const magi: Skin = {
  id: "c", px: 10, gap: 2, pad: 3,
  square(kind) {
    const c = C_NEON[kind];
    return svg(10, 10, rects([...block(10, 10, "fill", false), [2, 2, 6, 1, "scan"], [2, 4, 6, 1, "scan"], [2, 6, 6, 1, "scan"]],
      { ring: c, fill: `${c}33`, scan: `${c}22` }));
  },
  cubo(m) {
    return svg(21, 10, rects([...block(21, 10, "face", false), ...face(m)], C_PAL));
  },
};

export const SKINS: Record<SkinId, Skin> = { a: desktop, b: device, c: magi };
/** The colour a square glows in (B and C light their squares; tower.css reads it as currentColor). */
export const GLOW: Record<SkinId, Record<Kind, string>> = {
  a: { red: "", orange: "", yellow: "", green: "", blue: "", pink: "", cubo: "" },
  b: { red: B_LIT.red[0], orange: B_LIT.orange[0], yellow: B_LIT.yellow[0], green: B_LIT.green[0], blue: B_LIT.blue[0], pink: B_LIT.pink[0], cubo: "#dfe8ff" },
  c: { ...C_NEON, cubo: "#d8fff4" } as Record<Kind, string>,
};
