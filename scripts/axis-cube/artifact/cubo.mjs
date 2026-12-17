// eva07 (Marcos, 17 Dec): Cubo alone, a lab for seeing him (cubo-entry.js). Rush's sheet for his tokens and faces,
// and the lab's own few rules under it.
//
//   npm i --no-save esbuild@0.24.2
//   node scripts/axis-cube/artifact/cubo.mjs <outDir>      → <outDir>/cubo-eva07.html, "eva07"
import fs from "node:fs";
import path from "node:path";
import * as esbuild from "esbuild";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../../..");
const OUT = path.resolve(process.argv[2] ?? "cubo-eva07");
fs.mkdirSync(OUT, { recursive: true });
const js = await esbuild.build({
  entryPoints: [path.join(ROOT, "scripts/axis-cube/artifact/cubo-entry.js")],
  bundle: true, minify: true, write: false, format: "iife", target: "es2020",
  resolveExtensions: [".ts", ".js"], nodePaths: [path.join(ROOT, "node_modules")],
});
const woff2 = (f) => `url("data:font/woff2;base64,${fs.readFileSync(path.join(ROOT, "public/kit/axis-cube", f)).toString("base64")}")`;
const rush = fs.readFileSync(path.join(ROOT, "app/(axis-cube)/kit/axis-cube/rush.css"), "utf8")
  .replace(/url\("\/kit\/axis-cube\/(rush-[a-z]+\.woff2)"\)/g, (_, f) => woff2(f));
// the lab's own: Easy Mode's sky (its starburst's dots on its deep blue), his name in Rush's letters, keys in steps
const lab = `
html, body { margin: 0; background: #000; }
.e7 { --e7-sky: var(--rush-sky-wine); --e7-dot: var(--rush-sky-dot); --e7-ink: var(--rush-cubo-line); --e7-on: var(--rush-cubo-ring);
  background-color: var(--e7-sky);
  background-image: radial-gradient(circle at 50% 42%, transparent 0 30%, var(--e7-sky) 72%),
    conic-gradient(from 45deg, var(--e7-dot) 0 25%, transparent 0 50%, var(--e7-dot) 0 75%, transparent 0);
  background-size: 100% 100%, 8px 8px; }
#root { min-height: 100%; display: flex; flex-direction: column; color: var(--rush-white); }
.e7-stage { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 20px; padding: 32px 16px 16px; }
.e7-big { cursor: pointer; margin-bottom: 64px; -webkit-tap-highlight-color: transparent; }
.e7-name { font-family: "Rush Jersey", monospace; font-size: 72px; line-height: 54px; letter-spacing: 4px; color: var(--rush-cubo-face);
  text-shadow: 4px 0 var(--e7-ink), -4px 0 var(--e7-ink), 0 4px var(--e7-ink), 0 -4px var(--e7-ink), 0 8px var(--e7-ink), 4px 8px var(--e7-ink), -4px 8px var(--e7-ink); }
.e7-tag, .e7-small { font-family: "Rush Silk", monospace; font-size: 16px; line-height: 16px; color: var(--rush-cubo-body); }
.e7-sizes { display: flex; gap: 40px; align-items: flex-end; margin-top: 24px; }
.e7-size { display: flex; flex-direction: column; align-items: center; gap: 24px; }
.e7-bar { position: sticky; bottom: 0; display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; padding: 12px 16px 20px;
  border-top: 4px solid var(--e7-ink); background: var(--e7-sky); }
.e7-key { font-family: "Rush Silk", monospace; font-size: 16px; line-height: 16px; padding: 12px 12px; border: 0; cursor: pointer;
  color: var(--rush-cubo-face); background: var(--e7-ink); box-shadow: inset 0 0 0 4px var(--e7-on);
  clip-path: polygon(4px 0, calc(100% - 4px) 0, calc(100% - 4px) 4px, 100% 4px, 100% calc(100% - 4px), calc(100% - 4px) calc(100% - 4px), calc(100% - 4px) 100%, 4px 100%, 4px calc(100% - 4px), 0 calc(100% - 4px), 0 4px, 4px 4px);
  touch-action: manipulation; -webkit-tap-highlight-color: transparent; }
.e7-key.on { background: var(--e7-on); color: var(--e7-ink); }
.e7-key:active { transform: translateY(4px); }
`;
const page = `<!DOCTYPE html>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>eva07</title>
<meta name="theme-color" content="#000000">
<style>${(rush + lab).replace(/<\/style/g, "<\\/style")}</style>
<div id="root"></div>
<script>${js.outputFiles[0].text.replace(/<\/script/g, "<\\/script")}</script>
`;
fs.writeFileSync(path.join(OUT, "cubo-eva07.html"), page);
console.log(path.join(OUT, "cubo-eva07.html"), Math.round(page.length / 1024) + " KB");
