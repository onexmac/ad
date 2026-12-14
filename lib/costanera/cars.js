// Costanera: the cars, low-poly the way a PS2 garage built them: side profiles extruded with a small bevel, a glass
// house, a roof, bumpers, lights and plates. Every kind is two geometries: the body, whose paint is white in its
// vertex colours so each car tints it (instancing: one draw for every car of a kind), and the details (lights,
// plates, rims, cargo boxes) that keep their own colours. All original shapes, no badges.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const PAINT = [1, 1, 1];
const GLASS = [0.07, 0.1, 0.15];
const TIRE = [0.05, 0.05, 0.055];
const TRIM = [0.13, 0.13, 0.14];
const TAIL = [1.0, 0.12, 0.1];
const HEAD = [1.0, 1.0, 0.92];
const PLATE = [0.96, 0.95, 0.88];
const RIM = [0.62, 0.64, 0.68];
const CARGO = [0.93, 0.93, 0.9];
const AMBER = [1.0, 0.6, 0.1];

function colored(g, col) {
  g = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal") g.deleteAttribute(k);
  if (!g.attributes.normal) g.computeVertexNormals();
  const c = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < c.length; i += 3) c.set(col, i);
  g.setAttribute("color", new THREE.BufferAttribute(c, 3));
  return g;
}
const box = (w, h, l, x, y, z, col) => colored(new THREE.BoxGeometry(w, h, l).translate(x, y, z), col);

/** A side profile ([z, y] points, z forward) extruded `width` wide across x, centred. */
function profile(pts, width, col, bevel = 0.05) {
  const shape = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y)));
  const depth = Math.max(0.01, width - 2 * bevel);
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel * 0.6, bevelSegments: 1, curveSegments: 1 });
  g.rotateY(-Math.PI / 2);
  g.translate(depth / 2, 0, 0);
  return colored(g, col);
}

export function wheelGeometries(r, w) {
  const tire = new THREE.CylinderGeometry(r, r, w, 12).rotateZ(Math.PI / 2);
  const rim = new THREE.CylinderGeometry(r * 0.62, r * 0.62, w + 0.02, 6).rotateZ(Math.PI / 2);
  return { tire: colored(tire, TIRE), rim: colored(rim, RIM) };
}

/** Bodies made from profiles: the lower body, the glass house and the roof, then the kind's extras. */
function sedanish(spec) {
  const { W, lower, glass, roof, gw = 0.84, rw = 0.8 } = spec;
  return [profile(lower, W, PAINT, 0.06), profile(glass, W * gw, GLASS, 0.03), profile(roof, W * rw, PAINT, 0.03)];
}

const KINDS = {
  coupe: () => {
    const W = 1.74, L = 4.15;
    const body = sedanish({
      W,
      lower: [[-2.07, 0.28], [1.95, 0.28], [2.08, 0.4], [2.07, 0.6], [1.15, 0.8], [-1.6, 0.9], [-2.07, 0.88], [-2.1, 0.5]],
      glass: [[1.12, 0.79], [0.18, 1.2], [-0.75, 1.22], [-1.66, 0.9]],
      roof: [[0.22, 1.19], [-0.72, 1.21], [-0.72, 1.27], [0.16, 1.25]],
    });
    body.push(box(W * 0.98, 0.16, 0.14, 0, 0.36, -2.05, TRIM), box(W * 0.98, 0.12, 0.14, 0, 0.32, 2.02, TRIM));
    // the wing: two posts and a blade
    body.push(box(0.06, 0.2, 0.12, 0.6, 0.98, -1.85, TRIM), box(0.06, 0.2, 0.12, -0.6, 0.98, -1.85, TRIM), box(W * 0.98, 0.05, 0.34, 0, 1.1, -1.9, PAINT));
    const detail = [
      box(W * 0.86, 0.13, 0.05, 0, 0.73, -2.1, TAIL),
      box(0.36, 0.09, 0.05, 0.55, 0.6, 2.07, HEAD),
      box(0.36, 0.09, 0.05, -0.55, 0.6, 2.07, HEAD),
      box(0.52, 0.13, 0.03, 0, 0.47, -2.13, PLATE),
    ];
    return { L, W, H: 1.27, body, detail, wheels: { r: 0.31, w: 0.22, z: [1.28, -1.25], x: W / 2 - 0.14 }, mass: 1150 };
  },
  sports: () => {
    const W = 1.86, L = 4.35;
    const body = sedanish({
      W,
      lower: [[-2.17, 0.26], [2.05, 0.26], [2.18, 0.36], [2.15, 0.5], [1.0, 0.78], [-1.9, 0.86], [-2.17, 0.84], [-2.2, 0.5]],
      glass: [[1.0, 0.77], [0.05, 1.1], [-0.7, 1.1], [-1.6, 0.86]],
      roof: [[0.05, 1.09], [-0.68, 1.09], [-0.68, 1.15], [0.0, 1.14]],
      gw: 0.8,
      rw: 0.76,
    });
    body.push(box(W, 0.14, 0.14, 0, 0.34, -2.15, TRIM), box(0.06, 0.18, 0.1, 0.62, 0.95, -1.98, TRIM), box(0.06, 0.18, 0.1, -0.62, 0.95, -1.98, TRIM), box(W, 0.05, 0.3, 0, 1.05, -2.02, PAINT));
    const detail = [
      box(0.5, 0.1, 0.05, 0.6, 0.66, -2.2, TAIL),
      box(0.5, 0.1, 0.05, -0.6, 0.66, -2.2, TAIL),
      box(0.42, 0.07, 0.05, 0.6, 0.46, 2.17, HEAD),
      box(0.42, 0.07, 0.05, -0.6, 0.46, 2.17, HEAD),
      box(0.52, 0.13, 0.03, 0, 0.46, -2.22, PLATE),
    ];
    return { L, W, H: 1.15, body, detail, wheels: { r: 0.32, w: 0.26, z: [1.35, -1.32], x: W / 2 - 0.15 }, mass: 1250 };
  },
  sedan: () => {
    const W = 1.78, L = 4.6;
    const body = sedanish({
      W,
      lower: [[-2.3, 0.3], [2.2, 0.3], [2.3, 0.45], [2.28, 0.72], [1.3, 0.85], [-1.75, 0.92], [-2.28, 0.9], [-2.32, 0.55]],
      glass: [[1.25, 0.84], [0.45, 1.36], [-0.85, 1.38], [-1.55, 0.92]],
      roof: [[0.45, 1.35], [-0.83, 1.37], [-0.83, 1.43], [0.4, 1.41]],
    });
    body.push(box(W, 0.18, 0.12, 0, 0.4, -2.3, TRIM), box(W, 0.18, 0.12, 0, 0.4, 2.27, TRIM));
    const detail = [
      box(0.44, 0.16, 0.05, 0.6, 0.76, -2.33, TAIL),
      box(0.44, 0.16, 0.05, -0.6, 0.76, -2.33, TAIL),
      box(0.4, 0.14, 0.05, 0.58, 0.66, 2.3, HEAD),
      box(0.4, 0.14, 0.05, -0.58, 0.66, 2.3, HEAD),
      box(0.52, 0.13, 0.03, 0, 0.55, -2.36, PLATE),
    ];
    return { L, W, H: 1.43, body, detail, wheels: { r: 0.32, w: 0.21, z: [1.42, -1.38], x: W / 2 - 0.13 }, mass: 1350 };
  },
  hatch: () => {
    const W = 1.68, L = 3.9;
    const body = sedanish({
      W,
      lower: [[-1.95, 0.3], [1.85, 0.3], [1.95, 0.45], [1.93, 0.72], [1.15, 0.86], [-1.9, 0.92], [-1.97, 0.55]],
      glass: [[1.1, 0.85], [0.35, 1.4], [-1.65, 1.42], [-1.88, 0.92]],
      roof: [[0.35, 1.39], [-1.62, 1.41], [-1.62, 1.47], [0.3, 1.45]],
      gw: 0.86,
    });
    body.push(box(W, 0.18, 0.12, 0, 0.4, -1.95, TRIM), box(W, 0.16, 0.12, 0, 0.38, 1.92, TRIM));
    const detail = [
      box(0.26, 0.3, 0.05, 0.66, 0.78, -1.99, TAIL),
      box(0.26, 0.3, 0.05, -0.66, 0.78, -1.99, TAIL),
      box(0.36, 0.13, 0.05, 0.52, 0.66, 1.95, HEAD),
      box(0.36, 0.13, 0.05, -0.52, 0.66, 1.95, HEAD),
      box(0.5, 0.12, 0.03, 0, 0.55, -2.01, PLATE),
    ];
    return { L, W, H: 1.47, body, detail, wheels: { r: 0.3, w: 0.2, z: [1.22, -1.22], x: W / 2 - 0.12 }, mass: 1050 };
  },
  van: () => {
    const W = 1.92, L = 4.85;
    const body = sedanish({
      W,
      lower: [[-2.42, 0.32], [2.3, 0.32], [2.42, 0.5], [2.38, 0.9], [1.6, 1.05], [-2.42, 1.1]],
      glass: [[1.62, 1.04], [0.9, 1.75], [-2.36, 1.8], [-2.4, 1.1]],
      roof: [[0.9, 1.74], [-2.4, 1.79], [-2.4, 1.92], [0.85, 1.88]],
      gw: 0.92,
      rw: 0.9,
    });
    body.push(box(W, 0.22, 0.12, 0, 0.42, -2.42, TRIM));
    const detail = [
      box(0.18, 0.5, 0.05, 0.82, 1.05, -2.45, TAIL),
      box(0.18, 0.5, 0.05, -0.82, 1.05, -2.45, TAIL),
      box(0.42, 0.16, 0.05, 0.62, 0.74, 2.4, HEAD),
      box(0.42, 0.16, 0.05, -0.62, 0.74, 2.4, HEAD),
      box(0.52, 0.13, 0.03, 0, 0.62, -2.45, PLATE),
    ];
    return { L, W, H: 1.92, body, detail, wheels: { r: 0.33, w: 0.22, z: [1.6, -1.55], x: W / 2 - 0.13 }, mass: 1900 };
  },
  pickup: () => {
    const W = 1.9, L = 5.2;
    const body = [
      profile([[-2.6, 0.42], [2.5, 0.42], [2.6, 0.6], [2.58, 0.98], [1.5, 1.08], [-2.6, 1.08]], W, PAINT, 0.06),
      profile([[1.5, 1.07], [0.85, 1.66], [-0.3, 1.68], [-0.32, 1.07]], W * 0.88, GLASS, 0.03),
      profile([[0.85, 1.65], [-0.3, 1.67], [-0.3, 1.78], [0.8, 1.76]], W * 0.86, PAINT, 0.03),
      box(0.08, 0.38, 2.2, W / 2 - 0.04, 1.26, -1.5, PAINT),
      box(0.08, 0.38, 2.2, -(W / 2 - 0.04), 1.26, -1.5, PAINT),
      box(W, 0.38, 0.08, 0, 1.26, -2.58, PAINT),
      box(W * 0.9, 0.04, 2.15, 0, 1.1, -1.5, TRIM),
      box(W, 0.22, 0.14, 0, 0.5, -2.62, TRIM),
      box(W, 0.26, 0.12, 0, 0.6, 2.58, TRIM),
    ];
    const detail = [
      box(0.14, 0.4, 0.05, 0.86, 1.14, -2.65, TAIL),
      box(0.14, 0.4, 0.05, -0.86, 1.14, -2.65, TAIL),
      box(0.4, 0.16, 0.05, 0.62, 0.86, 2.6, HEAD),
      box(0.4, 0.16, 0.05, -0.62, 0.86, 2.6, HEAD),
      box(0.52, 0.13, 0.03, 0, 0.74, -2.65, PLATE),
    ];
    return { L, W, H: 1.78, body, detail, wheels: { r: 0.38, w: 0.26, z: [1.7, -1.6], x: W / 2 - 0.14 }, mass: 2100 };
  },
  truck: () => {
    const W = 2.4, L = 7.4;
    const body = [
      box(W, 1.25, 1.95, 0, 1.05, 2.72, PAINT),
      box(W, 0.95, 1.4, 0, 2.15, 2.46, PAINT),
      box(W * 0.94, 0.8, 0.06, 0, 2.15, 3.17, GLASS),
      box(W * 1.01, 0.5, 0.9, 0, 2.2, 2.56, GLASS),
      box(W * 0.9, 0.3, 7.2, 0, 0.62, -0.1, TRIM),
      box(W, 0.3, 0.2, 0, 0.55, 3.62, TRIM),
    ];
    const detail = [
      box(W + 0.05, 2.55, 5.25, 0, 2.18, -1.05, CARGO),
      box(0.2, 0.3, 0.05, 1.0, 0.86, -3.7, TAIL),
      box(0.2, 0.3, 0.05, -1.0, 0.86, -3.7, TAIL),
      box(0.4, 0.2, 0.05, 0.85, 0.95, 3.71, HEAD),
      box(0.4, 0.2, 0.05, -0.85, 0.95, 3.71, HEAD),
      box(0.14, 0.12, 0.05, 1.12, 3.45, -3.7, AMBER),
      box(0.14, 0.12, 0.05, -1.12, 3.45, -3.7, AMBER),
      box(0.52, 0.13, 0.03, 0, 0.62, -3.74, PLATE),
    ];
    return { L, W, H: 3.45, body, detail, wheels: { r: 0.5, w: 0.34, z: [2.6, -2.1], x: W / 2 - 0.2 }, mass: 7500 };
  },
  bus: () => {
    const W = 2.5, L = 11;
    const body = [
      box(W, 2.75, L, 0, 1.95, 0, PAINT),
      box(W + 0.03, 0.95, L - 1.4, 0, 2.3, -0.3, GLASS),
      box(W * 0.94, 1.25, 0.06, 0, 2.35, L / 2 + 0.01, GLASS),
      box(W, 0.28, L + 0.1, 0, 0.62, 0, TRIM),
    ];
    const detail = [
      box(0.24, 0.5, 0.05, 1.05, 1.0, -L / 2 - 0.02, TAIL),
      box(0.24, 0.5, 0.05, -1.05, 1.0, -L / 2 - 0.02, TAIL),
      box(0.42, 0.18, 0.05, 0.9, 0.95, L / 2 + 0.02, HEAD),
      box(0.42, 0.18, 0.05, -0.9, 0.95, L / 2 + 0.02, HEAD),
      box(W * 0.8, 0.22, 0.05, 0, 3.12, L / 2 + 0.02, AMBER),
      box(0.52, 0.13, 0.03, 0, 0.7, -L / 2 - 0.03, PLATE),
    ];
    return { L, W, H: 3.3, body, detail, wheels: { r: 0.52, w: 0.32, z: [3.9, -3.3], x: W / 2 - 0.22 }, mass: 12000 };
  },
};
export const KIND_NAMES = Object.keys(KINDS);

const cache = new Map();
/** The kind's geometries. `wheels: false` leaves the wheels out of them (the player's car turns its own). */
export function carModel(kind, { wheels = true } = {}) {
  const key = kind + wheels;
  if (cache.has(key)) return cache.get(key);
  const k = KINDS[kind]();
  const body = [...k.body];
  const detail = [...k.detail];
  if (wheels) {
    const { r, w, z, x } = k.wheels;
    for (const zz of z)
      for (const xx of [x, -x]) {
        const { tire, rim } = wheelGeometries(r, w);
        tire.translate(xx, r, zz);
        rim.translate(xx + Math.sign(xx) * 0.01, r, zz);
        body.push(tire);
        detail.push(rim);
      }
  }
  const out = { ...k, body: mergeGeometries(body), detail: mergeGeometries(detail) };
  out.body.computeBoundingSphere();
  out.detail.computeBoundingSphere();
  cache.set(key, out);
  return out;
}

export function bodyMaterial(color = 0xffffff) {
  return new THREE.MeshPhongMaterial({ vertexColors: true, color, shininess: 80, specular: 0x666666 });
}
export function detailMaterial() {
  return new THREE.MeshBasicMaterial({ vertexColors: true });
}

function shadowTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 32;
  const g = cv.getContext("2d");
  const gr = g.createRadialGradient(16, 16, 2, 16, 16, 16);
  gr.addColorStop(0, "rgba(0,0,0,.55)");
  gr.addColorStop(0.6, "rgba(0,0,0,.4)");
  gr.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, 32, 32);
  const t = new THREE.CanvasTexture(cv);
  return t;
}

/**
 * Draws a crowd of cars: per kind an instanced body and detail mesh, and one instanced blob shadow for all.
 * Each frame: begin(), put(kind, matrix, paint) for every car, end().
 */
export class Fleet {
  constructor(scene, max = 120) {
    this.scene = scene;
    this.kinds = {};
    this.bodyMat = bodyMaterial();
    this.detailMat = detailMaterial();
    this.shadowTex = shadowTexture();
    this.shadowMat = new THREE.MeshBasicMaterial({ map: this.shadowTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
    this.shadow = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), this.shadowMat, max);
    this.shadow.frustumCulled = false;
    scene.add(this.shadow);
    for (const name of KIND_NAMES) {
      const m = carModel(name);
      const body = new THREE.InstancedMesh(m.body, this.bodyMat, max);
      const detail = new THREE.InstancedMesh(m.detail, this.detailMat, max);
      body.frustumCulled = detail.frustumCulled = false;
      body.setColorAt(0, new THREE.Color(1, 1, 1));
      body.count = detail.count = 0;
      scene.add(body, detail);
      this.kinds[name] = { m, body, detail, n: 0 };
    }
    this.ns = 0;
    this._m = new THREE.Matrix4();
    this._s = new THREE.Matrix4();
  }
  begin() {
    for (const k of Object.values(this.kinds)) k.n = 0;
    this.ns = 0;
  }
  put(kind, matrix, paint, shadowMatrix) {
    const k = this.kinds[kind];
    if (k.n >= k.body.instanceMatrix.count) return;
    k.body.setMatrixAt(k.n, matrix);
    k.detail.setMatrixAt(k.n, matrix);
    k.body.setColorAt(k.n, paint);
    k.n++;
    if (shadowMatrix && this.ns < this.shadow.instanceMatrix.count) this.shadow.setMatrixAt(this.ns++, shadowMatrix);
  }
  end() {
    for (const k of Object.values(this.kinds)) {
      k.body.count = k.detail.count = k.n;
      k.body.instanceMatrix.needsUpdate = k.detail.instanceMatrix.needsUpdate = true;
      if (k.body.instanceColor) k.body.instanceColor.needsUpdate = true;
    }
    this.shadow.count = this.ns;
    this.shadow.instanceMatrix.needsUpdate = true;
  }
  dispose() {
    for (const k of Object.values(this.kinds)) {
      k.body.dispose();
      k.detail.dispose();
    }
    this.bodyMat.dispose();
    this.detailMat.dispose();
    this.shadowMat.dispose();
    this.shadowTex.dispose();
    this.shadow.geometry.dispose();
  }
}
