// Builds Cal35's eva01 as one standalone HTML page for a Claude artifact: the app's own component bundled with
// esbuild and its stylesheet (Tailwind for the vvv frame) compiled.
//
//   npm i --no-save esbuild@0.24.2      (once per session)
//   node scripts/cal35/artifact/build.mjs <outDir> [eva01|eva04|hoja-m|hoja-ml|hoja-d|hoja-dl]
//
// eva04 is eva01 with the numpad card inverted: the canvas a card on black, the keys under it. The hoja labs are the
// presupuesto's sheet: on the phone (eva04 opened on it), full or streamlined; on a desktop, full or streamlined.
// Then publish <outDir>/cal35.html.
import fs from "node:fs";
import path from "node:path";
import * as esbuild from "esbuild";
import postcss from "postcss";
import tailwind from "@tailwindcss/postcss";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../../..");
const HERE = path.join(ROOT, "scripts/cal35/artifact");
const OUT = path.resolve(process.argv[2] ?? "cal35-artifact");
const LAB = process.argv[3] ?? "eva01";
fs.mkdirSync(OUT, { recursive: true });

const js = await esbuild.build({
  entryPoints: [path.join(HERE, "entry.tsx")],
  bundle: true,
  minify: true,
  write: false,
  format: "iife",
  target: "es2020",
  jsx: "automatic",
  define: { "process.env.NODE_ENV": '"production"', __LAB__: JSON.stringify(LAB) },
  alias: { "@": ROOT },
  nodePaths: [path.join(ROOT, "node_modules")],
});

const cssIn = `@import "${path.join(ROOT, "app/(cal35)/kit/cal35/cal35.css")}";`;
const css = (await postcss([tailwind({ base: ROOT })]).process(cssIn, { from: path.join(HERE, "style.css") })).css;

const page = `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,viewport-fit=cover">
<title>Cal35 · ${LAB}</title>
<meta name="claude:search" content="A calculator on an open canvas, in the manner of Tydlig: write sums anywhere, drag a result onto another line to link it, and every result updates when a number changes. It searches construction cost data (budget and actual cost per house model and project) and captures each number with its history. Areas of the canvas can be saved as snaps, folders that update when opened and fork when someone else edits them. Light paper ground, grey keypad, green capture chips.">
<meta name="theme-color" content="#000000">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500;600;700&display=swap">
<style>
${css.replace(/<\/style/g, "<\\/style")}
body { margin: 0; }
</style></head><body>
<div id="root"></div>
<script>${js.outputFiles[0].text.replace(/<\/script/g, "<\\/script")}</script>
</body></html>
`;
fs.writeFileSync(path.join(OUT, "cal35.html"), page);
console.log(`ok: ${path.join(OUT, "cal35.html")} (${Math.round(page.length / 1024)} KB)`);
