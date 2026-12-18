// A model from outside (a woven one) fitted to the set: turned to face as the set's pieces do, stood on its foot at the
// origin, as tall as the given height, its wood named Body so the game dresses it (boxwood, ebony, crimson), its
// texture coordinates and pictures dropped (the game lays its own grain), its normals smoothed afresh (a woven model may
// carry none, and drew black), then meshopt as the others.
//   node scripts/red-queen/fit-model.mjs <in.glb> <out.glb> <height> [turn°]
// The knight woven from the Soviet set's photographs (Marcos, 17 Dec: "Put the woven knight in eva01"): height .937,
// turn 90.
import { createRequire } from "node:module";
const prefix = process.env.RQ_BUILD || "/tmp/rq-build", req = createRequire(prefix + "/");
const { NodeIO } = req("@gltf-transform/core"), { ALL_EXTENSIONS } = req("@gltf-transform/extensions");
const { flatten, transformMesh, getBounds, meshopt, dedup, prune, weld, normals } = req("@gltf-transform/functions");
const { MeshoptEncoder, MeshoptDecoder } = req("meshoptimizer");
const [inp, outp, height, turn = "0"] = process.argv.slice(2);
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder, "meshopt.encoder": MeshoptEncoder });
const doc = await io.read(inp), root = doc.getRoot();
await doc.transform(flatten());
// bake every node's place into its mesh, then turn it
for (const node of root.listNodes()) {
  const mesh = node.getMesh(); if (!mesh) continue;
  transformMesh(mesh, node.getWorldMatrix()); node.setMatrix([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
}
const t = (+turn * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t);
const rot = [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1];   // column-major: about y, +z toward +x
for (const mesh of root.listMeshes()) transformMesh(mesh, rot);
const b = getBounds(root.listScenes()[0]), k = +height / (b.max[1] - b.min[1]);
const cx = (b.min[0] + b.max[0]) / 2, cz = (b.min[2] + b.max[2]) / 2;
const fit = [k, 0, 0, 0, 0, k, 0, 0, 0, 0, k, 0, -cx * k, -b.min[1] * k, -cz * k, 1];
for (const mesh of root.listMeshes()) transformMesh(mesh, fit);
const body = doc.createMaterial("Body").setBaseColorFactor([1, 1, 1, 1]);
for (const mesh of root.listMeshes()) for (const p of mesh.listPrimitives()) {
  p.setMaterial(body);
  for (const sem of p.listSemantics()) if (sem !== "POSITION" && sem !== "NORMAL") p.setAttribute(sem, null);
}
for (const tex of root.listTextures()) tex.dispose();
await doc.transform(prune(), dedup(), weld(), normals({ overwrite: true }), meshopt({ encoder: MeshoptEncoder, level: "medium" }));
await io.write(outp, doc);
const a = getBounds(root.listScenes()[0]); console.log(outp, a.min.map((v) => v.toFixed(3)), a.max.map((v) => v.toFixed(3)));
