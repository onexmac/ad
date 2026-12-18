// Builds Cal35's 120 Hz probe (app/(cal35hz)/ad/cal35) as one standalone HTML page for a Claude artifact: the app's
// own component bundled with esbuild, its stylesheet (Tailwind for the vvv frame) compiled, and its changelog
// carried in the page. In the artifact, results also go to its database (`probe/<visit>`).
//
//   npm i --no-save esbuild@0.24.2      (once per session)
//   node scripts/cal35/probe/build.mjs <outDir>
//
// Then publish <outDir>/index.html.
import fs from "node:fs";
import path from "node:path";
import * as esbuild from "esbuild";
import postcss from "postcss";
import tailwind from "@tailwindcss/postcss";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../../..");
const HERE = path.join(ROOT, "scripts/cal35/probe");
const APP = path.join(ROOT, "app/(cal35hz)/ad/cal35");
const OUT = path.resolve(process.argv[2] ?? "cal35-probe");
fs.mkdirSync(OUT, { recursive: true });

const log = fs.readFileSync(path.join(APP, "CHANGELOG.md"), "utf8");
const version = (/^## (\d+\.\d+\.\d+) ·/m.exec(log) ?? [])[1] ?? "";
// plain ASCII in the page: anything else as \u escapes
const ascii = (s) => JSON.stringify(s).replace(/[\u007f-\uffff]/g, (c) => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"));

const js = await esbuild.build({
  entryPoints: [path.join(HERE, "entry.tsx")],
  bundle: true,
  minify: true,
  write: false,
  format: "iife",
  target: "es2020",
  jsx: "automatic",
  charset: "ascii",
  define: { "process.env.NODE_ENV": '"production"', __VERSION__: JSON.stringify(version), __CHANGELOG__: ascii(log) },
  alias: { "@": ROOT },
  nodePaths: [path.join(ROOT, "node_modules")],
});

const cssIn = `@import "${path.join(APP, "globals.css")}";`;
const css = (await postcss([tailwind({ base: ROOT })]).process(cssIn, { from: path.join(HERE, "style.css") })).css;

// the portal's fonts (lib/tech-fonts.ts) by their CSS variables, from Google Fonts
const fonts = `:root { --font-inter: "Inter"; --font-mono-face: "JetBrains Mono"; --font-tech: "Chakra Petch"; }`;

const page = `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,viewport-fit=cover">
<title>Cal35 · 120 Hz</title>
<meta name="claude:search" content="A 120 Hz probe for iPhone web pages: it measures requestAnimationFrame rate, runs a compositor animation beside it for the eye, counts touch events and samples per second under a finger, and scroll events per second during a native scroll, then gives one line of results to copy. Light panels on a dark frame, big numerals.">
<meta name="theme-color" content="#000000">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500;600;700&family=Chakra+Petch:wght@600;700&display=swap">
<style>
${fonts}
${css.replace(/<\/style/g, "<\\/style")}
</style></head><body>
<div id="root"></div>
<script>${js.outputFiles[0].text.replace(/<\/script/g, "<\\/script")}</script>
</body></html>
`;
fs.writeFileSync(path.join(OUT, "index.html"), page);
console.log(`ok: ${path.join(OUT, "index.html")} (${Math.round(page.length / 1024)} KB, v${version})`);
