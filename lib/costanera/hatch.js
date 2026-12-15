// Costanera: your car as Weave modelled it (Meshy, from Marcos's three stills, 15 Dec), cut and painted for the game
// by scripts/costanera/hatch/convert.py into one small file: hatch.bin.
//
// The file holds three parts (body, detail, lamps), each as its corners (float32 x, y, z in metres: x+ left, y up,
// z+ forward, the tyres' feet at 0), its triangles (uint16 or uint32 by
// count) and one colour per triangle (rgb, uint8). A triangle wears one colour, as the game's own cars do, so the
// crumple (crash.js) and the looks (pixel.js) treat it like any of them. Its wheels were cut out: the game's turn
// and steer.
//
// Layout: "CSM1", a uint32 header length, the header (JSON: { parts: [{ name, verts, tris, idx: 2|4 }], wheels, tails,
// dims }), then each part's corners, triangles and colours in that order, each block padded to 4 bytes.
import * as THREE from "three";

const pad4 = (n) => (n + 3) & ~3;

/** The parts as non-indexed geometries with a colour per corner (the triangle's), normals computed. */
export function decodeHatch(buf) {
  const dv = new DataView(buf);
  const magic = String.fromCharCode(dv.getUint8(0), dv.getUint8(1), dv.getUint8(2), dv.getUint8(3));
  if (magic !== "CSM1") throw new Error("hatch.bin: not a CSM1 file");
  const hLen = dv.getUint32(4, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, hLen)));
  let o = pad4(8 + hLen);
  const out = {};
  for (const p of head.parts) {
    const P = new Float32Array(buf, o, p.verts * 3);
    o += p.verts * 12;
    const I = p.idx === 2 ? new Uint16Array(buf, o, p.tris * 3) : new Uint32Array(buf, o, p.tris * 3);
    o = pad4(o + p.tris * 3 * p.idx);
    const C = new Uint8Array(buf, o, p.tris * 3);
    o = pad4(o + p.tris * 3);
    const pos = new Float32Array(p.tris * 9);
    const col = new Float32Array(p.tris * 9);
    for (let t = 0; t < p.tris; t++) {
      // colours arrive in sRGB; the scene lights in linear
      const r = srgb(C[t * 3]), g = srgb(C[t * 3 + 1]), b = srgb(C[t * 3 + 2]);
      for (let k = 0; k < 3; k++) {
        const v = I[t * 3 + k];
        pos[t * 9 + k * 3] = P[v * 3];
        pos[t * 9 + k * 3 + 1] = P[v * 3 + 1];
        pos[t * 9 + k * 3 + 2] = P[v * 3 + 2];
        col[t * 9 + k * 3] = r;
        col[t * 9 + k * 3 + 1] = g;
        col[t * 9 + k * 3 + 2] = b;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    g.computeBoundingSphere();
    out[p.name] = g;
  }
  // where its wheels go ({ r, w, z: [front, rear], x }), its tail lamps ([{ x, y, w, h, z }]) and its size
  out.meta = { wheels: head.wheels, tails: head.tails, dims: head.dims };
  return out;
}

const LUT = new Float32Array(256);
for (let i = 0; i < 256; i++) {
  const c = i / 255;
  LUT[i] = c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}
const srgb = (v) => LUT[v];

/** Fetch and decode; resolves to null when the file isn't there (the hand-built coupe stays). */
export async function loadHatch(url) {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    return decodeHatch(await res.arrayBuffer());
  } catch {
    return null;
  }
}
