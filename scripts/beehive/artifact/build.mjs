// Beehive as one self-contained page for a Claude artifact: the app's own stylesheet and script (three.js bundled in).
//   npm i --no-save esbuild@0.24.2      (once per session)
//   node scripts/beehive/artifact/build.mjs <outDir>
// Then publish <outDir>/beehive.html with the sketches in <outDir>/img/.
import fs from "node:fs";
import path from "node:path";
import * as esbuild from "esbuild";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../../..");
const OUT = path.resolve(process.argv[2] ?? "beehive-artifact");
const APP = path.join(ROOT, "app/(beehive)/ad/beehive");
fs.mkdirSync(path.join(OUT, "img"), { recursive: true });
for (const f of fs.readdirSync(path.join(ROOT, "public/ad/beehive"))) fs.copyFileSync(path.join(ROOT, "public/ad/beehive", f), path.join(OUT, "img", f));

const css = fs.readFileSync(path.join(APP, "globals.css"), "utf8");
const log = path.join(APP, "CHANGELOG.md");
const logText = fs.existsSync(log) ? fs.readFileSync(log, "utf8") : "";
const version = (/^## (\d+\.\d+\.\d+) ·/m.exec(logText) || [])[1] ?? "";
const js = (
  await esbuild.build({
    stdin: { contents: `import { mountBeehive } from "./lib/beehive/app.js"; mountBeehive(document.getElementById("beehive"), { sketchBase: "img/", version: ${JSON.stringify(version)}, changelog: ${JSON.stringify(logText).replace(/[\u007f-\uffff]/g, (c) => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"))} });`, resolveDir: ROOT },
    bundle: true,
    minify: true,
    format: "iife",
    write: false,
    target: "es2020",
  })
).outputFiles[0].text;

const html = `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Beehive</title>
<meta name="claude:search" content="Hojas técnicas de dos dispositivos de Adelante en 3D, en un estudio gris oscuro: Bee1, una caja de laterales de aluminio y bandejas verdes, y TARS, un contador de piezas con marco de aluminio, paneles verdes, gaveta, Raspberry Pi con cámara y una rampa con topes. Tocá para ensamblar o explotar, girá cada uno y abrí sus bocetos originales desde la tecla de carpeta. Estilo de póster técnico con callouts y parámetros en mono.">
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Archivo:wght@400;600;700&family=JetBrains+Mono:wght@300;400;600&display=swap" rel="stylesheet">
<style>${css}</style></head>
<body><div id="beehive"></div>
<script>${js.replace(/<\/script/g, "<\\/script")}</script>
</body></html>
`;
fs.writeFileSync(path.join(OUT, "beehive.html"), html);
console.log(path.join(OUT, "beehive.html"), (html.length / 1024).toFixed(0) + " KB");
