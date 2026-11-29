// The body's skin as a mesh, and the tools that cut it into its parts.
//
// The skin is found by looking out from a line down the middle of the car: square to the line along most of its
// length, fanning forward and backward at its two ends. Every point of the grid is where one of those looks meets
// the solid of body.js, so the mesh is one seamless sheet, its rows true cross-sections of the car.
import { body, bodyNormal, castBody } from './body.js';

/** A triangle mesh that can grow: positions and normals per vertex, three indices and a part label per triangle. */
export class Mesh {
  constructor(cap = 1 << 16) { this.pos = new Float32Array(cap * 3); this.nrm = new Float32Array(cap * 3); this.nv = 0; this.tri = new Uint32Array(cap * 6); this.lab = new Uint8Array(cap * 2); this.nt = 0; }
  vert(x, y, z, nx, ny, nz) {
    if ((this.nv + 1) * 3 > this.pos.length) { const p = new Float32Array(this.pos.length * 2); p.set(this.pos); this.pos = p; const n = new Float32Array(this.nrm.length * 2); n.set(this.nrm); this.nrm = n; }
    const o = this.nv * 3; this.pos[o] = x; this.pos[o + 1] = y; this.pos[o + 2] = z; this.nrm[o] = nx; this.nrm[o + 1] = ny; this.nrm[o + 2] = nz;
    return this.nv++;
  }
  face(a, b, c, label = 0) {
    if ((this.nt + 1) * 3 > this.tri.length) { const t = new Uint32Array(this.tri.length * 2); t.set(this.tri); this.tri = t; const l = new Uint8Array(this.lab.length * 2); l.set(this.lab); this.lab = l; }
    const o = this.nt * 3; this.tri[o] = a; this.tri[o + 1] = b; this.tri[o + 2] = c; this.lab[this.nt] = label;
    return this.nt++;
  }
}

const Z0 = 640, XA = -340, XB = 2990;

/** The angles around the car's middle line that step evenly along a cross-section's outline, top round to bottom. */
function ringAngles(half) {
  const N = 1500, len = [0]; let px = 0, pz = 0;
  for (let i = 0; i <= N; i++) {
    const th = (i / N) * Math.PI, t = castBody(1500, 0, Z0, 0, Math.sin(th), Math.cos(th), 0, 1600), y = Math.sin(th) * t, z = Math.cos(th) * t;
    // the flat floor needs few points: its length counts for a third
    if (i > 0) len.push(len[i - 1] + Math.hypot(y - px, z - pz) * (Z0 + z < 200 && Z0 + pz < 200 ? 0.33 : 1)); px = y; pz = z;
  }
  const out = []; let k = 0;
  for (let j = 0; j <= half; j++) {
    const s = (j / half) * len[N];
    while (k < N - 1 && len[k + 1] < s) k++;
    const f = (s - len[k]) / (len[k + 1] - len[k] || 1);
    out.push(((k + f) / N) * Math.PI);
  }
  out[0] = 0; out[half] = Math.PI;
  return out;
}

/**
 * The skin. `step` is the spacing of the rows along the car, `around` the number of points round each row and `fan`
 * the number of rows in each end's fan. Returns a Mesh with every triangle labelled 0.
 */
export function skin({ step = 16, around = 220, fan = 60 } = {}) {
  const m = new Mesh(1 << 18), half = around >> 1, th = ringAngles(half), n = [0, 0, 0];
  const sinT = [], cosT = [];
  for (let j = 0; j < around; j++) { const t = j <= half ? th[j] : 2 * Math.PI - th[around - j]; sinT.push(Math.sin(t)); cosT.push(Math.cos(t)); }
  const rows = [];
  for (let k = fan - 1; k >= 1; k--) rows.push({ x: XA, phi: (-k / fan) * (Math.PI / 2) });
  const mid = Math.round((XB - XA) / step);
  for (let i = 0; i <= mid; i++) rows.push({ x: XA + ((XB - XA) * i) / mid, phi: 0 });
  for (let k = 1; k < fan; k++) rows.push({ x: XB, phi: (k / fan) * (Math.PI / 2) });
  const last = new Float32Array(around).fill(NaN);
  const grid = [];
  for (const row of rows) {
    const s = Math.sin(row.phi), c = Math.cos(row.phi), ids = new Uint32Array(around);
    for (let j = 0; j < around; j++) {
      const dx = s, dy = c * sinT[j], dz = c * cosT[j];
      let t = NaN;
      if (last[j] === last[j]) t = castBody(row.x, 0, Z0, dx, dy, dz, Math.max(last[j] - 45, 1), last[j] + 45);
      if (t !== t) t = castBody(row.x, 0, Z0, dx, dy, dz, 1, 2600);
      last[j] = t;
      const x = row.x + dx * t, y = j === 0 || j === half ? 0 : dy * t, z = Z0 + dz * t;
      bodyNormal(x, y, z, n);
      if (j === 0 || j === half) { n[1] = 0; const l = Math.hypot(n[0], n[2]) || 1; n[0] /= l; n[2] /= l; }
      ids[j] = m.vert(x, y, z, n[0], n[1], n[2]);
    }
    grid.push(ids);
  }
  for (let i = 0; i < grid.length - 1; i++) {
    const a = grid[i], b = grid[i + 1];
    for (let j = 0; j < around; j++) { const j2 = (j + 1) % around; m.face(a[j], b[j], b[j2]); m.face(a[j], b[j2], a[j2]); }
  }
  // the two poles: the tip of the nose and the tip of the tail
  for (const end of [0, 1]) {
    const dir = end ? 1 : -1, ox = end ? XB : XA, t = castBody(ox, 0, Z0, dir, 0, 0, 1, 2600);
    bodyNormal(ox + dir * t, 0, Z0, n);
    const p = m.vert(ox + dir * t, 0, Z0, n[0], 0, n[2]), ring = grid[end ? grid.length - 1 : 0];
    for (let j = 0; j < around; j++) { const j2 = (j + 1) % around; if (end) m.face(ring[j], p, ring[j2]); else m.face(ring[j], ring[j2], p); }
  }
  return m;
}

/**
 * Sets a vertex made between two others on the true skin, with the normal there. Only where the skin bends between
 * them (their normals differ): on a flat stretch the straight line is already right, and asking costs time.
 */
const SNAP_N = [0, 0, 0];
function snap(m, k, i, j) {
  const a = i * 3, b = j * 3, o = k * 3;
  if (m.nrm[a] * m.nrm[b] + m.nrm[a + 1] * m.nrm[b + 1] + m.nrm[a + 2] * m.nrm[b + 2] > 0.9994) return;   // within 2 degrees
  let x = m.pos[o], y = m.pos[o + 1], z = m.pos[o + 2];
  const d = body(x, y, z); if (Math.abs(d) > 6) return;     // not near the skin at all: leave it
  x -= m.nrm[o] * d; y -= m.nrm[o + 1] * d; z -= m.nrm[o + 2] * d;
  bodyNormal(x, y, z, SNAP_N);
  const onCentre = m.pos[a + 1] === 0 && m.pos[b + 1] === 0;
  m.pos[o] = x; m.pos[o + 1] = onCentre ? 0 : y; m.pos[o + 2] = z; m.nrm[o] = SNAP_N[0]; m.nrm[o + 1] = onCentre ? 0 : SNAP_N[1]; m.nrm[o + 2] = SNAP_N[2];
}

/**
 * Cuts a mesh along the zero line of `g(x, y, z)` and relabels the triangles on its negative side as `label`.
 * Only triangles whose label is in `from` (an array of labels) are touched. `box` is [x0, x1, y0, y1, z0, z1]: a
 * vertex outside it is taken to be outside the region without asking. New vertices on a cut edge are shared between
 * the triangles on either side, so the sheet stays whole, and are set on the true skin where it bends.
 */
export function cut(m, g, label, from, box, opt = {}) {
  const want = new Uint8Array(256); for (const f of from) want[f] = 1;
  const val = new Float32Array(m.nv), known = new Uint8Array(m.nv);
  const P = m.pos;
  const value = (i) => {
    if (i < known.length && known[i]) return val[i];
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
    let v = 1e6;
    if (!box || (x >= box[0] && x <= box[1] && y >= box[2] && y <= box[3] && z >= box[4] && z <= box[5])) v = g(x, y, z);
    if (v === 0) v = 1e-7;
    if (i < known.length) { known[i] = 1; val[i] = v; }
    return v;
  };
  const made = new Map();
  const onEdge = (i, j, vi, vj) => {
    const key = i < j ? i * 4294967296 + j : j * 4294967296 + i;
    let k = made.get(key);
    if (k !== undefined) return k;
    // where along the edge the region's line crosses: bisect on g itself, so corners and curves are met exactly
    let t0 = 0, t1 = 1, f0 = vi;
    const ax = m.pos[i * 3], ay = m.pos[i * 3 + 1], az = m.pos[i * 3 + 2], bx = m.pos[j * 3], by = m.pos[j * 3 + 1], bz = m.pos[j * 3 + 2];
    let t = vi / (vi - vj);
    if (!(Math.abs(vi) > 1e5 || Math.abs(vj) > 1e5)) {
      for (let it = 0; it < 7; it++) {
        const f = g(ax + (bx - ax) * t, ay + (by - ay) * t, az + (bz - az) * t);
        if ((f < 0) === (f0 < 0)) { t0 = t; } else { t1 = t; }
        t = 0.5 * (t0 + t1);
      }
    } else t = 0.5;
    const x = ax + (bx - ax) * t, y = ay + (by - ay) * t, z = az + (bz - az) * t;
    let nx = m.nrm[i * 3] * (1 - t) + m.nrm[j * 3] * t, ny = m.nrm[i * 3 + 1] * (1 - t) + m.nrm[j * 3 + 1] * t, nz = m.nrm[i * 3 + 2] * (1 - t) + m.nrm[j * 3 + 2] * t;
    const l = Math.hypot(nx, ny, nz) || 1;
    k = m.vert(x, y, z, nx / l, ny / l, nz / l);
    made.set(key, k);
    if (!opt.loose) snap(m, k, i, j);
    return k;
  };
  const nt = m.nt;
  for (let f = 0; f < nt; f++) {
    if (!want[m.lab[f]]) continue;
    const a = m.tri[f * 3], b = m.tri[f * 3 + 1], c = m.tri[f * 3 + 2];
    const va = value(a), vb = value(b), vc = value(c);
    const ia = va < 0, ib = vb < 0, ic = vc < 0, n = ia + ib + ic;
    if (n === 0) continue;
    if (n === 3) { if (!opt.keep) m.lab[f] = label; continue; }
    const old = m.lab[f];
    // turn the triangle so that the odd vertex out is first
    let p, q, r, vp, vq, vr, oneIn;
    if (n === 1) { oneIn = true; if (ia) { p = a; q = b; r = c; vp = va; vq = vb; vr = vc; } else if (ib) { p = b; q = c; r = a; vp = vb; vq = vc; vr = va; } else { p = c; q = a; r = b; vp = vc; vq = va; vr = vb; } }
    else { oneIn = false; if (!ia) { p = a; q = b; r = c; vp = va; vq = vb; vr = vc; } else if (!ib) { p = b; q = c; r = a; vp = vb; vq = vc; vr = va; } else { p = c; q = a; r = b; vp = vc; vq = va; vr = vb; } }
    const pq = onEdge(p, q, vp, vq), pr = onEdge(p, r, vp, vr);
    const tipLabel = opt.keep ? old : oneIn ? label : old, restLabel = opt.keep ? old : oneIn ? old : label;
    m.tri[f * 3] = p; m.tri[f * 3 + 1] = pq; m.tri[f * 3 + 2] = pr; m.lab[f] = tipLabel;
    m.face(pq, q, r, restLabel); m.face(pq, r, pr, restLabel);
  }
  return m;
}

/**
 * Scores the zero line of `g` into the mesh without relabelling anything: afterwards a chain of the mesh's own edges
 * runs along that line. A crease scored this way on both of its sides shades as one clean strip whatever angle the
 * grid crosses it at; the foot of a recess's wall is scored the same way.
 */
export function score(m, g, from, box, opt = {}) { return cut(m, g, 0, from, box, { ...opt, keep: true }); }

/**
 * Makes the mesh finer just where a region's edge will cut it: every edge of a triangle labelled in `from` that
 * crosses g's zero line and is longer than `maxLen` is halved (its new point set on the skin), `passes` times. A cut
 * that follows then turns the region's corners within a few millimetres, and nothing is added anywhere else.
 */
export function refineAlong(m, g, from, box, maxLen = 7, passes = 2) {
  const want = new Uint8Array(256); for (const f of from) want[f] = 1;
  const ek = (i, j) => (i < j ? i * 4294967296 + j : j * 4294967296 + i);
  let val = new Float32Array(m.nv).fill(NaN);
  const value = (i) => {
    if (i >= val.length) { const v = new Float32Array(Math.max(m.nv, val.length * 2)).fill(NaN); v.set(val); val = v; }
    let v = val[i]; if (v === v) return v;
    const x = m.pos[i * 3], y = m.pos[i * 3 + 1], z = m.pos[i * 3 + 2];
    v = !box || (x >= box[0] && x <= box[1] && y >= box[2] && y <= box[3] && z >= box[4] && z <= box[5]) ? g(x, y, z) : 1e6;
    return (val[i] = v);
  };
  for (let pass = 0; pass < passes; pass++) {
    const nt = m.nt, made = new Map(), max2 = maxLen * maxLen, hot = new Uint8Array(m.nv);   // hot: a point at the end of an edge to be halved
    const crosses = (i, j) => {
      const vi = value(i), vj = value(j);
      if (vi < 0 === vj < 0 || Math.abs(vi) > 1e5 || Math.abs(vj) > 1e5) return false;
      const dx = m.pos[i * 3] - m.pos[j * 3], dy = m.pos[i * 3 + 1] - m.pos[j * 3 + 1], dz = m.pos[i * 3 + 2] - m.pos[j * 3 + 2];
      return dx * dx + dy * dy + dz * dz > max2;
    };
    let any = false;
    for (let f = 0; f < nt; f++) {
      if (!want[m.lab[f]]) continue;
      const a = m.tri[f * 3], b = m.tri[f * 3 + 1], c = m.tri[f * 3 + 2];
      const fl = (crosses(a, b) ? 1 : 0) | (crosses(b, c) ? 2 : 0) | (crosses(c, a) ? 4 : 0);
      if (!fl) continue;
      if (fl & 1) { made.set(ek(a, b), -1); hot[a] = hot[b] = 1; }
      if (fl & 2) { made.set(ek(b, c), -1); hot[b] = hot[c] = 1; }
      if (fl & 4) { made.set(ek(c, a), -1); hot[c] = hot[a] = 1; }
    }
    if (!made.size) break;
    // a triangle beside a split one, whatever its label, takes the same halved edge, so no gap opens
    const mid = (i, j) => {
      const key = ek(i, j); let k = made.get(key); if (k >= 0) return k;
      const x = (m.pos[i * 3] + m.pos[j * 3]) / 2, y = (m.pos[i * 3 + 1] + m.pos[j * 3 + 1]) / 2, z = (m.pos[i * 3 + 2] + m.pos[j * 3 + 2]) / 2;
      let nx = m.nrm[i * 3] + m.nrm[j * 3], ny = m.nrm[i * 3 + 1] + m.nrm[j * 3 + 1], nz = m.nrm[i * 3 + 2] + m.nrm[j * 3 + 2]; const l = Math.hypot(nx, ny, nz) || 1;
      k = m.vert(x, y, z, nx / l, ny / l, nz / l); made.set(key, k); snap(m, k, i, j); return k;
    };
    for (let f = 0; f < nt; f++) {
      const a = m.tri[f * 3], b = m.tri[f * 3 + 1], c = m.tri[f * 3 + 2], L = m.lab[f];
      if (hot[a] + hot[b] + hot[c] < 2) continue;
      const sab = hot[a] && hot[b] && made.has(ek(a, b)), sbc = hot[b] && hot[c] && made.has(ek(b, c)), sca = hot[c] && hot[a] && made.has(ek(c, a)), cnt = (sab ? 1 : 0) + (sbc ? 1 : 0) + (sca ? 1 : 0);
      if (!cnt) continue;
      any = true;
      if (cnt === 3) { const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a); m.tri[f * 3] = a; m.tri[f * 3 + 1] = ab; m.tri[f * 3 + 2] = ca; m.face(ab, b, bc, L); m.face(ca, bc, c, L); m.face(ab, bc, ca, L); continue; }
      let p, q, r;
      if (cnt === 1) {
        if (sab) { p = a; q = b; r = c; } else if (sbc) { p = b; q = c; r = a; } else { p = c; q = a; r = b; }
        const pq = mid(p, q); m.tri[f * 3] = p; m.tri[f * 3 + 1] = pq; m.tri[f * 3 + 2] = r; m.face(pq, q, r, L);
      } else {
        if (!sbc) { p = a; q = b; r = c; } else if (!sca) { p = b; q = c; r = a; } else { p = c; q = a; r = b; }
        const pq = mid(p, q), rp = mid(r, p);
        m.tri[f * 3] = p; m.tri[f * 3 + 1] = pq; m.tri[f * 3 + 2] = rp; m.face(pq, q, r, L); m.face(pq, r, rp, L);
      }
    }
    if (!any) break;
  }
  return m;
}

/**
 * Puts more of the mesh where the skin bends. An edge is halved, and its new point set on the true skin with the
 * normal there, when any of these holds:
 *  - the normals at its two ends differ by more than `maxDeg`;
 *  - they differ a little (more than `flatDeg`) and the skin's own normal half-way along is more than `errDeg` from
 *    the one shading would make up between them: that difference is exactly what shows as blocks in a reflection;
 *  - they agree, but the skin strays more than `sag` from the edge part-way along (a step between two level
 *    stretches bends up and back again). Asked on the first `sagLevels` passes only: after them edges are too short.
 * A grid that crosses a tight curve at a slant otherwise shows it as a sawtooth in every reflection. Edges are
 * marked, not triangles, so both sides of an edge agree and no gap opens. `skip(x, y, z)` leaves out what is never
 * looked at.
 */
export function refineCurved(m, { maxDeg = 6, flatDeg = 1.5, errDeg = 0.9, levels = 4, minEdge = 2.5, sag = 0.25, sagLevels = 2, skip = null } = {}) {
  const rad = Math.PI / 180, cosMax = Math.cos(maxDeg * rad), cosFlat = Math.cos(flatDeg * rad), cosErr = Math.cos(errDeg * rad), n = [0, 0, 0];
  const ek = (i, j) => (i < j ? i * 4294967296 + j : j * 4294967296 + i);
  // what was found of each edge: -1 it stays, -2 to be halved, otherwise the point made at its middle. Kept from
  // pass to pass: an edge that stayed is not asked again, so each pass only judges what the last one made.
  const marked = new Map();
  for (let lv = 0; lv < levels; lv++) {
    const P = m.pos, Nn = m.nrm, nt = m.nt, ready = new Map();
    // the point half-way along an edge, set on the skin: [x, y, z, nx, ny, nz]
    const half = (i, j) => {
      const a = i * 3, b = j * 3;
      let x = (P[a] + P[b]) / 2, y = (P[a + 1] + P[b + 1]) / 2, z = (P[a + 2] + P[b + 2]) / 2;
      let nx = Nn[a] + Nn[b], ny = Nn[a + 1] + Nn[b + 1], nz = Nn[a + 2] + Nn[b + 2]; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      let d = body(x, y, z); x -= nx * d; y -= ny * d; z -= nz * d;
      bodyNormal(x, y, z, n); d = body(x, y, z); x -= n[0] * d; y -= n[1] * d; z -= n[2] * d;
      // a point on the car's centre line stays on it
      if (P[a + 1] === 0 && P[b + 1] === 0) { y = 0; n[1] = 0; const h = Math.hypot(n[0], n[2]) || 1; n[0] /= h; n[2] /= h; }
      return [x, y, z, n[0], n[1], n[2], nx * n[0] + ny * n[1] + nz * n[2]];
    };
    const bent = (i, j) => {
      const key = ek(i, j); let v = marked.get(key); if (v !== undefined) return v;
      const a = i * 3, b = j * 3;
      const dot = Nn[a] * Nn[b] + Nn[a + 1] * Nn[b + 1] + Nn[a + 2] * Nn[b + 2];
      v = -1;
      const dx = P[b] - P[a], dy = P[b + 1] - P[a + 1], dz = P[b + 2] - P[a + 2], len2 = dx * dx + dy * dy + dz * dz;
      if (len2 > minEdge * minEdge && !(skip && skip(P[a], P[a + 1], P[a + 2]) && skip(P[b], P[b + 1], P[b + 2]))) {
        if (dot < cosMax) v = -2;   // to be made
        else if (dot < cosFlat) { const h = half(i, j); if (h[6] < cosErr) { v = -2; ready.set(key, h); } }
        else if (lv < sagLevels && len2 > 49 && (Math.abs(body(P[a] + dx * 0.3, P[a + 1] + dy * 0.3, P[a + 2] + dz * 0.3)) > sag || Math.abs(body(P[a] + dx * 0.7, P[a + 1] + dy * 0.7, P[a + 2] + dz * 0.7)) > sag)) v = -2;
      }
      marked.set(key, v); return v;
    };
    const mid = (i, j) => {
      const key = ek(i, j); let k = marked.get(key); if (k >= 0) return k;
      const h = ready.get(key) || half(i, j);
      k = m.vert(h[0], h[1], h[2], h[3], h[4], h[5]); marked.set(key, k); return k;
    };
    let any = false;
    // every edge is judged before any is made: making one grows the arrays the judging reads
    const tri = m.tri, flags = new Uint8Array(nt);
    for (let f = 0; f < nt; f++) {
      const a = tri[f * 3], b = tri[f * 3 + 1], c = tri[f * 3 + 2];
      flags[f] = (bent(a, b) !== -1 ? 1 : 0) | (bent(b, c) !== -1 ? 2 : 0) | (bent(c, a) !== -1 ? 4 : 0);
    }
    for (let f = 0; f < nt; f++) {
      const fl = flags[f]; if (!fl) continue;
      const a = m.tri[f * 3], b = m.tri[f * 3 + 1], c = m.tri[f * 3 + 2], L = m.lab[f];
      const sab = fl & 1, sbc = fl & 2, sca = fl & 4, cnt = (sab ? 1 : 0) + (sbc ? 1 : 0) + (sca ? 1 : 0);
      any = true;
      if (cnt === 3) { const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a); m.tri[f * 3] = a; m.tri[f * 3 + 1] = ab; m.tri[f * 3 + 2] = ca; m.face(ab, b, bc, L); m.face(ca, bc, c, L); m.face(ab, bc, ca, L); continue; }
      let p, q, r;
      if (cnt === 1) {
        if (sab) { p = a; q = b; r = c; } else if (sbc) { p = b; q = c; r = a; } else { p = c; q = a; r = b; }
        const pq = mid(p, q); m.tri[f * 3] = p; m.tri[f * 3 + 1] = pq; m.tri[f * 3 + 2] = r; m.face(pq, q, r, L);
      } else {
        // two bent edges meet at p; the third, q-r, stays whole
        if (!sbc) { p = a; q = b; r = c; } else if (!sca) { p = b; q = c; r = a; } else { p = c; q = a; r = b; }
        const pq = mid(p, q), rp = mid(r, p);
        m.tri[f * 3] = p; m.tri[f * 3 + 1] = pq; m.tri[f * 3 + 2] = rp; m.face(pq, q, r, L); m.face(pq, r, rp, L);
      }
    }
    if (!any) break;
  }
  return m;
}

/** The triangles of one label (or several) as a mesh of its own: { position, normal, index }, with only the vertices it uses. */
export function part(m, labels) {
  const want = new Uint8Array(256); for (const l of [].concat(labels)) want[l] = 1;
  const map = new Int32Array(m.nv).fill(-1); let nv = 0, nt = 0;
  for (let f = 0; f < m.nt; f++) if (want[m.lab[f]]) { nt++; for (let k = 0; k < 3; k++) { const i = m.tri[f * 3 + k]; if (map[i] < 0) map[i] = nv++; } }
  const position = new Float32Array(nv * 3), normal = new Float32Array(nv * 3), index = new Uint32Array(nt * 3);
  for (let i = 0; i < m.nv; i++) { const k = map[i]; if (k < 0) continue; position.set(m.pos.subarray(i * 3, i * 3 + 3), k * 3); normal.set(m.nrm.subarray(i * 3, i * 3 + 3), k * 3); }
  let o = 0;
  for (let f = 0; f < m.nt; f++) if (want[m.lab[f]]) { index[o++] = map[m.tri[f * 3]]; index[o++] = map[m.tri[f * 3 + 1]]; index[o++] = map[m.tri[f * 3 + 2]]; }
  return { position, normal, index };
}

/**
 * Sinks (or raises) parts of a skin part: every point moves in along its normal by `depth(x, y, z)` millimetres
 * (negative: out). Triangles whose corners move by different amounts are walls: they get points of their own, shaded
 * by the wall's own slope, so a recess keeps a hard rim and a hard foot while its floor and the skin around it keep
 * the skin's true normals. The mesh must already have edges along the rim and the foot (cut, score).
 */
export function relief(p, depth, eps = 0.05) {
  const nv = p.position.length / 3, d = new Float32Array(nv); let any = false;
  for (let i = 0; i < nv; i++) { const v = depth(p.position[i * 3], p.position[i * 3 + 1], p.position[i * 3 + 2]); if (v) { d[i] = v; any = true; } }
  if (!any) return p;
  const pos = new Float32Array(p.position);
  for (let i = 0; i < nv; i++) if (d[i]) { pos[i * 3] -= p.normal[i * 3] * d[i]; pos[i * 3 + 1] -= p.normal[i * 3 + 1] * d[i]; pos[i * 3 + 2] -= p.normal[i * 3 + 2] * d[i]; }
  const nt = p.index.length / 3, wall = new Uint8Array(nt); let walls = 0;
  for (let f = 0; f < nt; f++) { const a = d[p.index[f * 3]], b = d[p.index[f * 3 + 1]], c = d[p.index[f * 3 + 2]]; if (Math.max(a, b, c) - Math.min(a, b, c) > eps) { wall[f] = 1; walls++; } }
  if (!walls) return { position: pos, normal: p.normal, index: p.index };
  // each wall point: a copy of its vertex, its normal gathered from the wall triangles round it
  const copy = new Int32Array(nv).fill(-1); let extra = 0;
  for (let f = 0; f < nt; f++) if (wall[f]) for (let k = 0; k < 3; k++) { const i = p.index[f * 3 + k]; if (copy[i] < 0) copy[i] = nv + extra++; }
  const P = new Float32Array((nv + extra) * 3), Nn = new Float32Array((nv + extra) * 3), index = new Uint32Array(p.index);
  P.set(pos); Nn.set(p.normal);
  for (let i = 0; i < nv; i++) if (copy[i] >= 0) { const o = copy[i] * 3; P[o] = pos[i * 3]; P[o + 1] = pos[i * 3 + 1]; P[o + 2] = pos[i * 3 + 2]; }
  for (let f = 0; f < nt; f++) {
    if (!wall[f]) continue;
    const a = p.index[f * 3] * 3, b = p.index[f * 3 + 1] * 3, c = p.index[f * 3 + 2] * 3;
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (let k = 0; k < 3; k++) { const o = copy[p.index[f * 3 + k]] * 3; Nn[o] += nx; Nn[o + 1] += ny; Nn[o + 2] += nz; index[f * 3 + k] = copy[p.index[f * 3 + k]]; }
  }
  for (let i = nv; i < nv + extra; i++) { const o = i * 3, l = Math.hypot(Nn[o], Nn[o + 1], Nn[o + 2]) || 1; Nn[o] /= l; Nn[o + 1] /= l; Nn[o + 2] /= l; }
  return { position: P, normal: Nn, index };
}
