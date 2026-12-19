#!/usr/bin/env node
/**
 * Sr. Cubo's app icon (lib/sr-cubo/skins.ts, iconSvg): writes icon.svg and, rendered by Playwright's Chromium,
 * icon-1020.png and apple-icon.png (180; whole multiples of the icon's 60 pixels, so every pixel is the same size), plus a preview page, preview.html, showing it as the home screen would; and
 * the route's own icon.png (480) and apple-icon.png (1020, with the hairline iOS 26 needs), which Next.js serves as the app's icons.
 *
 *   npm i --no-save esbuild@0.24.2 && node scripts/sr-cubo/icon.mjs <outDir>
 */
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { build } from "esbuild";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const OUT = path.resolve(process.argv[2] ?? ".labs/sr-cubo");
const require = createRequire(import.meta.url);
const bundled = await build({ entryPoints: [path.join(ROOT, "lib/sr-cubo/skins.ts")], bundle: true, format: "esm", write: false, platform: "node" });
const { iconSvg, ICON } = await import("data:text/javascript;base64," + Buffer.from(bundled.outputFiles[0].text).toString("base64"));
// (apple-icon goes to iOS square, to its own mask; icon.png, which no one masks, has the curve drawn in, in vector)
const svg = iconSvg(false, ICON.drop, 0, ICON.look), round = iconSvg(true, ICON.drop, 0, ICON.look);
// (the one iOS puts on a home screen: 1020, seventeen to each of the icon's pixels. His border is one colour all round
// the very edge, which is all iOS 26's glass needs to find nothing to lift off it; see iconSvg's rim)
const home = svg;
await fs.mkdir(OUT, { recursive: true });
await fs.writeFile(path.join(OUT, "icon.svg"), svg);
await fs.writeFile(path.join(OUT, "icon-round.svg"), round);

const { chromium } = require("playwright");
const b = await chromium.launch();
const p = await b.newPage();
const ROUTE = path.join(ROOT, "app/(sr-cubo)/kit/sr-cubo");
for (const [file, size, art] of [[path.join(OUT, "icon-1020.png"), 1020, svg], [path.join(OUT, "apple-icon.png"), 180, svg],
  [path.join(ROUTE, "icon.png"), 480, round], [path.join(ROUTE, "apple-icon.png"), 1020, home]]) {
  await p.setViewportSize({ width: size, height: size });
  await p.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style>${art}`);
  await p.screenshot({ path: file, omitBackground: true });
}
await b.close();

// the preview: the icon as iOS masks it, large, and on a home screen row at its real size; the raw square beside
const uri = "data:image/svg+xml;base64," + Buffer.from(svg).toString("base64");
const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Sr. Cubo icon</title><style>
html,body{margin:0;background:#000;color:#e0e7f4;font:600 13px/1.3 -apple-system,system-ui,sans-serif}
.page{min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:36px;padding:48px 16px;box-sizing:border-box}
.big{width:min(72vw,320px);aspect-ratio:1;border-radius:22.37%;background:url(${uri}) 0 0/100% 100%;image-rendering:pixelated;box-shadow:0 0 0 1px #22232b}
.row{display:flex;gap:22px;align-items:flex-start}
.app{display:flex;flex-direction:column;align-items:center;gap:6px;width:64px}
.app i{width:60px;height:60px;border-radius:22.37%;background:url(${uri}) 0 0/100% 100%;image-rendering:pixelated}
.raw{width:128px;aspect-ratio:1;background:url(${uri}) 0 0/100% 100%;image-rendering:pixelated;opacity:.9}
.lab{color:#8a8ea0;font-weight:500}
</style></head><body><div class="page">
<div class="big" role="img" aria-label="Sr. Cubo icon"></div>
<div class="row"><div class="app"><i></i><span>Sr. Cubo</span></div><div class="app"><i style="width:40px;height:40px"></i><span class="lab">small</span></div></div>
<div class="row"><div class="app" style="width:auto"><div class="raw"></div><span class="lab">unmasked</span></div></div>
</div></body></html>`;
await fs.writeFile(path.join(OUT, "preview.html"), html);
console.log(path.join(OUT, "preview.html"));
