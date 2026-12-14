// Costanera: how a car is built. A body is lofted: cross-sections taken along its length (z, front +z), each a half
// outline from the floor's middle out over the sill, up the door's bulge to the shoulder, in over the glass to the
// middle of the roof, mirrored for the other side. Everything a car is (wheel arches, flares, a windscreen, a hatch)
// is a function of z that bends those sections: an arch lifts the floor over the wheel, a flare pushes the side out
// round it, the cabin rises off the deck between the windscreen's foot and the tail. Quads take what they are from
// where they sit: paint, glass, black trim. The ends are capped flat, so a tail's lamps and panels sit on a plane.
//
// Three geometries come out, for three materials: the paint (white, tinted per car), the details (glass, trim, tyres,
// rims, plates; lit, untinted) and the lamps (unlit, so they glow). All original shapes, no badges.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export const C = {
  PAINT: [1, 1, 1],
  GLASS: [0.03, 0.04, 0.08],
  GLASS_HI: [0.2, 0.3, 0.46],
  BLACK: [0.035, 0.035, 0.04],
  TRIM: [0.11, 0.11, 0.12],
  UNDER: [0.06, 0.06, 0.065],
  TIRE: [0.045, 0.045, 0.05],
  RIM: [0.7, 0.71, 0.74],
  RIM_DARK: [0.2, 0.2, 0.22],
  CHROME: [0.85, 0.86, 0.88],
  PLATE: [0.95, 0.94, 0.86],
  PLATE_INK: [0.1, 0.16, 0.35],
  TAIL: [0.95, 0.08, 0.06],
  TAIL_DIM: [0.55, 0.04, 0.04],
  AMBER: [1.0, 0.55, 0.08],
  REVERSE: [0.96, 0.96, 0.94],
  HEAD: [1.0, 0.98, 0.88],
  CARGO: [0.92, 0.92, 0.89],
};

// ——— curves ————————————————————————————————————————————————————————————————————————————————————————

/** Linear through keys [[z, v], …] (any order), held flat past the ends. */
export function lin(keys) {
  const k = [...keys].sort((a, b) => a[0] - b[0]);
  return (z) => {
    if (z <= k[0][0]) return k[0][1];
    for (let i = 1; i < k.length; i++)
      if (z <= k[i][0]) {
        const t = (z - k[i - 1][0]) / (k[i][0] - k[i - 1][0] || 1);
        return k[i - 1][1] + (k[i][1] - k[i - 1][1]) * t;
      }
    return k[k.length - 1][1];
  };
}
/** Smooth through keys (Catmull-Rom, flat past the ends). */
export function smooth(keys) {
  const k = [...keys].sort((a, b) => a[0] - b[0]);
  return (z) => {
    if (z <= k[0][0]) return k[0][1];
    if (z >= k[k.length - 1][0]) return k[k.length - 1][1];
    let i = 1;
    while (z > k[i][0]) i++;
    const p0 = k[Math.max(0, i - 2)], p1 = k[i - 1], p2 = k[i], p3 = k[Math.min(k.length - 1, i + 1)];
    const h = p2[0] - p1[0], t = (z - p1[0]) / h;
    const m1 = ((p2[1] - p0[1]) / (p2[0] - p0[0] || 1)) * h, m2 = ((p3[1] - p1[1]) / (p3[0] - p1[0] || 1)) * h;
    const t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * p1[1] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2[1] + (t3 - t2) * m2;
  };
}
export const sstep = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// ——— the loft ——————————————————————————————————————————————————————————————————————————————————————

const NP = 12; // points in a half section
// creases between bands of the outline (a quad j sits between points j and j+1): the floor's edge, the sill, the
// shoulder, the glass's foot
const BAND = [0, 1, 2, 2, 2, 2, 3, 4, 5, 5, 5];

/**
 * A car's body from its spec: the length's ends zF (front) and zR (rear), and functions of z:
 *   floor(z)  the underside's height (wheel arches lift it), sill(z) the sill's half width,
 *   wide(z)   the widest half width, at height mid(z), belt(z) the shoulder's height, beltW(z) its half width,
 *   crown     how far the deck's middle rises over the shoulder, cabin(z) the cabin's height over the shoulder (0 where
 *             there is none), roofW(z) the roof's half width, inset the glass's foot in from the shoulder,
 *   zone(z, j) what a quad is: "paint", "glass", "black", "trim", "under" (default: by band).
 */
export function loft(spec) {
  const { stations } = spec;
  const S = [];
  for (const z of stations) S.push(section(spec, z));
  const n = S.length;
  // face normals, area weighted
  const fn = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  for (let i = 0; i < n - 1; i++) {
    fn.push([]);
    for (let j = 0; j < NP - 1; j++) {
      const p00 = S[i][j], p10 = S[i + 1][j], p11 = S[i + 1][j + 1], p01 = S[i][j + 1];
      a.subVectors(p11, p00);
      b.subVectors(p01, p10);
      fn[i].push(new THREE.Vector3().crossVectors(b, a)); // outward for the +x side (checked)
    }
  }
  const vn = (i, j, band) => {
    const out = new THREE.Vector3();
    for (const ii of [i - 1, i]) {
      if (ii < 0 || ii >= n - 1) continue;
      for (const jj of [j - 1, j]) {
        if (jj < 0 || jj >= NP - 1 || BAND[jj] !== band) continue;
        out.add(fn[ii][jj]);
      }
    }
    if (j === 0 || j === NP - 1) out.x = 0;
    if (out.lengthSq() < 1e-12) out.set(0, 1, 0);
    return out.normalize();
  };
  const parts = { paint: new Out(), detail: new Out(), lamp: new Out() };
  for (let i = 0; i < n - 1; i++) {
    const zm = (stations[i] + stations[i + 1]) / 2;
    for (let j = 0; j < NP - 1; j++) {
      const what = (spec.zone && spec.zone(zm, j, S[i][j], S[i + 1][j + 1])) || defaultZone(j);
      const col = color(what, S[i][j], S[i][j + 1], spec);
      const out = what === "paint" ? parts.paint : parts.detail;
      const band = BAND[j];
      const P = [S[i][j], S[i + 1][j], S[i + 1][j + 1], S[i][j + 1]];
      const N = [vn(i, j, band), vn(i + 1, j, band), vn(i + 1, j + 1, band), vn(i, j + 1, band)];
      const cols = [col(S[i][j]), col(S[i + 1][j]), col(S[i + 1][j + 1]), col(S[i][j + 1])];
      out.quad(P, N, cols, false);
      // the other side
      out.quad(P.map(mx), N.map(mx), cols, true);
    }
  }
  // the ends: flat caps
  for (const [k, sgn] of [[0, -1], [n - 1, 1]]) {
    const half = S[k];
    const contour = [];
    for (let j = 0; j < NP; j++) contour.push(new THREE.Vector2(half[j].x, half[j].y));
    for (let j = NP - 2; j >= 1; j--) contour.push(new THREE.Vector2(-half[j].x, half[j].y));
    const clean = contour.filter((p, q) => q === 0 || p.distanceTo(contour[q - 1]) > 1e-4);
    // a fan from the middle of the outline: a car's end is star-shaped from there, whatever its cabin does
    let cy = 0;
    for (const p of clean) cy += p.y;
    cy /= clean.length;
    const z = half[0].z;
    const nrm = new THREE.Vector3(0, 0, sgn);
    const mid = new THREE.Vector3(0, cy, z);
    for (let q = 0; q < clean.length; q++) {
      const a2 = clean[q], b2 = clean[(q + 1) % clean.length];
      const P = [mid, new THREE.Vector3(a2.x, a2.y, z), new THREE.Vector3(b2.x, b2.y, z)];
      const e1 = P[1].clone().sub(P[0]), e2 = P[2].clone().sub(P[0]);
      const cz = e1.cross(e2).z;
      if (Math.abs(cz) < 1e-9) continue;
      if (cz * sgn < 0) P.reverse();
      parts.paint.tri(P, [nrm, nrm, nrm], [C.PAINT, C.PAINT, C.PAINT]);
    }
  }
  return { parts, S, stations };
}

function defaultZone(j) {
  if (j === 0) return "under";
  return "paint";
}
function color(what, p0, p1, spec) {
  if (what === "glass") {
    // darker low, a pale sky high: the glass's reflection
    const lo = spec.glassLo ?? 0.6, hi = spec.glassHi ?? 1.3;
    return (p) => {
      const t = sstep(lo, hi, p.y) * 0.55;
      return C.GLASS.map((v, k) => v + (C.GLASS_HI[k] - v) * t);
    };
  }
  const c = { black: C.BLACK, trim: C.TRIM, under: C.UNDER, paint: C.PAINT, chrome: C.CHROME }[what] || C.PAINT;
  return () => c;
}
const mx = (v) => new THREE.Vector3(-v.x, v.y, v.z);

function section(spec, z) {
  const floor = spec.floor(z), sill = spec.sill(z), wide = spec.wide(z), mid = Math.max(spec.mid(z), floor + 0.1);
  const belt = Math.max(spec.belt(z), mid + 0.06), bw = spec.beltW(z);
  const h = Math.max(0, spec.cabin(z));
  const g = sstep(0, 0.14, h);
  const wr = spec.roofW(z), inset = spec.inset ?? 0.12, crown = spec.crown ?? 0.04, rc = spec.roofCrown ?? 0.05;
  const tumble = spec.tumble ?? 0.06;
  const P = [];
  const v = (x, y) => P.push(new THREE.Vector3(x, y, z));
  v(0, floor);
  v(Math.max(0.05, sill - 0.07), floor);
  v(sill, Math.min(floor + 0.07, mid));
  const y3 = floor + (mid - floor) * 0.55;
  v(sill + (wide - sill) * 0.75, Math.max(y3, floor + 0.08));
  v(wide, mid);
  v(bw, belt - 0.035);
  const gx = bw - 0.05 - inset * g;
  v(bw - 0.04, belt + 0.005);
  v(gx, belt + 0.02);
  // the glass's top and the roof's edge: over the deck where there is no cabin
  const topY = belt + crown + h;
  const gtx = Math.max(wr + tumble * g, 0.02);
  v(bw * 0.86 + (gtx - bw * 0.86) * g, belt + crown * 0.45 + h - 0.05 * g);
  v(bw * 0.7 + (wr - bw * 0.7) * g, belt + crown * 0.7 + h);
  v(bw * 0.38 + (wr * 0.55 - bw * 0.38) * g, topY + rc * 0.75 * g);
  v(0, topY + rc * g);
  return P;
}

/** A collector of triangles with normals and colours. */
class Out {
  constructor() {
    this.p = [];
    this.n = [];
    this.c = [];
  }
  tri(P, N, Cs) {
    for (let k = 0; k < 3; k++) {
      this.p.push(P[k].x, P[k].y, P[k].z);
      this.n.push(N[k].x, N[k].y, N[k].z);
      this.c.push(...Cs[k]);
    }
  }
  quad(P, N, Cs, flip) {
    const A = flip ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
    for (const k of A) {
      this.p.push(P[k].x, P[k].y, P[k].z);
      this.n.push(N[k].x, N[k].y, N[k].z);
      this.c.push(...Cs[k]);
    }
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.c, 3));
    return g;
  }
}

// ——— pieces ————————————————————————————————————————————————————————————————————————————————————————

/** A geometry with one colour, non-indexed, position, normal and colour only. */
export function colored(g, col) {
  g = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal") g.deleteAttribute(k);
  if (!g.attributes.normal) g.computeVertexNormals();
  const c = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < c.length; i += 3) c.set(col, i);
  g.setAttribute("color", new THREE.BufferAttribute(c, 3));
  return g;
}
export const box = (w, h, l, x, y, z, col) => colored(new THREE.BoxGeometry(w, h, l).translate(x, y, z), col);
/** A box with its edges cut at 45° (a chamfer of c): reads round at a distance, still a handful of faces. */
export function cbox(w, h, l, x, y, z, col, c = 0.04) {
  const s = new THREE.Shape();
  const hw = w / 2, hh = h / 2;
  c = Math.min(c, hw * 0.9, hh * 0.9);
  s.moveTo(-hw + c, -hh);
  s.lineTo(hw - c, -hh);
  s.lineTo(hw, -hh + c);
  s.lineTo(hw, hh - c);
  s.lineTo(hw - c, hh);
  s.lineTo(-hw + c, hh);
  s.lineTo(-hw, hh - c);
  s.lineTo(-hw, -hh + c);
  const g = new THREE.ExtrudeGeometry(s, { depth: l, bevelEnabled: false, curveSegments: 1 });
  g.translate(x, y, z - l / 2);
  return colored(g, col);
}
/** A shape in the (x, y) plane, `depth` thick along z, its back at z (facing −z). */
export function plate(pts, depth, z, col) {
  const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 4 });
  g.translate(0, 0, z);
  return colored(g, col);
}
/** A rounded rectangle's outline, for plate(). */
export function rrect(x0, y0, x1, y1, r, seg = 3) {
  const pts = [];
  const corner = (cx, cy, a0) => {
    for (let k = 0; k <= seg; k++) {
      const a = a0 + (k / seg) * (Math.PI / 2);
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
  };
  corner(x1 - r, y0 + r, -Math.PI / 2);
  corner(x1 - r, y1 - r, 0);
  corner(x0 + r, y1 - r, Math.PI / 2);
  corner(x0 + r, y0 + r, Math.PI);
  return pts;
}
/** A profile in the (z, y) plane, extruded across x from −w/2 to w/2 (a wing's blade, a spoiler). */
export function blade(pts, w, x, col) {
  const s = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false, curveSegments: 2 });
  g.rotateY(-Math.PI / 2);
  g.translate(w / 2 + x, 0, 0);
  return colored(g, col);
}
export function cyl(r, len, seg, col, axis = "x") {
  const g = new THREE.CylinderGeometry(r, r, len, seg);
  if (axis === "x") g.rotateZ(Math.PI / 2);
  else if (axis === "z") g.rotateX(Math.PI / 2);
  return colored(g, col);
}

/** A wheel: a tyre with a rounded shoulder, a dished rim with spokes, a dark hub. Its axle along x, centred. */
export function wheel(r, w, { spokes = 5, rim = C.RIM, dish = 0.06, style = "spoke" } = {}) {
  const tyre = [];
  // the tyre: a lathe of its section (tread, shoulder, sidewall)
  const sec = [
    [r * 0.66, -w / 2],
    [r * 0.94, -w / 2],
    [r, -w / 2 + w * 0.14],
    [r, w / 2 - w * 0.14],
    [r * 0.94, w / 2],
    [r * 0.66, w / 2],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const lathe = new THREE.LatheGeometry(sec, 18);
  lathe.rotateZ(Math.PI / 2);
  tyre.push(colored(lathe, C.TIRE));
  const det = [];
  // the rim's face, set in by the dish, both sides
  for (const s of [1, -1]) {
    const face = new THREE.CircleGeometry(r * 0.66, 18);
    face.rotateY((s * Math.PI) / 2);
    face.translate(s * (w / 2 - dish), 0, 0);
    det.push(colored(face, C.RIM_DARK));
    if (style === "spoke") {
      for (let k = 0; k < spokes; k++) {
        const a = (k / spokes) * Math.PI * 2;
        const sp = new THREE.BoxGeometry(0.03, r * 0.56, r * 0.14);
        sp.translate(0, r * 0.3, 0);
        sp.rotateX(a);
        sp.translate(s * (w / 2 - dish + 0.02), 0, 0);
        det.push(colored(sp, rim));
      }
    } else {
      // a mesh / dish wheel: a flat bright face with a ring
      const d = new THREE.RingGeometry(r * 0.2, r * 0.6, 18);
      d.rotateY((s * Math.PI) / 2);
      d.translate(s * (w / 2 - dish + 0.015), 0, 0);
      det.push(colored(d, rim));
    }
    const lip = new THREE.RingGeometry(r * 0.6, r * 0.67, 18);
    lip.rotateY((s * Math.PI) / 2);
    lip.translate(s * (w / 2 - 0.012), 0, 0);
    det.push(colored(lip, rim));
    const hub = new THREE.CircleGeometry(r * 0.12, 8);
    hub.rotateY((s * Math.PI) / 2);
    hub.translate(s * (w / 2 - dish + 0.03), 0, 0);
    det.push(colored(hub, C.RIM_DARK));
  }
  return { tyre: mergeGeometries(tyre), rim: mergeGeometries(det) };
}

/** Merge a list into one geometry (or an empty one). */
export function merge(list) {
  const ok = list.filter(Boolean);
  if (!ok.length) {
    const g = new THREE.BufferGeometry();
    for (const k of ["position", "normal", "color"]) g.setAttribute(k, new THREE.Float32BufferAttribute([], 3));
    return g;
  }
  return mergeGeometries(ok);
}

/** The half width of a section's outline at height y (between the sill and the shoulder), for placing parts. */
export function halfWidthAt(S, y) {
  let best = 0;
  for (let j = 1; j < 7; j++) {
    const a = S[j], b = S[j + 1];
    if ((a.y - y) * (b.y - y) <= 0 && Math.abs(b.y - a.y) > 1e-5) {
      const t = (y - a.y) / (b.y - a.y);
      best = Math.max(best, a.x + (b.x - a.x) * t);
    }
  }
  return best;
}
