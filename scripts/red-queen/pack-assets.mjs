// Adds or replaces files in public/kit/red-queen/assets3d.js, the models and room panoramas carried as base64 (the
// artifact host serves no .glb or .hdr).
//   node scripts/red-queen/pack-assets.mjs tex/room-sun.hdr=/path/to/room.hdr [models/x.glb=/path ...]
import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
const out = "public/kit/red-queen/assets3d.js";
const { files } = await import(pathToFileURL(out).href + "?" + Date.now());
for (const arg of process.argv.slice(2)) {
  const [key, path] = arg.split("=");
  files[key] = readFileSync(path).toString("base64");
  console.log(key, "←", path);
}
const head = "// the 3D models (glTF, meshopt) and the room panoramas (Radiance HDR), carried as base64 for hosts that serve neither\n";
writeFileSync(out, head + "export const files = " + JSON.stringify(files, null, 0).replace(/","/g, '", "').replace(/":"/g, '": "') + ";\n");
