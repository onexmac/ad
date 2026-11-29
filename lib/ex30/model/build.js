// Puts the EX30 together: the skin cut into its parts, the lines between panels, and everything bolted on.
//
//   const { parts } = buildCar();   // each part: { name, material, position, normal, index } in the car's frame, mm
//
// `onStep(done, total)` is called between slices of work, and may return a promise: the page hands the thread back
// there so its loading screen stays alive.
import { DIM, body, bodyNormal, skinY, skinZ, skinXFront, skinXRear, floorZ, top, roofTop, bonnetEdge } from './body.js';
import { skin, cut, score, relief, refineAlong, refineCurved, part } from './shell.js';
import { PART, PART_NAME, cuts, creases, LINES, HANDLES } from './features.js';
import { FRONT, REAR } from './photo.js';
import { smoothLine, clamp, smoothstep } from './curves.js';
import { wheel } from './wheel.js';
import { cabin } from './cabin.js';

const N = [0, 0, 0];

/** A loose list of triangles being gathered into one part. */
export class Soup {
  constructor() { this.p = []; this.n = []; this.i = []; }
  get count() { return this.p.length / 3; }
  v(x, y, z, nx, ny, nz) { this.p.push(x, y, z); this.n.push(nx, ny, nz); return this.p.length / 3 - 1; }
  tri(a, b, c) { this.i.push(a, b, c); }
  quad(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  /** A grid of points rows x cols (row-major indices), as quads; `flip` turns its faces over. */
  grid(ids, rows, cols, flip = false, wrap = false) {
    for (let r = 0; r < rows - 1; r++) for (let c = 0; c < (wrap ? cols : cols - 1); c++) {
      const a = ids[r * cols + c], b = ids[r * cols + ((c + 1) % cols)], d = ids[(r + 1) * cols + c], e = ids[(r + 1) * cols + ((c + 1) % cols)];
      if (flip) { this.i.push(a, d, e, a, e, b); } else { this.i.push(a, b, e, a, e, d); }
    }
  }
  /** Adds another soup, moved by a function of each point and normal. */
  add(o, move) {
    const base = this.count, q = [0, 0, 0, 0, 0, 0];
    for (let k = 0; k < o.p.length; k += 3) {
      q[0] = o.p[k]; q[1] = o.p[k + 1]; q[2] = o.p[k + 2]; q[3] = o.n[k]; q[4] = o.n[k + 1]; q[5] = o.n[k + 2];
      if (move) move(q);
      this.p.push(q[0], q[1], q[2]); this.n.push(q[3], q[4], q[5]);
    }
    const flip = move && move.flips;
    for (let k = 0; k < o.i.length; k += 3) { if (flip) this.i.push(o.i[k] + base, o.i[k + 2] + base, o.i[k + 1] + base); else this.i.push(o.i[k] + base, o.i[k + 1] + base, o.i[k + 2] + base); }
    return this;
  }
  /** Normals worked out from the triangles themselves, smoothed across shared points. */
  smooth() {
    const n = new Float64Array(this.p.length), p = this.p;
    for (let k = 0; k < this.i.length; k += 3) {
      const a = this.i[k] * 3, b = this.i[k + 1] * 3, c = this.i[k + 2] * 3;
      const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      for (const o of [a, b, c]) { n[o] += nx; n[o + 1] += ny; n[o + 2] += nz; }
    }
    for (let k = 0; k < n.length; k += 3) { const l = Math.hypot(n[k], n[k + 1], n[k + 2]) || 1; this.n[k] = n[k] / l; this.n[k + 1] = n[k + 1] / l; this.n[k + 2] = n[k + 2] / l; }
    return this;
  }
  done(name, material) { return { name, material, position: new Float32Array(this.p), normal: new Float32Array(this.n), index: new Uint32Array(this.i) }; }
}
/** Mirrors a soup's points across the car's centre line. */
export const mirrorY = Object.assign((q) => { q[1] = -q[1]; q[4] = -q[4]; }, { flips: true });

/** The nearest point of the skin to a point close to it, and the normal there. */
function onSkin(p, lift = 0) {
  for (let k = 0; k < 4; k++) { const d = body(p[0], p[1], p[2]); bodyNormal(p[0], p[1], p[2], N); p[0] -= N[0] * d; p[1] -= N[1] * d; p[2] -= N[2] * d; }
  bodyNormal(p[0], p[1], p[2], N);
  return [p[0] + N[0] * lift, p[1] + N[1] * lift, p[2] + N[2] * lift, N[0], N[1], N[2]];
}

/** A flat strip of the given width laid along a path of points on the skin. */
export function ribbon(soup, pts, w, lift = 0.5) {
  const on = pts.map((p) => onSkin(p.slice(), lift)), n = on.length, ids = [];
  for (let i = 0; i < n; i++) {
    const a = on[Math.max(i - 1, 0)], b = on[Math.min(i + 1, n - 1)], c = on[i];
    let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2];
    let sx = c[4] * tz - c[5] * ty, sy = c[5] * tx - c[3] * tz, sz = c[3] * ty - c[4] * tx;
    const l = Math.hypot(sx, sy, sz) || 1; sx *= w / 2 / l; sy *= w / 2 / l; sz *= w / 2 / l;
    ids.push(soup.v(c[0] - sx, c[1] - sy, c[2] - sz, c[3], c[4], c[5]), soup.v(c[0] + sx, c[1] + sy, c[2] + sz, c[3], c[4], c[5]));
  }
  for (let i = 0; i < n - 1; i++) soup.quad(ids[i * 2], ids[i * 2 + 2], ids[i * 2 + 3], ids[i * 2 + 1]);
}

/** A path given in one of the car's views, as points on the skin, no further apart than `step`. */
export function viewPath(view, pts, { smooth = false, closed = false, step = 9, sideSign = 1 } = {}) {
  let line = smooth ? smoothLine(pts, 6, closed) : pts.slice();
  if (closed && !smooth) line = line.concat([line[0]]);
  const fine = [];
  for (let i = 0; i < line.length - 1; i++) {
    const a = line[i], b = line[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let k = 0; k < n; k++) fine.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  }
  fine.push(line[line.length - 1]);
  const out = [];
  for (const [u, v] of fine) {
    let p;
    if (view === 'side') p = [u, skinY(u, v) * sideSign, v];
    else if (view === 'top') p = [u, v, skinZ(u, v)];
    else if (view === 'front') p = [skinXFront(v === undefined ? 0 : u, v), u, v];
    else p = [skinXRear(u, v), u, v];
    if (p.every(Number.isFinite)) out.push(p);
  }
  return out;
}

/** A path traced on a photograph, in its pixels, as points on the skin about `step` pixels apart. `sign` -1 gives the car's left side. */
export function photoPath(cam, pts, { smooth = false, closed = false, step = 4, sign = 1 } = {}) {
  let line = smooth ? smoothLine(pts, 6, closed) : pts.slice();
  if (closed && !smooth) line = line.concat([line[0]]);
  const out = [];
  for (let i = 0; i < line.length - 1; i++) {
    const a = line[i], b = line[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let k = 0; k < (i === line.length - 2 ? n + 1 : n); k++) { const p = cam.cast(a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n); if (p) out.push([p[0], p[1] * sign, p[2]]); }
  }
  return out;
}

/** A closed blob: a rounded box (a superellipsoid), its half-sizes along three given axes, about a centre. */
export function blob(soup, c, ax, ay, az, pow = 2.6, nu = 28, nv = 18, shape = null) {
  const ids = [], sg = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e), e = 2 / pow;
  for (let j = 0; j <= nv; j++) {
    const ph = -Math.PI / 2 + (Math.PI * j) / nv;
    for (let i = 0; i < nu; i++) {
      const th = (2 * Math.PI * i) / nu;
      let u = sg(Math.cos(ph), e) * sg(Math.cos(th), e), v = sg(Math.cos(ph), e) * sg(Math.sin(th), e), w = sg(Math.sin(ph), e);
      if (shape) [u, v, w] = shape(u, v, w);
      ids.push(soup.v(c[0] + ax[0] * u + ay[0] * v + az[0] * w, c[1] + ax[1] * u + ay[1] * v + az[1] * w, c[2] + ax[2] * u + ay[2] * v + az[2] * w, 0, 0, 1));
    }
  }
  soup.grid(ids, nv + 1, nu, false, true);
}

/* ---- parts bolted on ---- */

function archLiners() {
  // Inside each arch: the lip turned in at the opening's edge, then the well behind it. The well starts back from the
  // skin and a little wider than the opening, so it never shows through the lip.
  const s = new Soup(), lip = new Soup(), R = DIM.ARCH_R, yIn = 590;
  for (const xa of [0, DIM.WB]) for (const sgn of [1, -1]) {
    const ids = [], lids = [], steps = 120;
    let rows = 0;
    for (let k = 0; k <= steps; k++) {
      const ph = -0.42 + (k / steps) * (Math.PI + 0.84), c = Math.cos(ph), sn = Math.sin(ph);
      const cz = DIM.ARCH_Z + R * sn; if (cz < floorZ(xa + R * c) + 4) continue;
      const yo = skinY(xa + (R + 0.6) * c, DIM.ARCH_Z + (R + 0.6) * sn); if (!Number.isFinite(yo)) continue;
      lids.push(lip.v(xa + R * c, sgn * yo, cz, -c, 0, -sn), lip.v(xa + R * c, sgn * (yo - 26), cz, -c, 0, -sn));
      const w = R + 4;
      ids.push(s.v(xa + w * c, sgn * (yo - 24), DIM.ARCH_Z + w * sn, -c, 0, -sn), s.v(xa + w * c, sgn * (yo - 80), DIM.ARCH_Z + w * sn, -c, 0, -sn), s.v(xa + w * c, sgn * yIn, DIM.ARCH_Z + w * sn, -c, 0, -sn)); rows++;
    }
    s.grid(ids, rows, 3, sgn > 0); lip.grid(lids, rows, 2, sgn > 0);
    // the well's inner wall
    const hub = s.v(xa, sgn * yIn, DIM.ARCH_Z, 0, sgn, 0), ring = [];
    for (let k = 0; k <= 40; k++) { const ph = -0.5 + (k / 40) * (Math.PI + 1.0); ring.push(s.v(xa + (R + 4) * Math.cos(ph), sgn * yIn, Math.max(DIM.ARCH_Z + (R + 4) * Math.sin(ph), 200), 0, sgn, 0)); }
    for (let k = 0; k < 40; k++) { if (sgn > 0) s.tri(hub, ring[k + 1], ring[k]); else s.tri(hub, ring[k], ring[k + 1]); }
  }
  return [s.done('arch liners', 'liner'), lip.done('arch lip returns', 'clad')];
}

/** How far back the rear window's glass is at height z, `a` out from the centre line. */
function glassX(a, z) { let lo = 3030, hi = 3330; for (let i = 0; i < 26; i++) { const m = 0.5 * (lo + hi); if (top(m, a) > z) lo = m; else hi = m; } return 0.5 * (lo + hi); }

function spoiler() {
  // The roof runs on past the rear window as a lip: its top carries the roof's own line, its underside tucks back to the glass.
  const s = new Soup(), A = 600, cols = 61, sec = [];
  for (let c = 0; c < cols; c++) {
    const a = -A + (2 * A * c) / (cols - 1), aa = Math.abs(a), fade = 1 - Math.pow(aa / A, 6);
    const tipX = 3158 - 96 * (aa / A) * (aa / A), x0 = tipX - 210;
    const row = [];
    for (let k = 0; k <= 8; k++) { const x = x0 + ((tipX - x0) * k) / 8; row.push([x, a, Math.max(roofTop(x, aa), top(x, aa) + 1.2) + 2.5 * smoothstep(0, 0.4, k / 8)]); }
    const zt = row[8][2];
    row.push([tipX + 3, a, zt - 4], [tipX - 1, a, zt - 10]);
    // back under to the glass
    const zg = zt - 20 - 44 * fade; row.push([glassX(aa, zg) + 5, a, zg + 2], [glassX(aa, zg - 14) - 3, a, zg - 14]);
    sec.push(row);
  }
  const rows = sec[0].length, ids = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const p = sec[c][r]; ids.push(s.v(p[0], p[1], p[2], 0, 0, 1)); }
  s.grid(ids, rows, cols, false);
  return s.smooth().done('spoiler', 'gloss');
}

function mirrors() {
  const shell = new Soup(), glass = new Soup(), foot = new Soup();
  for (const sgn of [1, -1]) {
    const yb = skinY(720, 1012);
    // the head: wide and tall, shallow front to back, its top flatter than its underside, leaning back a little
    const c = [742, sgn * (yb + 128), 1124];
    blob(shell, c, [52, sgn * 14, 4], [0, sgn * 96, 6], [-5, sgn * -8, 72], 3.0, 34, 22, (u, v, w) => [u * (0.9 + 0.1 * w) + 0.1 * (1 - v * v), v, w * (0.86 + 0.14 * v) + 0.05 * u]);
    // the glass, set into the face that looks back
    const g = [], gx = c[0] + 49.5;
    for (let i = 0; i < 28; i++) { const t = (i / 28) * Math.PI * 2, e = 0.62; const cu = Math.sign(Math.cos(t)) * Math.pow(Math.abs(Math.cos(t)), e), su = Math.sign(Math.sin(t)) * Math.pow(Math.abs(Math.sin(t)), e); g.push(glass.v(gx - 0.05 * 58 * su + 0.14 * 78 * cu, c[1] + sgn * (4 + 78 * cu), c[2] + 2 + 58 * su, 1, 0, 0)); }
    const gc = glass.v(gx, c[1] + sgn * 4, c[2] + 2, 1, 0, 0);
    for (let i = 0; i < 28; i++) { if (sgn > 0) glass.tri(gc, g[i], g[(i + 1) % 28]); else glass.tri(gc, g[(i + 1) % 28], g[i]); }
    // the arm, from the door's skin under the glass out to the head's inner end
    const steps = 10, ring = 14, ids = [];
    for (let k = 0; k <= steps; k++) {
      const t = k / steps, cx = 712 + 22 * t, cy = yb - 8 + 62 * t, cz = 1012 + 62 * t * t + 16 * t, rx = 50 - 12 * t, rz = 17 - 3 * t;
      for (let i = 0; i < ring; i++) { const th = (i / ring) * Math.PI * 2; ids.push(foot.v(cx + rx * Math.cos(th), sgn * (cy + 0.35 * rz * Math.sin(th)), cz + rz * Math.sin(th), 0, 0, 1)); }
    }
    foot.grid(ids, steps + 1, ring, sgn < 0, true);
  }
  return [shell.smooth().done('mirror shells', 'gloss'), glass.done('mirror glass', 'mirror'), foot.smooth().done('mirror arms', 'gloss')];
}

function handles() {
  const s = new Soup(), back = new Soup();
  for (const [hx, hz] of HANDLES) for (const sgn of [1, -1]) {
    const y = skinY(hx, hz);
    blob(s, [hx, sgn * (y + 9), hz], [124, 0, 0], [0, sgn * 13, 0], [0, 0, 21], 3.4, 24, 12);
    ribbon(back, [[hx - 118, sgn * y, hz - 20], [hx - 60, sgn * y, hz - 20], [hx, sgn * y, hz - 20], [hx + 60, sgn * y, hz - 20], [hx + 118, sgn * y, hz - 20]], 20, 0.6);
  }
  return [s.smooth().done('door handles', 'paint'), back.done('handle recesses', 'line')];
}

function lines() {
  const dark = new Soup(), gloss = new Soup();
  for (const L of LINES) {
    const target = L.material === 'gloss' ? gloss : dark;
    if (L.view === 'side') {
      for (const sgn of [1, -1]) {
        if (L.only === 'left' && sgn > 0) continue; if (L.only === 'right' && sgn < 0) continue;
        ribbon(target, viewPath('side', L.pts, { smooth: L.smooth, closed: L.closed, sideSign: sgn }), L.w);
      }
    } else if (L.view === 'photoFront' || L.view === 'photoRear') {
      for (const sgn of [1, -1]) {
        if (L.only === 'left' && sgn > 0) continue; if (L.only === 'right' && sgn < 0) continue;
        ribbon(target, photoPath(L.view === 'photoFront' ? FRONT : REAR, L.pts, { smooth: L.smooth, closed: L.closed, sign: sgn }), L.w);
      }
    } else if (L.both) {
      for (const sgn of [1, -1]) ribbon(target, viewPath(L.view, L.pts.map(([u, v]) => [u, v * sgn]), { smooth: L.smooth, closed: L.closed }), L.w);
    } else ribbon(target, viewPath(L.view, L.pts, { smooth: L.smooth, closed: L.closed }), L.w);
  }
  // the bonnet's front edge: where the bonnet's surface meets the nose's, found on the model itself
  const edge = [];
  for (let y = -630; y <= 630; y += 14) {
    let lo = 790, hi = 940;
    for (let i = 0; i < 22; i++) { const z = 0.5 * (lo + hi); if (bonnetEdge(skinXFront(y, z), y, z) > 0) lo = z; else hi = z; }
    const z = 0.5 * (lo + hi), x = skinXFront(y, z); if (Number.isFinite(x) && x < -560 && Math.abs(bonnetEdge(x, y, z)) < 3) edge.push([x, y, z]);
  }
  ribbon(dark, edge, 4.5);
  return [dark.done('panel lines', 'line'), gloss.done('gloss lines', 'gloss')];
}

/** A bar of light between two pixels of a photograph, `w` millimetres wide, lying `lift` above the skin. */
function bar(soup, cam, a, b, w, sign, lift) {
  const pts = [];
  for (let k = 0; k <= 4; k++) { const p = cam.cast(a[0] + ((b[0] - a[0]) * k) / 4, a[1] + ((b[1] - a[1]) * k) / 4); if (p) pts.push([p[0], p[1] * sign, p[2]]); }
  if (pts.length > 1) ribbon(soup, pts, w, lift);
}

function lamps() {
  const white = new Soup(), red = new Soup(), dim = new Soup();
  for (const sgn of [1, -1]) {
    // head: the hammer's handle along the blade, in five segments; its head, four blocks down the corner and three stepping up the wing
    for (const [a, b] of [[[1212, 532], [1267, 536.5]], [[1271, 536.5], [1319.5, 541]], [[1323, 541.5], [1372, 545.7]], [[1376, 546], [1419.5, 549.4]], [[1424, 549.5], [1471, 551.5]]]) bar(white, FRONT, a, b, 11, sgn, 0.8);
    for (const v of [540, 552.7, 565.5, 578.3]) bar(white, FRONT, [1172.5, v], [1208, v + 0.6], 13, sgn, 0.8);
    for (const [a, b] of [[[1116, 483.5], [1145, 493.5]], [[1132, 495], [1161.5, 506]], [[1150, 508.5], [1183, 520]]]) bar(white, FRONT, a, b, 10, sgn, 0.8);
    // tail, lower: nine bars up the outer half of the lamp, and the paler ones beside them
    for (let k = 0; k < 9; k++) bar(red, REAR, [685, 392.5 + 13.3 * k], [735, 391 + 13.3 * k], 10.5, sgn, 4.8);
    for (const v of [422, 436, 474, 488]) bar(dim, REAR, [623, v + 1], [676, v], 9, sgn, 4.8);
    // tail, upper: nine bars stepping up the pillar
    for (let k = 0; k < 9; k++) bar(red, REAR, [689 - 7.6 * k, 213 + 12.4 * k], [744 - 5.4 * k, 222 + 12 * k], 9, sgn, 0.8);
    // the reflectors low in the bumper
    bar(dim, REAR, [465, 671], [516, 678], 13, sgn, 5.6);
  }
  return [white.done('daytime lights', 'lamp'), red.done('tail lights', 'lampRed'), dim.done('lamp details', 'lensRed')];
}

/** Flat glyphs for the tailgate's lettering: each a list of quads in a 0..1 box. */
const GLYPH = {
  V: [[[0.0, 1], [0.26, 1], [0.6, 0.0], [0.4, 0.0]], [[0.84, 1], [1.0, 1], [0.6, 0.0], [0.52, 0.06]]],
  L: [[[0.08, 1], [0.34, 1], [0.34, 0], [0.08, 0]], [[0.08, 0.16], [0.92, 0.16], [0.92, 0], [0.08, 0]]],
};
function lettering() {
  const s = new Soup(), z0 = 1026, h = 30, w = 30;
  const word = [['V', -268], ['O', -134], ['L', 0], ['V', 134], ['O', 268]];
  const put = (u, v, y0) => { const y = y0 + (u - 0.5) * w, z = z0 + v * h, p = onSkin([skinXRear(y, z), y, z], 1.6); return s.v(p[0], p[1], p[2], p[3], p[4], p[5]); };
  for (const [ch, y0] of word) {
    if (ch === 'O') {
      const n = 28, ring = [];
      for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2; ring.push(put(0.5 + 0.5 * Math.cos(t), 0.5 + 0.5 * Math.sin(t), y0), put(0.5 + 0.24 * Math.cos(t), 0.5 + 0.36 * Math.sin(t), y0)); }
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; s.quad(ring[i * 2], ring[j * 2], ring[j * 2 + 1], ring[i * 2 + 1]); }
    } else for (const q of GLYPH[ch]) { const ids = q.map(([u, v]) => put(u, v, y0)); s.quad(ids[0], ids[3], ids[2], ids[1]); }
  }
  return s.done('tailgate lettering', 'chrome');
}

function badge() {
  // the iron mark: a ring on the nose with a bar running through it, up toward the car's left
  const ring = new Soup(), face = new Soup(), bar = new Soup(), zc = 665, R = 62;
  const c = onSkin([skinXFront(0, zc), 0, zc], 0);
  const n = [c[3], c[4], c[5]], up = [0, 0, 1], d = n[2];
  const vz = [up[0] - n[0] * d, up[1] - n[1] * d, up[2] - n[2] * d], vl = Math.hypot(...vz); vz[0] /= vl; vz[1] /= vl; vz[2] /= vl;
  const vy = [0, 1, 0];
  const at = (r, t, lift) => [c[0] + n[0] * lift + r * (Math.cos(t) * vy[0] + Math.sin(t) * vz[0]), c[1] + r * Math.cos(t) * vy[1], c[2] + n[2] * lift + r * Math.sin(t) * vz[2] + r * Math.cos(t) * 0];
  const N2 = 48, a = [], b = [], f = [];
  for (let i = 0; i < N2; i++) { const t = (i / N2) * Math.PI * 2; const p = at(R, t, 3), q = at(R - 9, t, 5), r = at(R - 9, t, 4.4); a.push(ring.v(p[0], p[1], p[2], n[0], n[1], n[2])); b.push(ring.v(q[0], q[1], q[2], n[0], n[1], n[2])); f.push(face.v(r[0], r[1], r[2], n[0], n[1], n[2])); }
  const fc = face.v(c[0] + n[0] * 4.4, c[1], c[2] + n[2] * 4.4, n[0], n[1], n[2]);
  for (let i = 0; i < N2; i++) { const j = (i + 1) % N2; ring.quad(a[i], a[j], b[j], b[i]); face.tri(fc, f[j], f[i]); }
  const pts = []; for (let i = 0; i <= 24; i++) { const u = i / 24, y = 262 - 524 * u, z = 581 + 168 * u; if (Math.hypot(y, z - zc) > R - 2) pts.push([y, z]); else pts.push(null); }
  let run = [];
  for (const p of pts.concat([null])) { if (p) run.push(p); else { if (run.length > 1) ribbon(bar, viewPath('front', run, { step: 20 }), 9, 1.2); run = []; } }
  return [ring.done('badge ring', 'chrome'), face.done('badge face', 'gloss'), bar.done('badge bar', 'chrome')];
}

function plates() {
  // Costa Rican plates are 305 x 152: blank ones, where the car carries them
  const s = new Soup();
  const put = (xOf, zc, sign) => {
    const w = 305 / 2, h = 152 / 2, x = xOf(0, zc) + sign * 9, ids = [];
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) ids.push(s.v(x, u * w, zc + v * h, sign, 0, 0));
    if (sign < 0) s.quad(ids[0], ids[3], ids[2], ids[1]); else s.quad(ids[0], ids[1], ids[2], ids[3]);
  };
  put(skinXFront, 430, -1); put(skinXRear, 522, 1);
  return s.done('number plates', 'plate');
}

/** Everything, in slices. Returns { parts, stats }. */
export async function buildCar({ detail = 1, onStep } = {}) {
  const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
  const total = 9; let done = 0;
  const tick = async () => { done++; if (onStep) await onStep(done, total); };
  const m = skin(detail >= 1 ? {} : { step: 18, around: 180, fan: 48 });
  await tick();
  // The grid starts coarse and is made finer wherever the skin bends (the pillars, the roof's edges, the arches'
  // flares), until shading between its points is within a degree of the skin's own normal: black paint under studio
  // lights shows anything coarser as blocks in its reflections. Not the floor: nobody looks.
  // Creases first, while the grid is coarse: a chain of edges either side of each, so the finer mesh made next lines
  // up along them.
  for (const c of creases()) score(m, c.g, [0], c.box);
  if (detail >= 1) refineCurved(m, { levels: 3, skip: (x, y, z) => z < 262 });
  await tick();
  const list = cuts(floorZ), sunk = [];
  for (let k = 0; k < list.length; k++) {
    const c = list[k];
    if (c.fine > 0 && detail >= 1) refineAlong(m, c.g, c.from, c.box, c.fine > 1 ? 4 : 7, c.fine > 1 ? 3 : 2);
    cut(m, c.g, c.label, c.from, c.box);
    // a sunk (or raised) region: the foot of its wall is scored inside its edge
    if (c.relief) { score(m, (x, y, z) => c.g(x, y, z) + c.relief.wall, [c.label], c.box); sunk.push(c); }
    if (k === 6 || k === 10) await tick();
  }
  await tick();
  const depth = (x, y, z) => {
    let d = 0;
    for (const c of sunk) { const b = c.box; if (x < b[0] || x > b[1] || y < b[2] || y > b[3] || z < b[4] || z > b[5]) continue; const g = c.g(x, y, z); if (g < 0) { const v = c.relief.depth * Math.min(-g / c.relief.wall, 1); if (Math.abs(v) > Math.abs(d)) d = v; } }
    return d;
  };
  const parts = [];
  for (const label of [PART.paint, PART.gloss, PART.glass, PART.clad, PART.lens, PART.lensRed, PART.under]) {
    const p = part(m, [label]); if (p.index.length) parts.push({ name: 'body ' + PART_NAME[label], material: PART_NAME[label], ...relief(p, depth) });
  }
  await tick();
  parts.push(...archLiners(), spoiler(), ...mirrors(), ...handles(), ...lines());
  await tick();
  parts.push(...lamps(), lettering(), ...badge(), plates());
  await tick();
  for (const [x, sgn, track] of [[0, 1, DIM.TRACK_F], [0, -1, DIM.TRACK_F], [DIM.WB, 1, DIM.TRACK_R], [DIM.WB, -1, DIM.TRACK_R]]) parts.push(...wheel(x, sgn * track / 2, sgn));
  await tick();
  parts.push(...cabin());
  await tick();
  // merge parts that share a material and a name
  const stats = { ms: (typeof performance !== 'undefined' ? performance.now() : 0) - t0, triangles: parts.reduce((n, p) => n + p.index.length / 3, 0), vertices: parts.reduce((n, p) => n + p.position.length / 3, 0) };
  return { parts, stats };
}
