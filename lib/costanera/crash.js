// Costanera: crashes. Three pieces.
//
// 1. Crumple. A car that crashes gets its own copy of its body, cut into small triangles (subdivide), and every hit
//    pushes the metal in around where it landed (dent): deepest at the point, fading with distance, a little uneven,
//    the same push for vertices that share a place so the skin never tears. Hits add up until the car is reset.
// 2. Wrecks: the bodies in phys3d.js (Rapier) since 17 Dec; this file keeps the metal and the bits.
// 3. Debris. Chunks of paint, glass and trim thrown from the hit: small boxes that fly, spin, bounce and lie on the road.
import * as THREE from "three";

const G = 9.81;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

/** Cuts a non-indexed geometry's triangles in half along their longest edge until no edge is longer than `max`. */
export function subdivide(geo, max = 0.32) {
  const P = geo.attributes.position.array;
  const C = geo.attributes.color?.array;
  const outP = [];
  const outC = [];
  const max2 = max * max;
  const stack = [];
  for (let t = 0; t < P.length / 9; t++) {
    stack.push([P[t * 9], P[t * 9 + 1], P[t * 9 + 2], P[t * 9 + 3], P[t * 9 + 4], P[t * 9 + 5], P[t * 9 + 6], P[t * 9 + 7], P[t * 9 + 8]]);
    const col = C ? [C[t * 9], C[t * 9 + 1], C[t * 9 + 2]] : [1, 1, 1];
    while (stack.length) {
      const v = stack.pop();
      const e = [
        (v[0] - v[3]) ** 2 + (v[1] - v[4]) ** 2 + (v[2] - v[5]) ** 2,
        (v[3] - v[6]) ** 2 + (v[4] - v[7]) ** 2 + (v[5] - v[8]) ** 2,
        (v[6] - v[0]) ** 2 + (v[7] - v[1]) ** 2 + (v[8] - v[2]) ** 2,
      ];
      const k = e[0] >= e[1] && e[0] >= e[2] ? 0 : e[1] >= e[2] ? 1 : 2;
      if (e[k] <= max2 || outP.length > 600000) {
        outP.push(...v);
        for (let n = 0; n < 3; n++) outC.push(...col);
        continue;
      }
      const a = k, b = (k + 1) % 3, c = (k + 2) % 3;
      const A = v.slice(a * 3, a * 3 + 3), B = v.slice(b * 3, b * 3 + 3), Cc = v.slice(c * 3, c * 3 + 3);
      const M = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2];
      stack.push([...A, ...M, ...Cc], [...M, ...B, ...Cc]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(outP, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(outC, 3));
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

// a fixed pseudo-random number per place, so vertices that share a place move together
const hash = (x, y, z) => {
  const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return h - Math.floor(h);
};

/**
 * Pushes the metal in. `point` and `dir` are in the car's own frame (dir pointing into the car); `depth` metres at the
 * centre of the hit, fading to nothing at `radius`. The car's half sizes keep the dent from passing its middle.
 */
export function dent(geoms, point, dir, depth, radius, half) {
  const r2 = radius * radius;
  for (const geo of geoms) {
    const p = geo.attributes.position;
    const a = p.array;
    for (let i = 0; i < a.length; i += 3) {
      const dx = a[i] - point.x, dy = a[i + 1] - point.y, dz = a[i + 2] - point.z;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 > r2) continue;
      const f = (1 - Math.sqrt(d2) / radius) ** 2;
      const h = 0.6 + 0.8 * hash(a[i], a[i + 1], a[i + 2]);
      const m = depth * f * h;
      // in along the hit, and buckled a little up or down, as sheet metal folds
      a[i] += dir.x * m;
      a[i + 1] += dir.y * m + (hash(a[i + 2], a[i], 1) - 0.5) * m * 0.5;
      a[i + 2] += dir.z * m;
      a[i] = clamp(a[i], -half.x, half.x);
      a[i + 2] = clamp(a[i + 2], -half.z, half.z);
      a[i + 1] = Math.max(0.12, a[i + 1]);
    }
    p.needsUpdate = true;
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
  }
}

// ——— debris ————————————————————————————————————————————————————————————————————————————————————

export class Debris {
  constructor(scene, course, max = 90) {
    this.course = course;
    this.max = max;
    this.mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), max);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    this.mesh.setColorAt(0, new THREE.Color(1, 1, 1));
    scene.add(this.mesh);
    this.items = [];
    this.k = 0;
    this.loc = {};
    this._m = new THREE.Matrix4();
    this._q = new THREE.Quaternion();
    this._e = new THREE.Euler();
    this._p = new THREE.Vector3();
    this._s = new THREE.Vector3();
  }
  /** Throws n chunks from (x, y, z) at roughly velocity (vx, vz), in `color` (and some glass and trim). */
  burst(x, y, z, vx, vz, n, color, hint = 0) {
    const paint = new THREE.Color(color);
    for (let i = 0; i < n; i++) {
      const kind = Math.random();
      const c = kind < 0.55 ? paint : kind < 0.8 ? new THREE.Color(0.55, 0.75, 0.9) : new THREE.Color(0.12, 0.12, 0.13);
      const sz = kind < 0.55 ? 0.18 + Math.random() * 0.38 : 0.06 + Math.random() * 0.14;
      const it = {
        p: new THREE.Vector3(x, y + 0.4 + Math.random() * 0.5, z),
        v: new THREE.Vector3(vx * (0.4 + Math.random() * 0.5) + (Math.random() - 0.5) * 9, 2.5 + Math.random() * 6, vz * (0.4 + Math.random() * 0.5) + (Math.random() - 0.5) * 9),
        r: new THREE.Vector3(Math.random() * 6, Math.random() * 6, Math.random() * 6),
        w: new THREE.Vector3((Math.random() - 0.5) * 24, (Math.random() - 0.5) * 24, (Math.random() - 0.5) * 24),
        s: new THREE.Vector3(sz, sz * (0.15 + Math.random() * 0.3), sz * (0.6 + Math.random() * 0.8)),
        c,
        hint,
        life: 0,
      };
      if (this.items.length < this.max) this.items.push(it);
      else this.items[this.k++ % this.max] = it;
    }
  }
  update(dt, camX, camZ) {
    let n = 0;
    for (const it of this.items) {
      it.life += dt;
      const dx = it.p.x - camX, dz = it.p.z - camZ;
      if (dx * dx + dz * dz > 600 * 600) continue;
      if (it.v.lengthSq() > 0.01 || it.p.y > -1e8) {
        it.v.y -= G * dt;
        it.p.addScaledVector(it.v, dt);
        it.r.addScaledVector(it.w, dt);
        const L = this.course.locate(it.p.x, it.p.z, it.hint, this.loc);
        it.hint = L.i;
        const ground = L.y + 0.02 + it.s.y / 2;
        if (it.p.y < ground) {
          it.p.y = ground;
          if (it.v.y < -1.5) it.v.y *= -0.3;
          else it.v.y = 0;
          it.v.x *= 1 - Math.min(1, dt * 6);
          it.v.z *= 1 - Math.min(1, dt * 6);
          it.w.multiplyScalar(1 - Math.min(1, dt * 8));
          if (it.v.lengthSq() < 0.05) it.r.x = it.r.z = Math.round(it.r.x / Math.PI) * Math.PI; // lies flat
        }
        // kept on the road by its walls
        const w = this.course.walls(L);
        if (L.d > w.right || L.d < w.left) {
          const back = L.d > w.right ? L.d - w.right : L.d - w.left;
          it.p.x -= L.rx * back;
          it.p.z -= L.rz * back;
          const vd = it.v.x * L.rx + it.v.z * L.rz;
          it.v.x -= L.rx * vd * 1.4;
          it.v.z -= L.rz * vd * 1.4;
        }
      }
      this._e.set(it.r.x, it.r.y, it.r.z);
      this._q.setFromEuler(this._e);
      this._m.compose(it.p, this._q, it.s);
      this.mesh.setMatrixAt(n, this._m);
      this.mesh.setColorAt(n, it.c);
      n++;
    }
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
  clear() {
    this.items.length = 0;
  }
  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.mesh.dispose();
  }
}
