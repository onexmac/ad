// A BOOK'S COVER, PAINTED. Marcos, 5 Dec: "The books have been constructed to look 3d and you can tell. It looks
// bad. Can you make them properly. If we render the text into the book properly it wouldn't look like a cheap
// render and text on top of it."
//
// So the cover is one surface under one light, painted on a canvas that lies in the book's front board
// (`.bk-cover`): the cloth as a weave with its own relief (threads of uneven thickness and dye, no tile to repeat),
// the round of the binding and the groove of the hinge along the top, the board's edges rolling off, and the
// stamping pressed INTO the cloth: where the foil is, the cloth is flattened and sunk, its far wall catches the
// light and its near wall is in shade, and the weave still shows faintly through the metal. All of it is one field
// of heights, lit once.
//
// What is stamped, and where, is the page's own layout: the cover's words stay in the document (`.bk-plate`), are
// measured there glyph by glyph, and are what a screen reader reads. Once the canvas has them the plate is no
// longer painted, only laid out. The colours are the stylesheet's (hunny.css, "the binder's cloths"), read from it.
//
// One thing, one element: a book has one canvas, carried from card to card when the shelf is laid again, and a
// book that arrives changes inside it: the calf crosses over to the book's cloth and the stamping comes up.

import { picture, pictureNow } from "./pictures";

export type RGB = [number, number, number];
/** `word`, `wordHi`, `wordLo`: the foil the words are struck in, the cover's own unless the book names another
 *  (book.ts, `Cover.words`). */
/** A binding's colours. `crest`, `crestHi`, `crestLo`: the darker cloth at the head (book.ts, `Cover.crest`), down to
 *  `crestH` of the board's height (0, and the cloth's own colours, for a book with none). */
export type Binding = { key: string; leather: boolean; cloth: RGB; hi: RGB; lo: RGB; crest: RGB; crestHi: RGB; crestLo: RGB; crestH: number; foil: RGB; foilHi: RGB; foilLo: RGB; word: RGB; wordHi: RGB; wordLo: RGB; edge: RGB; edgeLo: RGB; edgeDim: RGB; edgeDeep: RGB };

/** What is stamped on a cover, in the cover's own px: glyphs (each where the page laid it), ruled boxes, the
 *  drawing, the ornament. `a`: how much foil (a fine rule takes less). */
type Op =
  | { k: "t"; font: string; z: number; a: number; face: Cut | ""; size: number; w?: 1; g: [string, number, number, number][] } // a word: its text, where it starts, its line, and how wide the page set it (0: a spaced letter, set as it comes)
  | { k: "r"; x: number; y: number; w: number; h: number; lw: number; a: number }
  | { k: "i"; src: string; x: number; y: number; w: number; h: number; a: number; b?: 1 }
  | { k: "o"; x: number; y: number; w: number; h: number; lw: number; d: number; a: number; f?: 1 };

/** The ground a cover is painted on: its heights (the weave, the hinge, the edges) and how each pixel takes the
 *  dye. Made once for a size and a material. */
export type Ground = { W: number; H: number; h: Float32Array; tint: Float32Array };

type Face = {
  id: string;
  canvas: HTMLCanvasElement;
  card: HTMLElement | null;
  cover: HTMLElement | null;
  w: number;
  h: number;
  bound: string; // the binding it wears
  key: string; // what is stamped on it
  from: HTMLCanvasElement | null; // the cloth it is crossing over from
  plain: HTMLCanvasElement | null; // its cloth, nothing stamped
  full: HTMLCanvasElement | null; // its cloth, stamped (held only while the stamping is on its way up or down)
  kc: number; // how far the cloth has crossed over
  ks: number; // how far the stamping is up
  at: number; // when the crossing began (0: none)
  dipAt: number; // when the stamping began to dip or come back (0: not)
  dipFrom: number;
  tries: number;
  ops: Op[] | null; // what is stamped on it, as last measured
  b: Binding | null; // the binding the book in depth is told of: its own, even while the painted face is still calf
  r: number; // its foot corners' radius
  due: boolean; // its book is in but it still lies in calf (reader.ts, "a book arrives whole")
  whole: boolean; // nothing it shows is still to come: the stamping's cuts have come (or will not) and its drawing is in hand
};

// the light: from the upper left, and above (x right, y down, z toward the reader)
const LIGHT = (() => {
  const v = [-0.4, -0.62, 0.7];
  const n = Math.hypot(v[0], v[1], v[2]);
  return { x: v[0] / n, y: v[1] / n, z: v[2] / n };
})();

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const smooth = (t: number) => t * t * (3 - 2 * t);
/** A number from 0 to 1 that is always the same for the same place. */
function hash(x: number, y: number, s: number) {
  let v = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1442695041)) | 0;
  v = Math.imul(v ^ (v >>> 13), 1274126177);
  return ((v ^ (v >>> 16)) >>> 0) / 4294967296;
}
/** A field of such numbers, read smoothly between its points. */
function field(cols: number, rows: number, seed: number) {
  const f = new Float32Array(cols * rows);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) f[j * cols + i] = hash(i, j, seed);
  return (x: number, y: number) => {
    const xi = clamp(Math.floor(x), 0, cols - 2);
    const yi = clamp(Math.floor(y), 0, rows - 2);
    const fx = smooth(clamp(x - xi, 0, 1));
    const fy = smooth(clamp(y - yi, 0, 1));
    const a = f[yi * cols + xi];
    const b = f[yi * cols + xi + 1];
    const c = f[(yi + 1) * cols + xi];
    const d = f[(yi + 1) * cols + xi + 1];
    return a + (b - a) * fx + (c - a + (a - b - c + d) * fx) * fy;
  };
}
/** CSS's `ease`, for a crossing that keeps time with the stylesheet's. */
function ease(t: number) {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  // cubic-bezier(.25, .1, .25, 1): solve x(u) = t, give y(u)
  let u = t;
  for (let i = 0; i < 6; i++) {
    const x = 3 * (1 - u) * (1 - u) * u * 0.25 + 3 * (1 - u) * u * u * 0.25 + u * u * u - t;
    const dx = 3 * (1 - u) * (1 - u) * 0.25 + 6 * (1 - u) * u * (0.25 - 0.25) + 3 * u * u * (1 - 0.25);
    if (Math.abs(dx) < 1e-6) break;
    u = clamp(u - x / dx, 0, 1);
  }
  return 3 * (1 - u) * (1 - u) * u * 0.1 + 3 * (1 - u) * u * u + u * u * u;
}

function rgbOf(css: string): RGB {
  const n = (css.match(/-?[\d.]+(e-?\d+)?%?/g) ?? []).map((x) => (x.endsWith("%") ? parseFloat(x) / 100 : parseFloat(x)));
  if (/^color\(/.test(css)) return [n[0] * 255, n[1] * 255, n[2] * 255];
  return [n[0] ?? 128, n[1] ?? 128, n[2] ?? 128];
}
/** How solid a colour is, as the stylesheet computed it. */
function alphaOf(css: string) {
  const slash = /\/\s*([\d.]+%?)\s*\)/.exec(css);
  if (slash) return slash[1].endsWith("%") ? parseFloat(slash[1]) / 100 : parseFloat(slash[1]);
  const four = /^rgba\([^,]+,[^,]+,[^,]+,\s*([\d.]+)\)/.exec(css);
  return four ? parseFloat(four[1]) : 1;
}
const px = (v: string) => parseFloat(v) || 0;

// ---------- the ground ----------
/** The cover's heights and dye, in the canvas's pixels (`s` of them to a px). A cloth is a plain weave, a thread
 *  to the px, each thread with its own thickness, its own lumps along its length and its own take of the dye. Calf
 *  is a fine pebble. On both: the binding's round at the head, the hinge's groove below it, and the edges of the
 *  board rolling off (the foot's corners are the cover's own, `r`). Heights are in pixels, so a slope is a slope
 *  at any size. */
function ground(w: number, h: number, s: number, leather: boolean, r: number): Ground {
  const W = Math.max(1, Math.round(w * s));
  const H = Math.max(1, Math.round(h * s));
  const hh = new Float32Array(W * H);
  const tint = new Float32Array(W * H);
  const seed = leather ? 11 : 5;
  const mott = field(Math.ceil(w / 26) + 3, Math.ceil(h / 26) + 3, seed + 1);
  // the board's own form, the same under any covering
  const form = (xc: number, yc: number) => {
    let z = 0;
    // the head: the cloth comes round the binding, then dips into the groove the board swings in
    if (yc < 3.2) z -= 1.5 * (1 - yc / 3.2) * (1 - yc / 3.2);
    const gy = (yc - 9.4) / 1.55;
    z -= 0.95 * Math.exp(-gy * gy);
    // the fore-edges and the foot: the board's edge is not sharp, and its two foot corners are round
    let d = Math.min(xc, w - xc, h - yc);
    if (yc > h - r) {
      const cx = xc < r ? r : xc > w - r ? w - r : -1;
      if (cx >= 0) d = r - Math.hypot(xc - cx, yc - (h - r));
    }
    if (d < 1.7) z -= 1.15 * (1 - Math.max(d, 0) / 1.7) * (1 - Math.max(d, 0) / 1.7);
    return z * s;
  };
  if (leather) {
    const n1 = field(Math.ceil(w / 0.85) + 3, Math.ceil(h / 0.85) + 3, seed + 2);
    const n2 = field(Math.ceil(w / 2.3) + 3, Math.ceil(h / 2.3) + 3, seed + 3);
    const n3 = field(Math.ceil(w / 7) + 3, Math.ceil(h / 7) + 3, seed + 4);
    for (let y = 0; y < H; y++) {
      const yc = (y + 0.5) / s;
      for (let x = 0; x < W; x++) {
        const xc = (x + 0.5) / s;
        const a = n1(xc / 0.85, yc / 0.85);
        const b = n2(xc / 2.3, yc / 2.3);
        const c = n3(xc / 7, yc / 7);
        const i = y * W + x;
        hh[i] = (0.3 * a + 0.36 * b + 0.3 * c) * 0.62 * s + form(xc, yc);
        tint[i] = (0.9 + 0.2 * c) * (0.955 + 0.09 * mott(xc / 26, yc / 26)) * (0.97 + 0.06 * b);
      }
    }
    return { W, H, h: hh, tint };
  }
  const p = s; // a thread to the px
  const nW = Math.ceil(W / p) + 1;
  const nF = Math.ceil(H / p) + 1;
  // across a thread it is round; along the other threads it goes over and under
  const ix = new Int32Array(W);
  const rx = new Float32Array(W);
  const bu = new Float32Array(W);
  for (let x = 0; x < W; x++) {
    const u = (x + 0.5) / p;
    const i = Math.floor(u);
    const f = u - i - 0.5 - (hash(i, 0, seed + 2) - 0.5) * 0.22;
    ix[x] = i;
    rx[x] = f * f < 0.25 ? Math.sqrt(1 - 4 * f * f) : 0;
    bu[x] = Math.abs(Math.sin(Math.PI * u));
  }
  const jy = new Int32Array(H);
  const ry = new Float32Array(H);
  const bv = new Float32Array(H);
  for (let y = 0; y < H; y++) {
    const v = (y + 0.5) / p;
    const j = Math.floor(v);
    const f = v - j - 0.5 - (hash(0, j, seed + 3) - 0.5) * 0.22;
    jy[y] = j;
    ry[y] = f * f < 0.25 ? Math.sqrt(1 - 4 * f * f) : 0;
    bv[y] = Math.abs(Math.sin(Math.PI * v));
  }
  // along each thread: how thick it is there (it wanders, and now and then there is a slub)
  const along = (n: number, len: number, run: number, sd: number) => {
    const t = new Float32Array(n * len);
    for (let k = 0; k < n; k++) {
      const big = 0.86 + 0.28 * hash(k, 7, sd); // its own gauge
      for (let q = 0; q < len; q++) {
        const z = q / run;
        const z0 = Math.floor(z);
        const v = hash(k, z0, sd + 1) + (hash(k, z0 + 1, sd + 1) - hash(k, z0, sd + 1)) * smooth(z - z0);
        const zz = q / (run * 3.3);
        const lump = hash(k, Math.floor(zz), sd + 2) > 0.955 ? Math.sin(Math.PI * (zz - Math.floor(zz))) * 0.55 : 0;
        t[k * len + q] = big * (0.8 + 0.4 * v) + lump;
      }
    }
    return t;
  };
  const slW = along(nW, H, 5 * s, seed + 4);
  const slF = along(nF, W, 9 * s, seed + 7);
  const dyeW = new Float32Array(nW);
  const dyeF = new Float32Array(nF);
  for (let i = 0; i < nW; i++) dyeW[i] = hash(i, 3, seed + 10) - 0.5;
  for (let j = 0; j < nF; j++) dyeF[j] = hash(4, j, seed + 11) - 0.5;
  for (let y = 0; y < H; y++) {
    const yc = (y + 0.5) / s;
    const j = jy[y];
    for (let x = 0; x < W; x++) {
      const xc = (x + 0.5) / s;
      const i = ix[x];
      const par = (i + j) & 1 ? -1 : 1;
      const hw = 0.5 * par * bv[y] + 0.62 * rx[x] * slW[i * H + y];
      const hf = -0.5 * par * bu[x] + 0.62 * ry[y] * slF[j * W + x];
      const top = hw > hf ? hw : hf;
      const dye = hw > hf ? dyeW[i] : dyeF[j];
      const k = y * W + x;
      hh[k] = top * 0.18 * s + form(xc, yc);
      // a thread that lies deep is in the others' shade; each takes the dye a little differently
      tint[k] = (1 + 0.05 * dye) * (0.93 + 0.07 * clamp(top + 0.3, 0, 1)) * (0.965 + 0.07 * mott(xc / 26, yc / 26));
    }
  }
  return { W, H, h: hh, tint };
}

// ---------- the paint ----------
/** The cloth's colour at a place before the light's fine work: the cloth's lit side at the upper left crossing to
 *  its shaded side at the lower right, and a soft pool of light near the head. A crest is the same light on its
 *  darker cloth, the board's cloth laid over its edge: a shade on the crest under the lip, a catch of light on it
 *  (book3d.ts draws it so, FRAG_COLOR). */
function wash(b: Binding, W: number, H: number, s: number) {
  const dx = Math.sin((140 * Math.PI) / 180);
  const dy = -Math.cos((140 * Math.PI) / 180);
  const len = Math.abs(W * dx) + Math.abs(H * dy);
  // calf is drawn as the book in depth lies in it (book3d.ts): an even skin under a soft light, so the painted one
  // that stands in for it before that is drawn is not another book (Marcos, 5 Dec: "the placeholder book is
  // different than the magically loading one")
  const span = b.leather ? 0.28 : 1;
  const g0 = b.leather ? 0.04 : 0.13;
  const warm = b.leather ? [1.045, 1, 1.03] : [1, 1, 1]; // the light the book in depth is lit by
  // the crest's edge, in px of this map (`s` of them to a px of cover)
  const cy = b.crestH * H;
  const px = s;
  return (x: number, y: number, out: Float32Array) => {
    const t = clamp(((x - W / 2) * dx + (y - H / 2) * dy) / len + 0.5, 0, 1);
    const e = Math.hypot((x / W - 0.22) / 1.2, (y / H - 0.12) / 0.9);
    const glow = e < 0.6 ? g0 * (1 - e / 0.6) : 0;
    const d = b.crestH ? (y + 0.5 - cy) / px : 1e9; // px of cover below the crest's edge
    const k = clamp(0.5 - d / 1.2, 0, 1); // how much of the crest is here
    const lip = b.crestH ? (d < 0 ? 1 - 0.3 * clamp(1 + d / 1.6, 0, 1) : 1 + 0.12 * clamp(1 - d / 0.7, 0, 1)) : 1;
    for (let c = 0; c < 3; c++) {
      const base = b.cloth[c] + (b.crest[c] - b.cloth[c]) * k;
      const hi = base + (b.hi[c] + (b.crestHi[c] - b.hi[c]) * k - base) * span;
      const lo = base + (b.lo[c] + (b.crestLo[c] - b.lo[c]) * k - base) * span;
      const v = (t < 0.46 ? hi + (base - hi) * (t / 0.46) : base + (lo - base) * ((t - 0.46) / 0.54)) * lip;
      out[c] = (v + (255 - v) * glow) * warm[c];
    }
  };
}
const slope = (g: Float32Array, W: number, H: number, x: number, y: number, out: Float32Array) => {
  const i = y * W + x;
  out[0] = (g[x < W - 1 ? i + 1 : i] - g[x > 0 ? i - 1 : i]) * (x > 0 && x < W - 1 ? 0.5 : 1);
  out[1] = (g[y < H - 1 ? i + W : i] - g[y > 0 ? i - W : i]) * (y > 0 && y < H - 1 ? 0.5 : 1);
};
/** How lit a slope is, 1 on the flat. */
const lit = (gx: number, gy: number) => (LIGHT.z - gx * LIGHT.x - gy * LIGHT.y) / Math.sqrt(1 + gx * gx + gy * gy) / LIGHT.z;

/** The cloth with nothing stamped on it. */
function paintPlain(g: Ground, b: Binding, s: number): ImageData {
  const { W, H, h, tint } = g;
  const img = new ImageData(W, H);
  const d = img.data;
  const base = wash(b, W, H, s);
  const col = new Float32Array(3);
  const gr = new Float32Array(2);
  // calf as the book in depth lights it: its pebble a little softer than a cloth's weave, its dye more even
  const soft = b.leather ? 0.5 : 0.8;
  const dye = b.leather ? 0.45 : 1;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      slope(h, W, H, x, y, gr);
      const l = lit(gr[0], gr[1]);
      let m = clamp(1 + soft * (l - 1), 0.4, 1.7) * (1 + dye * (tint[i] - 1));
      base(x, y, col);
      // calf has a little shine where it faces the light
      const sheen = b.leather && l > 1.04 ? Math.min(0.05, (l - 1.04) * 0.2) : 0;
      m += (hash(x, y, 3) - 0.5) * 0.012;
      d[i * 4] = col[0] * m + (255 - col[0] * m) * sheen;
      d[i * 4 + 1] = col[1] * m + (255 - col[1] * m) * sheen;
      d[i * 4 + 2] = col[2] * m + (255 - col[2] * m) * sheen;
      d[i * 4 + 3] = 255;
    }
  }
  return img;
}

/** The same cloth, stamped: `mask` is where the foil is (0 to 255; its alpha), and which (its red: the cover's
 *  foil where it is full, the words' own where it is none). The foil's bed is flattened and sunk into the
 *  cloth; the heights are lit again where the stamping changed them, and the foil takes the light as metal does. */
function paintStamped(g: Ground, b: Binding, plain: ImageData, mask: Uint8ClampedArray, s: number): ImageData {
  const { W, H, h, tint } = g;
  const n = W * H;
  // the bed: the mask, softened a pixel, so the cloth goes down into it over a shoulder and not off a cliff
  const m0 = new Float32Array(n);
  const t0 = new Float32Array(n);
  for (let i = 0; i < n; i++) m0[i] = mask[i * 4 + 3] / 255;
  const pass = (src: Float32Array, dst: Float32Array, step: number, len: number, lines: number, stride: number) => {
    for (let q = 0; q < lines; q++) {
      const o = q * stride;
      for (let k = 0; k < len; k++) {
        const i = o + k * step;
        const a = src[k > 0 ? i - step : i];
        const c = src[k < len - 1 ? i + step : i];
        dst[i] = (a + 2 * src[i] + c) * 0.25;
      }
    }
  };
  const bed = new Float32Array(n);
  pass(m0, t0, 1, W, H, W);
  pass(t0, bed, W, H, W, 1);
  const depth = 0.3 * s;
  const hs = new Float32Array(n);
  // the weave pressed flat under the foil itself (book3d.ts: no thread left to glint along a thin rule)
  for (let i = 0; i < n; i++) hs[i] = h[i] * (1 - 0.5 * bed[i]) * (1 - 0.96 * m0[i]) - depth * bed[i];
  const img = new ImageData(new Uint8ClampedArray(plain.data), W, H);
  const d = img.data;
  const base = wash(b, W, H, s);
  const sky = field(8, 10, 21); // the room the foil shows is not even
  const col = new Float32Array(3);
  const gr = new Float32Array(2);
  const soft = b.leather ? 0.5 : 0.8;
  const dye = b.leather ? 0.45 : 1; // as `paintPlain`
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (bed[i] < 0.004) continue;
      slope(hs, W, H, x, y, gr);
      const l = lit(gr[0], gr[1]);
      const a = m0[i];
      // the cloth here, lit on its new slope (the shoulder going down into the bed, and coming up out of it)
      const m = clamp(1 + soft * (l - 1), 0.34, 1.7) * (1 + dye * (tint[i] - 1)) * (1 - 0.1 * bed[i] * (1 - a));
      base(x, y, col);
      let r = col[0] * m;
      let gg = col[1] * m;
      let bb = col[2] * m;
      if (a > 0.004) {
        // the foil: what it shows is the room, brightest in a band across the title, and every small slope of it
        // (the walls of its bed) throws that off; no grain of its own, which at a phone's 3× reads as a ragged edge
        const v = y / H + 0.3 * (x / W);
        const room = 0.64 + 0.13 * Math.cos(2 * Math.PI * (v - 0.72) * 1.35) + 0.26 * (sky((x / W) * 5, (y / H) * 7) - 0.5);
        const f = room + 1.35 * (l - 1);
        const wq = 1 - mask[i * 4] / 255; // how much of it is the words' foil
        for (let c = 0; c < 3; c++) {
          const F = b.foil[c] + (b.word[c] - b.foil[c]) * wq;
          const Fh = b.foilHi[c] + (b.wordHi[c] - b.foilHi[c]) * wq;
          const lo = (b.foilLo[c] + (b.wordLo[c] - b.foilLo[c]) * wq) * 0.72;
          const fo = f <= 0 ? lo : f < 0.5 ? lo + (F - lo) * (f / 0.5) : f < 1 ? F + (Fh - F) * ((f - 0.5) / 0.5) : Fh;
          if (c === 0) r += (fo - r) * a;
          else if (c === 1) gg += (fo - gg) * a;
          else bb += (fo - bb) * a;
        }
      }
      d[i * 4] = r;
      d[i * 4 + 1] = gg;
      d[i * 4 + 2] = bb;
    }
  }
  return img;
}

// ---------- the measure ----------
/** What is stamped on this cover and where, read from its plate as the page laid it out. Nothing where it cannot
 *  be read now (the card is being turned, or is not on the page). */
function measure(cover: HTMLElement, w: number, h: number): Op[] | null {
  const plate = cover.querySelector<HTMLElement>(".bk-plate");
  if (!plate || !plate.firstElementChild) return null;
  const cr = cover.getBoundingClientRect();
  if (!cr.width || !cr.height) return null;
  const kx = w / cr.width;
  const ky = h / cr.height;
  if (Math.abs(kx - ky) > 0.02 * kx) return null; // not square to the screen (in the hand, or in flight)
  const X = (v: number) => (v - cr.left) * kx;
  const Y = (v: number) => (v - cr.top) * ky;
  const ops: Op[] = [];
  // the ruled frame, and the finer rule inside it
  const ps = getComputedStyle(plate);
  const pr = plate.getBoundingClientRect();
  const lw = px(ps.borderTopWidth);
  if (lw) ops.push({ k: "r", x: X(pr.left) + lw / 2, y: Y(pr.top) + lw / 2, w: pr.width * kx - lw, h: pr.height * ky - lw, lw, a: alphaOf(ps.borderTopColor) });
  const inn = getComputedStyle(plate, "::before");
  const il = px(inn.left);
  const ilw = px(inn.borderTopWidth);
  if (ilw && il && inn.content !== "none") {
    ops.push({ k: "r", x: X(pr.left) + lw + il + ilw / 2, y: Y(pr.top) + lw + px(inn.top) + ilw / 2, w: pr.width * kx - 2 * lw - il - px(inn.right) - ilw, h: pr.height * ky - 2 * lw - px(inn.top) - px(inn.bottom) - ilw, lw: ilw, a: alphaOf(inn.borderTopColor) });
  }
  // the drawing
  const ink = plate.querySelector<HTMLElement>(".lib-art .ink[data-src]");
  if (ink) {
    const r = ink.getBoundingClientRect();
    if (r.width && r.height) ops.push({ k: "i", src: ink.dataset.src!, x: X(r.left), y: Y(r.top), w: r.width * kx, h: r.height * ky, a: parseFloat(ink.dataset.fade ?? "") || 1, ...(ink.dataset.baked !== undefined ? { b: 1 as const } : {}) });
  }
  // the ornament: a short rule that fades at its ends, a lozenge on it
  const orn = plate.querySelector<HTMLElement>(".lib-orn");
  if (orn) {
    const r = orn.getBoundingClientRect();
    const line = getComputedStyle(orn, "::before");
    const loz = getComputedStyle(orn, "::after");
    ops.push({ k: "o", x: X(r.left), y: Y(r.top), w: r.width * kx, h: r.height * ky, lw: px(line.height) || 1, d: px(loz.width) || r.width * kx * 0.11, a: parseFloat(line.opacity) || 1, ...(orn.dataset.foil ? { f: 1 as const } : {}) });
  }
  // the words, glyph by glyph where the page put them
  const range = document.createRange();
  for (const el of plate.querySelectorAll<HTMLElement>(".lib-title, .lib-sub, .lib-by")) {
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const runs: { cs: CSSStyleDeclaration; g: [string, number, number, number][] }[] = [];
    for (let node = walk.nextNode() as Text | null; node; node = walk.nextNode() as Text | null) {
      const cs = getComputedStyle(node.parentElement!);
      const upper = cs.textTransform === "uppercase";
      const spaced = px(cs.letterSpacing) !== 0;
      const g: [string, number, number, number][] = [];
      const text = node.data;
      let word = "";
      let wx = 0;
      let wy = 0;
      let wr = 0;
      const put = () => {
        if (word) g.push([word, wx, wy, spaced ? 0 : wr - wx]);
        word = "";
      };
      for (let i = 0; i < text.length; ) {
        const ch = String.fromCodePoint(text.codePointAt(i)!);
        range.setStart(node, i);
        range.setEnd(node, i + ch.length);
        i += ch.length;
        const r = range.getClientRects()[0];
        if (!r || !r.width || /\s/.test(ch)) {
          put();
          continue;
        }
        const out = upper ? ch.toUpperCase() : ch;
        // spaced letters are set one by one; a word set solid is drawn whole, so its kerning is its own
        if (spaced || !word || Math.abs(r.top - wy) > 0.5 || Math.abs(r.left - wr) > 0.6) {
          put();
          word = out;
          wx = r.left;
          wy = r.top;
        } else word += out;
        wr = r.right;
      }
      put();
      if (g.length) runs.push({ cs, g });
    }
    if (!runs.length) continue;
    // where the first line's letters stand: a thing of no size set on the line stands on it, and its foot is
    // measured against the top of the first glyph's box beside it
    const probe = document.createElement("span");
    probe.style.cssText = "display:inline-block;width:0;height:0;vertical-align:baseline";
    el.insertBefore(probe, el.firstChild);
    let top: number | null = null;
    const again = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let nd = again.nextNode() as Text | null; nd && top === null; nd = again.nextNode() as Text | null) {
      for (let i = 0; i < nd.data.length && top === null; i++) {
        if (/\s/.test(nd.data[i])) continue;
        range.setStart(nd, i);
        range.setEnd(nd, i + 1);
        const r = range.getClientRects()[0];
        if (r && r.width) top = r.top;
      }
    }
    const baseDrop = top === null ? 0 : probe.getBoundingClientRect().bottom - top;
    probe.remove();
    if (!baseDrop) continue;
    for (const { cs, g } of runs) {
      const size = px(cs.fontSize);
      // an optical size the stylesheet asks for is had by setting the type at that size and scaling it
      const opsz = /"opsz"\s+([\d.]+)/.exec(cs.fontVariationSettings ?? "");
      const at = opsz ? parseFloat(opsz[1]) : size;
      ops.push({
        k: "t",
        font: `${cs.fontStyle} ${cs.fontWeight} ${at}px ${cs.fontFamily}`,
        z: size / at,
        face: el.classList.contains("lib-title") ? (plate.classList.contains("script") ? "" : "title") : el.classList.contains("lib-sub") ? "sub" : el.classList.contains("lib-by") ? "by" : "",
        size,
        ...(el.dataset.foil ? { w: 1 as const } : {}),
        a: alphaOf(cs.color) * (parseFloat(cs.opacity) || 1),
        g: g.map(([c, x, y, wd]) => [c, +X(x).toFixed(2), +Y(y + baseDrop).toFixed(2), +(wd * kx).toFixed(2)]),
      });
    }
  }
  return ops;
}

// ---------- the type the stamping is struck from ----------
// Marcos, 5 Dec, on an iPhone: "The text in the book still doesn't look sharp." A canvas sets type its own way: Safari
// draws a variable face at the size it is asked for, in its own cut of the axes, and at the 7 or 8 px a cover's words
// are set in it rounds and thins them. So the stamping is struck from fixed cuts of the covers' faces, the very cuts
// the page sets (Bodoni Moda SemiBold at optical size 8 for the title, Newsreader Italic at 8 for the line under it,
// Inter SemiBold for the author), each set at BIG px and drawn down to size: the same letters in every browser, as
// sharp as the map they are drawn into. They come as bytes (fetch, then FontFace), so they load wherever the page's
// own files do (public/kit/hunny/fonts/, with their licence).
export type Cut = "title" | "sub" | "by";
const CUT_FAMILY = "hunny-stamp-";
const BIG = 96;
let cutsIn = false;
let cutsDone = false; // the cuts have come, or it is known they will not
let cutsAsked: Promise<boolean> | null = null;
/** Fetch the cuts once, from `base`. Says whether they are in. */
export function cuts(base: string): Promise<boolean> {
  cutsAsked ??= Promise.all(
    (["title", "sub", "by"] as Cut[]).map(async (c) => {
      const r = await fetch(`${base}stamp-${c}.woff2`);
      if (!r.ok) throw new Error(`stamp-${c}: ${r.status}`);
      const face = new FontFace(`${CUT_FAMILY}${c}`, await r.arrayBuffer());
      await face.load();
      document.fonts.add(face);
    }),
  ).then(
    () => (cutsDone = cutsIn = true),
    () => !(cutsDone = true),
  );
  return cutsAsked;
}

/** The stamping as a mask: every op drawn solid, as much foil as it takes. Says whether a drawing was missing. */
function maskOf(ops: Op[], W: number, H: number, s: number): { data: Uint8ClampedArray; lack: string[] } | null {
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  const lack: string[] = [];
  ctx.fillStyle = ctx.strokeStyle = "#fff";
  /** A run of words. */
  const type = (o: Extract<Op, { k: "t" }>) => {
    ctx.globalAlpha = o.a;
    // the type is struck from its fixed cut where it has come (`cuts`), set large and drawn down to size; else
    // from the page's own face at the size it is set in
    const cut = o.face && cutsIn ? o.face : "";
    const z = cut ? o.size / BIG : o.z;
    ctx.font = cut ? `${BIG}px "${CUT_FAMILY}${cut}"` : o.font;
    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left";
    for (const [ch, x, y, wd] of o.g) {
      // a word is drawn as wide as the page set it: a canvas can measure a face a little apart from the page
      // (Safari's ran "of" into "Fangorn", Marcos, 5 Dec), and the spaces between words are the page's
      const cw = wd ? ctx.measureText(ch).width * z : 0;
      const fit = cw > 0 ? clamp(wd / cw, 0.85, 1.15) : 1;
      ctx.setTransform(s * z * fit, 0, 0, s * z, x * s, y * s);
      ctx.fillText(ch, 0, 0);
    }
  };
  /** The ornament: a short rule that fades at its ends, a lozenge on it; `paint`, the mask colour (r,g,b) it goes in. */
  const gem = (o: Extract<Op, { k: "o" }>, paint: string) => {
    ctx.setTransform(s, 0, 0, s, 0, 0);
    ctx.globalAlpha = o.a;
    const cy = o.y + o.h / 2;
    const gr = ctx.createLinearGradient(o.x, 0, o.x + o.w, 0);
    gr.addColorStop(0, `rgba(${paint},0)`);
    gr.addColorStop(0.3, `rgb(${paint})`);
    gr.addColorStop(0.7, `rgb(${paint})`);
    gr.addColorStop(1, `rgba(${paint},0)`);
    ctx.fillStyle = gr;
    ctx.fillRect(o.x, cy - o.lw / 2, o.w, o.lw);
    ctx.fillStyle = `rgb(${paint})`;
    ctx.globalAlpha = 1;
    const q = o.d / Math.SQRT2;
    ctx.beginPath();
    ctx.moveTo(o.x + o.w / 2, cy - q);
    ctx.lineTo(o.x + o.w / 2 + q, cy);
    ctx.lineTo(o.x + o.w / 2, cy + q);
    ctx.lineTo(o.x + o.w / 2 - q, cy);
    ctx.closePath();
    ctx.fill();
  };
  for (const o of ops) {
    ctx.setTransform(s, 0, 0, s, 0, 0);
    ctx.globalAlpha = o.a;
    if (o.k === "r") {
      ctx.lineWidth = o.lw;
      ctx.strokeRect(o.x, o.y, o.w, o.h);
    } else if (o.k === "i") {
      const im = pictureNow(o.src);
      if (!im) {
        lack.push(o.src);
        continue;
      }
      const k = Math.min(o.w / im.naturalWidth, o.h / im.naturalHeight);
      const dw = im.naturalWidth * k;
      const dh = im.naturalHeight * k;
      ctx.imageSmoothingQuality = "high";
      // a die cannot hold a line finer than the foil: the drawing's hairlines are struck a little fuller
      // (struck twice: a drawing that takes less foil is struck at the alpha whose two strikes come to that)
      // (a finished drawing, `art.baked`, is struck once as it came)
      ctx.globalAlpha = o.b ? 1 : 1 - Math.sqrt(1 - Math.min(o.a, 0.999));
      for (let k = 0; k < (o.b ? 1 : 2); k++) ctx.drawImage(im, o.x + (o.w - dw) / 2, o.y + (o.h - dh) / 2, dw, dh);
    } else if (o.k === "o") {
      if (!o.f) gem(o, "255,255,255");
    } else if (!o.w) type(o);
  }
  // words in a foil of their own (book.ts, `Cover.words`) are struck over the drawing, in a mask colour with no red
  // (paintStamped, book3d.ts). (A margin of bare cloth cleared round them was tried, and not kept: Marcos, 9 Dec)
  const own = ops.filter((o): o is Extract<Op, { k: "t" }> => o.k === "t" && !!o.w);
  const gems = ops.filter((o): o is Extract<Op, { k: "o" }> => o.k === "o" && !!o.f);
  if (own.length || gems.length) {
    // all that is struck so far is the cover's own foil, whatever colour its drawing came in: white, as it covers
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-in";
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "rgb(0,255,255)";
    for (const o of own) type(o);
    for (const o of gems) gem(o, "0,255,255");
  }
  return { data: ctx.getImageData(0, 0, W, H).data, lack };
}

// ---------- the covers on the shelf ----------
/** A cover as the book in depth takes it (book3d.ts): its size, its binding's colours (the stylesheet's, 0 to 255)
 *  and the two maps it is made from, at any scale: the ground's heights and dye, and where the foil is. The maps
 *  are made here, where the page's layout and its drawings are. */
export type CoverInfo = {
  id: string;
  card: HTMLElement;
  w: number;
  h: number;
  r: number; // the foot corners' radius
  plain: boolean; // lying in calf until its book arrives
  /** Nothing it shows is still to come: its stamping is struck from the cuts with its drawing in hand (a plain
   *  cover is always whole). Until it is, the book in depth does not take over (book3d.ts). */
  whole: boolean;
  leather: boolean;
  binding: string; // "<cloth>|<foil>", as the book names them (the cloth "<cloth>~leather+<crest>@<h>" in leather, with a crest)
  colors: Pick<Binding, "cloth" | "hi" | "lo" | "crest" | "crestH" | "foil" | "foilHi" | "foilLo" | "word" | "wordHi" | "wordLo" | "edge" | "edgeLo" | "edgeDim" | "edgeDeep">;
  key: string; // changes whenever the size, the binding or the stamping does
  /** The ground at `s` px of map to a px of cover (cached; shared with the painting at the same scale). */
  ground(s: number): Ground;
  /** Where the foil is, one byte a px at `s` (the alpha of an RGBA mask), or nothing where nothing is stamped. */
  stamp(s: number): Uint8ClampedArray | null;
  /** The same book as it lies until it has arrived: in calf, nothing stamped (the book in depth comes in as that,
   *  and turns into this). */
  calf(): CoverInfo;
};

export type Covers = {
  /** This card's cover is to be painted (it was made, or its book has arrived: `struck`, the cloth crosses over
   *  and the stamping comes up). */
  lay(card: HTMLElement, struck?: boolean): void;
  /** The stamping dips (the shelf is changing language) and comes back. */
  dip(on: boolean): void;
  /** Hear of every cover as it is laid or changes (`struck`: its book has just arrived), and of the dip. What is on
   *  the shelf already is told at once. Says how to stop. */
  watch(cover: (f: CoverInfo, struck: boolean) => void, dip: (on: boolean) => void): () => void;
  drop(): void;
};

export function covers(root: HTMLElement, fonts?: string): Covers {
  const faces = new Map<string, Face>();
  const byCover = new Map<Element, Face>();
  const grounds = new Map<string, Ground>();
  const plains = new Map<string, { img: ImageData; canvas: HTMLCanvasElement }>();
  const bindings = new Map<string, Binding>();
  let dipped = false;
  let raf = 0;
  let dead = false;
  const watchers = new Set<{ cover: (f: CoverInfo, struck: boolean) => void; dip: (on: boolean) => void }>();
  /** What the book in depth is told of a face. */
  function infoOf(f: Face): CoverInfo | null {
    const card = f.card;
    const b = f.b;
    if (!card || !b || !f.w) return null;
    // a book that is in but still lies in calf (due) is told of as it will be: the book in depth makes it ready
    // while the painted face keeps the calf
    const plain = card.classList.contains("plain") && !f.due;
    const { w, h, r } = f;
    const ops = plain ? null : f.ops;
    return {
      id: f.id,
      card,
      w,
      h,
      r,
      plain,
      whole: plain || (!!ops && f.whole),
      leather: b.leather,
      binding: b.key,
      colors: b,
      key: `${w.toFixed(2)}x${h.toFixed(2)}|${b.key}|${plain ? "plain" : f.key}`,
      ground: (s) => groundOf(w, h, s, b.leather, r),
      // a stamp is never struck without its drawing (one let go once it was up in the GL, book3d.ts): none, and the
      // drawing fetched again; the book keeps the stamp it has (Marcos, 9 Dec: the collage glitched as the book closed)
      stamp: (s) => {
        if (!ops || !ops.length) return null;
        const m = maskOf(ops, Math.round(w * s), Math.round(h * s), s);
        if (m?.lack.length) {
          for (const src of m.lack) void picture(src);
          return null;
        }
        return m?.data ?? null;
      },
      calf: () => calfOf(f.id, card, w, h, r),
    };
  }
  function calfOf(id: string, card: HTMLElement, w: number, h: number, r: number): CoverInfo {
    const c = bindingOf("calf", "");
    const i: CoverInfo = {
      id,
      card,
      w,
      h,
      r,
      plain: true,
      whole: true,
      leather: c.leather,
      binding: c.key,
      colors: c,
      key: `${w.toFixed(2)}x${h.toFixed(2)}|${c.key}|plain`,
      ground: (s) => groundOf(w, h, s, c.leather, r),
      stamp: () => null,
      calf: () => i,
    };
    return i;
  }
  function tell(f: Face, struck: boolean) {
    if (!watchers.size) return;
    const i = infoOf(f);
    if (i) for (const w of watchers) w.cover(i, struck);
  }
  const scale = () => clamp(Math.round(window.devicePixelRatio || 1), 2, 3);

  // the binder's colours are the stylesheet's: a swatch that wears the cloth and the foil, and is asked
  const swatch = document.createElement("i");
  swatch.className = "bk-swatch";
  swatch.hidden = true;
  root.appendChild(swatch);
  function bindingOf(cloth: string, foil: string, words = "", crest = "", crestH = 0, leather = false): Binding {
    const key = `${cloth}${leather ? "~leather" : ""}${crest && crestH > 0 ? `+${crest}@${crestH}` : ""}|${foil}${words ? `|${words}` : ""}`;
    let b = bindings.get(key);
    if (b) return b;
    if (cloth) swatch.dataset.cloth = cloth;
    else delete swatch.dataset.cloth;
    if (foil) swatch.dataset.foil = foil;
    else delete swatch.dataset.foil;
    const read = (name: string) => {
      swatch.style.color = `var(${name})`;
      return rgbOf(getComputedStyle(swatch).color);
    };
    b = {
      key,
      // calf, and a book bound in leather of its cloth's colours (book.ts, `Cover.leather`)
      leather: cloth === "calf" || leather,
      cloth: read("--cloth"),
      hi: read("--cloth-hi"),
      lo: read("--cloth-lo"),
      crest: [0, 0, 0],
      crestHi: [0, 0, 0],
      crestLo: [0, 0, 0],
      crestH: 0,
      foil: read("--foil"),
      foilHi: read("--foil-hi"),
      foilLo: read("--foil-lo"),
      word: [0, 0, 0],
      wordHi: [0, 0, 0],
      wordLo: [0, 0, 0],
      edge: read("--edge"),
      edgeLo: read("--edge-lo"),
      edgeDim: read("--edge-dim"),
      edgeDeep: read("--edge-deep"),
    };
    // the crest's colours, from its `[data-crest]` (hunny.css); none, the cloth's own
    if (crest && crestH > 0) {
      swatch.dataset.crest = crest;
      b.crest = read("--crest");
      b.crestHi = read("--crest-hi");
      b.crestLo = read("--crest-lo");
      b.crestH = crestH;
      delete swatch.dataset.crest;
    } else {
      b.crest = b.cloth;
      b.crestHi = b.hi;
      b.crestLo = b.lo;
    }
    if (words) swatch.dataset.foil = words;
    b.word = words ? read("--foil") : b.foil;
    b.wordHi = words ? read("--foil-hi") : b.foilHi;
    b.wordLo = words ? read("--foil-lo") : b.foilLo;
    bindings.set(key, b);
    return b;
  }
  const canvasOf = (img: ImageData) => {
    const c = document.createElement("canvas");
    c.width = img.width;
    c.height = img.height;
    c.getContext("2d")?.putImageData(img, 0, 0);
    return c;
  };
  const copyOf = (src: HTMLCanvasElement) => {
    const c = document.createElement("canvas");
    c.width = src.width;
    c.height = src.height;
    c.getContext("2d")?.drawImage(src, 0, 0);
    return c;
  };
  function groundOf(w: number, h: number, s: number, leather: boolean, r: number) {
    const key = `${w.toFixed(2)}x${h.toFixed(2)}@${s}|${leather ? "calf" : "cloth"}|${r}`;
    let g = grounds.get(key);
    if (!g) {
      if (grounds.size > 5) grounds.delete(grounds.keys().next().value!);
      g = ground(w, h, s, leather, r);
      grounds.set(key, g);
    }
    return g;
  }
  function plainOf(w: number, h: number, s: number, b: Binding, r: number) {
    const key = `${w.toFixed(2)}x${h.toFixed(2)}@${s}|${b.key.split("|")[0]}|${r}`;
    let p = plains.get(key);
    if (!p) {
      if (plains.size > 11) plains.delete(plains.keys().next().value!);
      const img = paintPlain(groundOf(w, h, s, b.leather, r), b, s);
      p = { img, canvas: canvasOf(img) };
      plains.set(key, p);
    }
    return p;
  }

  /** What the canvas shows now: the cloth it came from under the cloth it has, and the stamping over them. */
  function show(f: Face) {
    const ctx = f.canvas.getContext("2d");
    if (!ctx || !f.plain) return;
    ctx.globalAlpha = 1;
    if (f.from && f.kc < 1) {
      ctx.drawImage(f.from, 0, 0);
      ctx.globalAlpha = f.kc;
    }
    ctx.drawImage(f.plain, 0, 0);
    if (f.full && f.ks > 0) {
      ctx.globalAlpha = f.ks;
      ctx.drawImage(f.full, 0, 0);
    }
    ctx.globalAlpha = 1;
    f.cover?.classList.add("lit");
  }
  const moving = (f: Face) => f.at !== 0 || f.dipAt !== 0;
  // with motion reduced the stylesheet changes everything at once (hunny.css: transition-duration 0s), and so does
  // the canvas: each change goes straight to its end, on the next frame
  const calm = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : null;
  function tick(now: number) {
    raf = 0;
    let more = false;
    const quiet = !!calm?.matches;
    for (const f of faces.values()) {
      if (!moving(f)) continue;
      if (f.at) {
        // the cloth crosses over in .7 s and the stamping comes up in .6 s, a moment after (as the board's edges
        // do in the stylesheet: hunny.css, "A BOOK ARRIVES")
        const t = quiet ? 1e9 : now - f.at;
        f.kc = ease(t / 700);
        f.ks = dipped ? 0 : ease((t - 200) / 600);
        if (t >= 800) {
          f.at = 0;
          f.kc = 1;
          f.from = null;
        }
      } else if (f.dipAt) {
        const to = dipped ? 0 : 1;
        const t = quiet ? 1 : (now - f.dipAt) / 160;
        f.ks = f.dipFrom + (to - f.dipFrom) * ease(t);
        if (t >= 1) {
          f.dipAt = 0;
          f.ks = to;
        }
      }
      show(f);
      if (moving(f)) more = true;
      else if (f.ks === 1) f.full = null; // it is all on the canvas now
    }
    if (more && !dead) raf = requestAnimationFrame(tick);
  }
  const run = () => {
    if (!raf && !dead) raf = requestAnimationFrame(tick);
  };

  /** Paint a face as its card now is. */
  function paint(f: Face, struck = false) {
    const card = f.card;
    const cover = f.cover;
    if (dead || !card || !cover || !cover.isConnected) return;
    const cs = getComputedStyle(cover);
    const w = px(cs.width);
    const h = px(cs.height);
    if (w < 8 || h < 8) return;
    const s = scale();
    const W = Math.round(w * s);
    const H = Math.round(h * s);
    const r = px(cs.borderBottomRightRadius);
    const isPlain = card.classList.contains("plain");
    // due: the book is in (its binding and its plate are on the card) but the face keeps the calf until it is
    // whole and drawn in depth, or painted in one crossing (reader.ts, "a book arrives whole")
    const due = isPlain && card.classList.contains("due");
    const b = bindingOf(card.dataset.cloth ?? "", card.dataset.foil ?? "", card.dataset.words ?? "", card.dataset.crest ?? "", +(card.dataset.crestH ?? 0) || 0, card.dataset.leather === "1");
    const shown = due ? bindingOf("calf", "") : b;
    const sized = f.canvas.width !== W || f.canvas.height !== H;
    const was = f.plain;
    const plain = plainOf(w, h, s, shown, r);
    let ops: Op[] | null = null;
    let key = `${W}x${H}|${b.key}|${cutsIn ? "cut" : ""}|`;
    if (!isPlain || due) {
      ops = measure(cover, w, h);
      if (!ops) {
        // it cannot be read while it is turned or in the hand: again in a moment, a few times
        if (f.tries++ < 40) window.setTimeout(() => f.card === card && paint(f, struck), 120);
        if (!sized && f.plain) return;
      } else key += JSON.stringify(ops) + (ops.some((o) => o.k === "i" && !pictureNow(o.src)) ? "|-" : "");
    }
    if (ops) f.tries = 0;
    const lacking = (ops ?? []).filter((o): o is Extract<Op, { k: "i" }> => o.k === "i" && !pictureNow(o.src));
    const whole = (cutsDone || !fonts || typeof FontFace !== "function") && document.fonts?.status !== "loading" && !lacking.length;
    if (!sized && key === f.key && f.bound === shown.key && f.due === due && f.whole === whole && !struck) return;
    if (sized) {
      f.canvas.width = W;
      f.canvas.height = H;
    }
    let full: HTMLCanvasElement | null = null;
    // a due book's drawing is fetched while it waits, and its face measured again with it
    if (due) for (const o of lacking) void picture(o.src).then((im) => im && f.card === card && paint(f));
    if (ops && !isPlain) {
      const m = maskOf(ops, W, H, s);
      if (m) {
        full = canvasOf(paintStamped(groundOf(w, h, s, b.leather, r), b, plain.img, m.data, s));
        // a drawing that was not in hand is fetched, and the cover struck again with it
        for (const src of m.lack) void picture(src).then((im) => im && f.card === card && paint(f));
      }
    }
    const cross = struck && !!was && !sized && was !== plain.canvas;
    f.w = w;
    f.h = h;
    f.r = r;
    f.b = b;
    f.due = due;
    f.whole = whole;
    if (ops || isPlain) f.ops = ops;
    f.bound = shown.key;
    f.key = key;
    f.plain = plain.canvas;
    f.full = full;
    if (cross) {
      f.from = was;
      f.kc = 0;
      f.ks = 0;
      f.at = performance.now();
      f.dipAt = 0;
      run();
    } else if (struck && full && !sized) {
      // (the same cloth, newly stamped: the stamping comes up)
      f.from = null;
      f.kc = 1;
      f.ks = 0;
      f.dipAt = performance.now();
      f.dipFrom = 0;
      f.at = 0;
      run();
    } else if (!moving(f)) {
      f.from = null;
      f.kc = 1;
      f.ks = full && !dipped ? 1 : 0;
    }
    show(f);
    if (!moving(f) && f.ks === 1) f.full = null;
    tell(f, struck);
  }

  const ro =
    typeof ResizeObserver === "undefined"
      ? null
      : new ResizeObserver((entries) => {
          for (const e of entries) {
            const f = byCover.get(e.target);
            if (f && f.cover === e.target) paint(f);
          }
        });
  const all = () => {
    for (const f of faces.values()) if (f.cover?.isConnected) paint(f);
  };
  // the type arrives after the page: the words move to where it sets them, and are struck again there
  const onFonts = () => window.setTimeout(all, 0);
  document.fonts?.addEventListener?.("loadingdone", onFonts);
  void document.fonts?.ready.then(onFonts);
  // and the stamping's own cuts: once they are in, every cover is struck again from them
  if (fonts && typeof FontFace === "function") void cuts(fonts).then((ok) => ok && !dead && onFonts());
  // the screen changes (another display, a zoom): the covers are painted again at its pixels
  let dpr = window.devicePixelRatio;
  const onResize = () => {
    if (window.devicePixelRatio === dpr) return;
    dpr = window.devicePixelRatio;
    all();
  };
  window.addEventListener("resize", onResize);
  // a density can change with no resize told of (in the app, a page laid out before its view is at the phone's 3×)
  let densQ: MediaQueryList | null = null;
  const onDens = () => {
    densQ?.removeEventListener?.("change", onDens);
    densQ = window.matchMedia?.(`(resolution: ${window.devicePixelRatio || 1}dppx)`) ?? null;
    densQ?.addEventListener?.("change", onDens);
    onResize();
  };
  onDens();
  const onSeen = () => document.visibilityState === "visible" && onResize();
  document.addEventListener("visibilitychange", onSeen);
  const densT = window.setInterval(onResize, 1000);

  return {
    lay(card, struck = false) {
      const id = card.dataset.book;
      const cover = card.querySelector<HTMLElement>(".bk-cover");
      if (dead || !id || !cover) return;
      let f = faces.get(id);
      // a card that is not on the page never takes the book from the one that is: a card the shelf was laid again
      // without would carry the one canvas off with it, and leave the card on the shelf bare (reader.ts `dueOut`).
      // (A card being made is not on the page yet either, but by then the card it replaces has gone.)
      if (f?.card && f.card !== card && f.card.isConnected && !card.isConnected) return;
      if (!f) {
        const canvas = document.createElement("canvas");
        canvas.className = "bk-face";
        canvas.setAttribute("aria-hidden", "true");
        f = { id, canvas, card: null, cover: null, w: 0, h: 0, bound: "", key: "", from: null, plain: null, full: null, kc: 1, ks: 0, at: 0, dipAt: 0, dipFrom: 0, tries: 0, ops: null, b: null, r: 0, due: false, whole: false };
        faces.set(id, f);
      }
      if (f.cover !== cover) {
        if (f.cover) {
          ro?.unobserve(f.cover);
          byCover.delete(f.cover);
        }
        // the book's one canvas goes with it to its new card. (Should the old card be in the hand just now, its
        // canvas is left to it and this card gets a new one with the same paint.)
        if (f.canvas.closest(".bk-lid")) {
          const c = copyOf(f.canvas);
          c.className = f.canvas.className;
          c.setAttribute("aria-hidden", "true");
          f.canvas = c;
        }
        cover.insertBefore(f.canvas, cover.firstChild);
        if (f.plain) cover.classList.add("lit");
        f.card = card;
        f.cover = cover;
        f.tries = 0;
        byCover.set(cover, f);
        ro?.observe(cover);
      }
      f.card = card;
      if (cover.isConnected) paint(f, struck);
      else if (!ro) requestAnimationFrame(() => paint(f!, struck));
      tell(f, struck);
    },
    dip(on) {
      if (dipped === on) return;
      dipped = on;
      for (const w of watchers) w.dip(on);
      const now = performance.now();
      for (const f of faces.values()) {
        if (!f.cover?.isConnected || !f.plain || f.card?.classList.contains("plain")) continue;
        if (f.at) continue; // a cloth still crossing over takes the dip in its stride
        if (!f.full) {
          if (f.ks !== 1) continue;
          f.full = copyOf(f.canvas);
        }
        f.dipFrom = f.ks;
        f.dipAt = now;
      }
      run();
    },
    watch(cover, dip) {
      const w = { cover, dip };
      watchers.add(w);
      if (dipped) dip(true);
      for (const f of faces.values()) {
        const i = f.cover?.isConnected ? infoOf(f) : null;
        if (i) cover(i, false);
      }
      return () => void watchers.delete(w);
    },
    drop() {
      dead = true;
      watchers.clear();
      cancelAnimationFrame(raf);
      ro?.disconnect();
      document.fonts?.removeEventListener?.("loadingdone", onFonts);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onSeen);
      densQ?.removeEventListener?.("change", onDens);
      clearInterval(densT);
      swatch.remove();
      faces.clear();
      byCover.clear();
      grounds.clear();
      plains.clear();
    },
  };
}
