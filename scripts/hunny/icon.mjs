#!/usr/bin/env node
/**
 * Hunny's app icon: the bee in the upper right corner, on honey.
 *
 * The honey is a gradient from yellow (top) to yellow-orange (bottom), taken
 * in steps, and each step's edge is a wave, like honey melting ("melt"). The
 * earlier trials stay: the same edges as zigzags ("drip"), and the zigzags
 * running down the tile ("bands", "split").
 *
 * The bee is a pen drawing (scripts/hunny/icon/bee-ink.png, its ink as alpha)
 * over its body's white (bee-fill.png), so it stays paper on the honey.
 *
 *   node scripts/hunny/icon.mjs [melt|drip|bands|split] [outDir]
 *
 * Writes icon.png (512) and apple-icon.png (180), rendered by Playwright's
 * Chromium, next to the route's page, where Next.js serves them as its icons.
 * With an outDir it writes there instead, plus icon.svg (for a preview).
 */
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../..");
const require = createRequire(import.meta.url);
const variant = process.argv[2] ?? "melt";
const OUT = process.argv[3] ? path.resolve(process.argv[3]) : path.join(ROOT, "app/(hunny)/kit/hunny");

const S = 1024; // the canvas
const YELLOW = [255, 221, 64];
const ORANGE = [255, 158, 27];
// The bee: its drawing's size, its width on the tile, and its distance from the right and top edges.
const BEE = { w: 639, h: 486, width: 500, right: 118, top: 132 };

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

const honey = {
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
if (!honey[variant]) throw new Error(`icon: no such honey "${variant}" (melt, drip, bands, split)`);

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
