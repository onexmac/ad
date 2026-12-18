// Sr. Cubo's eva01 as one artifact, built from the repo's own code: little pixel cubes on black (lib/sr-cubo/skins.ts).
//
//   npm i --no-save esbuild@0.24.2
//   node scripts/sr-cubo/artifact/build.mjs <outDir>   → <outDir>/sr-cubo.html
import fs from "node:fs";
import path from "node:path";
import * as esbuild from "esbuild";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../../..");
const OUT = path.resolve(process.argv[2] ?? "sr-cubo-labs");
fs.mkdirSync(OUT, { recursive: true });
const js = await esbuild.build({
  entryPoints: [path.join(ROOT, "scripts/sr-cubo/artifact/entry.ts")],
  bundle: true, minify: true, write: false, format: "iife", target: "es2020",
  resolveExtensions: [".ts", ".js"], nodePaths: [path.join(ROOT, "node_modules")],
});
const css = fs.readFileSync(path.join(ROOT, "lib/sr-cubo/tower.css"), "utf8");
// the app's changelog rides in the page, escaped to plain ASCII, as The Cubes' does (docs/changelog.md, "Artifacts")
const logFile = path.join(ROOT, "app/(sr-cubo)/kit/sr-cubo/CHANGELOG.md");
const log = fs.existsSync(logFile) ? fs.readFileSync(logFile, "utf8") : "";
const logJs = JSON.stringify(log).replace(/[\u007f-\uffff]/g, (c) => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0")).replace(/</g, "\\u003c");
const SEARCH = "A puzzle toy: a tower of coloured squares with three smiling Sr. Cubo faces among them. Tap near an edge to slide that row or column a step, the piece pushed off one end popping back on at the other; drag to slide it several steps, like a flat Rubik's cube. Pixel-art cubes on black, a title screen and pop-up menus.";
{
  const page = `<!DOCTYPE html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#000000">
<title>Sr. Cubo</title>
<meta name="claude:search" content="${SEARCH}">
<style>${css}</style>
<body>
<script>window.SC_CHANGELOG = ${logJs};</script>
<script>${js.outputFiles[0].text.replace(/<\/script/g, "<\\/script")}</script>
</body>
</html>
`;
  const file = path.join(OUT, "sr-cubo.html");
  fs.writeFileSync(file, page);
  console.log(file, Math.round(page.length / 1024) + " KB");
}
