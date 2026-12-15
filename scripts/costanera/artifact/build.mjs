// Costanera as one self-contained page for a Claude artifact: the app's own stylesheet and script (three.js bundled in).
//   npm i --no-save esbuild@0.24.2      (once per session)
//   node scripts/costanera/artifact/build.mjs <outDir>
// Then publish <outDir>/costanera.html.
import fs from "node:fs";
import path from "node:path";
import * as esbuild from "esbuild";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../../..");
const OUT = path.resolve(process.argv[2] ?? "costanera-artifact");
const APP = path.join(ROOT, "app/(costanera)/kit/costanera");
fs.mkdirSync(OUT, { recursive: true });

// the stylesheets as the layout imports them: The Cubes' Rush Mode (its faces inlined), then Costanera's own
const woff2 = (dir, f) => `url("data:font/woff2;base64,${fs.readFileSync(path.join(ROOT, "public/kit", dir, f)).toString("base64")}")`;
let rush = fs.readFileSync(path.join(ROOT, "app/(axis-cube)/kit/axis-cube/rush.css"), "utf8");
for (const f of ["rush-jersey", "rush-silk", "rush-kana", "rush-script", "rush-block"]) rush = rush.replace(`url("/kit/axis-cube/${f}.woff2")`, woff2("axis-cube", f + ".woff2"));
const own = fs.readFileSync(path.join(APP, "globals.css"), "utf8").replace('url("/kit/costanera/cs-kana.woff2")', woff2("costanera", "cs-kana.woff2"));
const css = rush + "\n" + own;
const js = (
  await esbuild.build({
    stdin: { contents: `import { mountCostanera } from "./lib/costanera/app.js"; mountCostanera(document.getElementById("costanera"));`, resolveDir: ROOT },
    bundle: true,
    minify: true,
    format: "iife",
    write: false,
    target: "es2020",
    charset: "utf8",
  })
).outputFiles[0].text;

// your car's model (public/kit/costanera/hatch.bin, hatch.js), carried inside the page: the artifact can't fetch it
const hatch = fs.readFileSync(path.join(ROOT, "public/kit/costanera/hatch.bin")).toString("base64");

const html = `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">
<title>Costanera</title>
<meta name="claude:search" content="Costanera: un juego de carreras en vertical por una autopista costera del Pacífico, 3D escondido bajo píxeles de arcade de 16 bits. Seis autos corren ocho kilómetros entre tráfico pesado, con tramos de autopista de varios carriles y carretera de dos vías. Volante abajo a la izquierda (tocar para dar un golpe de timón, deslizar para girar), freno y acelerador abajo a la derecha (tocar es a fondo, deslizar dosifica). Tecla ARCADE, PS2 o HD arriba.">
<meta name="claude:viewport-fit-sides" content="cover">
<style>${css}</style></head>
<body><div id="costanera"></div>
<script>globalThis.__CS_HATCH = "data:application/octet-stream;base64,${hatch}";</script>
<script>${js.replace(/<\/script/g, "<\\/script")}</script>
</body></html>
`;
fs.writeFileSync(path.join(OUT, "costanera.html"), html);
console.log(path.join(OUT, "costanera.html"), (html.length / 1024).toFixed(0) + " KB");
