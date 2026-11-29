#!/usr/bin/env node
/**
 * Noticss's app icon: the wordmark's N (lib/noticss/wordmark.ts) on a tall
 * white rounded card, on black.
 *
 * The N's core (its stems, serifs and diagonal, not its curl's bowl) sits at
 * the card's visual centre: its own visual centre (N_BODY.centre, between its
 * box's middle and its ink's centre of mass) on a point a little above the
 * card's middle. It is scaled so the card's edge cuts the curl two thirds of
 * the way across, and the part outside turns white on the black: ink on the
 * card, paper off it.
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

// The wordmark module is TypeScript: bundle it in memory and load it.
const bundled = await build({ entryPoints: [path.join(ROOT, "lib/noticss/wordmark.ts")], bundle: true, format: "esm", write: false, platform: "node" });
const { WORDMARK_N, N_BODY } = await import("data:text/javascript;base64," + Buffer.from(bundled.outputFiles[0].text).toString("base64"));

const S = 1024; // the canvas
const INK = "#1c1915"; // --ink in the route's stylesheet
// The tall white page, centred.
const page = { w: 576, h: 820, r: 128 };
page.x = (S - page.w) / 2;
page.y = (S - page.h) / 2;
// The card's edge cuts the curl two thirds of the way across, from its tip toward the stem:
// the outer bowl falls off the card and turns white; the ball and the join stay on it in ink.
// (Measured across, as the eye reads it. By ink area the bowl is heavier: ~89% of it is off.)
const CURL_OUT = 2 / 3;
// The card's optical middle: a touch above its geometric one.
const mid = { x: S / 2, y: S / 2 - page.h * 0.015 };
const [cx, cy] = N_BODY.centre;
const edge = N_BODY.curlLeft + CURL_OUT * (N_BODY.box[0] - N_BODY.curlLeft); // where the card's edge cuts the curl
const k = (mid.x - page.x) / (cx - edge);
const nx = mid.x - cx * k;
const ny = mid.y - cy * k;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}">
  <rect width="${S}" height="${S}" fill="#000"/>
  <defs>
    <clipPath id="card"><rect x="${page.x}" y="${page.y}" width="${page.w}" height="${page.h}" rx="${page.r}"/></clipPath>
    <mask id="off"><rect width="${S}" height="${S}" fill="#fff"/><rect x="${page.x}" y="${page.y}" width="${page.w}" height="${page.h}" rx="${page.r}" fill="#000"/></mask>
  </defs>
  <rect x="${page.x}" y="${page.y}" width="${page.w}" height="${page.h}" rx="${page.r}" fill="#fff"/>
  <g clip-path="url(#card)"><path transform="translate(${nx.toFixed(1)} ${ny.toFixed(1)}) scale(${k.toFixed(5)})" fill="${INK}" fill-rule="evenodd" d="${WORDMARK_N.d}"/></g>
  <g mask="url(#off)"><path transform="translate(${nx.toFixed(1)} ${ny.toFixed(1)}) scale(${k.toFixed(5)})" fill="#fff" fill-rule="evenodd" d="${WORDMARK_N.d}"/></g>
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
