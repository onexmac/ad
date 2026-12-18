// Sr. Cubo's three looks as artifacts, built from the repo's own code (Marcos, 18 Dec: "Let's try abc three
// versions"): A modern and bright with no strokes, B pastel with black strokes, C Cube OS pixel art.
//
//   npm i --no-save esbuild@0.24.2
//   node scripts/sr-cubo/artifact/build.mjs <outDir> [a|b|c ...]   → <outDir>/sr-cubo-<skin>.html
import fs from "node:fs";
import path from "node:path";
import * as esbuild from "esbuild";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../../..");
const OUT = path.resolve(process.argv[2] ?? "sr-cubo-labs");
const SKINS = process.argv.slice(3).length ? process.argv.slice(3) : ["a", "b", "c"];
fs.mkdirSync(OUT, { recursive: true });
const js = await esbuild.build({
  entryPoints: [path.join(ROOT, "scripts/sr-cubo/artifact/entry.ts")],
  bundle: true, minify: true, write: false, format: "iife", target: "es2020",
  resolveExtensions: [".ts", ".js"], nodePaths: [path.join(ROOT, "node_modules")],
});
const css = fs.readFileSync(path.join(ROOT, "lib/sr-cubo/tower.css"), "utf8");
// C's letters: Cube OS, the face The Cubes draws its screens in, carried in the page
const cubeOs = `@font-face { font-family: "Cube OS"; src: url("data:font/otf;base64,${fs.readFileSync(path.join(ROOT, "public/kit/axis-cube/cube-os.otf")).toString("base64")}") format("opentype"); }`;
const SEARCH = {
  a: "A puzzle toy: a tower of coloured squares with three smiling Sr. Cubo faces among them. Tap a column to clack it down so the bottom square pops on top; swipe a row or column to slide it, like a flat Rubik's cube. Modern bright look, rounded squares, no outlines.",
  b: "A puzzle toy: a tower of pastel squares with three smiling Sr. Cubo faces among them. Tap a column to clack it down so the bottom square pops on top; swipe a row or column to slide it, like a flat Rubik's cube. Cartoony look with thick black outlines on ruled paper.",
  c: "A puzzle toy: a tower of pixel-art blocks with three Sr. Cubo faces among them, in an old monochrome computer interface. Tap a column to clack it down so the bottom block pops on top; swipe a row or column to slide it, like a flat Rubik's cube.",
};
const NAMES = { a: "Sr. Cubo A", b: "Sr. Cubo B", c: "Sr. Cubo C" };
for (const skin of SKINS) {
  const page = `<!DOCTYPE html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#000000">
<title>${NAMES[skin]}</title>
<meta name="claude:search" content="${SEARCH[skin]}">
<style>${(skin === "c" ? cubeOs : "") + css}</style>
<body>
<script>window.SC_SKIN = ${JSON.stringify(skin)};</script>
<script>${js.outputFiles[0].text.replace(/<\/script/g, "<\\/script")}</script>
</body>
</html>
`;
  const file = path.join(OUT, `sr-cubo-${skin}.html`);
  fs.writeFileSync(file, page);
  console.log(file, Math.round(page.length / 1024) + " KB");
}
