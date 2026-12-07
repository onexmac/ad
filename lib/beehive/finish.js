// Surface finishes, made in code: bead-blasted aluminium grain, the plastic's fine mould texture, and the turned
// rings on a screw head or a washer. Each is a small normal map; UVs are in millimetres (see boxUV), so a map's
// repeat is 1 / its period in mm.
import * as THREE from "three";

function rand(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

// A height field turned into a tangent-space normal map.
function normalMap(w, h, height, strength) {
  const data = new Uint8Array(w * h * 4);
  const at = (x, y) => height[((y + h) % h) * w + ((x + w) % w)];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength;
      const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
      const l = Math.hypot(dx, dy, 1);
      const i = (y * w + x) * 4;
      data[i] = ((-dx / l) * 0.5 + 0.5) * 255;
      data[i + 1] = ((-dy / l) * 0.5 + 0.5) * 255;
      data[i + 2] = ((1 / l) * 0.5 + 0.5) * 255;
      data[i + 3] = 255;
    }
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

// Grain: soft random dimples (blur of white noise), tileable.
export function grain(size = 256, seed = 7, blur = 1, strength = 2) {
  const r = rand(seed);
  let a = new Float32Array(size * size).map(() => r());
  for (let k = 0; k < blur; k++) {
    const b = new Float32Array(a.length);
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        let s = 0;
        for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) s += a[((y + j + size) % size) * size + ((x + i + size) % size)];
        b[y * size + x] = s / 9;
      }
    a = b;
  }
  return normalMap(size, size, a, strength);
}

// Turned rings: grooves across v only. On a disc whose v is the radius they read as the lathe's concentric marks.
export function rings(n = 512, seed = 3, strength = 3) {
  const r = rand(seed);
  const w = 4,
    a = new Float32Array(w * n);
  let v = 0;
  for (let y = 0; y < n; y++) {
    v = v * 0.55 + (r() - 0.5);
    for (let x = 0; x < w; x++) a[y * w + x] = v;
  }
  return normalMap(w, n, a, strength);
}

// Toolpath: the even ridges a flat end mill leaves on a pocket floor, across v. One period per unit of v.
export function toolpath(n = 64, strength = 2.5) {
  const w = 4, a = new Float32Array(w * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < w; x++) a[y * w + x] = Math.abs(Math.sin((y / n) * Math.PI));
  return normalMap(w, n, a, strength);
}

// Box-projected UVs in millimetres, for parts built from many pieces whose own UVs don't line up.
export function boxUV(geo) {
  const p = geo.attributes.position,
    n = geo.attributes.normal,
    uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)),
      ay = Math.abs(n.getY(i)),
      az = Math.abs(n.getZ(i));
    let u, v;
    if (ax >= ay && ax >= az) [u, v] = [p.getZ(i), p.getY(i)];
    else if (ay >= az) [u, v] = [p.getX(i), p.getZ(i)];
    else [u, v] = [p.getX(i), p.getY(i)];
    uv[i * 2] = u;
    uv[i * 2 + 1] = v;
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return geo;
}

// Polar UVs on a flat disc in the XY plane: u the angle, v the radius in mm. Pairs with rings().
export function polarUV(geo) {
  const p = geo.attributes.position,
    uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i);
    uv[i * 2] = Math.atan2(y, x) / (Math.PI * 2);
    uv[i * 2 + 1] = Math.hypot(x, y);
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return geo;
}
