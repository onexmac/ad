// The files the seal reader loads in its own worker: Tesseract's worker, its WebAssembly cores (the reader picks
// the one the phone can run) and the English model (best_int, gzipped). Copied from node_modules before each build,
// so they never sit in git.
//   node scripts/kpi/ocr-assets.mjs [outDir]     (default public/ad/kpi/ocr, gitignored; the artifact build passes its own)
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const OUT = path.resolve(process.argv[2] ?? path.join(ROOT, "public/ad/kpi/ocr"));
const nm = (p) => path.join(ROOT, "node_modules", p);
const files = [
  [nm("tesseract.js/dist/worker.min.js"), "worker.min.js"],
  ...["simd-lstm", "lstm", "relaxedsimd-lstm"].map((v) => [nm(`tesseract.js-core/tesseract-core-${v}.wasm.js`), `tesseract-core-${v}.wasm.js`]),
  [nm("@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz"), "lang/eng.traineddata.gz"],
];
fs.mkdirSync(path.join(OUT, "lang"), { recursive: true });
for (const [from, to] of files) fs.copyFileSync(from, path.join(OUT, to));
console.log(`kpi ocr → ${path.relative(ROOT, OUT) || OUT} (${files.length} files)`);
