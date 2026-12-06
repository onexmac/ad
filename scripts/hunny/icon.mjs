#!/usr/bin/env node
/**
 * Hunny's app icon: the bee in the upper right corner, on honey.
 *
 * The honey is a gradient from yellow (top) to yellow-orange (bottom), taken
 * in straight bands, softened, and then combed ("comb"): across each edge
 * between two bands a finger smears down, then up, then down, in rhythm, as
 * a smudge tool would, which leaves a soft zigzag in the gradient. The
 * earlier trials stay: each edge drawn as a wave ("melt") or a zigzag
 * ("drip"), and the zigzags running down the tile ("bands", "split").
 *
 * The bee is a pen drawing (scripts/hunny/icon/bee-ink.png, its ink as alpha)
 * over its body's white (bee-fill.png), so it stays paper on the honey.
 *
 *   node scripts/hunny/icon.mjs [comb|melt|drip|bands|split] [outDir]
 *
 * Writes icon.png (512) and apple-icon.png (180), rendered by Playwright's
 * Chromium, next to the route's page, where Next.js serves them as its icons.
 * With an outDir it writes there instead, plus icon.svg (for a preview).
 */
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import zlib from "node:zlib";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../..");
const require = createRequire(import.meta.url);
const variant = process.argv[2] ?? "comb";
const OUT = process.argv[3] ? path.resolve(process.argv[3]) : path.join(ROOT, "app/(hunny)/kit/hunny");

const S = 1024; // the canvas
const YELLOW = [255, 221, 64];
const ORANGE = [255, 158, 27];
// The bee: its drawing's size, its width on the tile, and its distance from the right and top edges.
const BEE = { w: 639, h: 486, width: 500, right: 118, top: 132 };

// The comb, as Marcos set it (3 Dec): how many zigzags across, then each smear's length, width
// and strength (how much honey it takes along, in %), on the 512 grid the smear is worked on;
// and the blur given to the bands before they are combed, as a radius on the full tile.
const COMB = { beat: 3, reach: 64, finger: 73, pull: 44, blur: 41 };

const rgb = (t) => YELLOW.map((v, i) => Math.round(v + (ORANGE[i] - v) * t));
const mix = (t) => "#" + YELLOW.map((v, i) => Math.round(v + (ORANGE[i] - v) * t).toString(16).padStart(2, "0")).join("");
const png = async (f) => "data:image/png;base64," + (await fs.readFile(path.join(HERE, "icon", f))).toString("base64");
/** A zigzag of n teeth: down the tile at x, or across it at y. */
const zig = (at, amp, n, down) => {
  let d = "";
  for (let i = 0; i <= n * 2; i++) {
    const along = ((S * i) / (n * 2)).toFixed(1);
    const off = (at + (i % 2 ? amp : -amp)).toFixed(1);
    d += (i ? "L" : "M") + (down ? `${off} ${along}` : `${along} ${off}`);
  }
  return d;
};

/**
 * A wave across the tile at y, n crests: the zigzag's own points, rounded. Each drop (the low
 * point) hangs a different length, set by its place and its row, so no two edges melt alike.
 */
const wave = (y, amp, n, row) => {
  const step = S / (n * 2);
  const pts = [];
  for (let i = -1; i <= n * 2 + 1; i++) {
    const drop = i % 2 !== 0; // odd points hang down
    const len = drop ? amp * (0.75 + 0.7 * Math.abs(Math.sin(i * 1.9 + row * 2.3))) : -amp * 0.8;
    pts.push([step * i, y + len, drop]);
  }
  // Smooth through the points: horizontal tangents, a drop held wider (rounder) than a crest.
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0, d0] = pts[i - 1], [x1, y1, d1] = pts[i];
    d += `C${(x0 + step * (d0 ? 0.62 : 0.4)).toFixed(1)} ${y0.toFixed(1)} ${(x1 - step * (d1 ? 0.62 : 0.4)).toFixed(1)} ${y1.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`;
  }
  return d;
};

/** An RGB buffer (three floats a pixel, n by n) as a PNG data URL. */
const pngOf = (buf, n) => {
  const raw = Buffer.alloc(n * (n * 3 + 1));
  for (let y = 0; y < n; y++) {
    raw[y * (n * 3 + 1)] = 0;
    for (let i = 0; i < n * 3; i++) raw[y * (n * 3 + 1) + 1 + i] = Math.max(0, Math.min(255, Math.round(buf[y * n * 3 + i])));
  }
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(zlib.crc32(body) >>> 0, body.length + 4);
    return out;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(n, 0);
  head.writeUInt32BE(n, 4);
  head.set([8, 2, 0, 0, 0], 8); // 8 bits, RGB
  const file = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", head), chunk("IDAT", zlib.deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
  return "data:image/png;base64," + file.toString("base64");
};

/**
 * The combed honey, on an n by n grid. Straight bands, a blur, and then the smears. A smear picks
 * up the patch of honey under the finger where it lands and carries it along: at every step it
 * leaves some behind and takes some of what it passes over, so a short pull across an edge draws
 * a soft tongue of one band into the next.
 */
const combed = (n, { beat, reach, finger, pull, blur }) => {
  const M = n - 1;
  let buf = new Float32Array(n * n * 3);
  // the bands: yellow, then three steps down to orange, each edge straight across
  for (let y = 0; y < n; y++) {
    const c = [...rgb(0)];
    for (let k = 1; k < 4; k++) {
      const cover = Math.max(0, Math.min(1, y + 1 - n * (0.38 + 0.19 * (k - 1)))); // how much of this row the step covers
      const to = rgb(k / 3);
      for (let i = 0; i < 3; i++) c[i] += (to[i] - c[i]) * cover;
    }
    for (let x = 0; x < n; x++) buf.set(c, (y * n + x) * 3);
  }
  // the blur: three box passes each way, near enough a Gaussian of that radius
  const sigma = (blur * n) / S;
  if (sigma >= 0.5) {
    const r = Math.max(1, Math.round((Math.sqrt((12 * sigma * sigma) / 3 + 1) - 1) / 2));
    const box = (a, b, vert) => {
      const at = (u, v) => (vert ? v * n + u : u * n + v) * 3;
      for (let u = 0; u < n; u++)
        for (let c = 0; c < 3; c++) {
          let sum = 0;
          for (let i = -r; i <= r; i++) sum += a[at(u, Math.max(0, Math.min(M, i))) + c];
          for (let v = 0; v < n; v++) {
            b[at(u, v) + c] = sum / (2 * r + 1);
            sum += a[at(u, Math.min(M, v + r + 1)) + c] - a[at(u, Math.max(0, v - r)) + c];
          }
        }
    };
    let tmp = new Float32Array(n * n * 3);
    for (let i = 0; i < 3; i++) {
      box(buf, tmp, false);
      box(tmp, buf, true);
    }
  }
  const smear = (r, s, x0, y0, x1, y1) => {
    const d = 2 * r + 1;
    const car = new Float32Array(d * d * 3); // the honey the finger carries
    const mask = new Float32Array(d * d); // soft at the rim
    const clamp = (v) => Math.max(0, Math.min(M, v));
    for (let dy = -r, j = 0; dy <= r; dy++)
      for (let dx = -r; dx <= r; dx++, j++) {
        const q = 1 - (dx * dx + dy * dy) / (r * r);
        mask[j] = q > 0 ? q * q : 0;
        const i = (clamp(y0 + dy) * n + clamp(x0 + dx)) * 3;
        car.set(buf.subarray(i, i + 3), j * 3);
      }
    const step = Math.max(1, r * 0.15);
    let px = x0, py = y0, dist = Math.hypot(x1 - px, y1 - py);
    while (dist >= step) {
      px += ((x1 - px) / dist) * step;
      py += ((y1 - py) / dist) * step;
      const cx = Math.round(px), cy = Math.round(py);
      for (let dy = -r, j = 0; dy <= r; dy++)
        for (let dx = -r; dx <= r; dx++, j++) {
          const m = mask[j];
          if (!m) continue;
          const x = cx + dx, y = cy + dy, inside = x >= 0 && x <= M && y >= 0 && y <= M;
          const i = (clamp(y) * n + clamp(x)) * 3;
          for (let c = 0; c < 3; c++) {
            const here = buf[i + c], held = car[j * 3 + c];
            if (inside) buf[i + c] = here + (held - here) * m * s;
            car[j * 3 + c] = held * s + here * (1 - s);
          }
        }
      dist = Math.hypot(x1 - px, y1 - py);
    }
  };
  // the comb: across every edge, short smears side by side, one down, the next up
  if (beat) {
    const gap = n / (beat * 2), r = Math.max(3, Math.round(finger / 2));
    for (let k = 1; k < 4; k++) {
      const edge = n * (0.38 + 0.19 * (k - 1)), a = Math.round(edge - reach / 2), b = Math.round(edge + reach / 2);
      for (let j = -1; j <= beat * 2; j++) {
        const x = Math.round((j + 0.5) * gap);
        if (j % 2 === 0) smear(r, pull / 100, x, a, x, b);
        else smear(r, pull / 100, x, b, x, a);
      }
    }
  }
  return buf;
};

const honey = {
  // Straight bands, softened, combed into a zigzag by rhythmic smears.
  comb() {
    const n = 512;
    return `<image href="${pngOf(combed(n, COMB), n)}" width="${S}" height="${S}"/>`;
  },
  // The gradient in five steps, each edge a zigzag running down.
  bands() {
    const n = 5;
    let g = `<rect width="${S}" height="${S}" fill="${mix(0)}"/>`;
    for (let k = 1; k < n; k++) g += `<path d="${zig((S * k) / n, 34, 5, true)}L${S} ${S}L${S} 0Z" fill="${mix(k / (n - 1))}"/>`;
    return g;
  },
  // One zigzag down the tile, a smooth gradient on each side of it.
  split() {
    const grad = (id, a, b) => `<linearGradient id="${id}"><stop offset="0" stop-color="${mix(a)}"/><stop offset="1" stop-color="${mix(b)}"/></linearGradient>`;
    return `<defs>${grad("l", 0, 0.45)}${grad("r", 0.55, 1)}</defs><rect width="${S}" height="${S}" fill="url(#l)"/><path d="${zig(S * 0.46, 60, 4, true)}L${S} ${S}L${S} 0Z" fill="url(#r)"/>`;
  },
  // The zigzags across: yellow at the top, the darker honey below in teeth.
  drip() {
    const n = 4;
    let g = `<rect width="${S}" height="${S}" fill="${mix(0)}"/>`;
    for (let k = 1; k < n; k++) g += `<path d="${zig(S * (0.38 + 0.19 * (k - 1)), 40, 4, false)}L${S} ${S}L0 ${S}Z" fill="${mix(k / (n - 1))}"/>`;
    return g;
  },
  // The same, melting: each edge a wave, the lighter honey above hanging down in round
  // drops of uneven length, the darker rising between them in narrower crests.
  melt() {
    const n = 4;
    let g = `<rect width="${S}" height="${S}" fill="${mix(0)}"/>`;
    for (let k = 1; k < n; k++) g += `<path d="${wave(S * (0.38 + 0.19 * (k - 1)), 40, 4, k)}L${S} ${S}L0 ${S}Z" fill="${mix(k / (n - 1))}"/>`;
    return g;
  },
};
if (!honey[variant]) throw new Error(`icon: no such honey "${variant}" (comb, melt, drip, bands, split)`);

const h = (BEE.width * BEE.h) / BEE.w;
const at = `x="${S - BEE.right - BEE.width}" y="${BEE.top}" width="${BEE.width}" height="${h.toFixed(1)}"`;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}">${honey[variant]()}<image href="${await png("bee-fill.png")}" ${at}/><image href="${await png("bee-ink.png")}" ${at}/></svg>
`;

await fs.mkdir(OUT, { recursive: true });
if (process.argv[3]) await fs.writeFile(path.join(OUT, "icon.svg"), svg);
const { chromium } = require("playwright");
const browser = await chromium.launch();
for (const [file, size] of [["icon.png", 512], ["apple-icon.png", 180]]) {
  const p = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
  await p.setContent(`<html><body style="margin:0">${svg.replace("<svg ", `<svg width="${size}" height="${size}" `)}</body></html>`);
  await p.screenshot({ path: path.join(OUT, file) });
  await p.close();
}
await browser.close();
console.log(`icon (${variant}): ${path.relative(ROOT, OUT) || OUT}/icon.png (512), apple-icon.png (180)`);
