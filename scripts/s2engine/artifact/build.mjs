// s2 Engine as one self-contained page, for a Claude artifact: the app's own stylesheet, drawing and script.
// Usage: node scripts/s2engine/artifact/build.mjs <outDir>
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const dir = path.join(root, "app/(s2engine)/kit/s2engine");
const out = process.argv[2] || "out-s2engine";
const css = fs.readFileSync(path.join(dir, "globals.css"), "utf8");
const version = (/^## (\d+\.\d+\.\d+) ·/m.exec(fs.readFileSync(path.join(dir, "CHANGELOG.md"), "utf8")) || [])[1] || "";
const drawing = fs.readFileSync(path.join(dir, "drawing.html"), "utf8").replaceAll("{{VERSION}}", version);
const js = fs.readFileSync(path.join(root, "lib/s2engine/drawing.js"), "utf8").replace(/^export /gm, "");
// the same first-paint switch as the app's layout
const up = /const UP = `([^`]+)`/.exec(fs.readFileSync(path.join(dir, "layout.tsx"), "utf8"))[1];

const html = `<title>s2 Engine</title>
<meta name="claude:viewport-fit-sides" content="cover">
<script>${up}</script>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
<style>${css}</style>
<div id="s2page">
${drawing}
</div>
<script>${js}
mountDrawing();</script>
`;
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, "s2engine.html"), html);
console.log(path.join(out, "s2engine.html"), html.length);
