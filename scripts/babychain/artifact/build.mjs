// Babychain as one self-contained page for a Claude artifact: the app's own stylesheet and script, the live chain
// included (the library has no dependencies; motion is bundled in).
//   npm i --no-save esbuild@0.24.2      (once per session)
//   node scripts/babychain/artifact/build.mjs <outDir>
// Then publish <outDir>/babychain.html.
import fs from "node:fs";
import path from "node:path";
import * as esbuild from "esbuild";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../../..");
const OUT = path.resolve(process.argv[2] ?? "babychain-artifact");
const APP = path.join(ROOT, "app/(babychain)/ad/babychain");
fs.mkdirSync(OUT, { recursive: true });

const css = fs.readFileSync(path.join(APP, "globals.css"), "utf8");
const logText = fs.readFileSync(path.join(APP, "CHANGELOG.md"), "utf8");
const version = (/^## (\d+\.\d+\.\d+) ·/m.exec(logText) || [])[1] ?? "";
const ascii = (s) => JSON.stringify(s).replace(/[\u007f-\uffff]/g, (c) => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"));
const js = (
  await esbuild.build({
    stdin: {
      contents: `import { mountBabychain } from "./components/babychain/mount"; mountBabychain(document.getElementById("babychain"), { version: ${JSON.stringify(version)}, changelog: ${ascii(logText)} });`,
      resolveDir: ROOT,
      loader: "ts",
    },
    bundle: true,
    minify: true,
    format: "iife",
    write: false,
    target: "es2020",
    charset: "utf8",
  })
).outputFiles[0].text;

const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#000000">
<title>Babychain</title>
<meta name="claude:search" content="Babychain explained: an append-only ledger whose records prove where they came from. Sr. Cubo, a pixel cube character, opens a diagram of how it works. Below, a real Babychain runs in the page with blocks sealing, offline proofs and tamper attacks on a copy. Warm paper panels on a dark frame, Bodoni titles, technical numerals.">
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Chakra+Petch:wght@600;700&family=Bodoni+Moda:ital,opsz,wght@0,6..96,400..600;1,6..96,400&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;0,6..72,600;1,6..72,400&display=swap" rel="stylesheet">
<style>${css}</style></head>
<body><div id="babychain"></div>
<script>${js.replace(/<\/script/gi, "<\\/script")}</script>
</body></html>
`;
fs.writeFileSync(path.join(OUT, "babychain.html"), html);
console.log(path.join(OUT, "babychain.html"), (html.length / 1024).toFixed(0) + " KB");
