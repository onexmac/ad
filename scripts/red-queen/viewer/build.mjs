// eva04 (eva02 until 18 Dec, Marcos: "Dame un eva04 con el knight in 3d"), the knight's turntable, as a Claude artifact: node scripts/red-queen/viewer/build.mjs <out> [woven.glb] [photos dir] [turn°]
// A bench tool: it never leaves the lab. The game's own models, room and boxwood come from public/kit/red-queen; a woven
// model and the photographs are given from outside the repo (the reference photographs are a retailer's: never
// committed), carried in knights.js as base64 and data URLs.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const [out, woven, photos, turn = "0"] = process.argv.slice(2);
if (!out) throw new Error("usage: build.mjs <out> [woven.glb] [photos dir] [turn°]");
const prefix = process.env.RQ_BUILD || "/tmp/rq-build", esbuild = createRequire(prefix + "/")("esbuild");
const src = "public/kit/red-queen", here = "scripts/red-queen/viewer";
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(path.join(out, "tex"), { recursive: true });
for (const f of ["assets3d.js", "vvv.js"]) fs.copyFileSync(path.join(src, f), path.join(out, f));
for (const k of ["diff", "nor_gl", "rough"]) fs.copyFileSync(path.join(src, "tex", `white_maple_veneer-${k}.webp`), path.join(out, "tex", `white_maple_veneer-${k}.webp`));
fs.copyFileSync(path.join(here, "index.html"), path.join(out, "index.html"));
const shots = photos ? fs.readdirSync(photos).filter((f) => /\.(jpe?g|png|webp)$/i.test(f)).sort() : [];
const mime = (f) => (/\.png$/i.test(f) ? "image/png" : /\.webp$/i.test(f) ? "image/webp" : "image/jpeg");
fs.writeFileSync(path.join(out, "knights.js"),
  `export const woven = ${woven ? JSON.stringify(fs.readFileSync(woven).toString("base64")) : "null"};\n` +
  `export const turn = ${+turn || 0};\n` +
  `export const photos = ${JSON.stringify(shots.map((f) => [f.replace(/^\d+[-_ ]*/, "").replace(/\.\w+$/, ""), `data:${mime(f)};base64,${fs.readFileSync(path.join(photos, f)).toString("base64")}`]))};\n`);
await esbuild.build({ entryPoints: [path.join(here, "viewer.src.js")], bundle: true, format: "esm", minify: true,
  external: ["./assets3d.js", "./knights.js"], alias: { three: prefix + "/node_modules/three" }, outfile: path.join(out, "viewer.js") });
console.log(`eva04 → ${out}`);
