// The 3D scene, bundled from its source: node scripts/red-queen/build-scene.mjs
// It needs three r187 (the portal's own three is older, and r187 has HDRLoader) and esbuild, kept out of package.json:
//   npm i --no-save --prefix /tmp/rq-build three@0.187.0 esbuild@0.24.2
// assets3d.js (the models and the room's light, as base64: the artifact host serves no .glb or .hdr) stays external.
import { createRequire } from "node:module";
const prefix = process.env.RQ_BUILD || "/tmp/rq-build";
const esbuild = createRequire(prefix + "/")("esbuild");
await esbuild.build({
  entryPoints: ["scripts/red-queen/scene3d.src.js"], bundle: true, format: "esm", minify: true,
  external: ["./assets3d.js"], alias: { three: prefix + "/node_modules/three" },   // never the portal's own three
  outfile: "public/kit/red-queen/scene3d.js",
});
console.log("public/kit/red-queen/scene3d.js");
