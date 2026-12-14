// Costanera: the course. A coastal freeway laid out as a centre line sampled every STEP metres, with its lane
// counts, median and shoulders at each sample, and the meshes built from it in chunks (road, lines, barriers,
// rails, and the land on both sides: hills to the left, a cliff down to the sea on the right).
//
// Conventions (three.js, y up): a heading θ points forward along (sin θ, cos θ) in (x, z); its left is
// (cos θ, −sin θ) and its right (−cos θ, sin θ). d is the offset to the right of the centre line, s the distance along it.
// Our carriageway is to the right of the centre (Costa Rica drives on the right), the oncoming one to the left.
import * as THREE from "three";

export const LANE = 3.6;
export const STEP = 2;
const CHUNK = 100; // samples per mesh chunk (200 m)

export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// The kinds of road, in the order they come round. free: a divided freeway with a concrete median; coast: a
// two-way road with nothing between you and the oncoming lane but a double yellow line.
const KINDS = [
  { kind: "free", nR: 3, nL: 3, med: 2.4, sh: 2.8, rMin: 380, rMax: 950, len: [1300, 1700], city: true },
  { kind: "coast", nR: 1, nL: 1, med: 0, sh: 1.3, rMin: 170, rMax: 420, len: [1000, 1300], city: false },
  { kind: "free", nR: 4, nL: 4, med: 2.8, sh: 3.0, rMin: 450, rMax: 1100, len: [1300, 1700], city: true },
  { kind: "coast", nR: 2, nL: 2, med: 0, sh: 1.6, rMin: 230, rMax: 520, len: [900, 1200], city: false },
];

/** Prefix-sum moving average: turns a step into a linear ramp `w` samples long. */
function smooth(a, w) {
  const n = a.length;
  const out = new Float32Array(n);
  const pre = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) pre[i + 1] = pre[i] + a[i];
  const h = Math.floor(w / 2);
  for (let i = 0; i < n; i++) {
    const lo = Math.max(0, i - h);
    const hi = Math.min(n, i + h + 1);
    out[i] = (pre[hi] - pre[lo]) / (hi - lo);
  }
  return out;
}

export function buildCourse({ seed = 27, length = 8400 } = {}) {
  const R = rng(seed);
  const N = Math.ceil(length / STEP) + 1;

  // sections: what kind of road each stretch is
  const secs = [];
  for (let s = 0, k = 0; s < length; k++) {
    const T = KINDS[k % KINDS.length];
    const len = k === 0 ? 1500 : lerp(T.len[0], T.len[1], R());
    secs.push({ ...T, s0: s, s1: s + len });
    s += len;
  }
  const secAt = (s) => secs.find((q) => s < q.s1) ?? secs[secs.length - 1];

  const rawNR = new Float32Array(N);
  const rawNL = new Float32Array(N);
  const rawMED = new Float32Array(N);
  const rawSH = new Float32Array(N);
  const KIND = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    const q = secAt(i * STEP);
    rawNR[i] = q.nR;
    rawNL[i] = q.nL;
    rawMED[i] = q.med;
    rawSH[i] = q.sh;
    KIND[i] = q.kind === "free" ? 1 : 0;
  }
  // 180 m tapers where the road changes
  const NR = smooth(rawNR, 90);
  const NL = smooth(rawNL, 90);
  const MED = smooth(rawMED, 90);
  const SH = smooth(rawSH, 90);

  // curvature: straights and arcs, with the turn steered back toward the course's general heading so the sea
  // stays on the right
  const rawK = new Float32Array(N);
  {
    let s = 420; // the grid is straight
    let heading = 0;
    while (s < length) {
      const q = secAt(s);
      const straight = R() < 0.3;
      const len = straight ? lerp(90, 260, R()) : lerp(160, 480, R());
      let k = 0;
      if (!straight) {
        const r = lerp(q.rMin, q.rMax, R());
        let sign = R() < 0.5 ? -1 : 1;
        if (heading > 0.32) sign = -1;
        if (heading < -0.32) sign = 1;
        k = sign / r;
      }
      const i0 = Math.floor(s / STEP);
      const i1 = Math.min(N, Math.floor((s + len) / STEP));
      for (let i = i0; i < i1; i++) rawK[i] = k;
      heading += k * len;
      s += len;
    }
  }
  const K = smooth(smooth(rawK, 30), 30); // eased into and out of every bend

  const X = new Float32Array(N);
  const Y = new Float32Array(N);
  const Z = new Float32Array(N);
  const TX = new Float32Array(N);
  const TZ = new Float32Array(N);
  const a = R() * 6.28;
  const b = R() * 6.28;
  const c = R() * 6.28;
  let th = 0;
  for (let i = 0; i < N; i++) {
    const s = i * STEP;
    const ease = clamp((s - 200) / 500, 0, 1); // a flat grid, then the hills
    Y[i] = 26 + ease * (11 * Math.sin(s / 640 + a) + 5 * Math.sin(s / 285 + b) + 2 * Math.sin(s / 131 + c));
    TX[i] = Math.sin(th);
    TZ[i] = Math.cos(th);
    if (i < N - 1) {
      const mid = th + K[i] * STEP * 0.5;
      X[i + 1] = X[i] + Math.sin(mid) * STEP;
      Z[i + 1] = Z[i] + Math.cos(mid) * STEP;
      th += K[i] * STEP;
    }
  }

  const course = { N, length: (N - 1) * STEP, X, Y, Z, TX, TZ, K, NR, NL, MED, SH, KIND, secs, seed };

  /** Where (x, z) is on the course: walks from `hint` to the nearest segment, then interpolates. */
  course.locate = (x, z, hint = 0, out = {}) => {
    let i = clamp(hint | 0, 0, N - 2);
    let t = 0;
    for (let k = 0; k < 400; k++) {
      const dx = X[i + 1] - X[i];
      const dz = Z[i + 1] - Z[i];
      t = ((x - X[i]) * dx + (z - Z[i]) * dz) / (dx * dx + dz * dz);
      if (t < 0 && i > 0) i--;
      else if (t > 1 && i < N - 2) i++;
      else break;
    }
    t = clamp(t, 0, 1);
    return course.at(i, t, x, z, out);
  };
  /** The course at sample i + t; with (x, z), also the offset d of that point to the right of the centre. */
  course.at = (i, t, x, z, out = {}) => {
    const j = Math.min(i + 1, N - 1);
    const cx = lerp(X[i], X[j], t);
    const cz = lerp(Z[i], Z[j], t);
    let tx = lerp(TX[i], TX[j], t);
    let tz = lerp(TZ[i], TZ[j], t);
    const l = Math.hypot(tx, tz) || 1;
    tx /= l;
    tz /= l;
    out.i = i;
    out.t = t;
    out.s = (i + t) * STEP;
    out.cx = cx;
    out.cz = cz;
    out.y = lerp(Y[i], Y[j], t);
    out.tx = tx;
    out.tz = tz;
    out.rx = -tz; // right
    out.rz = tx;
    out.nR = lerp(NR[i], NR[j], t);
    out.nL = lerp(NL[i], NL[j], t);
    out.med = lerp(MED[i], MED[j], t);
    out.sh = lerp(SH[i], SH[j], t);
    out.k = lerp(K[i], K[j], t);
    out.grade = (Y[j] - Y[i]) / STEP;
    out.kind = KIND[i];
    out.d = x === undefined ? 0 : (x - cx) * out.rx + (z - cz) * out.rz;
    return out;
  };
  /** The course at distance s. */
  course.atS = (s, out = {}) => {
    const f = clamp(s / STEP, 0, N - 1.0001);
    const i = Math.floor(f);
    return course.at(i, f - i, undefined, undefined, out);
  };
  /** Our lanes' centres (d) at a sample, and the oncoming ones'. */
  course.laneD = (q, lane, dir) => (dir > 0 ? q.med + (lane + 0.5) * LANE : -(q.med + (lane + 0.5) * LANE));
  /** The walls: the outer rails, and the median barrier where there is one (0 when none). */
  course.walls = (q) => ({ right: q.med + q.nR * LANE + q.sh, left: -(q.med + q.nL * LANE + q.sh), median: q.med > 0.9 });

  return course;
}

// ——— meshes ———————————————————————————————————————————————————————————————————————————————————————————————

function noiseTex(size, base, spread, seed) {
  const R = rng(seed);
  const cv = document.createElement("canvas");
  cv.width = cv.height = size;
  const g = cv.getContext("2d");
  const img = g.createImageData(size, size);
  for (let i = 0; i < size * size; i++) {
    const v = base + (R() - 0.5) * spread + (R() < 0.03 ? spread * 0.8 : 0);
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = clamp(v, 0, 255);
    img.data[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestMipmapLinearFilter;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Collects triangles with colours (and uvs), then makes one BufferGeometry. */
class Builder {
  constructor(uv = false) {
    this.p = [];
    this.c = [];
    this.uv = uv ? [] : null;
  }
  tri(a, b, c, col, ua, ub, uc) {
    this.p.push(...a, ...b, ...c);
    for (let k = 0; k < 3; k++) this.c.push(col[0], col[1], col[2]);
    if (this.uv) this.uv.push(...ua, ...ub, ...uc);
  }
  quad(a0, b0, a1, b1, col, uvs) {
    // a0 → b0 across, a0 → a1 along; faces up for a road laid left to right
    if (uvs) {
      this.tri(a0, b0, a1, col, uvs[0], uvs[1], uvs[2]);
      this.tri(b0, b1, a1, col, uvs[1], uvs[3], uvs[2]);
    } else {
      this.tri(a0, b0, a1, col);
      this.tri(b0, b1, a1, col);
    }
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.c, 3));
    if (this.uv) g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
  }
}

const COL = {
  lane: [0.42, 0.43, 0.46],
  shoulder: [0.5, 0.5, 0.52],
  median: [0.58, 0.56, 0.5],
  white: [1.6, 1.6, 1.55],
  yellow: [1.6, 1.2, 0.2],
  concrete: [0.86, 0.84, 0.78],
  concreteTop: [0.95, 0.93, 0.88],
  rail: [0.78, 0.8, 0.84],
  grass: [0.36, 0.6, 0.24],
  grass2: [0.24, 0.47, 0.2],
  forest: [0.16, 0.36, 0.17],
  rock: [0.58, 0.5, 0.4],
  sand: [0.95, 0.86, 0.62],
  wet: [0.7, 0.62, 0.45],
  under: [0.2, 0.5, 0.52],
};

export function buildRoadMeshes(course, scene) {
  const { N, X, Y, Z, TX, TZ, NR, NL, MED, SH, K } = course;
  const group = new THREE.Group();
  const asphalt = noiseTex(64, 122, 20, course.seed + 3);
  const matRoad = new THREE.MeshLambertMaterial({ vertexColors: true, map: asphalt });
  const matLines = new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  const matLand = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const P = (i, d, dy = 0) => [X[i] - TZ[i] * d, Y[i] + dy, Z[i] + TX[i] * d];
  const terrainNoise = (s, o) => Math.sin(s / 97 + o * 0.05) * 4 + Math.sin(s / 41 + o * 0.11) * 2 + Math.sin(s / 233) * 7;

  for (let c0 = 0; c0 < N - 1; c0 += CHUNK) {
    const c1 = Math.min(N - 1, c0 + CHUNK);
    const road = new Builder(true);
    const lines = new Builder();
    const land = new Builder();
    for (let i = c0; i < c1; i++) {
      const j = i + 1;
      const s0 = i * STEP;
      const s1 = j * STEP;
      const edgeR = (k) => MED[k] + NR[k] * LANE;
      const edgeL = (k) => -(MED[k] + NL[k] * LANE);
      // the road surface, in five strips: shoulder, oncoming lanes, median, our lanes, shoulder
      const strips = [
        [(k) => edgeL(k) - SH[k], edgeL, COL.shoulder],
        [edgeL, (k) => -MED[k], COL.lane],
        [(k) => -MED[k], (k) => MED[k], COL.median],
        [(k) => MED[k], edgeR, COL.lane],
        [edgeR, (k) => edgeR(k) + SH[k], COL.shoulder],
      ];
      for (const [fa, fb, col] of strips) {
        const da0 = fa(i), db0 = fb(i), da1 = fa(j), db1 = fb(j);
        if (db0 - da0 < 0.01 && db1 - da1 < 0.01) continue;
        road.quad(P(i, da0), P(i, db0), P(j, da1), P(j, db1), col, [
          [da0 / 7, s0 / 7], [db0 / 7, s0 / 7], [da1 / 7, s1 / 7], [db1 / 7, s1 / 7],
        ]);
      }

      // painted lines
      const line = (d0, d1, col, w = 0.16) => lines.quad(P(i, d0 - w / 2, 0.03), P(i, d0 + w / 2, 0.03), P(j, d1 - w / 2, 0.03), P(j, d1 + w / 2, 0.03), col);
      const dash = s0 % 12 < 4;
      line(edgeR(i), edgeR(j), COL.white);
      line(edgeL(i), edgeL(j), COL.white);
      if (MED[i] > 0.4) {
        line(MED[i], MED[j], COL.yellow);
        line(-MED[i], -MED[j], COL.yellow);
      } else {
        line(-0.14, -0.14, COL.yellow, 0.13);
        line(0.14, 0.14, COL.yellow, 0.13);
      }
      if (dash) {
        for (let k = 1; k < 4; k++) {
          if (NR[i] >= k + 0.98 && NR[j] >= k + 0.98) line(MED[i] + k * LANE, MED[j] + k * LANE, COL.white, 0.14);
          if (NL[i] >= k + 0.98 && NL[j] >= k + 0.98) line(-(MED[i] + k * LANE), -(MED[j] + k * LANE), COL.white, 0.14);
        }
      }

      // the median barrier: a concrete wall 0.9 m tall
      if (MED[i] > 0.9 && MED[j] > 0.9) {
        const h = 0.9;
        land.quad(P(i, -0.32), P(i, -0.16, h), P(j, -0.32), P(j, -0.16, h), COL.concrete);
        land.quad(P(i, 0.16, h), P(i, 0.32), P(j, 0.16, h), P(j, 0.32), COL.concrete);
        land.quad(P(i, -0.16, h), P(i, 0.16, h), P(j, -0.16, h), P(j, 0.16, h), COL.concreteTop);
      }
      // the rails on both edges: a steel beam on posts (the posts are instanced)
      for (const side of [1, -1]) {
        const d0 = side > 0 ? edgeR(i) + SH[i] : edgeL(i) - SH[i];
        const d1 = side > 0 ? edgeR(j) + SH[j] : edgeL(j) - SH[j];
        land.quad(P(i, d0, 0.42), P(i, d0, 0.82), P(j, d1, 0.42), P(j, d1, 0.82), COL.rail);
        land.quad(P(i, d0, 0.82), P(i, d0 + side * 0.12, 0.82), P(j, d1, 0.82), P(j, d1 + side * 0.12, 0.82), COL.rail);
      }

      // the land: hills up to the left, a cliff down to the sea on the right. Offsets shrink on the inside of a
      // bend so the strips don't fold over themselves.
      const leftO = [0, 3, 14, 38, 75, 130];
      const rightO = [0, 3, 11, 26, 46, 90];
      const fold = (k, side) => {
        const kk = K[k] * (side < 0 ? 1 : -1); // a left bend (k > 0) folds the left side
        return kk > 0 ? Math.min(1, 0.75 / (kk * (side < 0 ? 130 : 90))) : 1;
      };
      const leftAt = (k, n) => {
        const s = k * STEP;
        const base = edgeL(k) - SH[k] - 0.4;
        const o = leftO[n] * fold(k, -1);
        const rise = [-0.2, 0.6, 5, 16, 34, 52][n] + (n > 1 ? terrainNoise(s, o) * (n / 5) : 0);
        return { d: base - o, y: Y[k] + rise };
      };
      const rightAt = (k, n) => {
        const s = k * STEP;
        const base = edgeR(k) + SH[k] + 0.4;
        const o = rightO[n] * fold(k, 1);
        const y = [Y[k] - 0.2, Y[k] - 1.0, Y[k] * 0.52 + Math.sin(s / 77) * 1.5, 2.4, 0.5, -5][n];
        return { d: base + o, y };
      };
      const leftCol = [COL.grass, COL.grass, COL.grass2, COL.forest, COL.forest];
      const rightCol = [COL.grass, COL.rock, COL.sand, COL.wet, COL.under];
      for (let n = 0; n < 5; n++) {
        const o0 = leftAt(i, n + 1), i0 = leftAt(i, n), o1 = leftAt(j, n + 1), i1 = leftAt(j, n);
        const pt = (k, q) => [X[k] - TZ[k] * q.d, q.y, Z[k] + TX[k] * q.d];
        const shade = ((i >> 3) & 1) * 0.04;
        const lc = leftCol[n].map((v) => v * (1 - shade));
        land.quad(pt(i, o0), pt(i, i0), pt(j, o1), pt(j, i1), lc);
        const a0 = rightAt(i, n), b0 = rightAt(i, n + 1), a1 = rightAt(j, n), b1 = rightAt(j, n + 1);
        land.quad(pt(i, a0), pt(i, b0), pt(j, a1), pt(j, b1), rightCol[n].map((v) => v * (1 - shade)));
      }
    }
    for (const [b, m] of [[road, matRoad], [lines, matLines], [land, matLand]]) {
      if (!b.p.length) continue;
      const mesh = new THREE.Mesh(b.geometry(), m);
      mesh.matrixAutoUpdate = false;
      group.add(mesh);
    }
  }
  scene.add(group);
  return { group, dispose: () => { group.traverse((o) => o.geometry?.dispose()); matRoad.dispose(); matLines.dispose(); matLand.dispose(); asphalt.dispose(); } };
}
