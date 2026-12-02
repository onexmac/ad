// Eukaryote as one self-contained page, for a Claude artifact: the app's own stylesheet, article and figure script,
// with The Cubes' Cube OS font inlined. Usage: node scripts/eukaryote/artifact/build.mjs <outDir>
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const dir = path.join(root, "app/(eukaryote)/kit/eukaryote");
const out = process.argv[2] || "out-eukaryote";
const font = fs.readFileSync(path.join(root, "public/kit/axis-cube/cube-os.otf")).toString("base64");
const css = fs.readFileSync(path.join(dir, "globals.css"), "utf8").replace("/kit/axis-cube/cube-os.otf", `data:font/otf;base64,${font}`);
const article = fs.readFileSync(path.join(dir, "article.html"), "utf8");
const version = (/^## (\d+\.\d+\.\d+) ·/m.exec(fs.readFileSync(path.join(dir, "CHANGELOG.md"), "utf8")) || [])[1] || "";
const js = fs.readFileSync(path.join(root, "lib/eukaryote/figure.js"), "utf8").replace(/^export /gm, "");

const html = `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>El filtro está atrás</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;600&family=Source+Serif+4:opsz,wght@8..60,400;8..60,600&display=swap" rel="stylesheet">
<style>${css}</style></head><body>
${article}
<footer class="band"><div class="col note eu-foot"><span>Marcos · diciembre de 2026</span><span class="eu-ver">v${version}</span></div></footer>
<script>${js}
labelStacks();mountFigure();</script>
</body></html>`;
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, "eukaryote.html"), html);
console.log(path.join(out, "eukaryote.html"), html.length);
