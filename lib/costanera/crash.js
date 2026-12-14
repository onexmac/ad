// Costanera: crashes. Three pieces.
//
// 1. Crumple. A car that crashes gets its own copy of its body, cut into small triangles (subdivide), and every hit
//    pushes the metal in around where it landed (dent): deepest at the point, fading with distance, a little uneven,
//    the same push for vertices that share a place so the skin never tears. Hits add up until the car is reset.
// 2. Wrecks. A heavy crash takes a car off the road's rails: it becomes a box with mass and inertia in three
//    dimensions, under gravity, on the road's surface and against its walls, with bounce and friction at every corner.
//    It slides, rolls, flips and comes to rest; the hit that made it lifts the side it took, so cars ride up and over.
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

// ——— wrecks: boxes in three dimensions ———————————————————————————————————————————————————————————————

const _v = new THREE.Vector3();
const _r = new THREE.Vector3();
const _n = new THREE.Vector3();
const _t = new THREE.Vector3();
const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _m3 = new THREE.Matrix3();
const _q = new THREE.Quaternion();

export class Wreck {
  /** dims: L, W, H, mass. p is the centre of mass (world), yaw the heading. */
  constructor(course, dims, p, yaw, v, w) {
    this.course = course;
    this.L = dims.L;
    this.W = dims.W;
    this.H = dims.H;
    this.m = dims.mass;
    this.cg = dims.H * 0.42; // centre of mass above the ground when upright
    const { L, W, H, m } = this;
    // a box's inertia, a little lighter in roll than a solid block (the mass sits low, the roof is thin)
    this.invI = new THREE.Vector3(12 / (m * (H * H + L * L)), 12 / (m * (W * W + L * L)), 12 / (m * (W * W + H * H) * 0.8));
    this.p = p.clone();
    this.v = v.clone();
    this.w = w.clone();
    this.q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    this.hint = 0;
    this.rest = 0;
    this.asleep = false;
    this.age = 0;
    this.scrape = 0; // how much metal is grinding on the road this step (sparks)
    this.contactP = new THREE.Vector3();
    this.loc = {};
    // the box's corners and a few points on its edges, in its own frame (y from the ground up)
    const hx = W / 2, hz = L / 2, y0 = -this.cg, y1 = H - this.cg;
    this.pts = [];
    for (const x of [-hx, hx]) for (const y of [y0, y1]) for (const z of [-hz, 0, hz]) this.pts.push(new THREE.Vector3(x * (y === y1 ? 0.82 : 1), y, z * (y === y1 ? 0.7 : 1)));
  }
  /** I⁻¹ in the world frame, applied to a vector. */
  invIw(vec, out) {
    _q.copy(this.q).invert();
    out.copy(vec).applyQuaternion(_q);
    out.multiply(this.invI);
    return out.applyQuaternion(this.q);
  }
  /** An impulse J (world) at a world offset r from the centre of mass. */
  impulse(J, r) {
    this.v.addScaledVector(J, 1 / this.m);
    _a.crossVectors(r, J);
    this.invIw(_a, _b);
    this.w.add(_b);
    this.asleep = false;
    this.rest = 0;
  }
  /** One contact: point r (offset), normal n, how deep, bounce e, friction mu. */
  contact(r, n, pen, e, mu) {
    _v.crossVectors(this.w, r).add(this.v);
    const vn = _v.dot(n);
    if (vn < 0) {
      _a.crossVectors(r, n);
      this.invIw(_a, _b);
      _b.cross(r);
      const k = 1 / this.m + n.dot(_b);
      const j = (-(1 + (vn < -1.5 ? e : 0)) * vn) / k;
      this.impulse(_t.copy(n).multiplyScalar(j), r);
      // friction against the slide
      _v.crossVectors(this.w, r).add(this.v);
      _t.copy(_v).addScaledVector(n, -_v.dot(n));
      const vt = _t.length();
      if (vt > 1e-4) {
        _t.multiplyScalar(1 / vt);
        _a.crossVectors(r, _t);
        this.invIw(_a, _b);
        _b.cross(r);
        const kt = 1 / this.m + _t.dot(_b);
        const jt = Math.min(vt / kt, mu * j);
        this.impulse(_t.multiplyScalar(-jt), r);
        this.scrape += vt * j * 0.001;
      }
    }
    this.p.addScaledVector(n, pen * 0.35);
  }
  step(dt) {
    this.age += dt;
    if (this.asleep) return;
    this.scrape = 0;
    this.v.y -= G * dt;
    this.v.multiplyScalar(1 - 0.02 * dt);
    this.w.multiplyScalar(1 - 0.15 * dt);
    if (this.w.lengthSq() > 625) this.w.setLength(25);
    this.p.addScaledVector(this.v, dt);
    // spin the orientation by w
    const wl = this.w.length();
    if (wl > 1e-6) {
      _q.setFromAxisAngle(_a.copy(this.w).multiplyScalar(1 / wl), wl * dt);
      this.q.premultiply(_q).normalize();
    }
    const L = this.course.locate(this.p.x, this.p.z, this.hint, this.loc);
    this.hint = L.i;
    const walls = this.course.walls(L);
    const side = Math.sign(L.d) || 1;
    let touching = 0;
    for (const pt of this.pts) {
      _r.copy(pt).applyQuaternion(this.q);
      const cx = this.p.x + _r.x, cy = this.p.y + _r.y, cz = this.p.z + _r.z;
      // the road under that point: the plane through the centre line's height, tilted along its grade
      const along = (cx - L.cx) * L.tx + (cz - L.cz) * L.tz;
      const ground = L.y + L.grade * along;
      const pen = ground - cy;
      if (pen > 0) {
        _n.set(0, 1, 0);
        this.contact(_r, _n, pen, 0.18, 0.55);
        touching++;
        this.contactP.set(cx, ground, cz);
      }
      // the walls: the rails at both edges, the median where there is one
      const dc = L.d + _r.x * L.rx + _r.z * L.rz;
      const walled = [
        [dc - walls.right, -1],
        [walls.left - dc, 1],
      ];
      if (walls.median) walled.push(side > 0 ? [0.33 - dc, 1] : [dc + 0.33, -1]);
      for (const [wp, sgn] of walled) {
        if (wp <= 0) continue;
        _n.set(L.rx * sgn, 0, L.rz * sgn);
        this.contact(_r, _n, wp, 0.25, 0.35);
        this.contactP.set(cx, cy, cz);
      }
    }
    // at rest: sleep
    if (touching >= 3 && this.v.lengthSq() < 0.25 && this.w.lengthSq() < 0.09) {
      this.rest += dt;
      if (this.rest > 0.8) {
        this.asleep = true;
        this.v.set(0, 0, 0);
        this.w.set(0, 0, 0);
      }
    } else this.rest = 0;
  }
  /** Where the car's ground-level origin is (for its mesh, whose origin is on the ground at its middle). */
  origin(out) {
    return out.set(0, -this.cg, 0).applyQuaternion(this.q).add(this.p);
  }
  get yaw() {
    _a.set(0, 0, 1).applyQuaternion(this.q);
    return Math.atan2(_a.x, _a.z);
  }
  /** Upside down, or on its side. */
  get upright() {
    _a.set(0, 1, 0).applyQuaternion(this.q);
    return _a.y;
  }
}
void _m3;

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
