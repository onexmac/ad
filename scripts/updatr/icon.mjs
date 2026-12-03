#!/usr/bin/env node
/**
 * Updatr's app icon: the house arrow's up-right cut (lib/updatr/arrows.ts, the
 * one on every link that leaves the app), in the app's ink on its accent (the
 * tokens in the route's globals.css).
 *
 * It is the app's arrow, only larger: the same path, the same weight for its
 * size, square caps, a mitred corner. Placing it:
 * - Size: its inked box spans SIZE of the square.
 * - Core (playbook, Principles 8): its head outweighs its tail, so its centre
 *   is taken between its box's middle and its ink's centre of mass (CORE of
 *   the way), which moves the arrow toward its tail.
 * - That point sits a touch past the square's middle, up and right alike
 *   (LIFT): the arrow and the square are both symmetric about the diagonal,
 *   so the shaft stays on it and the head's corner keeps the same distance
 *   from the top edge as from the right one.
 *
 *   node scripts/updatr/icon.mjs
 *
 * Writes icon.svg (the source) and, rendered by Playwright's Chromium,
 * icon.png (512) and apple-icon.png (180) next to the route's page, where
 * Next.js serves them as its icons. `--ground=<token> --ink=<token>` draws it
 * in other tokens (say --ground=base-ink --ink=base-accent).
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
const SIZE = 0.54; // the arrow's inked box, as a share of the square
const CORE = 0.5; // from its box's middle (0) to its ink's centre of mass (1)
const LIFT = 0.01; // past the square's middle, along the diagonal

// The app's own colours: the first definition of a token in the stylesheet is the app's look.
const css = await fs.readFile(path.join(OUT, "globals.css"), "utf8");
const token = (name) => {
  const m = css.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{3,8})\\b`));
  if (!m) throw new Error(`icon: no --${name} with a hex value in globals.css`);
  return m[1];
};
const arg = (name, otherwise) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split("=")[1] ?? otherwise;
const GROUND = token(arg("ground", "base-accent"));
const INK = token(arg("ink", "base-ink"));

// The cut: a shaft from its tail to its tip, and a head of two bars meeting in a corner.
const cut = ARROW.match(/^M([\d.]+) ([\d.]+)L([\d.]+) ([\d.]+)M([\d.]+) ([\d.]+)H([\d.]+)V([\d.]+)$/);
if (!cut) throw new Error("icon: the out arrow is no longer a shaft and a right-angle head; redo the measuring below");
const [tailX, tailY, tipX, tipY, headX, headY, cornerX, headEnd] = cut.slice(1).map(Number);

// Its ink. A square cap carries each end half a weight further: along a bar for the head,
// along the diagonal for the shaft (d on each axis), whose end is as wide again across.
const h = W / 2;
const d = h / Math.SQRT2;
const box = { x0: tailX - 2 * d, y0: headY - h, x1: cornerX + h, y1: tailY + 2 * d };
const span = box.x1 - box.x0;
const mid = { x: (box.x0 + box.x1) / 2, y: (box.y0 + box.y1) / 2 };
// Three bars, each weighed by its length (they share a weight). Near enough: the shaft's tip
// under the head's corner is counted twice.
const bars = [
  { length: Math.hypot(tipX - tailX + 2 * d, tipY - tailY - 2 * d), x: (tailX + tipX) / 2, y: (tailY + tipY) / 2 },
  { length: cornerX - headX + 2 * h, x: (headX + cornerX) / 2, y: headY },
  { length: headEnd - headY, x: cornerX, y: (headY + headEnd) / 2 + h },
];
const all = bars.reduce((sum, b) => sum + b.length, 0);
const mass = { x: bars.reduce((sum, b) => sum + b.length * b.x, 0) / all, y: bars.reduce((sum, b) => sum + b.length * b.y, 0) / all };
const core = { x: mid.x + (mass.x - mid.x) * CORE, y: mid.y + (mass.y - mid.y) * CORE };

const k = (S * SIZE) / span;
const x = S / 2 + S * LIFT - core.x * k;
const y = S / 2 - S * LIFT - core.y * k;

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
