// KPI as one page for a Claude artifact: the app's own stylesheet and script (tesseract.js bundled in), the images
// it shows, and the seal reader's OCR files next to it.
//   npm i --no-save esbuild@0.24.2      (once per session)
//   node scripts/kpi/artifact/build.mjs <outDir>
// Then publish <outDir>/index.html with av/, fotos/ and ocr/ (ocr/lang/ included).
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import * as esbuild from "esbuild";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../../..");
const OUT = path.resolve(process.argv[2] ?? "kpi-artifact");
const APP = path.join(ROOT, "app/(kpi)/ad/kpi");
for (const dir of ["av", "fotos"]) {
  fs.mkdirSync(path.join(OUT, dir), { recursive: true });
  for (const f of fs.readdirSync(path.join(ROOT, "public/ad/kpi", dir))) fs.copyFileSync(path.join(ROOT, "public/ad/kpi", dir, f), path.join(OUT, dir, f));
}
execFileSync("node", [path.join(ROOT, "scripts/kpi/ocr-assets.mjs"), path.join(OUT, "ocr")], { stdio: "inherit" });

const css = fs.readFileSync(path.join(APP, "globals.css"), "utf8");
const logText = fs.readFileSync(path.join(APP, "CHANGELOG.md"), "utf8");
const version = (/^## (\d+\.\d+\.\d+) ·/m.exec(logText) || [])[1] ?? "";
const ascii = (s) => JSON.stringify(s).replace(/[\u007f-￿]/g, (c) => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"));
const js = (
  await esbuild.build({
    stdin: { contents: `import { mountKpi } from "./lib/kpi/app.js"; mountKpi(document.getElementById("kpi"), { assetBase: "", ocrBase: "ocr/", version: ${ascii(version)}, changelog: ${ascii(logText)} });`, resolveDir: ROOT },
    bundle: true,
    minify: true,
    format: "iife",
    platform: "browser",
    write: false,
    target: "es2020",
    charset: "ascii",
  })
).outputFiles[0].text;

const html = `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>KPI Adelante</title>
<meta name="claude:search" content="KPI Adelante, el tablero de gerencia de Adelante: KPIs de la semana en tiles volt y negros, alertas de despacho con boletas y fotos, y Sellos: una tecla de cámara verde fotografía los sellos de los despachos, encuentra cada sello por sus puntos y lee su serie (VB Valle Barani, VI Valle Ilios, VC Valle Castilla) en el teléfono con Tesseract; cada foto es una tarjeta Sellos 001 con su lista de órdenes y una tecla de verificación que se abre en cámara y tacha cada orden que ve.">
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@0,500;0,600;0,700;1,700;1,800;1,900&family=Barlow:wght@400;500;600&display=swap" rel="stylesheet">
${["regular", "fill", "bold"].map((w) => `<link rel="stylesheet" href="https://unpkg.com/@phosphor-icons/web@2.1.1/src/${w}/style.css">`).join("\n")}
<style>${css}</style></head>
<body><div id="kpi"></div>
<script>${js.replace(/<\/script/g, "<\\/script")}</script>
</body></html>
`;
fs.writeFileSync(path.join(OUT, "index.html"), html);
console.log(path.join(OUT, "index.html"), (html.length / 1024).toFixed(0) + " KB");
