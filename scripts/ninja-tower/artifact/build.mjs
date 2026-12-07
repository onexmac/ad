// Builds Ninja Tower as one standalone HTML page for a Claude artifact: the app's own game module and stylesheet.
//
//   npm i --no-save esbuild@0.24.2      (once per session)
//   node scripts/ninja-tower/artifact/build.mjs <outDir>
//
// Then publish <outDir>/ninja-tower.html.
import fs from "node:fs";
import path from "node:path";
import * as esbuild from "esbuild";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../../..");
const HERE = path.join(ROOT, "scripts/ninja-tower/artifact");
const OUT = path.resolve(process.argv[2] ?? "ninja-tower-artifact");
fs.mkdirSync(OUT, { recursive: true });

const js = await esbuild.build({
  entryPoints: [path.join(HERE, "entry.js")],
  bundle: true,
  minify: true,
  write: false,
  format: "iife",
  target: "es2020",
});
const css = fs.readFileSync(path.join(ROOT, "app/(ninja-tower)/kit/ninja-tower/globals.css"), "utf8");
const page = `<!DOCTYPE html>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,viewport-fit=cover">
<title>Ninja Tower</title>
<meta name="theme-color" content="#000000">
<style>
${css.replace(/<\/style/g, "<\\/style")}
</style>
<div class="nt-ground"><div id="root" class="nt"></div></div>
<script>${js.outputFiles[0].text.replace(/<\/script/g, "<\\/script")}</script>
`;
fs.writeFileSync(path.join(OUT, "ninja-tower.html"), page);
console.log(`ok: ${path.join(OUT, "ninja-tower.html")} (${Math.round(page.length / 1024)} KB)`);
