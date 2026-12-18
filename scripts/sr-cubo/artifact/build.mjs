// Sr. Cubo's labs as one artifact, built from the repo's own code, the A B C switch on top (Marcos, 18 Dec: "Let's
// explore abc but with different pixel art approaches"): A an old desktop's window, B a dot-matrix device, C MAGI.
//
//   npm i --no-save esbuild@0.24.2
//   node scripts/sr-cubo/artifact/build.mjs <outDir>   → <outDir>/sr-cubo.html (A B C switch on top)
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
// the letters: Cube OS, the face The Cubes draws its screens in, carried in the page
const cubeOs = `@font-face { font-family: "Cube OS"; src: url("data:font/otf;base64,${fs.readFileSync(path.join(ROOT, "public/kit/axis-cube/cube-os.otf")).toString("base64")}") format("opentype"); }`;
const SEARCH = "A puzzle toy: a tower of coloured squares with three smiling Sr. Cubo faces among them. Tap a column to clack it down so the bottom square pops on top; swipe a row or column to slide it, like a flat Rubik's cube. A switch at the top flips between three pixel-art looks: a retro desktop window, a dot-matrix LED device, and a neon terminal with kanji verdicts.";
// one artifact, the A B C switch on top (Marcos, 18 Dec): every look in the page, the one in the address first
{
  const page = `<!DOCTYPE html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#000000">
<title>Sr. Cubo</title>
<meta name="claude:search" content="${SEARCH}">
<style>${cubeOs + css}</style>
<body>
<script>${js.outputFiles[0].text.replace(/<\/script/g, "<\\/script")}</script>
</body>
</html>
`;
  const file = path.join(OUT, "sr-cubo.html");
  fs.writeFileSync(file, page);
  console.log(file, Math.round(page.length / 1024) + " KB");
}
