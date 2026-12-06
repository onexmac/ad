#!/usr/bin/env node
/**
 * Updatr's app icon: the house arrow's up-right cut (lib/updatr/arrows.ts, the
 * one on every link that leaves the app), in the colours of the app's accent
 * blocks: their ink on their ground (the look's tokens in the route's
 * globals.css).
 *
 * It is the app's arrow, only larger: the same path, the same weight for its
 * size, square caps, a mitred corner. On the upper right (Marcos, 3 Dec:
 * "Smaller the icon, towards the upper right. On the upper right."), then
 * sized up from there: 32% was too small, 43% still small, 48% the one.
 * - Size: its inked box spans SIZE of the square.
 * - Place: the head's corner sits INSET in from the top edge and as far in
 *   from the right one, so the shaft lies on the square's diagonal, pointing
 *   out of the corner it sits in.
 *
 *   node scripts/updatr/icon.mjs
 *
 * Writes icon.svg (the source) and, rendered by Playwright's Chromium,
 * icon.png (512) and apple-icon.png (180) next to the route's page, where
 * Next.js serves them as its icons. `--ground=<token> --ink=<token>` draws it
 * in other tokens (say --ground=base-ground --ink=base-accent).
 */
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const OUT = path.join(ROOT, "app/(updatr)/kit/updatr");
const require = createRequire(import.meta.url);

// The arrow, read from the app's own module (plain text: it is TypeScript, and two values are all this needs).
const arrows = await fs.readFile(path.join(ROOT, "lib/updatr/arrows.ts"), "utf8");
const ARROW = arrows.match(/\bout:\s*"([^"]+)"/)?.[1];
const W = Number(arrows.match(/\bARROW_WEIGHT\s*=\s*([\d.]+)/)?.[1]);
if (!ARROW || !W) throw new Error("icon: lib/updatr/arrows.ts no longer holds the out arrow and its weight");

const S = 1024; // the canvas
const SIZE = 0.48; // the arrow's inked box, as a share of the square
const INSET = 0.17; // from the top and right edges to the head's corner, as a share of the square

// The app's own colours: its look's block in the stylesheet (lib/updatr/lab.ts: hyperion).
const css = await fs.readFile(path.join(OUT, "globals.css"), "utf8");
const at = css.indexOf('[data-theme="hyperion"]');
if (at < 0) throw new Error("icon: globals.css no longer holds the hyperion look's tokens");
const look = css.slice(at, css.indexOf("}", at));
const token = (name) => {
  const m = look.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{3,8})\\b`));
  if (!m) throw new Error(`icon: the look has no --${name} with a hex value in globals.css`);
  return m[1];
};
const arg = (name, otherwise) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split("=")[1] ?? otherwise;
const GROUND = token(arg("ground", "acc-ground"));
const INK = token(arg("ink", "acc-ink"));

// The cut: a shaft from its tail to its tip, and a head of two bars meeting in a corner.
const cut = ARROW.match(/^M([\d.]+) ([\d.]+)L([\d.]+) ([\d.]+)M([\d.]+) ([\d.]+)H([\d.]+)V([\d.]+)$/);
if (!cut) throw new Error("icon: the out arrow is no longer a shaft and a right-angle head; redo the measuring below");
const [tailX, tailY, , , , headY, cornerX] = cut.slice(1).map(Number);

// Its ink. A square cap carries each end half a weight further: along a bar for the head,
// along the diagonal for the shaft (d on each axis), whose end is as wide again across.
// The head's corner is the box's top right.
const h = W / 2;
const d = h / Math.SQRT2;
const box = { x0: tailX - 2 * d, y0: headY - h, x1: cornerX + h, y1: tailY + 2 * d };

const k = (S * SIZE) / (box.x1 - box.x0);
const x = S - S * INSET - box.x1 * k;
const y = S * INSET - box.y0 * k;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}">
  <rect width="${S}" height="${S}" fill="${GROUND}"/>
  <path transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${k.toFixed(4)})" d="${ARROW}" fill="none" stroke="${INK}" stroke-width="${W}" stroke-linecap="square" stroke-linejoin="miter"/>
</svg>
`;
await fs.writeFile(path.join(OUT, "icon.svg"), svg);

const { chromium } = require("playwright");
const browser = await chromium.launch();
for (const [file, size] of [["icon.png", 512], ["apple-icon.png", 180]]) {
  const p = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
  await p.setContent(`<html><body style="margin:0">${svg.replace("<svg ", `<svg width="${size}" height="${size}" `)}</body></html>`);
  await p.screenshot({ path: path.join(OUT, file), omitBackground: false });
  await p.close();
}
await browser.close();
console.log(`icon: ${path.relative(ROOT, OUT)}/icon.svg, icon.png (512), apple-icon.png (180); ${INK} on ${GROUND}`);
