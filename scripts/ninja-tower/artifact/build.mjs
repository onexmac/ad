// Builds Ninja Tower as one standalone HTML page for a Claude artifact: the app's own game module and stylesheet.
//
//   npm i --no-save esbuild@0.24.2      (once per session)
//   node scripts/ninja-tower/artifact/build.mjs <outDir> [eva01|eva04]
//
// Then publish <outDir>/ninja-tower.html, or with a lab, its bench: eva01 the tower (<outDir>/ninja-tower-eva01.html),
// eva04 the wall jumps over the tower (<outDir>/ninja-tower-eva04.html).
import fs from "node:fs";
import path from "node:path";
import * as esbuild from "esbuild";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../../..");
const HERE = path.join(ROOT, "scripts/ninja-tower/artifact");
const OUT = path.resolve(process.argv[2] ?? "ninja-tower-artifact");
fs.mkdirSync(OUT, { recursive: true });
const LAB = ["eva01", "eva04"].includes(process.argv[3]) ? process.argv[3] : null;

const js = await esbuild.build({
  entryPoints: [path.join(HERE, LAB ? `entry-${LAB}.js` : "entry.js")],
  bundle: true,
  minify: true,
  write: false,
  format: "iife",
  target: "es2020",
  loader: { ".png": "dataurl", ".jpg": "dataurl" },
});
const css = fs.readFileSync(path.join(ROOT, "app/(ninja-tower)/kit/ninja-tower/globals.css"), "utf8");
const page = `<!DOCTYPE html>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,viewport-fit=cover">
<title>Ninja Tower${LAB ? ` · ${LAB}` : ""}</title>
<meta name="theme-color" content="#000000">
<style>
${css.replace(/<\/style/g, "<\\/style")}
</style>
${LAB ? '<div id="root"></div>' : '<div class="nt-ground"><div id="root" class="nt"></div></div>'}
<script>${js.outputFiles[0].text.replace(/<\/script/g, "<\\/script")}</script>
`;
const NAME = LAB ? `ninja-tower-${LAB}.html` : "ninja-tower.html";
fs.writeFileSync(path.join(OUT, NAME), page);
console.log(`ok: ${path.join(OUT, NAME)} (${Math.round(page.length / 1024)} KB)`);
