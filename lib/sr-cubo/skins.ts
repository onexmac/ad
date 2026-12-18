// Sr. Cubo's two looks, both pixel art (Marcos, 18 Dec: "Remove a, … c is now b and redo it again, check careful the
// design of the ref I gave you"):
//
//   A  Pixel: an old desktop's window in one size of chunky pixel, the window and its letters too. A square is 12 of
//      them; Sr. Cubo is Cubo's own pixel face (21 × 10) in a block of 25 × 12. Empty sockets in the well mark every
//      place, so a line in the hand shows how far it has gone.
//   B  Chunks (the Chunks' title screen): jelly cubes with a lid, a dark outline of their own hue and sleepy faces,
//      standing in golden lanes that spell SR CUBO in big letters, chevrons near their ends, on black.
//
// A skin only draws: a square of a colour, Sr. Cubo in a mood, and what stands behind the tower (A's sockets, B's
// lanes), as SVG on its own grid (px a square, gap between, pad round the tower). Moving them is the tower's.
// Colours: the cubes' hues for Marcos's eyes (no purple, green clear of yellow and orange): orange a tad stronger,
// green a tad tealish, red a true red, pink a real pink, clear of red on the blue side (Marcos, 18 Dec: "let's try
// the pink be more pink").
import { FACES, blockRects } from "../axis-cube/cubo.js";
import { textRects } from "./pixfont";

export type Mood = "smile" | "blink" | "happy" | "sad";
export type Kind = "red" | "orange" | "yellow" | "green" | "blue" | "pink" | "cubo";
export type SkinId = "a" | "b";
type Square = Exclude<Kind, "cubo">;
type R = [number, number, number, number, string];

export type Skin = {
  id: SkinId;
  px: number; gap: number; pad: number;                  // a square, the gap, the tower's padding, in its pixels
  square(kind: Square): string;
  cubo(m: Mood): string;
  // what stands behind the tower, reaching `over` pixels above it and `under` below (B's lanes stand taller)
  ground(cols: number, rows: number): { svg: string; over: number; under: number };
};

const svg = (w: number, h: number, body: string, crisp: boolean) =>
  `<svg viewBox="0 0 ${w} ${h}"${crisp ? ' shape-rendering="crispEdges"' : ""} aria-hidden="true">${body}</svg>`;
const rects = (rs: R[], pal: Record<string, string>, dx = 0, dy = 0) =>
  rs.map(([x, y, w, h, c]) => `<rect x="${x + dx}" y="${y + dy}" width="${w}" height="${h}" fill="${pal[c] ?? c}"/>`).join("");

// ---- his faces in pixels: Cubo's (lib/axis-cube/cubo.js), on his face block of 21 × 10, and a sad one
const ink = (x: number, y: number, w = 1, h = 1): R => [x, y, w, h, "ink"];
const SAD: R[] = [ink(3, 4, 3, 1), ink(4, 5), ink(15, 4, 3, 1), ink(16, 5), ink(9, 6, 3, 1), ink(8, 7), ink(12, 7),
  [1, 6, 2, 2, "blush"], [18, 6, 2, 2, "blush"]];
const pixFace = (m: Mood): R[] => (m === "sad" ? SAD : ((FACES as unknown as Record<string, R[]>)[m] ?? []));

const INK = "#1d1d1b", RING = "#5b8fe6";
// ---- A: Pixel. Each square an ink ring in stairs, its pastel, a glint and a shaded foot.
const PASTEL: Record<Square, string> = { red: "#ff6672", orange: "#ff9640", yellow: "#eef68a", green: "#55d8b8", blue: "#8cc6ff", pink: "#ff7fd0" };
const SHADE: Record<Square, string> = { red: "#e2444f", orange: "#e8741d", yellow: "#c9d356", green: "#2fb592", blue: "#5ea4ea", pink: "#e64fb3" };
const B_FACE = { ring: RING, face: "#fffdf6", shine: "#ffffff", ink: INK, mouth: "#d0605a", tongue: "#ff9aa6", blush: "#ffb0bf", tear: "#8fdcff" };
const pixel: Skin = {
  id: "a", px: 12, gap: 1, pad: 2,
  square(kind) {
    const r = [...(blockRects(12, 12, kind, true) as R[]), [2, 10, 8, 1, "shade"], [1, 9, 1, 1, "shade"], [10, 9, 1, 1, "shade"]] as R[];
    return svg(12, 12, rects(r, { ring: INK, [kind]: PASTEL[kind], shine: "#ffffff", shade: SHADE[kind] }), true);
  },
  cubo(m) {
    return svg(25, 12, rects(blockRects(25, 12, "face", true) as R[], B_FACE) + rects(pixFace(m), B_FACE, 2, 1), true);
  },
  // an empty socket at every place: the well's colour a shade down, in the squares' stairs
  ground(cols, rows) {
    const { px, gap, pad } = pixel, W = 2 * pad + cols * px + (cols - 1) * gap, H = 2 * pad + rows * px + (rows - 1) * gap;
    let out = "";
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x = pad + c * (px + gap), y = pad + r * (px + gap);
      out += `<path d="M${x + 1} ${y}h${px - 2}v1h1v${px - 2}h-1v1h-${px - 2}v-1h-1v-${px - 2}h1z" fill="#e2d2a8"/><rect x="${x + 1}" y="${y + 1}" width="${px - 2}" height="1" fill="#d6c494"/>`;
    }
    return { svg: svg(W, H, out, true), over: 0, under: 0 };
  },
};

// ---- B: Chunks, as in the reference: a cube 12 pixels square, its outline its own hue gone dark, its corners two
// steps round; a lid across its top third, lighter, with a white glint, its lip a shade darker; the body; a shaded
// foot. A sleepy face in the outline's colour (shut eyes, a small mouth), as the reference's grey chunk has; Sr. Cubo
// is awake, Cubo's own face, white with his blue ring, two cubes and the gap wide.
type Jelly = { o: string; b: string; l: string; m: string; d: string; h: string };
const JELLY: Record<Square | "cubo", Jelly> = {
  red: { o: "#5e0c1a", b: "#ef3b4d", l: "#ff8590", m: "#d42a3c", d: "#b41f33", h: "#ffe0e3" },
  orange: { o: "#5e2500", b: "#ff7a14", l: "#ffb066", m: "#e86400", d: "#c95200", h: "#fff0de" },
  yellow: { o: "#4d4a00", b: "#eaf03a", l: "#f8fb9e", m: "#d4da1c", d: "#b8bd12", h: "#ffffe8" },
  green: { o: "#073f30", b: "#2ad3a0", l: "#86f0cf", m: "#18ba8a", d: "#12a277", h: "#e4fff6" },
  blue: { o: "#0f366e", b: "#47a6ff", l: "#a0d3ff", m: "#3290ee", d: "#2274d4", h: "#ecf7ff" },
  pink: { o: "#5e0b45", b: "#ff4fc4", l: "#ff9fe0", m: "#ec37b0", d: "#cf2a9b", h: "#ffe8f7" },
  cubo: { o: RING, b: "#f1f1f6", l: "#ffffff", m: "#dfe0e9", d: "#c6c8d5", h: "#ffffff" },
};
function jelly(w: number, j: Jelly, sleepy: boolean) {
  const r: R[] = [
    [2, 0, w - 4, 1, "o"], [1, 1, 1, 1, "o"], [w - 2, 1, 1, 1, "o"], [0, 2, 1, 8, "o"], [w - 1, 2, 1, 8, "o"],
    [1, 10, 1, 1, "o"], [w - 2, 10, 1, 1, "o"], [2, 11, w - 4, 1, "o"],
    [2, 1, w - 4, 1, "l"], [1, 2, w - 2, 2, "l"],           // the lid
    [1, 4, w - 2, 1, "m"],                                   // its lip
    [1, 5, w - 2, 4, "b"], [1, 9, w - 2, 1, "d"], [2, 10, w - 4, 1, "d"],   // the body, its foot
    [3, 1, 3, 1, "h"], [2, 2, 2, 1, "h"],                     // the glint
  ];
  if (sleepy) r.push([3, 6, 2, 1, "o"], [w - 5, 6, 2, 1, "o"], [w / 2 - 1, 8, 2, 1, "o"]);
  return rects(r, j as unknown as Record<string, string>);
}
const C_FACE = { ink: "#363948", mouth: "#d0605a", tongue: "#ff9aa6", blush: "#ffb0bf", tear: "#8fdcff", face: JELLY.cubo.b };
// the lanes, gold as in the reference: chevrons near each end, a big letter in the middle a shade lighter with a
// shade darker under it, a lit top, a thick dark foot
const LANE = { body: "#efb23c", top: "#f8d684", foot: "#b97d1c", footTop: "#d0922a", chev: "#f8d27a", letter: "#f6cf72", letterShade: "#d8962a" };
const chunks: Skin = {
  id: "b", px: 12, gap: 6, pad: 2,                       // (lanes two pixels wider than a cube each side, two apart)
  square(kind) { return svg(12, 12, jelly(12, JELLY[kind], true), true); },
  cubo(m) {
    const face = pixFace(m).filter(([, , , , c]) => c !== "face");
    return svg(28, 12, jelly(28, JELLY.cubo, false) + rects(face, C_FACE, 3, 2), true);
  },
  ground(cols, rows) {
    const { px, gap, pad } = chunks, OVER = 8, UNDER = 10;
    const W = 2 * pad + cols * px + (cols - 1) * gap, H = OVER + 2 * pad + rows * px + (rows - 1) * gap + UNDER;
    const word = "SRCUBO", lw = px + 4;
    let out = "";
    for (let c = 0; c < cols; c++) {
      const x = pad + c * (px + gap) - 2;
      out += `<rect x="${x}" y="0" width="${lw}" height="${H}" fill="${LANE.body}"/><rect x="${x}" y="0" width="${lw}" height="1" fill="${LANE.top}"/>` +
        `<rect x="${x}" y="${H - 4}" width="${lw}" height="1" fill="${LANE.footTop}"/><rect x="${x}" y="${H - 3}" width="${lw}" height="3" fill="${LANE.foot}"/>`;
      // the chevrons: a wide, shallow V, two near the top and two near the foot
      for (const y of [3, 8, H - 17, H - 11]) {
        out += [[1, 0, 3], [lw - 4, 0, 3], [4, 1, 2], [lw - 6, 1, 2], [6, 2, lw - 12]]
          .map(([vx, vy, vw]) => `<rect x="${x + vx}" y="${y + vy}" width="${vw}" height="1" fill="${LANE.chev}"/>`).join("");
      }
      const ch = word[c % word.length], lx = x + Math.floor((lw - 12) / 2), ly = Math.floor((H - UNDER + OVER - 20) / 2);
      out += textRects(ch, LANE.letterShade, lx, ly + 1, 4) + textRects(ch, LANE.letter, lx, ly, 4);
    }
    return { svg: svg(W, H, out, true), over: OVER, under: UNDER };
  },
};

export const SKINS: Record<SkinId, Skin> = { a: pixel, b: chunks };
