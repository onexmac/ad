// Builds The Cubes as one standalone HTML page for a Claude artifact preview:
// the app's own scene module and stylesheet, bundled with three.js.
//
//   npm i --no-save esbuild@0.24.2      (once per session)
//   node scripts/axis-cube/artifact/build.mjs <outDir> [a|b|c] [eva01|eva02|eva04|amber]
//
// Then publish <outDir>/axis-cube.html with the files in <outDir>/tex/ (photo textures from public/).
// The second argument picks the look (a analogue, the default; b brush; c classic) and, for b and c,
// the file is axis-cube-b.html or axis-cube-c.html. Any of them also takes the look from the address: #b.
// A third argument builds a lab, a version for trying something before it reaches the app (Eva lingo, in the repo's
// CLAUDE.md): eva01 (once the Sidecar), the workshop with its bench, is axis-cube-eva01.html, "eva01"; eva04 (once the
// Sidebar, then eva02; parked there on 1 Dec with the CRT trial, shown only when Marcos asks for it), played as the app
// plays it (nothing kept, every puzzle open), is axis-cube-eva04.html, "eva04"; eva02 (5 Dec), eva01 with Rush's cheat
// (a tap on the cube, the next stage; on the dots, the one before), is axis-cube-eva02.html, "eva02"; amber, the old high-score snippet in the
// screen's amber, is axis-cube-amber.html, "Amber". The old names, sidecar and sidebar, still build the same labs.
import fs from "node:fs";
import path from "node:path";
import * as esbuild from "esbuild";
import { LOADER_HTML } from "../../../lib/axis-cube/loader.js";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../../..");
const HERE = path.join(ROOT, "scripts/axis-cube/artifact");
const OUT = path.resolve(process.argv[2] ?? "axis-cube-artifact");
fs.mkdirSync(path.join(OUT, "tex"), { recursive: true });
const TEX = path.join(ROOT, "public/kit/axis-cube/tex");
for (const f of fs.readdirSync(TEX)) if (f.endsWith(".jpg")) fs.copyFileSync(path.join(TEX, f), path.join(OUT, "tex", f));
const LOOK = ["a", "b", "c"].includes(process.argv[3]) ? process.argv[3] : "a";
const ALIAS = { eva01: "sidecar", eva02: "eva02", eva04: "sidebar", sidecar: "sidecar", sidebar: "sidebar", amber: "amber" };   // the scene's own ids are still sidecar and sidebar
if (process.argv[4] && !ALIAS[process.argv[4]]) { console.error(`no lab called ${process.argv[4]}: eva01, eva02, eva04 or amber`); process.exit(1); }
const LAB = ALIAS[process.argv[4]] || "";
const EVA = { sidecar: "eva01", eva02: "eva02", sidebar: "eva04", amber: "amber" }[LAB] || "";
const NAME = (LOOK === "a" ? "axis-cube" : `axis-cube-${LOOK}`) + (EVA ? `-${EVA}` : "") + ".html";
const TITLE = LAB ? { sidebar: "eva04", sidecar: "eva01", eva02: "eva02", amber: "Amber" }[LAB] : { a: "The Cubes", b: "The Cubes B", c: "The Cubes C" }[LOOK];


const js = await esbuild.build({
  entryPoints: [path.join(HERE, "entry.js")],
  bundle: true,
  minify: true,
  write: false,
  format: "iife",
  target: "es2020",
  resolveExtensions: [".ts", ".js"],
  nodePaths: [path.join(ROOT, "node_modules")],
});
// the stylesheet, with the Cube OS font in it (the app serves it from public/; the artifact has no such path)
const cubeOs = fs.readFileSync(path.join(ROOT, "public/kit/axis-cube/cube-os.otf")).toString("base64");
// (and Rush Mode's own sheet after it, as the layout imports the two, with its two faces in it the same way)
const woff2 = (f) => `url("data:font/woff2;base64,${fs.readFileSync(path.join(ROOT, "public/kit/axis-cube", f)).toString("base64")}")`;
const css = ["globals.css", "rush.css"].map((f) => fs.readFileSync(path.join(ROOT, "app/(axis-cube)/kit/axis-cube", f), "utf8")).join("\n")
  .replace('url("/kit/axis-cube/cube-os.otf")', `url("data:font/otf;base64,${cubeOs}")`)
  .replace('url("/kit/axis-cube/rush-jersey.woff2")', woff2("rush-jersey.woff2"))
  .replace('url("/kit/axis-cube/rush-silk.woff2")', woff2("rush-silk.woff2"))
  .replace('url("/kit/axis-cube/rush-kana.woff2")', woff2("rush-kana.woff2"))
  .replace('url("/kit/axis-cube/rush-script.woff2")', woff2("rush-script.woff2"))
  .replace('url("/kit/axis-cube/rush-block.woff2")', woff2("rush-block.woff2"));
// the changelog goes into the page whole: the version shows at the bottom right, and a tap lists the changes. A lab is
// a snippet, not the app (docs/changelog.md): it shows no version of its own. It carries the app's for Cube OS's menu,
// tried in the labs, whose last row is the app's version and opens its list.
const changelog = fs.readFileSync(path.join(ROOT, "app/(axis-cube)/kit/axis-cube/CHANGELOG.md"), "utf8");
const version = (/^## (\d+\.\d+\.\d+) ·/m.exec(changelog) || [])[1] || "";
const inPage = (v) => JSON.stringify(v).replace(/[<\u007f-\uffff]/g, (ch) => "\\u" + ch.charCodeAt(0).toString(16).padStart(4, "0"));   // plain ASCII in the page, whatever its encoding is taken to be

// Rush's announcer (wherever Rush is: the app since 4.0.0, eva01 and eva02): the take carried in the page, as the fonts are
const voice = !LAB || LAB === "sidecar" || LAB === "eva02" ? ` window.AXIS_RUSH_VOICE = "data:audio/mpeg;base64,${fs.readFileSync(path.join(ROOT, "public/kit/axis-cube/rush-voice.mp3")).toString("base64")}";` : "";

// Claude's viewer takes its bars' colour from the page, late: a loader on paper to the edges and then the room on
// black left the bars one state behind, black over the paper and paper over the room (Marcos, 1 Dec). So here the
// loader sits in the room's frame with black round it, and the page says black: the edges are black from the first
// frame to the last, whenever the viewer looks.
const page = `<meta charset="utf-8">
<title>${TITLE}</title>
<meta name="theme-color" content="#000000">
<style>
${css.replace(/<\/style/g, "<\\/style")}
</style>
<div class="axis-ground"><div id="root" class="axis"></div></div>
<div class="axis-loader framed" id="loader" role="progressbar" aria-label="Cargando">${LOADER_HTML}</div>
<script>window.AXIS_LOOK = "${LOOK}"; window.AXIS_LAB = "${LAB}"; window.AXIS_VERSION = ${inPage(version)}; window.AXIS_CHANGELOG = ${inPage(changelog)};${voice}</script>
<script>${js.outputFiles[0].text.replace(/<\/script/g, "<\\/script")}</script>
`;
fs.writeFileSync(path.join(OUT, NAME), page);
console.log(`ok: ${path.join(OUT, NAME)} (${Math.round(page.length / 1024)} KB)`);
