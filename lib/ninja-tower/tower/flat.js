// The tower in 2D, for Marcos's question (17 Dec): is it the 3D he doesn't like, or the direction? Same palette, same
// Weave spikes, same ninja; the shaft drawn flat, side on, as layers that slide at their own speed (parallax).
//
// Back to front: the sky; four layers of canyon walls, each a pair of columns whose inner edge stands nearer the middle
// the further back it is (as the perspective had them), lighter with distance, wearing Weave's strips on that edge:
// the brush far back, finer with distance, the hedge of lances on the nearest; then the play walls, at full speed.
// Every layer moves by whole pixels (its offset is rounded, never its drawing), so nothing ever redraws or crawls:
// the only motion is layers sliding past each other.
//
// Each layer is drawn in tiles of SEGH pixels, once, when a tile first comes into view, from its own seed.
import { WEAVE_STRIPS } from "./weaveSpikes.js";

const SEGH = 240;
const KEYS = "0123456789abcdef";
// f: how fast it scrolls against the play walls; edge: its inner edge, pixels from the middle; base: its ramp step;
// strips: which Weave strips it wears; reach: how far they come out of its edge; fog: how far toward the sky they go
const LAYERS = [
  { f: 0.16, edge: 24, jag: 4, base: 7, strips: [6], reach: 7, fog: 0.5 },
  { f: 0.3, edge: 36, jag: 6, base: 6, strips: [4, 5], reach: 12, fog: 0.36 },
  { f: 0.48, edge: 50, jag: 8, base: 4, strips: [3], reach: 20, fog: 0.22 },
  { f: 0.7, edge: 66, jag: 8, base: 2, strips: [1, 2, 1, 2, 0], reach: 38, fog: 0.06 },
];
const PLAY = { f: 1, edge: 0, jag: 0, base: 1, strips: [], reach: 0, fog: 0 };

function rng(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const rgbOf = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

export function makeFlatTower({ W, H, INNER, S = 0.9 }) {
  PLAY.edge = INNER * S;
  const layers = [...LAYERS, PLAY];
  let pal = null, ramp = [], rust = [], acc = {}, skyCols = [], skyUp = 1;
  let tiles = new Map();   // `${layer}:${j}` → canvas
  let off = 0;             // the play walls' scroll, whole pixels
  const camera = { position: { y: 0 } };

  function setPalette(p) {
    pal = p; ramp = p.ramp; rust = p.accents.rust; acc = p.accents; skyUp = p.skyUp ?? 1;
    skyCols = p.sky ? p.sky : ramp.slice(7);
    tiles = new Map(); sky = null;
  }
  // a layer's colours for the Weave pieces: each palette step pulled toward the sky by the layer's fog, snapped back
  // onto the ramp (rust stays rust, a step lighter at most)
  function fogPal(fog) {
    const R = ramp.map(rgbOf), skyRgb = rgbOf(ramp[11]);
    return [...ramp, ...rust].map((h, k) => {
      if (k >= 13 || fog <= 0) return h;
      const c = rgbOf(h).map((v, i) => v + (skyRgb[i] - v) * fog);
      let best = 0, bd = 1e9;
      R.forEach((r, i) => { const d = (r[0] - c[0]) ** 2 + (r[1] - c[1]) ** 2 + (r[2] - c[2]) ** 2; if (d < bd) { bd = d; best = i; } });
      return ramp[best];
    });
  }

  // ---- the sky: its ramp top to bottom (or bottom to top at sunset), dithered between steps, still ----
  let sky = null;
  function skyCanvas() {
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const g = c.getContext("2d"), n = skyCols.length;
    const bayer = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const up = skyUp > 0 ? 1 - y / H : y / H;
      const mid = 1 - Math.min(1, Math.abs(x - W / 2) / (W * 0.3));      // a brighter column down the middle
      const v = Math.min(n - 1, (0.25 + 0.5 * up + 0.35 * mid) * (n - 1) + bayer[y & 3][x & 3] / 16 - 0.5);
      g.fillStyle = skyCols[Math.max(0, Math.round(v))];
      g.fillRect(x, y, 1, 1);
    }
    return c;
  }

  // ---- one tile of one layer: both its columns, their spikes, their detail ----
  function tile(L, j) {
    const lay = layers[L], r = rng(L * 100003 + j * 7919 + 13), R = (a, b) => a + (b - a) * r();
    const c = document.createElement("canvas"); c.width = W; c.height = SEGH;
    const g = c.getContext("2d");
    const col = (k) => ramp[Math.max(0, Math.min(12, k))];
    const fp = fogPal(lay.fog);
    const px = (x, y, w, h, fill) => { g.fillStyle = fill; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
    const isPlay = lay === PLAY;
    for (const s of [-1, 1]) {
      // blocks up the column, each with its own edge; drawn in the tile's own rows (row 0 its top)
      const blocks = [];
      for (let y = 0; y < SEGH;) {
        const h = Math.min(SEGH - y, Math.round(R(isPlay ? 50 : 36, isPlay ? 130 : 110)));
        blocks.push({ y, h, e: Math.round(lay.edge + R(-lay.jag, lay.jag)) });
        y += h;
      }
      const X = (d) => (s < 0 ? W / 2 - d : W / 2 + d);   // a distance from the middle → a column, on this side
      // the Weave pieces first, on each block's edge, pointing in; the wall is drawn over their mounts
      if (lay.strips.length) for (const b of blocks) {
        const strip = WEAVE_STRIPS[lay.strips[Math.floor(r() * lay.strips.length)]];
        let k = Math.floor(r() * strip.length);
        for (let y = b.y + b.h; y > b.y - 4;) {
          const rows = strip[k % strip.length].rows; k++;
          const h = rows.length, w = rows[0].length;
          if (r() < (L === 3 ? 0.18 : 0.12)) { y -= Math.round(h * R(0.3, 0.7)); continue; }   // a bald patch
          const reach = Math.min(w, Math.round(lay.reach * R(0.75, 1.1)));
          const top = y - h;
          rows.forEach((row, jj) => {
            for (let i = 0; i < w; i++) {
              const ch = row[i]; if (ch === ".") continue;
              const d = b.e - (i - (w - reach));          // column i, its distance from the middle
              px(s < 0 ? X(d) : X(d) - 1, top + jj, 1, 1, fp[KEYS.indexOf(ch)]);
            }
          });
          y -= Math.round(h * 0.9);
        }
      }
      // the wall: each block its base step, a lit rim on its inner edge, ledges lit from above (below at sunset),
      // cornice bands, broken seams, now and then a lit window or a rust drip
      for (const b of blocks) {
        const x0 = s < 0 ? 0 : X(b.e), w = s < 0 ? X(b.e) : W - X(b.e);
        const base = lay.base + (isPlay ? 0 : Math.round(R(-0.4, 0.4)));
        px(x0, b.y, w, b.h, col(base));
        px(s < 0 ? X(b.e) - 1 : X(b.e), b.y, 1, b.h, col(base + 2));                  // the rim on its edge
        const lit = skyUp > 0 ? b.y : b.y + b.h - 1, shade = skyUp > 0 ? b.y + 1 : b.y + b.h - 2;
        px(x0, lit, w, 1, col(base + 2)); px(x0, shade, w, 1, col(base - 1));          // its ledge
        for (let n = 0, N = Math.floor(R(0, 3)); n < N; n++) {                        // cornice bands
          const cy = Math.round(R(b.y + 6, b.y + b.h - 8)), ch = Math.round(R(2, 5));
          px(x0, cy, w, ch, col(base + 1)); px(x0, skyUp > 0 ? cy : cy + ch - 1, w, 1, col(base + 3));
        }
        for (let d = b.e + Math.round(R(10, 24)); d < W / 2; d += Math.round(R(14, 40))) {   // seams
          const sy = Math.round(R(b.y + 3, b.y + b.h * 0.5)), sh = Math.round(R(b.h * 0.3, b.h * 0.9));
          px(s < 0 ? X(d) : X(d) - 1, sy, 1, Math.min(sh, b.y + b.h - sy - 1), col(base - 1));
        }
        if (isPlay) {                                                                  // plates and insets on its face
          for (let y = b.y + 2; y < b.y + b.h - 4;) { const h = Math.round(R(10, 30)); px(s < 0 ? X(b.e) - 4 : X(b.e) + 1, y, 3, h - 2, col(base + (r() < 0.5 ? 1 : -1))); y += h; }
        }
        if (r() < (L >= 3 ? 0.35 : 0.15)) {                                           // a lit window
          const d = b.e + Math.round(R(6, 40)), wy = Math.round(R(b.y + 6, b.y + b.h - 10));
          px(s < 0 ? X(d) - 2 : X(d), wy, 2, 3, L >= 3 ? acc.window : col(base + 4));
        }
        if (r() < 0.4) {                                                              // rust under its ledge
          const d0 = b.e + Math.round(R(2, 30));
          for (let n = 0, N = Math.round(R(2, 6)); n < N; n++) { const d = d0 + n * Math.round(R(2, 5)); px(s < 0 ? X(d) : X(d) - 1, b.y + 2, 1, Math.round(R(2, 6)), rust[Math.min(2, Math.floor(R(0, 3)))]); }
        }
      }
    }
    return c;
  }

  return {
    camera,
    get layers() { return layers.length; },
    setPalette,
    // move to the climb's height: the play walls' scroll in whole pixels; each layer's its own share of it
    frame(camY) { off = Math.round(camY * S); camera.position.y = off / S; },
    // the play plane (world units, y up) to the screen: pixel x, pixel y from the top, pixels per unit
    project(x, y) { return [W / 2 + x * S, H - (y * S - off), S]; },
    draw(g) {
      if (!pal) return;
      if (!sky) sky = skyCanvas();
      g.drawImage(sky, 0, 0);
      const want = new Set();
      layers.forEach((lay, L) => {
        const o = Math.round(off * lay.f);                    // this layer's scroll: whole pixels
        for (let j = Math.floor(o / SEGH); j <= Math.floor((o + H) / SEGH); j++) {
          const key = `${L}:${j}`; want.add(key);
          if (!tiles.has(key)) tiles.set(key, tile(L, j));
          g.drawImage(tiles.get(key), 0, H - (j + 1) * SEGH + o);
        }
      });
      for (const k of tiles.keys()) if (!want.has(k)) tiles.delete(k);
    },
  };
}
