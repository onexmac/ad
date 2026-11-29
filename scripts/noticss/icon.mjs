#!/usr/bin/env node
/**
 * Noticss's app icon, drawn from the masthead's own N (lib/noticss/glyph.ts):
 * the N in ink inside a tall white rounded rectangle, on black.
 *
 *   npm i --no-save esbuild@0.24.2 && node scripts/noticss/icon.mjs
 *
 * Writes icon.svg (the source) and, rendered by Playwright's Chromium,
 * icon.png (512) and apple-icon.png (180) next to the route's page, where
 * Next.js serves them as its icons.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { build } from "esbuild";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const OUT = path.join(ROOT, "app/(noticss)/kit/noticss");
const require = createRequire(import.meta.url);

// The glyph module is TypeScript: bundle it in memory and load it.
const bundled = await build({ entryPoints: [path.join(ROOT, "lib/noticss/glyph.ts")], bundle: true, format: "esm", write: false, platform: "node" });
const { GLYPH, MEDIUM, glyphPaths } = await import("data:text/javascript;base64," + Buffer.from(bundled.outputFiles[0].text).toString("base64"));

const S = 1024; // the canvas
const INK = "#1c1915"; // --ink in the route's stylesheet
// The tall white page, centred.
const page = { w: 576, h: 820, r: 128 };
page.x = (S - page.w) / 2;
page.y = (S - page.h) / 2;
// The N, sized by its cap height and centred on its ink (x 40..1444, y 0..cap).
const cap = 400;
const k = cap / GLYPH.cap;
const ink = { x0: 40, x1: 1444 };
const nx = S / 2 - ((ink.x0 + ink.x1) / 2) * k;
const ny = S / 2 - (GLYPH.cap / 2) * k;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}">
  <rect width="${S}" height="${S}" fill="#000"/>
  <rect x="${page.x}" y="${page.y}" width="${page.w}" height="${page.h}" rx="${page.r}" fill="#fff"/>
  <g transform="translate(${nx.toFixed(1)} ${ny.toFixed(1)}) scale(${k.toFixed(5)})" fill="${INK}">${glyphPaths(MEDIUM)
    .map((d) => `<path d="${d}"/>`)
    .join("")}</g>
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
console.log(`icon: ${path.relative(ROOT, OUT)}/icon.svg, icon.png (512), apple-icon.png (180)`);
