// Sellos: finds Adelante's seal stickers in a photo and reads each one's serial.
//
// The seal (artwork 1280 × 427, its own pixels below as REF) is black with lime (#ADD010) dots. Its right half is a
// lattice of 13 columns: three rows on top and three at the bottom, with four slashes standing in for dots. The serial
// is printed in the empty band between the two groups. The slashes make the lattice one-way round, so a seal is found
// at any angle; the two dot columns on the left and the white Adelante mark are where they must be on a real seal,
// which is how a lattice copied on its own is caught (`confirmed`).
//
// findSeals(img) works on RGBA pixels (ImageData-like: { data, width, height }) and needs no DOM:
//   1. lime pixels → connected components → dots (small and round) and the rest;
//   2. dots → lattice patches, walked cell by cell so perspective bends them;
//   3. each patch tried as the top or the bottom group, either way round → the homography with the most dots where
//      the seal says, refitted as it gathers the other group and the left columns;
//   4. checks: the left columns, the four slashes, the mark;
//   5. bandQuad / sampleBand: the band, straightened, for OCR.
// parseSerial(text) turns what the OCR read into { code, order, place, rest }.

const STEP = 42.667;
const COLS = Array.from({ length: 13 }, (_, k) => 729 + STEP * k);
const ROWS = [38, 80.5, 123.5, 302.5, 345.5, 388];
const LEFT_X = [97.5, 140.5];
const LEFT_Y = [63.5, 106.5, 149, 191.5, 234.5, 277, 319.5, 362.5];
// Cells taken by slashes: [row, col].
const BAR_CELLS = [[1, 1], [2, 1], [1, 8], [1, 9], [3, 10], [4, 10], [5, 0], [5, 1]];
const BARS = [
  [[COLS[1], ROWS[1]], [COLS[1], ROWS[2]]],
  [[COLS[8], ROWS[1]], [COLS[9], ROWS[1]]],
  [[COLS[10], ROWS[3]], [COLS[10], ROWS[4]]],
  [[COLS[0], ROWS[5]], [COLS[1], ROWS[5]]],
];
// The Adelante mark (its path, 162.8 × 70.8) sits at x 238–386, y 142–206 on the seal.
const MARK_S = 148 / 162.804;
const MARK = [
  [[0, 0], [45.645, 0], [87.8835, 70.7845], [41.4411, 70.7845]],
  [[72.5219, 20.6455], [118.403, 20.6455], [133.203, 45.715], [162.804, 45.715], [148.004, 70.7845], [102.257, 70.7845]],
].map((poly) => poly.map(([x, y]) => [238 + x * MARK_S, 142 + y * MARK_S]));
// Where the serial is printed: between the two groups, across the lattice.
export const BAND = { x0: 708, x1: 1262, y0: 136, y1: 290 };
export const SEAL_REF = { w: 1280, h: 427 };

const isBar = (r, c) => BAR_CELLS.some(([br, bc]) => br === r && bc === c);
// Every lattice dot on a real seal, in its own pixels: 70 on the right, 16 on the left.
const LATTICE = [];
for (let r = 0; r < 6; r++) for (let c = 0; c < 13; c++) if (!isBar(r, c)) LATTICE.push({ r, c, x: COLS[c], y: ROWS[r] });
const LEFT = [];
for (const y of LEFT_Y) for (const x of LEFT_X) LEFT.push({ x, y });

// ---------- 1. lime pixels and their components ----------

/**
 * Lime as the camera sees it, in two levels: 2 where it is plainly lime, 1 where it is faintly so. A component counts
 * only if it holds a plain pixel, and then it keeps its faint rim: a small, blurred dot keeps its real size instead of
 * shrinking to the one or two pixels that cleared the bar. One byte per pixel.
 */
export function limeMask(img) {
  const { data, width, height } = img;
  const n = width * height;
  const m = new Uint8Array(n);
  for (let i = 0, p = 0; i < n; i++, p += 4) {
    const r = data[p], g = data[p + 1], b = data[p + 2];
    if (g < 40) continue; // most pixels leave here
    // Lime against yellow, green and grey: the yellow-green chroma (what r and g share over b) has to be strong,
    // and r sits under g but not far under.
    const yg = (r < g ? r : g) - b;
    if (yg < 14 || yg < 0.15 * g || r > g * 1.15 || r < g * 0.42) continue;
    m[i] = yg >= 30 && yg >= 0.26 * g && g >= 56 ? 2 : 1;
  }
  return m;
}

/**
 * The dots as bright specks on dark ground, whatever their colour: for a seal printed on an office printer, where the
 * lime comes out pale yellow or nearly white and the black comes out grey. Each pixel is weighed against the mean of
 * the box around it (an integral image, so it costs the same at any box size): plainly brighter is 2, faintly so 1,
 * as in limeMask. Only where that box is dark, so white paper beside a seal's edge doesn't count.
 */
export function glowMask(img) {
  const { data, width: W, height: H } = img;
  const n = W * H;
  const L = new Uint8Array(n);
  let hist = new Uint32Array(256);
  for (let i = 0, p = 0; i < n; i++, p += 4) {
    const r = data[p], g = data[p + 1], b = data[p + 2];
    const v = r > g ? (r > b ? r : b) : g > b ? g : b;
    L[i] = v;
    hist[v]++;
  }
  // The paper: the bright end of the picture (the 90th percentile).
  let acc = 0, paper = 255;
  for (let v = 0; v < 256; v++) if ((acc += hist[v]) >= 0.9 * n) { paper = v; break; }
  hist = null;
  const S = new Float64Array((W + 1) * (H + 1));
  for (let y = 0; y < H; y++) {
    let row = 0;
    for (let x = 0; x < W; x++) {
      row += L[y * W + x];
      S[(y + 1) * (W + 1) + x + 1] = S[y * (W + 1) + x + 1] + row;
    }
  }
  const R = Math.max(4, Math.round(Math.min(W, H) / 110));
  const dark = 0.6 * paper;
  const m = new Uint8Array(n);
  for (let y = 0; y < H; y++) {
    const y0 = Math.max(0, y - R), y1 = Math.min(H, y + R + 1);
    for (let x = 0; x < W; x++) {
      const i = y * W + x, v = L[i];
      if (v < 60) continue;
      const x0 = Math.max(0, x - R), x1 = Math.min(W, x + R + 1);
      const mean = (S[y1 * (W + 1) + x1] - S[y0 * (W + 1) + x1] - S[y1 * (W + 1) + x0] + S[y0 * (W + 1) + x0]) / ((x1 - x0) * (y1 - y0));
      if (mean > dark) continue;
      const d = v - mean;
      if (d >= Math.max(40, 0.45 * mean)) m[i] = 2;
      else if (d >= Math.max(22, 0.25 * mean)) m[i] = 1;
    }
  }
  return m;
}

/** Connected components (4-connected) of a mask, with area, box, centroid and second moments. */
export function components(mask, width, height) {
  const lab = new Int32Array(width * height);
  const parent = [0];
  const find = (a) => {
    while (parent[a] !== a) a = parent[a] = parent[parent[a]];
    return a;
  };
  let next = 1;
  for (let y = 0, i = 0; y < height; y++) {
    for (let x = 0; x < width; x++, i++) {
      if (!mask[i]) continue;
      const up = y ? lab[i - width] : 0;
      const left = x ? lab[i - 1] : 0;
      if (up && left) {
        const a = find(up), b = find(left);
        lab[i] = a < b ? a : b;
        if (a !== b) parent[a > b ? a : b] = a < b ? a : b;
      } else if (up || left) lab[i] = up || left;
      else {
        parent.push(next);
        lab[i] = next++;
      }
    }
  }
  const root = new Int32Array(next);
  let count = 0;
  for (let k = 1; k < next; k++) root[k] = find(k) === k ? ++count : 0;
  for (let k = 1; k < next; k++) if (!root[k]) root[k] = root[find(k)];
  const STRONG = new Int32Array(count + 1);
  const A = new Float64Array(count + 1), SX = new Float64Array(count + 1), SY = new Float64Array(count + 1);
  const SXX = new Float64Array(count + 1), SYY = new Float64Array(count + 1), SXY = new Float64Array(count + 1);
  const X0 = new Int32Array(count + 1).fill(1e9), X1 = new Int32Array(count + 1), Y0 = new Int32Array(count + 1).fill(1e9), Y1 = new Int32Array(count + 1);
  for (let y = 0, i = 0; y < height; y++) {
    for (let x = 0; x < width; x++, i++) {
      const l = lab[i];
      if (!l) continue;
      const c = root[l];
      if (mask[i] === 2) STRONG[c]++;
      A[c]++; SX[c] += x; SY[c] += y; SXX[c] += x * x; SYY[c] += y * y; SXY[c] += x * y;
      if (x < X0[c]) X0[c] = x;
      if (x > X1[c]) X1[c] = x;
      if (y < Y0[c]) Y0[c] = y;
      if (y > Y1[c]) Y1[c] = y;
    }
  }
  const out = [];
  for (let c = 1; c <= count; c++) {
    if (!STRONG[c]) continue;
    const a = A[c];
    const cx = SX[c] / a, cy = SY[c] / a;
    const vxx = SXX[c] / a - cx * cx, vyy = SYY[c] / a - cy * cy, vxy = SXY[c] / a - cx * cy;
    const tr = vxx + vyy, det = vxx * vyy - vxy * vxy;
    const disc = Math.sqrt(Math.max(0, (tr * tr) / 4 - det));
    const l1 = tr / 2 + disc, l2 = Math.max(1e-6, tr / 2 - disc);
    out.push({ a, x: cx + 0.5, y: cy + 0.5, w: X1[c] - X0[c] + 1, h: Y1[c] - Y0[c] + 1, elong: Math.sqrt(l1 / l2) });
  }
  return out;
}

/** Dots: small, compact, about as wide as tall, or a little drawn out by a shaking hand (half again as tall). A tiny
 * one (a far seal) is only held to its box: moments of two or three pixels say nothing about shape. */
const dotsOf = (comps) =>
  comps.filter((k) =>
    k.a < 2
      ? false
      : k.a <= 6
        ? k.w <= 3 && k.h <= 3
        : k.elong < 2.3 && k.a >= 0.42 * k.w * k.h && Math.max(k.w, k.h) <= 2.4 * Math.min(k.w, k.h) + 1,
  );

// ---------- 2. lattice patches ----------

function spatialIndex(pts, cell) {
  const map = new Map();
  const key = (gx, gy) => gx * 73856093 ^ gy * 19349663;
  pts.forEach((p, k) => {
    const kk = key(Math.floor(p.x / cell), Math.floor(p.y / cell));
    (map.get(kk) ?? map.set(kk, []).get(kk)).push(k);
  });
  return {
    near(x, y, r) {
      const out = [];
      const g0x = Math.floor((x - r) / cell), g1x = Math.floor((x + r) / cell);
      const g0y = Math.floor((y - r) / cell), g1y = Math.floor((y + r) / cell);
      for (let gx = g0x; gx <= g1x; gx++)
        for (let gy = g0y; gy <= g1y; gy++)
          for (const k of map.get(key(gx, gy)) ?? []) {
            const d = Math.hypot(pts[k].x - x, pts[k].y - y);
            if (d <= r) out.push([k, d]);
          }
      return out.sort((a, b) => a[1] - b[1]);
    },
  };
}

const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });
const len = (v) => Math.hypot(v.x, v.y);

/** Walks the lattice from a seed, cell by cell, each dot passing its local steps on. Returns [[dotIndex, i, j]]. */
function growPatch(seed, dots, index, taken) {
  const s0 = Math.sqrt(dots[seed].a);
  const sa = dots[seed].a;
  const nb = index
    .near(dots[seed].x, dots[seed].y, 9 * s0 + 4)
    .filter(([k]) => k !== seed && !taken[k] && dots[k].a < 2.6 * sa + 4 && sa < 2.6 * dots[k].a + 4);
  if (nb.length < 2) return null;
  const u = sub(dots[nb[0][0]], dots[seed]);
  const lu = len(u);
  if (lu < 2.5 * s0 * 0.6) return null;
  let v = null;
  for (const [k, d] of nb.slice(1)) {
    if (d > 1.7 * lu) break;
    const w = sub(dots[k], dots[seed]);
    const cos = (u.x * w.x + u.y * w.y) / (lu * len(w));
    if (Math.abs(cos) < 0.45) {
      v = w;
      break;
    }
  }
  if (!v) return null;
  const at = new Map([[seed, [0, 0]]]);
  const cellTaken = new Map([["0,0", seed]]);
  const queue = [[seed, 0, 0, u, v]];
  while (queue.length) {
    const [k, i, j, cu, cv] = queue.shift();
    const p = dots[k];
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      // A missing dot can be stepped over along a row, never across rows: two rows past the lattice is the serial.
      for (const mult of di ? [1, 2] : [1]) {
        const ni = i + di * mult, nj = j + dj * mult;
        if (cellTaken.has(`${ni},${nj}`)) break;
        const d = { x: (cu.x * di + cv.x * dj) * mult, y: (cu.y * di + cv.y * dj) * mult };
        const tol = 0.27 * len(d) / mult + 1;
        const hit = index.near(p.x + d.x, p.y + d.y, tol).find(([q]) => dots[q].a < 2.6 * p.a + 4 && p.a < 2.6 * dots[q].a + 4);
        if (!hit) continue;
        const q = hit[0];
        if (at.has(q) || taken[q]) break;
        const step = { x: (dots[q].x - p.x) / mult, y: (dots[q].y - p.y) / mult };
        const nu = di ? { x: (cu.x + step.x * di) / 2, y: (cu.y + step.y * di) / 2 } : cu;
        const nv = dj ? { x: (cv.x + step.x * dj) / 2, y: (cv.y + step.y * dj) / 2 } : cv;
        at.set(q, [ni, nj]);
        cellTaken.set(`${ni},${nj}`, q);
        queue.push([q, ni, nj, nu, nv]);
        break;
      }
    }
  }
  if (at.size < 20) return null;
  let cells = [...at].map(([k, [i, j]]) => [k, i, j]);
  const span = (n) => Math.max(...cells.map((c) => c[n])) - Math.min(...cells.map((c) => c[n]));
  if (span(1) < span(2)) cells = cells.map(([k, i, j]) => [k, j, i]);
  const i0 = Math.min(...cells.map((c) => c[1])), j0 = Math.min(...cells.map((c) => c[2]));
  cells = cells.map(([k, i, j]) => [k, i - i0, j - j0]);
  return { cells, si: span(1) > span(2) ? span(1) : span(2), sj: Math.min(span(1), span(2)), step: lu };
}

// ---------- 3. homographies ----------

function solve(A, b) {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let piv = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[piv][c])) piv = r;
    if (Math.abs(M[piv][c]) < 1e-12) return null;
    [M[c], M[piv]] = [M[piv], M[c]];
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = M[r][c] / M[c][c];
      if (f) for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  return M.map((row, i) => row[n] / row[i]);
}

/** Least-squares fit from seal points to image points: affine (6) when few or thin, homography (8) otherwise. */
function fit(pairs, projective) {
  if (pairs.length < 4) return null;
  // Normalise both sides so the normal equations stay well conditioned.
  const norm = (pts) => {
    const mx = pts.reduce((s, p) => s + p[0], 0) / pts.length, my = pts.reduce((s, p) => s + p[1], 0) / pts.length;
    const sc = Math.SQRT2 / (pts.reduce((s, p) => s + Math.hypot(p[0] - mx, p[1] - my), 0) / pts.length || 1);
    return { mx, my, sc };
  };
  const ns = norm(pairs.map((p) => p[0])), nd = norm(pairs.map((p) => p[1]));
  const n = projective ? 8 : 6;
  const AtA = Array.from({ length: n }, () => new Array(n).fill(0));
  const Atb = new Array(n).fill(0);
  const add = (row, b) => {
    for (let i = 0; i < n; i++) {
      Atb[i] += row[i] * b;
      for (let j = 0; j < n; j++) AtA[i][j] += row[i] * row[j];
    }
  };
  for (const [[sx, sy], [dx, dy]] of pairs) {
    const x = (sx - ns.mx) * ns.sc, y = (sy - ns.my) * ns.sc;
    const X = (dx - nd.mx) * nd.sc, Y = (dy - nd.my) * nd.sc;
    if (projective) {
      add([x, y, 1, 0, 0, 0, -x * X, -y * X], X);
      add([0, 0, 0, x, y, 1, -x * Y, -y * Y], Y);
    } else {
      add([x, y, 1, 0, 0, 0], X);
      add([0, 0, 0, x, y, 1], Y);
    }
  }
  const h = solve(AtA, Atb);
  if (!h) return null;
  const H = projective ? h : [...h, 0, 0];
  return (px, py) => {
    const x = (px - ns.mx) * ns.sc, y = (py - ns.my) * ns.sc;
    const w = H[6] * x + H[7] * y + 1;
    return [((H[0] * x + H[1] * y + H[2]) / w) / nd.sc + nd.mx, ((H[3] * x + H[4] * y + H[5]) / w) / nd.sc + nd.my];
  };
}

// Pixel scale of a mapping near a seal point: image pixels per seal pixel.
const scaleAt = (map, x, y) => {
  const a = map(x, y), b = map(x + 10, y), c = map(x, y + 10);
  return (Math.hypot(b[0] - a[0], b[1] - a[1]) + Math.hypot(c[0] - a[0], c[1] - a[1])) / 20;
};

/**
 * Gathers the dots where the mapping says the seal has them. With `drift`, the mapping is first nudged by the median
 * offset to the nearest dots (up to a step away): an affine fit from one group lands the other group a little off
 * under perspective, all in about the same direction.
 */
function gather(map, targets, dots, index, used, drift = false) {
  let ox = 0, oy = 0;
  if (drift) {
    const dx = [], dy = [];
    for (const t of targets) {
      const [x, y] = map(t.x, t.y);
      const hit = index.near(x, y, STEP * scaleAt(map, t.x, t.y)).find(([k]) => !used.has(k));
      if (hit) {
        dx.push(dots[hit[0]].x - x);
        dy.push(dots[hit[0]].y - y);
      }
    }
    if (dx.length >= 8) {
      const med = (a) => a.sort((p, q) => p - q)[a.length >> 1];
      ox = med(dx);
      oy = med(dy);
    }
  }
  const pairs = [];
  const hits = [];
  for (const t of targets) {
    const [x0, y0] = map(t.x, t.y);
    const x = x0 + ox, y = y0 + oy;
    const tol = 0.3 * STEP * scaleAt(map, t.x, t.y) + 1;
    const hit = index.near(x, y, tol).find(([k]) => !used.has(k));
    if (hit) {
      pairs.push([[t.x, t.y], [dots[hit[0]].x, dots[hit[0]].y]]);
      hits.push(hit[0]);
    }
  }
  return { pairs, hits };
}

// ---------- 4. checks ----------

function inPoly(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function pixel(img, x, y) {
  const xi = Math.round(x), yi = Math.round(y);
  if (xi < 0 || yi < 0 || xi >= img.width || yi >= img.height) return null;
  const p = (yi * img.width + xi) * 4;
  return [img.data[p], img.data[p + 1], img.data[p + 2]];
}

const inMark = (x, y) => MARK.some((p) => inPoly(x, y, p));

function checks(img, mask, map, leftFound) {
  // The four slashes: lime along each one's whole length.
  let bars = 0;
  for (const [[ax, ay], [bx, by]] of BARS) {
    let on = 0;
    for (let t = 0; t <= 1.0001; t += 1 / 8) {
      const [x, y] = map(ax + (bx - ax) * t, ay + (by - ay) * t);
      let hit = false;
      for (let dy = -1; dy <= 1 && !hit; dy++)
        for (let dx = -1; dx <= 1 && !hit; dx++) {
          const xi = Math.round(x) + dx, yi = Math.round(y) + dy;
          if (xi >= 0 && yi >= 0 && xi < img.width && yi < img.height && mask[yi * img.width + xi]) hit = true;
        }
      if (hit) on++;
    }
    if (on >= 7) bars++;
  }
  // The mark: white inside its two shapes, black around them.
  let inW = 0, inN = 0, outD = 0, outN = 0;
  for (let y = 136; y <= 212; y += 4)
    for (let x = 228; x <= 396; x += 4) {
      const inside = inMark(x, y);
      // Inside: well clear of the edge, so a blurry photo still counts. Outside: well clear too.
      if ([[-5, 0], [5, 0], [0, -5], [0, 5]].some(([ox, oy]) => inMark(x + ox, y + oy) !== inside)) continue;
      const [ix, iy] = map(x, y);
      const px = pixel(img, ix, iy);
      if (!px) continue;
      const mx = Math.max(...px), mn = Math.min(...px);
      if (inside) {
        inN++;
        if (mx > 110 && mx - mn < 0.35 * mx) inW++;
      } else {
        outN++;
        if (mx < 0.55 * 255) outD++;
      }
    }
  // Brightness is relative: the mark's white must clearly outshine the black around it.
  const mark = inN > 20 && inW >= 0.7 * inN && outN > 20 && outD >= 0.7 * outN;
  return { bars, mark, left: leftFound };
}

// ---------- the whole pass ----------

/**
 * Finds every seal in the picture. Each: { quad (its four corners in image pixels), map (seal → image),
 * confirmed, checks, dots }. Sorted in reading order: top to bottom, left to right.
 */
export function findSeals(img) {
  // Lime first (the stickers); where it finds none, bright on dark (a seal printed on paper, its lime washed out).
  const seals = findWith(img, limeMask(img));
  return seals.length ? seals : findWith(img, glowMask(img));
}
function findWith(img, mask) {
  const comps = components(mask, img.width, img.height);
  const dots = dotsOf(comps);
  if (dots.length < 30) return [];
  const medStep = 6 * Math.sqrt(dots.map((d) => d.a).sort((a, b) => a - b)[dots.length >> 1]);
  const index = spatialIndex(dots, Math.max(8, medStep));
  const taken = new Uint8Array(dots.length);
  const groups = []; // 13 × 3: the top or the bottom of a lattice
  const lefts = []; // 2 × 8: the left columns
  for (let k = 0; k < dots.length; k++) {
    if (taken[k]) continue;
    const p = growPatch(k, dots, index, taken);
    if (!p) continue;
    for (const [q] of p.cells) taken[q] = 1;
    p.cx = p.cells.reduce((s, [q]) => s + dots[q].x, 0) / p.cells.length;
    p.cy = p.cells.reduce((s, [q]) => s + dots[q].y, 0) / p.cells.length;
    if (p.si >= 10 && p.si <= 12 && p.sj === 2 && p.cells.length >= 24) groups.push(p);
    else if (p.si >= 6 && p.si <= 8 && p.sj >= 1 && p.sj <= 2 && p.cells.length >= 10) lefts.push(p);
  }

  // Where a whole patch fits a mapping best: each of its four ways round, the mean distance from where the mapping
  // puts its cells to where its dots are. A patch matched whole can't land a row or a column off.
  const place = (patches, map, refOf, tolSteps, span) => {
    let best = null;
    for (const Q of patches) {
      if (Q.cells.some(([k]) => used.has(k))) continue;
      const [ex, ey] = map(...refOf(0, 0, false, false, true));
      const k0 = STEP * scaleAt(map, ...refOf(0, 0, false, false, true));
      if (Math.hypot(Q.cx - ex, Q.cy - ey) > 9 * k0) continue;
      for (const [oi, oj] of shifts(Q, span))
        for (const gi of [false, true])
          for (const gj of [false, true]) {
            const pairs = [];
            let err = 0, bad = false;
            for (const [k, i, j] of Q.cells) {
              const ref = refOf(i + oi, j + oj, gi, gj);
              if (ref === undefined) continue; // outside the patch's own cells (a letter beside the column)
              if (!ref) {
                bad = true;
                break;
              }
              const [x, y] = map(ref[0], ref[1]);
              err += Math.hypot(dots[k].x - x, dots[k].y - y);
              pairs.push([ref, [dots[k].x, dots[k].y]]);
            }
            if (bad || pairs.length < 0.6 * span[0] * span[1]) continue;
            err /= pairs.length * k0;
            if (err < tolSteps && (!best || err < best.err)) best = { err, pairs, Q };
          }
    }
    return best;
  };
  // refOf(i, j, gi, gj, centre) → the cell's point on the seal, or null where the seal has a slash.
  const groupRef = (role) => (i, j, gi, gj, centre) => {
    if (centre) return [COLS[6], ROWS[role + 1]];
    if (i < 0 || i > 12 || j < 0 || j > 2) return undefined;
    const c = gi ? 12 - i : i, r = role + (gj ? 2 - j : j);
    return isBar(r, c) ? null : [COLS[c], ROWS[r]];
  };
  const leftRef = (i, j, gi, gj, centre) => {
    if (centre) return [119, 213];
    if (i < 0 || i > 7 || j < 0 || j > 1) return undefined;
    return [LEFT_X[gj ? 1 - j : j], LEFT_Y[gi ? 7 - i : i]];
  };
  // A patch can miss a column at one end (a dot lost to glare) or carry one extra (SELLO's letters beside the left
  // columns): every way it can sit on the seal's span.
  const shifts = (Q, [ni, nj]) => {
    const out = [];
    for (let oi = Math.min(0, ni - 1 - Q.si); oi <= Math.max(0, ni - 1 - Q.si); oi++)
      for (let oj = Math.min(0, nj - 1 - Q.sj); oj <= Math.max(0, nj - 1 - Q.sj); oj++) out.push([oi, oj]);
    return out;
  };

  const seals = [];
  const used = new Set();
  for (const P of groups) {
    if (P.cells.some(([k]) => used.has(k))) continue;
    let best = null;
    for (const role of [0, 3])
      for (const [oi] of shifts(P, [13, 3]))
      for (const fi of [false, true])
        for (const fj of [false, true]) {
          const own = [];
          let bad = false;
          for (const [k, i, j] of P.cells) {
            const ref = groupRef(role)(i + oi, j, fi, fj);
            if (!ref) {
              bad = true; // a dot where the seal has a slash: the wrong way round
              break;
            }
            own.push([ref, [dots[k].x, dots[k].y]]);
          }
          if (bad) continue;
          let map = fit(own, false);
          if (!map) continue;
          // The other group: a whole patch where this one says, or else its dots one by one (nudged).
          const otherRole = role ? 0 : 3;
          const others = groups.filter((Q) => Q !== P);
          const Q = place(others, map, groupRef(otherRole), 1.4, [13, 3]);
          const otherPairs = Q
            ? Q.pairs
            : gather(map, LATTICE.filter((t) => (otherRole ? t.r >= 3 : t.r < 3)), dots, index, used, true).pairs;
          if (otherPairs.length < 20) continue;
          map = fit([...own, ...otherPairs], true) ?? map;
          const L = place(lefts, map, leftRef, 1.2, [8, 2]);
          const leftPairs = L ? L.pairs : gather(map, LEFT, dots, index, used, true).pairs;
          map = fit([...own, ...otherPairs, ...leftPairs], true) ?? map;
          const got = gather(map, LATTICE, dots, index, used);
          const left = gather(map, LEFT, dots, index, used);
          const score = got.pairs.length + left.pairs.length;
          if (!best || score > best.score) best = { score, map, hits: [...got.hits, ...left.hits], left: left.pairs.length, lattice: got.pairs.length, pairs: [...got.pairs, ...left.pairs] };
        }
    if (!best || best.lattice < 52) continue;
    const map = fit(best.pairs, true) ?? best.map;
    for (const k of best.hits) used.add(k);
    const c = checks(img, mask, map, best.left);
    const quad = [[0, 0], [1280, 0], [1280, 427], [0, 427]].map(([x, y]) => map(x, y));
    seals.push({
      map,
      quad,
      dots: best.lattice + best.left,
      checks: c,
      // A print can lose one slash or the mark to glare or a fold; not both.
      confirmed: c.left >= 13 && c.bars >= 3 && (c.mark || c.bars === 4),
    });
  }
  const cy = (s) => s.quad.reduce((a, p) => a + p[1], 0) / 4;
  const cx = (s) => s.quad.reduce((a, p) => a + p[0], 0) / 4;
  const h = (s) => Math.hypot(s.quad[3][0] - s.quad[0][0], s.quad[3][1] - s.quad[0][1]);
  seals.sort((a, b) => (Math.abs(cy(a) - cy(b)) < 0.5 * Math.min(h(a), h(b)) ? cx(a) - cx(b) : cy(a) - cy(b)));
  return seals;
}

/**
 * The serial band of a seal, straightened: grey levels, text dark on white, cropped to the ink and scaled so the
 * characters stand about `cap` px tall. Returns { width, height, data: Uint8ClampedArray RGBA } or null.
 */
export function sampleBand(img, seal, cap = 44, { clean = false } = {}) {
  const { map } = seal;
  const k = Math.max(0.6, Math.min(2.5, scaleAt(map, (BAND.x0 + BAND.x1) / 2, (BAND.y0 + BAND.y1) / 2)));
  const W = Math.round((BAND.x1 - BAND.x0) * k), H = Math.round((BAND.y1 - BAND.y0) * k);
  const lum = new Float32Array(W * H);
  const { data, width, height } = img;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const [ix, iy] = map(BAND.x0 + x / k, BAND.y0 + y / k);
      const x0 = Math.floor(ix), y0 = Math.floor(iy);
      if (x0 < 0 || y0 < 0 || x0 >= width - 1 || y0 >= height - 1) continue;
      const fx = ix - x0, fy = iy - y0;
      const at = (xx, yy) => {
        const p = (yy * width + xx) * 4;
        return 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
      };
      lum[y * W + x] = (at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx) * (1 - fy) + (at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx) * fy;
    }
  // Otsu on the band: ink is the bright class (white or lime print on black).
  const hist = new Array(256).fill(0);
  for (const v of lum) hist[Math.min(255, v | 0)]++;
  let sum = 0;
  for (let t = 0; t < 256; t++) sum += t * hist[t];
  let wB = 0, sB = 0, best = 0, thr = 128;
  for (let t = 0; t < 256; t++) {
    wB += hist[t];
    if (!wB) continue;
    const wF = lum.length - wB;
    if (!wF) break;
    sB += t * hist[t];
    const d = sB / wB - (sum - sB) / wF;
    const between = wB * wF * d * d;
    if (between > best) {
      best = between;
      thr = t;
    }
  }
  // Too little contrast between the two classes: nothing printed there.
  let lo = 0, nLo = 0;
  for (let t = 0; t <= thr; t++) {
    lo += t * hist[t];
    nLo += hist[t];
  }
  if (nLo === lum.length || (sum - lo) / (lum.length - nLo) - lo / Math.max(1, nLo) < 40) return null;
  if (clean) for (let pass = 0; pass < 2 && unstreak(lum, W, H, thr); pass++);
  let x0 = W, x1 = -1, y0 = H, y1 = -1, ink = 0;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      if (lum[y * W + x] > thr) {
        ink++;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
  if (x1 < 0 || ink < 30 || ink > 0.6 * W * H) return null;
  const th = y1 - y0 + 1;
  const s = cap / Math.max(8, th);
  const m = Math.round(cap * 0.45);
  const OW = Math.round((x1 - x0 + 1) * s) + 2 * m, OH = Math.round(th * s) + 2 * m;
  const out = new Uint8ClampedArray(OW * OH * 4).fill(255);
  for (let y = 0; y < OH; y++)
    for (let x = 0; x < OW; x++) {
      const sx = x0 + (x - m) / s, sy = y0 + (y - m) / s;
      const xi = Math.round(sx), yi = Math.round(sy);
      if (xi < 0 || yi < 0 || xi >= W || yi >= H) continue;
      // Soft threshold keeps the strokes' edges smooth for the recogniser.
      const v = lum[yi * W + xi];
      const g = Math.max(0, Math.min(255, 255 - (v - thr + 24) * (255 / 48)));
      const p = (y * OW + x) * 4;
      out[p] = out[p + 1] = out[p + 2] = g;
    }
  return { width: OW, height: OH, data: out };
}

/**
 * A long straight streak across the band (the white line some prints carry through the serial) taken out, so the
 * characters stand apart again. Found on a half-size copy: the line, at any angle up to 60°, with the longest unbroken
 * run of ink, kept only when that run is far longer than any stroke of a character (most of the band's height). Then,
 * along it, the ink is cleared only as thick as the streak itself, so a character's stroke crossing it stays.
 * Returns whether it took one out.
 */
function unstreak(lum, W, H, thr) {
  const W2 = W >> 1, H2 = H >> 1;
  const B = new Uint8Array(W2 * H2);
  for (let y = 0; y < H2; y++)
    for (let x = 0; x < W2; x++) {
      const i = 2 * y * W + 2 * x;
      B[y * W2 + x] = lum[i] > thr || lum[i + 1] > thr || lum[i + W] > thr || lum[i + W + 1] > thr ? 1 : 0;
    }
  const R = Math.ceil(Math.hypot(W2, H2) / 2), cx = W2 / 2, cy = H2 / 2;
  let best = null;
  for (let deg = -60; deg <= 60; deg += 2) {
    const c = Math.cos((deg * Math.PI) / 180), sn = Math.sin((deg * Math.PI) / 180);
    for (let d = -R; d <= R; d++) {
      const ox = cx - sn * d, oy = cy + c * d;
      let run = 0, gap = 0, start = 0;
      for (let t = -R; t <= R; t++) {
        const x = Math.round(ox + c * t), y = Math.round(oy + sn * t);
        const on = x >= 0 && y >= 0 && x < W2 && y < H2 && B[y * W2 + x];
        if (on) {
          if (!run) start = t;
          run = t - start + 1;
          gap = 0;
          if (!best || run > best.run) best = { run, c, sn, ox, oy, t0: start, t1: t };
        } else if (run && ++gap > 1) run = 0;
      }
    }
  }
  if (!best || best.run < 0.85 * H2) return false;
  // Back to full size: along the line, how far the ink reaches each way across it.
  const { c, sn } = best;
  const nx = -sn, ny = c;
  const ink = (x, y) => {
    const xi = Math.round(x), yi = Math.round(y);
    return xi >= 0 && yi >= 0 && xi < W && yi < H && lum[yi * W + xi] > thr;
  };
  const pts = [];
  for (let t = 2 * best.t0 - 2; t <= 2 * best.t1 + 2; t++) {
    const x = 2 * best.ox + c * t, y = 2 * best.oy + sn * t;
    let at = null;
    for (const o of [0, -1, 1, -2, 2]) if (ink(x + nx * o, y + ny * o)) { at = o; break; }
    if (at === null) continue;
    let a = at, b = at;
    while (a - at > -24 && ink(x + nx * (a - 1), y + ny * (a - 1))) a--;
    while (b - at < 24 && ink(x + nx * (b + 1), y + ny * (b + 1))) b++;
    pts.push({ x, y, a, b, len: b - a + 1 });
  }
  if (pts.length < 8) return false;
  const ts = pts.map((p) => p.len).sort((p, q) => p - q)[pts.length >> 1];
  for (const p of pts) {
    if (p.len > 1.6 * ts + 1) continue; // a character's stroke crosses here: it stays
    for (let o = p.a - 1; o <= p.b + 1; o++)
      for (const e of [0, 0.5]) {
        const xi = Math.round(p.x + nx * o + c * e), yi = Math.round(p.y + ny * o + sn * e);
        if (xi >= 0 && yi >= 0 && xi < W && yi < H) lum[yi * W + xi] = 0;
      }
  }
  return true;
}

const PLACES = { B: "Valle Barani", I: "Valle Ilios", C: "Valle Castilla" };

/** What the OCR read → { code, order, place, rest } or null. VB…, VI…, VC… then the digits; the last three are the order. */
export function parseSerial(text) {
  const t = String(text).toUpperCase().replace(/[^A-Z0-9]/g, "");
  const m = /V([BIC1])([0-9BIOCSZ]{7,12})/.exec(t);
  if (!m) return null;
  const kind = m[1] === "1" ? "I" : m[1];
  const digits = m[2].replace(/[BO]/g, (c) => (c === "B" ? "8" : "0")).replace(/I/g, "1").replace(/C/g, "0").replace(/S/g, "5").replace(/Z/g, "2");
  const code = `V${kind}${digits}`;
  return { code, order: digits.slice(-3), place: PLACES[kind], rest: code.slice(0, -3) };
}

/**
 * The characters of a straightened band (from sampleBand: dark ink on white), left to right, as boxes. Pieces that
 * share columns are one character (a zero's dot inside it); specks are dropped.
 */
export function glyphs(band) {
  const { width: W, height: H, data } = band;
  const ink = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) ink[i] = data[i * 4] < 128 ? 1 : 0;
  const comps = [];
  const seen = new Uint8Array(W * H);
  const stack = [];
  for (let s = 0; s < W * H; s++) {
    if (!ink[s] || seen[s]) continue;
    let x0 = W, x1 = -1, y0 = H, y1 = -1, a = 0;
    stack.push(s);
    seen[s] = 1;
    while (stack.length) {
      const i = stack.pop();
      const x = i % W, y = (i / W) | 0;
      a++;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      for (const j of [i - 1, i + 1, i - W, i + W]) {
        if (j < 0 || j >= W * H || seen[j] || !ink[j]) continue;
        if ((j === i - 1 && x === 0) || (j === i + 1 && x === W - 1)) continue;
        seen[j] = 1;
        stack.push(j);
      }
    }
    comps.push({ x0, x1, y0, y1, a });
  }
  if (!comps.length) return [];
  const tall = Math.max(...comps.map((c) => c.y1 - c.y0 + 1));
  // Characters stand most of the line's height; specks and stray marks don't.
  let boxes = comps.filter((c) => c.y1 - c.y0 + 1 >= 0.45 * tall || c.a >= 0.08 * tall * tall);
  boxes.sort((p, q) => p.x0 - q.x0);
  const merged = [];
  for (const b of boxes) {
    const last = merged[merged.length - 1];
    const overlap = last ? Math.min(last.x1, b.x1) - Math.max(last.x0, b.x0) : -1;
    if (last && overlap > 0.4 * Math.min(last.x1 - last.x0, b.x1 - b.x0)) {
      last.x0 = Math.min(last.x0, b.x0);
      last.x1 = Math.max(last.x1, b.x1);
      last.y0 = Math.min(last.y0, b.y0);
      last.y1 = Math.max(last.y1, b.y1);
    } else merged.push({ ...b });
  }
  return merged.filter((b) => b.y1 - b.y0 + 1 >= 0.45 * tall);
}

/** Some characters of a band laid out again in even cells, so the recogniser can't double or drop one. */
export function lineOf(band, boxes, gapRatio = 0.55) {
  const h = Math.max(...boxes.map((b) => b.y1 - b.y0 + 1));
  const w = Math.max(...boxes.map((b) => b.x1 - b.x0 + 1));
  const gap = Math.round(h * gapRatio);
  const pad = Math.round(h * 0.5);
  const W = boxes.length * (w + gap) - gap + 2 * pad, H = h + 2 * pad;
  const out = new Uint8ClampedArray(W * H * 4).fill(255);
  const top = Math.min(...boxes.map((b) => b.y0));
  const cells = boxes.map((_, n) => [pad + n * (w + gap) - gap / 2, pad + n * (w + gap) + w + gap / 2]);
  boxes.forEach((b, n) => {
    const ox = pad + n * (w + gap) + Math.round((w - (b.x1 - b.x0 + 1)) / 2);
    for (let y = b.y0; y <= b.y1; y++)
      for (let x = b.x0; x <= b.x1; x++) {
        const s = (y * band.width + x) * 4, d = ((pad + y - top) * W + ox + x - b.x0) * 4;
        out[d] = out[d + 1] = out[d + 2] = band.data[s];
      }
  });
  return { width: W, height: H, data: out, cells };
}

/**
 * A character's shape, for what a recogniser gets wrong on these: its holes (paper closed in by ink: centre as a
 * fraction of the box, and share of the box), islands (ink inside a hole, a dotted zero's dot), and how its ink leans
 * (left third over right third).
 */
export function topo(band, box) {
  const w = box.x1 - box.x0 + 3, h = box.y1 - box.y0 + 3; // one pixel of paper all round
  const ink = (x, y) => {
    const bx = box.x0 + x - 1, by = box.y0 + y - 1;
    if (bx < box.x0 || by < box.y0 || bx > box.x1 || by > box.y1) return 0;
    return band.data[(by * band.width + bx) * 4] < 128 ? 1 : 0;
  };
  const lab = new Int32Array(w * h);
  const regions = [];
  for (let s = 0; s < w * h; s++) {
    if (lab[s]) continue;
    const isInk = ink(s % w, (s / w) | 0);
    const id = regions.length + 1;
    const st = [s];
    lab[s] = id;
    let n = 0, sx = 0, sy = 0, edge = false;
    while (st.length) {
      const i = st.pop();
      const x = i % w, y = (i / w) | 0;
      n++;
      sx += x;
      sy += y;
      if (x === 0 || y === 0 || x === w - 1 || y === h - 1) edge = true;
      for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) {
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const j = ny * w + nx;
        if (!lab[j] && ink(nx, ny) === isInk) {
          lab[j] = id;
          st.push(j);
        }
      }
    }
    regions.push({ ink: isInk, n, cx: (sx / n - 1) / (w - 2), cy: (sy / n - 1) / (h - 2), edge });
  }
  const area = (w - 2) * (h - 2);
  const holes = regions.filter((r) => !r.ink && !r.edge && r.n >= 0.008 * area).map((r) => ({ cx: r.cx, cy: r.cy, share: r.n / area }));
  const inks = regions.filter((r) => r.ink);
  const islands = inks.length > 1 ? inks.filter((r) => r.n < 0.5 * Math.max(...inks.map((q) => q.n))).length : 0;
  let l = 0, r = 0;
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      if (!ink(x, y)) continue;
      if (x - 1 < (w - 2) / 3) l++;
      else if (x - 1 >= (2 * (w - 2)) / 3) r++;
    }
  // Waist: the ink's outer width at mid-height against a quarter and three quarters up. An eight pinches in; a zero
  // whose dot or bar has run into its ring (two holes, stacked, like an eight) doesn't.
  const span = (fy) => {
    const y = 1 + Math.round(fy * (h - 3));
    let a = -1, b = -1;
    for (let x = 1; x < w - 1; x++) if (ink(x, y)) (a < 0 && (a = x), (b = x));
    return a < 0 ? 0 : b - a + 1;
  };
  const waist = span(0.5) / Math.max(1, (span(0.25) + span(0.75)) / 2);
  return { holes, islands, waist, lean: l / Math.max(1, r), aspect: (w - 2) / (h - 2) };
}

/** The place letter by its shape: B has two holes one over the other; C leans left; I stands even. Null if unsure. */
export function letterOf(t) {
  if (t.holes.length === 2 && Math.abs(t.holes[0].cy - t.holes[1].cy) > 0.25) return "B";
  if (t.holes.length) return null;
  if (t.aspect < 0.42 || t.lean < 1.4) return "I";
  if (t.lean > 2) return "C";
  return null;
}

/**
 * What the holes say a character is among 0, 6, 8 and 9: [digit, sure] or null when they don't say. Sure is a dotted
 * zero (an island in its hole) or two holes (stacked and pinched: 8; beside each other or straight-sided: a slashed
 * zero, or a dotted one whose dot ran into the ring). One hole, by where it sits, is only a guess.
 */
export function holesSay(t) {
  const H = t.holes;
  if (t.islands && H.length === 1) return ["0", true];
  if (H.length === 2) {
    const dy = Math.abs(H[0].cy - H[1].cy), dx = Math.abs(H[0].cx - H[1].cx);
    if (dy > 0.25 && dx < 0.14 && t.waist < 0.9) return ["8", true];
    if (dx >= 0.14 || t.waist >= 1) return ["0", true];
    return null;
  }
  if (H.length === 1) {
    const h = H[0];
    if (h.cy < 0.38) return ["9", false];
    if (h.cy > 0.62) return ["6", false];
    if (h.cy > 0.44 && h.cy < 0.56 && h.share > 0.14) return ["0", false];
  }
  return null;
}

/** The recogniser's digit, overruled only where the holes are sure (where a dotted or slashed zero trips it). */
export function fixDigit(d, t) {
  const h = holesSay(t);
  return h && h[1] && "0689".includes(d) ? h[0] : d;
}
