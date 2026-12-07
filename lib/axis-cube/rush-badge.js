// The loop's badge (ADVANCE RE-ROLL!, after the loop's last stage: the 25th till 4.3.7, the 30th since), drawn nearly as a 32-bit game draws its screens (Marcos,
// 6 Dec, over an adidas logo in three stripes, Pinterest's lit tiles, the GTA VI logo and a motel's neon sign: "give
// me more options, let's polish a bit more almost 32bits"): pixels of two points, gradients in steps dithered as the
// PlayStation dithered them, outlines, translucent glows, scanlines, and sprites scaled whole. Four takes:
//   stripes  three bars on the slant on a cream plate, the title in ink across them
//   tiles    a mosaic of lit tiles holding the figures, the title in white under it, glowing
//   stack    the title's words stacked, a colour each, beside a giant loop number in their three colours
//   marquee  the motel sign again, in the finer pixels: a corrugated cabinet, tubes with cores, bulbs
// and a fifth, the one the labs show: card, the stripes take at a point to the pixel (G is a take's own), its words
// big, its figures in rows, nothing shaking.
// A take builds its parts once (each a canvas at the badge's size); the engine (makeBadge) plays them: the title as
// rush-ui.js mixes it, the slam, each part arriving its own way, and a take's own loop after.

const G = 2;                                          // a pixel, in points (a take may say its own: card's is 1)
const EM = 1400 / 75;                                 // Jersey 10's size for a pixel of one point (as rush-ui.js)
const FACES = {
  jersey: { fam: '"Rush Jersey"', em: EM },           // the title's letters: caps ten pixels tall
  block: { fam: '"Rush Block"', em: 8 },              // Silkscreen Bold: five tall
  silk: { fam: '"Rush Silk"', em: 8 },                // Silkscreen: five tall
  script: { fam: '"Rush Script"', em: 13 },           // Jacquarda Bastarda 9: a pixel cursive
  kana: { fam: '"Rush Kana"', em: 16 },              // DotGothic16: a dot a point at 16
};
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const bay = (x, y) => BAYER[((y & 3) << 2) | (x & 3)];

// ---- colour
function rgb(s) {
  s = String(s || '').trim();
  if (s[0] === '#') {
    let h = s.slice(1); if (h.length <= 4) h = h.replace(/./g, (c) => c + c);
    const n = parseInt(h.slice(0, 6), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255, h.length >= 8 ? parseInt(h.slice(6, 8), 16) : 255];
  }
  const m = s.match(/[\d.]+/g); if (m && m.length >= 3) return [+m[0], +m[1], +m[2], m[3] != null ? Math.round(+m[3] * 255) : 255];
  return [255, 0, 255, 255];
}
const mix = (a, b, t) => [0, 1, 2, 3].map((i) => Math.round(a[i] + (b[i] - a[i]) * t));
const alpha = (c, a) => [c[0], c[1], c[2], Math.round(255 * a)];
// a ramp of colours at t (0 to 1), dithered between its steps
function ramp(cols, t, x, y) {
  const n = cols.length - 1; if (n <= 0) return cols[0];
  const p = Math.max(0, Math.min(n, t * n)), i = Math.min(n - 1, Math.floor(p)), f = p - i;
  return f > bay(x, y) ? cols[i + 1] : cols[i];
}

// ---- masks: which pixels a shape covers
class Mask {
  constructor(w, h) { this.w = w; this.h = h; this.m = new Uint8Array(w * h); }
  at(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.m[y * this.w + x] : 0; }
  on(x, y) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.m[y * this.w + x] = 1; return this; }
  each(f) { const { w, h, m } = this; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (m[y * w + x]) f(x, y); }
  put(src, x0, y0) { src.each((x, y) => this.on(x + x0, y + y0)); return this; }
  copy() { const o = new Mask(this.w, this.h); o.m.set(this.m); return o; }
  // grown by r pixels (a diamond for one, rounder for more)
  grow(r = 1) {
    const o = this.copy(), offs = [];
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (dx * dx + dy * dy <= r * r + (r > 1 ? r : 0)) offs.push([dx, dy]);
    this.each((x, y) => { for (const [dx, dy] of offs) o.on(x + dx, y + dy); });
    return o;
  }
  shrink() { const o = new Mask(this.w, this.h); this.each((x, y) => { if (this.at(x - 1, y) && this.at(x + 1, y) && this.at(x, y - 1) && this.at(x, y + 1)) o.on(x, y); }); return o; }
  minus(b) { const o = new Mask(this.w, this.h); for (let i = 0; i < o.m.length; i++) o.m[i] = this.m[i] && !b.m[i] ? 1 : 0; return o; }
  and(b) { const o = new Mask(this.w, this.h); for (let i = 0; i < o.m.length; i++) o.m[i] = this.m[i] && b.m[i] ? 1 : 0; return o; }
  or(b) { const o = this.copy(); for (let i = 0; i < o.m.length; i++) if (b.m[i]) o.m[i] = 1; return o; }
  shift(dx, dy) { const o = new Mask(this.w, this.h); this.each((x, y) => o.on(x + dx, y + dy)); return o; }
  box() { let x0 = this.w, y0 = this.h, x1 = -1, y1 = -1; this.each((x, y) => { if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; }); return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 }; }
}
// a rectangle with round corners of radius r, in stairs
function rrect(mask, x, y, w, h, r) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const dx = i < r ? r - i - 0.5 : i >= w - r ? i - (w - r) + 0.5 : 0, dy = j < r ? r - j - 0.5 : j >= h - r ? j - (h - r) + 0.5 : 0;
    if (dx * dx + dy * dy <= r * r) mask.on(x + i, y + j);
  }
  return mask;
}
// a bar on the slant, rising to the right: centre, length along it, thickness across it
function slantBar(mask, cx, cy, len, thick) {
  const R = Math.ceil((len + thick) / 1.4);
  for (let y = Math.floor(cy - R); y <= cy + R; y++) for (let x = Math.floor(cx - R); x <= cx + R; x++) {
    const px = x + 0.5 - cx, py = y + 0.5 - cy, u = (px - py) / Math.SQRT2, v = (px + py) / Math.SQRT2;
    if (Math.abs(u) <= len / 2 && Math.abs(v) <= thick / 2) mask.on(x, y);
  }
  return mask;
}

// ---- pixels
class Pix {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Uint8ClampedArray(w * h * 4); }
  px(x, y, c, a = 1) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 4, d = this.d, sa = (c[3] / 255) * a;
    if (sa <= 0) return;
    if (sa >= 1) { d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; return; }
    const da = d[i + 3] / 255, oa = sa + da * (1 - sa);
    for (let k = 0; k < 3; k++) d[i + k] = (c[k] * sa + d[i + k] * da * (1 - sa)) / oa;
    d[i + 3] = oa * 255;
  }
  paint(mask, col, a = 1, x0 = 0, y0 = 0) { mask.each((x, y) => this.px(x + x0, y + y0, typeof col === 'function' ? col(x, y) : col, a)); return this; }
  // a glow: rings round the shape, each fainter
  glow(mask, col, levels) { let prev = mask; for (const a of levels) { const g = prev.grow(1); g.minus(prev).each((x, y) => this.px(x, y, typeof col === 'function' ? col(x, y) : col, a)); prev = g; } return this; }
  // every second row a little darker, as a television draws it
  scan(f = 0.82) { const { w, h, d } = this; for (let y = 1; y < h; y += 2) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; d[i] *= f; d[i + 1] *= f; d[i + 2] *= f; } return this; }
  canvas(doc) { const cv = doc.createElement('canvas'); cv.width = this.w; cv.height = this.h; cv.getContext('2d').putImageData(new ImageData(this.d, this.w, this.h), 0, 0); return cv; }
}

// ---- letters: a line in one of the faces at k pixels to its own pixel, as a mask cut to its ink, its baseline kept
const pens = new WeakMap();
function letters(doc, text, face, k = 1, track = 0) {
  const F = FACES[face], size = F.em * k;
  let pen = pens.get(doc); if (!pen) { pen = doc.createElement('canvas').getContext('2d', { willReadFrequently: true }); pens.set(doc, pen); }
  pen.font = size + 'px ' + F.fam;
  const chars = [...String(text)], xs = []; let w = 0;
  for (const ch of chars) { xs.push(Math.round(w)); w += pen.measureText(ch).width + track * k; }
  const W = Math.max(1, Math.ceil(w) + 4 * k), H = Math.ceil(size * 2), base = Math.ceil(size * 1.3), cv = pen.canvas;
  cv.width = W; cv.height = H; pen.font = size + 'px ' + F.fam; pen.fillStyle = '#fff'; pen.textBaseline = 'alphabetic';
  chars.forEach((ch, i) => pen.fillText(ch, xs[i], base));
  const d = pen.getImageData(0, 0, W, H).data, full = new Mask(W, H);
  for (let i = 0; i < W * H; i++) if (d[i * 4 + 3] >= 128) full.m[i] = 1;
  const b = full.box(); if (b.w <= 0) { const e = new Mask(1, 1); e.base = 0; return e; }
  const m = new Mask(b.w, b.h); for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) m.m[y * b.w + x] = full.m[(y + b.y) * W + x + b.x];
  m.base = base - b.y;                                  // the baseline, from the ink's top
  m.ox = b.x;                                           // where the ink starts, from the line's start
  return m;
}
// each letter's place along a line (as letters() sets them) and its advance
function slots(doc, text, face, k = 1, track = 0) {
  const F = FACES[face], pen = pens.get(doc) || letters(doc, 'A', face, k) && pens.get(doc);
  pen.font = F.em * k + 'px ' + F.fam;
  const out = []; let w = 0;
  for (const ch of String(text)) { const a = pen.measureText(ch).width; out.push({ x: Math.round(w), a }); w += a + track * k; }
  return out;
}
// set on a mask at x, with the baseline at y
const setText = (into, t, x, y) => into.put(t, Math.round(x), Math.round(y - t.base));
// words broken into lines no wider than w
function wrap(doc, text, face, k, w, track = 0) {
  const out = []; let cur = '';
  for (const word of String(text).split(' ')) { const t = cur ? cur + ' ' + word : word; if (cur && letters(doc, t, face, k, track).w > w) { out.push(cur); cur = word; } else cur = t; }
  if (cur) out.push(cur); return out;
}
// a triangle pointing right, h tall
function tri(mask, x, y, h) { for (let j = 0; j < h; j++) { const half = (h - 1) / 2, run = Math.round(half - Math.abs(j - half)); for (let i = 0; i <= run; i++) mask.on(x + i, y + j); } return mask; }
// a giant pixel number: the face's own pixels drawn k points square
function giant(doc, text, k) {
  const t = letters(doc, text, 'block', 1, -1), m = new Mask(t.w * k, t.h * k);
  t.each((x, y) => { for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) m.on(x * k + i, y * k + j); });
  return m;
}
const two = (n) => String(Math.max(0, Math.floor(n))).padStart(2, '0');
// a row of figures with their words (Silkscreen), as wide as they need; where the row is too tight for gaps of
// `min`, each word longer than its figure breaks onto two lines
function figRow(doc, say, items, w, min) {
  const one = items.map(([f, l]) => ({ ft: letters(doc, f, 'block', 2, -1), ls: [say(l)] }));
  const width = (q) => Math.max(q.ft.w, ...q.ls.map((x) => letters(doc, x, 'silk', 1).w));
  let need = one.reduce((a, q) => a + width(q), 0);
  if ((w - need) / (items.length - 1) < min) {
    for (const q of one) if (q.ls[0].includes(' ')) q.ls = wrap(doc, q.ls[0], 'silk', 1, Math.max(q.ft.w, 20));
    need = one.reduce((a, q) => a + width(q), 0);
  }
  for (const q of one) { q.w = width(q); q.lts = q.ls.map((x) => letters(doc, x, 'silk', 1)); }
  return { cells: one, gap: Math.max(4, Math.floor((w - need) / (items.length - 1))), lines: Math.max(...one.map((q) => q.ls.length)) };
}
const mmss = (s) => { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

// ======================================================================================================== the takes
// Each gets (env, room, kit) and returns { w, h, parts, title(rows, tint) → { cv, x, y }, fx(ctx, t, ox, oy) }.
// A part: { cv, x, y, at, how } — at: ms after the slam (below 0: there from the start); how: show, flick, pop,
// slide (from dx, dy), wipe; blink: on and off once it is in; under: drawn under the title.
const TAKES = {};

// ---- stripes (adidas's three bars, in the fire's colours, on a cream plate; the title in ink across them)
TAKES.stripes = (env, room, { T, doc }) => {
  const d = env.data, w = room.w, cream = T('bd-cream'), cream2 = T('bd-cream-2'), ink = T('bd-ink'), ink2 = T('bd-ink-2');
  const sets = ['red', 'orange', 'yellow'].map((c) => ({ hi: T('bd-' + c + '-hi'), mid: T('bd-' + c), lo: T('bd-' + c + '-lo') }));
  const short = room.h < 290, thick = short ? 20 : 26, L = short ? [100, 124, 100] : [128, 160, 128];
  const barsH = Math.round(((L[1] + thick * 3) / Math.SQRT2)) + 4, top = 18;
  let H = top + barsH + 4 + 30 + 17 + 26;
  const pre = figRow(doc, env.say, [[two(d.cleared), 'STAGES'], [String(Math.max(0, Math.ceil(d.time))).padStart(3, '0'), 'TIME LEFT'], [mmss(d.played), 'PLAYED']], w - 16, 10);
  H += (pre.lines - 1) * 7;
  const W2 = w + 4, H2 = H + 4, parts = [];
  // the plate: its shadow, its ink line, the cream going a little darker down it
  const outer = rrect(new Mask(W2, H2), 0, 0, w, H, 8), inner = rrect(new Mask(W2, H2), 1, 1, w - 2, H - 2, 7);
  const plate = new Pix(W2, H2);
  plate.paint(outer.shift(3, 3).minus(outer), alpha(ink, 0.5));
  plate.paint(outer.minus(inner), ink);
  plate.paint(inner, (x, y) => ramp([cream, cream, cream2], y / H, x, y));
  parts.push({ cv: plate.canvas(doc), x: 0, y: 0, at: -1, under: true });
  // the bars: touching, a pixel of cream between, staggered along their length
  const cx = w / 2, cy = top + barsH / 2, n = [Math.SQRT1_2, Math.SQRT1_2], dir = [Math.SQRT1_2, -Math.SQRT1_2], along = [12, -6, 8];
  const bars = [];
  sets.forEach((s, i) => {
    const o = (i - 1) * (thick + 1), c = [cx + n[0] * o + dir[0] * along[i], cy + n[1] * o + dir[1] * along[i]];
    const m = slantBar(new Mask(W2, H2), c[0], c[1], L[i], thick).and(inner), p = new Pix(W2, H2);
    p.paint(m.shift(3, 3).minus(m).and(inner), alpha(ink, 0.22));                        // its shadow on the cream
    m.each((x, y) => {
      const ul = !m.at(x - 1, y) || !m.at(x, y - 1), lr = !m.at(x + 1, y) || !m.at(x, y + 1);
      const v = ((x + 0.5 - c[0]) + (y + 0.5 - c[1])) / Math.SQRT2 / thick + 0.5;           // 0 at its upper side, 1 at its lower
      p.px(x, y, ul ? s.hi : lr ? s.lo : ramp([s.hi, s.mid, s.mid, s.lo], v, x, y));
    });
    const px = []; m.each((x, y) => px.push(x, y, ((x + 0.5 - c[0]) - (y + 0.5 - c[1])) / Math.SQRT2));
    bars.push({ m, px, len: L[i] });
    // in from along its own line, the first and last from the top right, the middle one from the bottom left
    const k = i === 1 ? -1 : 1;
    parts.push({ cv: p.canvas(doc), x: 0, y: 0, at: i * 90, how: 'slide', dx: Math.round(k * dir[0] * 150), dy: Math.round(k * dir[1] * 150), under: true });
  });
  // over the plate: the call, small, in ink
  const call = new Mask(W2, H2); setText(call, letters(doc, env.say('LOOP {n} CLEAR!', { n: two(d.loop) }), 'block', 1), 8, 11);
  parts.push({ cv: new Pix(W2, H2).paint(call, ink).canvas(doc), x: 0, y: 0, at: -1 });
  // the figures under the bars: a dash of its bar's colour on the slant, the figure in ink, its word in the colour
  const yS = top + barsH + 4, row = figRow(doc, env.say, [[two(d.cleared), 'STAGES'], [String(Math.max(0, Math.ceil(d.time))).padStart(3, '0'), 'TIME LEFT'], [mmss(d.played), 'PLAYED']], w - 16, 10);
  const gapS = Math.min(16, row.gap), need = row.cells.reduce((a, q) => a + q.w, 0);
  let xs = Math.round((w - need - 2 * gapS) / 2);
  row.cells.forEach((q, i) => {
    const s2 = sets[i], cwid = q.w, m = new Mask(W2, H2), lm = new Mask(W2, H2), chip = new Mask(W2, H2), p = new Pix(W2, H2);
    for (let j = 0; j < 4; j++) for (let x = 0; x < Math.min(cwid, 18); x++) chip.on(xs + x + 3 - j, yS + j);
    setText(m, q.ft, xs, yS + 17); q.lts.forEach((lt, j) => setText(lm, lt, xs, yS + 25 + j * 7));
    p.paint(chip, s2.mid); p.paint(m, ink); p.paint(lm, i === 2 ? s2.lo : s2.mid);
    parts.push({ cv: p.canvas(doc), x: 0, y: 0, at: 380 + i * 110, how: 'pop', ox: xs + cwid / 2, oy: yS + 12 });
    xs += cwid + gapS;
  });
  const extra = (row.lines - 1) * 7;
  // the pay: a pill
  const yP = yS + 30 + extra, pay = letters(doc, '+' + d.pays + ' ' + env.say('SEC A STAGE'), 'block', 1), pw = pay.w + 12, pill = rrect(new Mask(W2, H2), Math.round((w - pw) / 2), yP, pw, 11, 3);
  const pp = new Pix(W2, H2).paint(pill, sets[1].mid); const pm = new Mask(W2, H2); setText(pm, pay, (w - pay.w) / 2, yP + 8); pp.paint(pm, ink);
  parts.push({ cv: pp.canvas(doc), x: 0, y: 0, at: 720, how: 'pop', ox: w / 2, oy: yP + 5 });
  // the foot: an ink band, the next loop in cream, the next stage in yellow behind a triangle
  const yF = yP + 17, foot = new Mask(W2, H2); for (let y = yF; y < H; y++) for (let x = 0; x < w; x++) foot.on(x, y);
  const fp = new Pix(W2, H2).paint(foot.and(inner), ink), fl = new Mask(W2, H2);
  const lp = letters(doc, env.say('LOOP {n}', { n: two(d.loop + 1) }), 'block', 2, -1), fy = yF + 18;
  setText(fl, lp, 10, fy); fp.paint(fl, cream);
  const nx = letters(doc, two(d.next), 'block', 2, -1), st = letters(doc, env.say('STAGE'), 'silk', 1), nr = new Mask(W2, H2), sl = new Mask(W2, H2);
  const rw = Math.max(nx.w, st.w), rx = w - 12 - rw;
  setText(sl, st, rx + rw - st.w, yF + 10); setText(nr, nx, rx + rw - nx.w, yF + 22); fp.paint(nr, sets[2].mid); fp.paint(sl, sets[2].hi);
  parts.push({ cv: fp.canvas(doc), x: 0, y: 0, at: 860, how: 'wipe' });
  const tm = tri(new Mask(W2, H2), rx - 10, yF + 9, 11);
  parts.push({ cv: new Pix(W2, H2).paint(tm, sets[2].mid).canvas(doc), x: 0, y: 0, at: 1000, blink: 320 });
  // the title: ink, a pixel of cream round it, its top row a shade lighter
  const tints = [sets[0].mid, sets[1].mid, sets[2].mid, ink];
  const title = (rows, tint) => {
    const m = new Mask(W2, H2), ts = rows.map((r) => letters(doc, r, 'jersey', 2)), lh = 24, y0 = Math.round(cy - (ts.length * lh - 4) / 2);
    ts.forEach((t, i) => setText(m, t, (w - t.w) / 2, y0 + i * lh + t.base));
    const p = new Pix(W2, H2), col = tint == null ? ink : tints[tint % tints.length];
    p.paint(m.grow(1).shift(2, 2).minus(m.grow(1)), alpha(ink, 0.4));
    p.paint(m.grow(1).minus(m), cream);
    p.paint(m, (x, y) => (!m.at(x, y - 1) ? mix(col, cream, 0.28) : col));
    return { cv: p.canvas(doc), x: 0, y: 0 };
  };
  // a shine along each bar in turn, now and then
  const fx = (ctx, t, ox, oy) => {
    const b = bars[Math.floor(t / 700) % 3], u = (t % 700) / 700 * (b.len + 40) - b.len / 2 - 20;
    if (t < 1200) return;
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    for (let i = 0; i < b.px.length; i += 3) { const du = b.px[i + 2] - u; if (du > -2 && du < 2) ctx.fillRect(ox + b.px[i], oy + b.px[i + 1], 1, 1); }
  };
  return { w: W2, h: H2, parts, title, fx, cy };
};

// ---- tiles (Pinterest's lit tiles: the figures on them, the title in white under them, all of it glowing on a
// television's lines)
TAKES.tiles = (env, room, { T, doc }) => {
  const d = env.data, w = room.w, paper = T('bd-paper'), dark = T('bd-ink');
  const red = ['red-hi', 'red', 'red-lo'].map((n) => T('bd-' + n)), org = ['orange-hi', 'orange', 'orange-lo'].map((n) => T('bd-' + n)), yel = ['yellow-hi', 'yellow', 'yellow-lo'].map((n) => T('bd-' + n));
  const between = (a, b) => a.map((c, i) => mix(c, b[i], 0.5));
  const pad = 6, gap = 3, side = w < 176 ? 48 : 50, cw = [side, 0, side]; cw[1] = w - 2 * pad - 2 * gap - cw[0] - cw[2];
  const short = room.h < 230, colH = short ? 98 : 111;
  const hs = short ? [[40, 55], [55, 40], [46, 49]] : [[46, 62], [62, 46], [52, 56]];
  const tones = [[red, between(red, org)], [org, between(org, yel)], [between(org, yel), yel]];
  const cells = [
    [[two(d.cleared), 'STAGES'], ['+' + d.pays, 'SEC A STAGE']],
    [[String(Math.max(0, Math.ceil(d.time))).padStart(3, '0'), 'TIME LEFT'], [mmss(d.played), 'PLAYED']],
    [[two(d.loop + 1), 'LOOP', 3], [two(d.next), 'STAGE', 2, true]],
  ];
  const yT = pad + colH + 10, H = yT + 50 + 16, W2 = w, H2 = H + 4, parts = [];
  // under it all, every tile unlit
  const base = new Pix(W2, H2), tiles = [];
  let x = pad;
  for (let c = 0; c < 3; c++) {
    let y = pad;
    for (let r = 0; r < 2; r++) {
      const th = hs[c][r], tw = cw[c], m = rrect(new Mask(W2, H2), x, y, tw, th, 4), tone = tones[c][r];
      base.paint(m, (px, py) => ramp([mix(tone[2], dark, 0.75), mix(tone[2], dark, 0.86)], (py - y) / th, px, py));
      tiles.push({ m, x, y, w: tw, h: th, tone, cell: cells[c][r] });
      y += th + gap;
    }
    x += cw[c] + gap;
  }
  parts.push({ cv: base.scan().canvas(doc), x: 0, y: 0, at: -1, under: true });
  // each tile lit: its glow, its colour going deeper down it, a light line along its top; its figure counted up
  const order = [0, 2, 4, 1, 3, 5];
  order.forEach((ti, n) => {
    const tl = tiles[ti], p = new Pix(W2, H2), [hi, mid, lo] = tl.tone;
    p.glow(tl.m, mid, [0.5, 0.3, 0.16, 0.07]);
    p.paint(tl.m, (px, py) => { const v = (py - tl.y) / tl.h; return !tl.m.at(px, py - 1) || !tl.m.at(px, py - 2) && v < 0.1 ? mix(hi, paper, 0.5) : ramp([hi, mid, mid, lo], v, px, py); });
    p.scan(0.86);
    const at = n * 110;
    parts.push({ cv: p.canvas(doc), x: 0, y: 0, at, how: 'flick', under: true });
    const [fig, lab, k = 2, arrow] = tl.cell, labs = wrap(doc, env.say(lab), 'silk', 1, tl.w - 6);
    const figAt = (txt) => {
      const q = new Pix(W2, H2), fm = new Mask(W2, H2), ft = letters(doc, txt, 'block', k, -1), lh = 7, bh = k * 5 + 4 + labs.length * lh;
      const fy = tl.y + Math.round((tl.h - bh) / 2) + k * 5, aw = arrow ? 7 : 0;
      setText(fm, ft, tl.x + (tl.w - ft.w - aw) / 2, fy);
      if (arrow) tri(fm, tl.x + (tl.w + ft.w - aw) / 2 + 3, fy - 8, 7);
      q.paint(fm.shift(1, 1), lo); q.paint(fm, paper);
      const lm = new Mask(W2, H2); labs.forEach((l, i) => { const lt = letters(doc, l, 'silk', 1); setText(lm, lt, tl.x + (tl.w - lt.w) / 2, fy + 4 + 5 + i * lh); });
      q.paint(lm, mix(paper, hi, 0.35));
      return q.canvas(doc);
    };
    // counting: the figure's digits rolling up to it
    const target = fig, num = parseInt(fig.replace(/\D/g, ''), 10) || 0, isClock = fig.includes(':'), plus = fig[0] === '+';
    const cache = new Map(), val = (u) => {
      const f = Math.min(1, u / 520), v = Math.round(num * (1 - Math.pow(1 - f, 2)));
      const txt = f >= 1 ? target : isClock ? mmss(Math.round(d.played * (1 - Math.pow(1 - f, 2)))) : plus ? '+' + v : String(v).padStart(fig.replace(/\D/g, '').length, '0');
      if (!cache.has(txt)) cache.set(txt, figAt(txt)); return cache.get(txt);
    };
    parts.push({ dyn: val, x: 0, y: 0, at: at + 120 });
  });
  // the title: white, a shade warmer down it, glowing the tiles' orange
  const title = (rows, tint) => {
    const m = new Mask(W2, H2), ts = rows.map((r) => letters(doc, r, 'jersey', 2)), lh = 24;
    ts.forEach((t, i) => setText(m, t, (w - t.w) / 2, yT + i * lh + t.base));
    const p = new Pix(W2, H2), glowC = tint == null ? org[1] : [red[1], org[1], yel[1]][tint % 3];
    p.glow(m, glowC, [0.55, 0.32, 0.16, 0.07]);
    p.paint(m, (x, y) => ramp([paper, paper, mix(paper, yel[0], 0.6)], (y - yT) % lh / 20, x, y));
    return { cv: p.scan(0.88).canvas(doc), x: 0, y: 0 };
  };
  // the line under: the call, in the cursive
  const tag = new Mask(W2, H2), tt = letters(doc, env.lower('loop {n} clear!', { n: two(d.loop) }), 'script', 1);
  setText(tag, tt, (w - tt.w) / 2, yT + 48 + 9);
  parts.push({ cv: new Pix(W2, H2).paint(tag, org[0]).canvas(doc), x: 0, y: 0, at: 820, how: 'wipe' });
  // a light going round the tiles, and the television's bright line rolling down
  const fx = (ctx, t, ox, oy) => {
    if (t < 1300) return;
    const tl = tiles[order[Math.floor(t / 160) % 6]];
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    tl.m.each((px, py) => { if (!tl.m.at(px - 1, py) || !tl.m.at(px + 1, py) || !tl.m.at(px, py - 1) || !tl.m.at(px, py + 1)) ctx.fillRect(ox + px, oy + py, 1, 1); });
    const ry = Math.floor((t / 18) % (H + 30)) - 15;
    ctx.save(); ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = 'rgba(255,240,220,0.09)'; ctx.fillRect(ox, oy + ry, W2, 8); ctx.restore();
  };
  return { w: W2, h: H2, parts, title, fx, cy: yT + 22 };
};

// ---- stack (GTA VI: the words stacked, stepping right, a colour each, beside the giant loop number outlined in
// their three colours, speed lines cut into it; a television's lines and colour fringes)
TAKES.stack = (env, room, { T, doc }) => {
  const d = env.data, w = room.w, cols = [T('bd-violet'), T('bd-magenta'), T('bd-sun')], paper = T('bd-paper');
  const rows3 = (rows) => { const r = rows.slice(); const i = r.findIndex((s) => s.includes('-') && s.indexOf('-') < s.length - 1); if (i >= 0) { const s = r[i], k = s.indexOf('-') + 1; r.splice(i, 1, s.slice(0, k), s.slice(k)); } return r.slice(0, 3); };
  const target = rows3(env.rows), lh = 22, step = 12, yS = 14;
  const rowW = target.map((r, i) => i * step + letters(doc, r, 'jersey', 2).w);
  const ln = String(d.loop + 1), cells = letters(doc, ln, 'block', 1, -1);
  // the giant number beside all three rows, or beside the two short ones under the first, whichever lets it be bigger
  const fitK = (left, rowsH) => Math.max(4, Math.min(12, Math.floor((w - left - 8 - 6) / cells.w), Math.floor((rowsH - 6) / cells.h)));
  const kA = fitK(Math.max(...rowW), 3 * lh), kB = fitK(Math.max(...rowW.slice(1)), 2 * lh), useB = kB > kA;
  const k = useB ? kB : kA, lineW = useB ? Math.max(...rowW.slice(1)) : Math.max(...rowW);
  const gm = giant(doc, ln, k), ex = Math.min(w - gm.w - 4, lineW + 8), ey = yS + (useB ? lh : 0) + Math.round(((useB ? 2 : 3) * lh - 2 - gm.h) / 2) + 1;
  const stripRow = figRow(doc, env.say, [[two(d.cleared), 'STAGES'], [String(Math.max(0, Math.ceil(d.time))).padStart(3, '0'), 'TIME LEFT'], [mmss(d.played), 'PLAYED']], w, 10);
  const stripExtra = (stripRow.lines - 1) * 7, H = yS + 3 * lh + 12 + 40 + stripExtra, W2 = w, H2 = H + 4, parts = [];
  // the emblem: white, speed lines cut into its left, a dark pixel round it, then its line in the three colours
  const em = new Mask(W2, H2).put(gm, ex, ey), cut = new Mask(W2, H2);
  for (let y = ey + 2; y < ey + gm.h - 1; y += 3) { const len = Math.round(gm.w * (0.25 + 0.35 * Math.abs(Math.sin(y * 0.7)))); for (let x = ex; x < ex + len; x++) cut.on(x, y); }
  const fill = em.minus(cut), ring = em.grow(3).minus(em.grow(1)), ep = new Pix(W2, H2);
  const band = (y) => cols[Math.max(0, Math.min(2, Math.floor((y - ey) / (gm.h / 3))))];
  ep.glow(em.grow(3), (x, y) => band(y), [0.3, 0.14, 0.06]);
  ep.paint(ring, (x, y) => band(y));
  ep.paint(fill, (x, y) => ramp([paper, paper, mix(paper, cols[2], 0.25)], (y - ey) / gm.h, x, y));
  const eLab = letters(doc, env.say('LOOP'), 'block', 1), elm = new Mask(W2, H2); setText(elm, eLab, ex + (gm.w - eLab.w) / 2, ey + gm.h + 10);
  ep.paint(elm, cols[2]);
  parts.push({ cv: fringe(ep, W2, H2, doc), x: 0, y: 0, at: 0, how: 'pop', ox: ex + gm.w / 2, oy: ey + gm.h / 2, flash: true });
  // the call over it all, white with a fringe
  const call = new Mask(W2, H2); setText(call, letters(doc, env.say('LOOP {n} CLEAR!', { n: two(d.loop) }), 'block', 1), 0, 6);
  parts.push({ cv: fringe(new Pix(W2, H2).paint(call, paper), W2, H2, doc), x: 0, y: 0, at: -1 });
  // the figures on a strip: a line in the violet, three cells, the pay and the next stage under them
  const y0 = yS + 3 * lh + 12, sp = new Pix(W2, H2), line = new Mask(W2, H2);
  for (let x = 0; x < w; x++) line.on(x, y0);
  sp.paint(line, (x) => cols[Math.min(2, Math.floor(x / (w / 3)))]);
  let xc = 0;
  stripRow.cells.forEach((q, i) => {
    const m = new Mask(W2, H2), lm = new Mask(W2, H2);
    if (i) for (let y = y0 + 4; y < y0 + 24 + stripExtra; y++) sp.px(xc - Math.ceil(stripRow.gap / 2), y, alpha(cols[i], 0.6));
    setText(m, q.ft, xc, y0 + 15); q.lts.forEach((lt, j) => setText(lm, lt, xc, y0 + 23 + j * 7));
    sp.paint(m, paper); sp.paint(lm, cols[i]);
    xc += q.w + stripRow.gap;
  });
  parts.push({ cv: fringe(sp.scan(0.8), W2, H2, doc), x: 0, y: 0, at: 300, how: 'wipe' });
  const np = new Pix(W2, H2), pm = new Mask(W2, H2), nm = new Mask(W2, H2), yN = y0 + 36 + stripExtra;
  setText(pm, letters(doc, '+' + d.pays + ' ' + env.say('SEC A STAGE'), 'silk', 1), 0, yN);
  const nt = letters(doc, env.say('STAGE {n}', { n: two(d.next) }), 'block', 1); setText(nm, nt, w - nt.w, yN); tri(nm, w - nt.w - 8, yN - 5, 5);
  np.paint(pm, cols[2]); np.paint(nm, cols[1]);
  parts.push({ cv: fringe(np, W2, H2, doc), x: 0, y: 0, at: 520, how: 'wipe' });
  // the title: each row its colour (the three going round while it is mixed), stepping right
  const title = (rows, tint) => {
    const p = new Pix(W2, H2), rs = rows3(rows);
    rs.forEach((r, i) => {
      const m = new Mask(W2, H2), t = letters(doc, r, 'jersey', 2), c = cols[(i + (tint == null ? 0 : tint)) % 3], y = yS + i * lh;
      setText(m, t, i * step, y + t.base);
      p.glow(m, c, [0.28, 0.12]);
      p.paint(m, (x, yy) => ramp([mix(c, paper, 0.35), c, c, mix(c, [0, 0, 0, 255], 0.25)], (yy - y) / 20, x, yy));
    });
    return { cv: fringe(p.scan(0.8), W2, H2, doc), x: 0, y: 0 };
  };
  // the speed lines running, the bright line rolling, now and then the picture tearing for a moment
  const fx = (ctx, t, ox, oy) => {
    if (t < 700) return;
    const s = Math.floor(t / 60) % 3;
    ctx.fillStyle = 'rgba(0,0,0,0.85)';
    for (let y = ey + 2 + s; y < ey + gm.h - 1; y += 3) { const len = Math.round(gm.w * (0.2 + 0.4 * Math.abs(Math.sin((y - s) * 0.7 + t / 400)))); ctx.fillRect(ox + ex, oy + y, len, 1); }
    ctx.save(); ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(ox, oy + Math.floor((t / 16) % (H + 20)) - 10, W2, 6); ctx.restore();
    if (t % 1400 < 70) { const ty = oy + yS + Math.floor((t / 70) % 3) * lh + 6, img = ctx.getImageData(ox, ty, W2, 8); ctx.clearRect(ox, ty, W2, 8); ctx.putImageData(img, ox + 3, ty); }
  };
  return { w: W2, h: H2, parts, title, fx, cy: yS + 33 };
};
// colour fringes: a red copy a pixel to the left and a blue one a pixel to the right, faint, under the picture
function fringe(p, w, h, doc) {
  const q = new Pix(w, h), d = p.d;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (d[i + 3] > 200) { q.px(x - 1, y, [255, 40, 90, 255], 0.35); q.px(x + 1, y, [40, 120, 255, 255], 0.35); } }
  for (let i = 0; i < w * h; i++) if (d[i * 4 + 3]) q.px(i % w, (i / w) | 0, [d[i * 4], d[i * 4 + 1], d[i * 4 + 2], d[i * 4 + 3]]);
  return q.canvas(doc);
}

// ---- marquee (the motel sign, in the finer pixels: a corrugated cabinet ringed in a pink tube, the call on a
// crooked plaque, the title in its bands, LOOP 02 in double-line tube letters, boxes of their own colours, a pole of
// bulbs running down to an arrow)
TAKES.marquee = (env, room, { T, doc }) => {
  const d = env.data, poleW = 14, w = room.w, cw = w - poleW - 4;
  const pink = T('neon-pink'), cyan = T('neon-cyan'), lime = T('neon-lime'), orange = T('neon-orange'), gold = T('gold'), paper = T('bd-paper');
  const metal = T('bd-metal'), metal2 = T('bd-metal-2'), rib = T('bd-rib'), panel = T('neon-panel'), ink = T('bd-ink');
  const hot = [1, 2, 3, 4].map((i) => T('hot-' + i)), short = room.h < 230;
  const yC = 8, cH = 62, yL = yC + cH - 8, lH = 26, yB = yL + lH + 4, bH = 34, yF = yB + 2 * (bH + 3), fH = 36, H = yF + fH;
  const W2 = w, H2 = H + 6, parts = [];
  // a tube: a white core where the shape is, its colour a pixel round it, a glow beyond
  const tube = (p, m, c, core = true) => { p.glow(m.grow(1), c, [0.45, 0.22, 0.09]); p.paint(m.grow(1).minus(m), c); p.paint(m, core ? mix(c, paper, 0.75) : c); };
  // the cabinet: corrugated, lit from the top, its edge a pink tube
  const cab = rrect(new Mask(W2, H2), 2, yC, cw - 4, cH, 6), cp = new Pix(W2, H2);
  cp.paint(cab.shift(2, 3).minus(cab), alpha(ink, 0.5));
  cp.paint(cab, (x, y) => { const g = ramp([mix(metal, paper, 0.1), metal, metal2], (y - yC) / cH, x, y); return x % 5 === 0 ? mix(g, rib, 0.55) : x % 5 === 1 ? mix(g, metal2, 0.5) : g; });
  tube(cp, cab.shrink().shrink().minus(cab.shrink().shrink().shrink()), pink);
  parts.push({ cv: cp.canvas(doc), x: 0, y: 0, at: -1, under: true });
  // the plaque, hung crooked: a pixel up every eight
  const ptxt = letters(doc, env.say('LOOP {n} CLEAR!', { n: two(d.loop) }), 'block', 1), pw = ptxt.w + 10, ph = 11;
  const flat = new Pix(pw + 4, ph + 4), fm = rrect(new Mask(pw + 4, ph + 4), 2, 2, pw, ph, 2);
  flat.paint(fm, panel); tube(flat, fm.minus(fm.shrink()), orange, false);
  const fl = new Mask(pw + 4, ph + 4); setText(fl, ptxt, 7, 2 + 8); flat.paint(fl, gold);
  const pl = new Pix(W2, H2);
  for (let y = 0; y < flat.h; y++) for (let x = 0; x < flat.w; x++) { const i = (y * flat.w + x) * 4; if (flat.d[i + 3]) pl.px(6 + x, y + Math.floor((flat.w - 1) / 8) - Math.floor(x / 8), [flat.d[i], flat.d[i + 1], flat.d[i + 2], flat.d[i + 3]]); }
  parts.push({ cv: pl.canvas(doc), x: 0, y: 0, at: -1 });
  // LOOP 02 in double-line letters, on a capsule ringed in an orange tube
  const ltxt = env.say('LOOP {n}', { n: two(d.loop + 1) }), lt3 = letters(doc, ltxt, 'block', 3, -1), lt = lt3.w + 20 <= cw - 8 ? lt3 : letters(doc, ltxt, 'block', 2, -1), capW = Math.min(cw - 8, lt.w + 20), capX = Math.round((cw - capW) / 2);
  const cap = rrect(new Mask(W2, H2), capX, yL, capW, lH, 8), lp = new Pix(W2, H2);
  lp.paint(cap, panel); tube(lp, cap.minus(cap.shrink()), orange, false);
  const lm = new Mask(W2, H2); setText(lm, lt, (cw - lt.w) / 2, yL + Math.round((lH - lt.h) / 2) + lt.base);
  tube(lp, lm.minus(lm.shrink()), cyan);
  parts.push({ cv: lp.canvas(doc), x: 0, y: 0, at: 0, how: 'flick' });
  // the boxes: a narrow and a wide above, two halves below; each its word at the top left, its figure at the bottom
  // right (the time in bulbs)
  const nW = Math.round((cw - 3) * 0.4), wW = cw - 3 - nW, hW = Math.floor((cw - 3) / 2);
  const boxes = [
    { x: 0, y: yB, w: nW, c: pink, fig: two(d.cleared), lab: env.say('STAGES') },
    { x: nW + 3, y: yB, w: wW, c: lime, bulbs: String(Math.max(0, Math.ceil(d.time))).padStart(3, '0'), lab: env.lower('time left'), script: true },
    { x: 0, y: yB + bH + 3, w: hW, c: gold, fig: mmss(d.played), lab: env.lower('played'), script: true },
    { x: hW + 3, y: yB + bH + 3, w: cw - 3 - hW, c: orange, fig: '+' + d.pays, lab: env.say('SEC A STAGE') },
  ];
  boxes.forEach((b, i) => {
    const m = rrect(new Mask(W2, H2), b.x + 1, b.y, b.w - 2, bH, 4), p = new Pix(W2, H2);
    p.paint(m, panel); tube(p, m.minus(m.shrink()), b.c, false);
    const lab = letters(doc, b.lab, b.script ? 'script' : 'silk', 1), lm2 = new Mask(W2, H2);
    setText(lm2, lab, b.x + 6, b.y + (b.script ? 11 : 9)); p.paint(lm2, b.c);
    if (b.bulbs) {
      const g = letters(doc, b.bulbs, 'block', 1, -1), bx = b.x + b.w - 6 - g.w * 3, by = b.y + bH - 3 - g.h * 3;
      for (let y = -1; y <= g.h; y++) for (let x = -1; x <= g.w; x++) {
        const cx = bx + x * 3 + 1, cy = by + y * 3 + 1;
        if (g.at(x, y)) { p.px(cx, cy, paper); p.px(cx - 1, cy, b.c); p.px(cx + 1, cy, b.c); p.px(cx, cy - 1, b.c); p.px(cx, cy + 1, b.c); p.px(cx - 1, cy - 1, b.c, 0.4); p.px(cx + 1, cy + 1, b.c, 0.4); }
        else p.px(cx, cy, alpha(paper, 0.16));
      }
    } else {
      const ft = b.script ? letters(doc, b.fig, 'block', 2, -1) : letters(doc, b.fig, 'jersey', 2, -1), fm2 = new Mask(W2, H2);
      setText(fm2, ft, b.x + b.w - 6 - ft.w, b.y + bH - (b.script ? 5 : 3));
      p.paint(fm2.shift(1, 1), mix(b.c, ink, 0.6));
      const fb = fm2.box();
      p.paint(fm2, (x, y) => ramp([paper, mix(b.c, paper, 0.4), b.c, mix(b.c, ink, 0.3)], (y - fb.y) / fb.h, x, y));
    }
    parts.push({ cv: p.canvas(doc), x: 0, y: 0, at: 150 + i * 130, how: 'flick' });
  });
  // the foot: next up… in the cursive, the next stage in tube letters, an arrow
  const fm3 = rrect(new Mask(W2, H2), 1, yF, cw - 2, fH, 5), fp = new Pix(W2, H2);
  fp.paint(fm3, panel); tube(fp, fm3.minus(fm3.shrink()), pink, false);
  const nu = letters(doc, env.lower('next up…'), 'script', 1), st = letters(doc, env.say('STAGE {n}', { n: two(d.next) }), 'block', 2, -1);
  const nm = new Mask(W2, H2); setText(nm, nu, 7, yF + 11); fp.paint(nm.shift(1, 1), mix(pink, ink, 0.5)); fp.paint(nm, paper);
  const sx = Math.round((cw - st.w - 14) / 2), sm = new Mask(W2, H2); setText(sm, st, sx, yF + fH - 6); tube(fp, sm, pink);
  parts.push({ cv: fp.canvas(doc), x: 0, y: 0, at: 150 + 4 * 130, how: 'flick' });
  const am = tri(new Mask(W2, H2), sx + st.w + 5, yF + fH - 15, 9);
  parts.push({ cv: new Pix(W2, H2).paint(am, gold).canvas(doc), x: 0, y: 0, at: 900, blink: 300 });
  // the pole: an orange tube down the side, a row of bulbs in it, its arrow at the foot
  const pX = cw + 1, pole = new Mask(W2, H2); for (let y = yB; y < H - 8; y++) for (let x = pX + 3; x < pX + poleW - 3; x++) pole.on(x, y);
  const head = new Mask(W2, H2); for (let j = 0; j < 8; j++) for (let x = pX + j; x < pX + poleW - j; x++) head.on(x, H - 8 + j);
  const pp = new Pix(W2, H2); pp.paint(pole.or(head), panel); tube(pp, pole.or(head).minus(pole.or(head).shrink()), orange, false);
  const bulbs = []; for (let y = yB + 5; y < H - 12; y += 5) bulbs.push(y);
  bulbs.forEach((y) => { const cx = pX + Math.floor(poleW / 2); pp.px(cx, y, alpha(gold, 0.35)); });
  parts.push({ cv: pp.canvas(doc), x: 0, y: 0, at: 150 + 5 * 130, how: 'flick' });
  // the title: in its bands, a pink tube round it
  const title = (rows, tint) => {
    const m = new Mask(W2, H2), ts = rows.map((r) => letters(doc, r, 'jersey', 2)), lh = 23, y0 = yC + Math.round((cH - (ts.length * lh - 3)) / 2);
    ts.forEach((t, i) => setText(m, t, (cw - t.w) / 2, y0 + i * lh + t.base));
    const p = new Pix(W2, H2), sets = [hot, [T('chrome-1'), T('chrome-2'), T('chrome-3'), T('chrome-4')], [T('gilt-1'), T('gilt-2'), T('gilt-3'), T('gilt-4')], [T('mint-1'), T('mint-2'), T('mint-3'), T('mint-4')]];
    const b = tint == null ? hot : sets[tint % sets.length];
    const tc = tint == null ? pink : b[2], o1 = m.grow(1), o2 = o1.grow(1);
    p.glow(o2, tc, [0.4, 0.18, 0.07]); p.paint(o2.minus(o1), tc); p.paint(o1.minus(m), ink); p.paint(o2.shift(1, 2).minus(o2), alpha(ink, 0.6));
    p.paint(m, (x, y) => { const v = ((y - y0) % lh) / 20; return ramp([b[0], b[0], b[1], b[2], b[3]], v, x, y); });
    return { cv: p.canvas(doc), x: 0, y: 0 };
  };
  // the bulbs running down the pole, white every third, gold between
  const fx = (ctx, t, ox, oy) => {
    if (t < 900) return;
    const s = Math.floor(t / 110) % 3, cx = ox + pX + Math.floor(poleW / 2);
    bulbs.forEach((y, i) => {
      const on = (i + 3 - s) % 3 === 0;
      ctx.fillStyle = on ? 'rgba(255,250,235,1)' : 'rgba(255,200,60,0.9)'; ctx.fillRect(cx, oy + y, 1, 1);
      ctx.fillStyle = on ? 'rgba(255,220,120,0.8)' : 'rgba(255,170,30,0.45)'; ctx.fillRect(cx - 1, oy + y, 1, 1); ctx.fillRect(cx + 1, oy + y, 1, 1); ctx.fillRect(cx, oy + y - 1, 1, 1); ctx.fillRect(cx, oy + y + 1, 1, 1);
    });
  };
  return { w: W2, h: H2, parts, title, fx, cy: yC + cH / 2 };
};

// ---- card (Marcos, 6 Dec, of the four: "Adidas one is closest, but still too shaky"; before it, "make the start but
// with better quality the text, and more information… 32 bits"): the stripes take again at a point to the pixel, so
// its words come out two and three times the size, with five rows of figures under the bars. Nothing shakes: the
// plate stands still, the bars are there from the start, the title stamps once, the figures count up. Its colours go
// in clean steps (no dither), as a 32-bit game's hi-colour screens do.
TAKES.card = (env, room, { T, doc }) => {
  const d = env.data, w = room.w, pad = 16;
  const cream = T('bd-cream'), cream2 = T('bd-cream-2'), ink = T('bd-ink'), ink2 = T('bd-ink-2'), paper = T('bd-paper');
  const sets = ['red', 'orange', 'yellow'].map((c) => ({ hi: T('bd-' + c + '-hi'), mid: T('bd-' + c), lo: T('bd-' + c + '-lo') }));
  const rim = mix(ink2, cream, 0.3), dots = mix(cream, ink2, 0.45), rule = mix(cream, ink2, 0.28);
  const per = d.played / Math.max(1, d.cleared), left = Math.max(0, Math.ceil(d.time));
  let rows = [
    { lab: 'STAGES', at: (f) => two(Math.round(d.cleared * f)) },
    { lab: 'TIME LEFT', at: (f) => String(Math.round(left * f)).padStart(3, '0') },
    { lab: 'PLAYED', at: (f) => mmss(d.played * f) },
    { lab: 'PER STAGE', at: (f) => mmss(per * f) },
    { lab: 'SEC A STAGE', at: (f) => '+' + Math.round(d.pays * f) },
  ];
  // the plate's parts, top down: the call and its rule, the bars with the title, the rows, the ink foot
  const HEAD = 52, RH = 38, FOOT = 46, rest = (n) => HEAD + 6 + n * RH + 12 + FOOT + 6;
  let HH = room.h - rest(rows.length);
  if (HH < 170) { rows = rows.filter((r) => r.lab !== 'PER STAGE'); HH = room.h - rest(rows.length); }
  HH = Math.max(140, Math.min(240, HH));
  const H = HEAD + HH + 6 + rows.length * RH + 12 + FOOT, W2 = w + 6, H2 = H + 6, cy = HEAD + HH / 2, parts = [];
  // ink letters: their top and left edges a pixel lighter (a bevel on every pixel of the face)
  const face = (p, m, body, lite) => p.paint(m, (x, y) => (!m.at(x, y - 1) || !m.at(x - 1, y) ? lite : body));
  // three bars on the slant, touching but for two pixels of cream, staggered along their length
  const band = (s, v) => (v < 0.22 ? s.hi : v < 0.68 ? s.mid : s.lo);
  function bars(into, cx, cy0, th, L, along, gloss, clip) {
    const n = [Math.SQRT1_2, Math.SQRT1_2], dir = [Math.SQRT1_2, -Math.SQRT1_2], out = [];
    sets.forEach((s, i) => {
      const o = (i - 1) * (th + 2), c = [cx + n[0] * o + dir[0] * along[i], cy0 + n[1] * o + dir[1] * along[i]];
      let m = slantBar(new Mask(W2, H2), c[0], c[1], L[i], th); if (clip) m = m.and(clip);
      if (gloss) into.paint(m.shift(4, 4).minus(m).and(clip || m.shift(4, 4)), alpha(ink, 0.2));
      m.each((x, y) => {
        const v = ((x + 0.5 - c[0]) + (y + 0.5 - c[1])) / Math.SQRT2 / th + 0.5, u = ((x + 0.5 - c[0]) - (y + 0.5 - c[1])) / Math.SQRT2;
        const ul = !m.at(x - 1, y) || !m.at(x, y - 1), lr = !m.at(x + 1, y) || !m.at(x, y + 1);
        let col = ul ? mix(s.hi, paper, 0.45) : lr ? mix(s.lo, ink, 0.25) : band(s, v);
        if (gloss && v > 0.1 && v < 0.17 && u > -L[i] / 2 + 8 && u < -L[i] / 2 + L[i] * 0.42) col = mix(s.hi, paper, 0.6);
        into.px(x, y, col);
      });
      const px = []; m.each((x, y) => px.push(x, y, ((x + 0.5 - c[0]) - (y + 0.5 - c[1])) / Math.SQRT2));
      out.push({ px, len: L[i] });
    });
    return out;
  }
  // the plate: its shadow, two pixels of ink, cream with a line of paper along its top
  const outer = rrect(new Mask(W2, H2), 0, 0, w, H, 14), inner = rrect(new Mask(W2, H2), 2, 2, w - 4, H - 4, 12);
  const base = new Pix(W2, H2);
  base.paint(outer.shift(4, 4).minus(outer), alpha(ink, 0.45));
  base.paint(outer.minus(inner), ink);
  base.paint(inner, (x, y) => (!inner.at(x, y - 1) ? paper : cream));
  // the call, and the three bars again, small, at the other end of its line; a rule under them
  const call = letters(doc, env.say('LOOP {n} CLEAR!', { n: two(d.loop) }), 'jersey', 2), cm = new Mask(W2, H2);
  setText(cm, call, pad, 36); face(base, cm, ink, rim);
  if (pad + call.w + 12 < w - pad - 44) bars(base, w - pad - 22, 26, 6, [16, 22, 16], [2, -1, 1], false, null);
  for (const y0 of [HEAD - 8, HEAD + HH]) for (let y = y0; y < y0 + 2; y++) for (let x = pad; x < w - pad; x++) base.px(x, y, ink);
  // the rows: a dash of a bar's colour, the word, a dotted leader, the figure (drawn as it counts, below)
  const yR = HEAD + HH + 4, vals = [];
  rows.forEach((r, i) => {
    const y = yR + i * RH, mid = y + RH / 2, s = sets[i % 3];
    if (i) for (let x = pad; x < w - pad; x++) base.px(x, y, rule);
    const dm = slantBar(new Mask(W2, H2), pad + 6, mid, 20, 7);
    dm.each((x, yy) => base.px(x, yy, !dm.at(x - 1, yy) || !dm.at(x, yy - 1) ? s.hi : s.mid));
    const lab = letters(doc, env.say(r.lab), 'jersey', 2), lm = new Mask(W2, H2), lx = pad + 20;
    setText(lm, lab, lx, mid + 10); face(base, lm, ink, rim);
    const end = r.at(1);
    let k = 3; if (lx + lab.w + 16 + letters(doc, end, 'jersey', 3).w > w - pad) k = 2;
    const vw = letters(doc, end, 'jersey', k).w;
    for (let x = lx + lab.w + 8; x < w - pad - vw - 10; x += 6) { base.px(x, mid + 7, dots); base.px(x + 1, mid + 7, dots); base.px(x, mid + 8, dots); base.px(x + 1, mid + 8, dots); }
    vals.push({ r, k, s, base: mid + 5 * k, at: 300 + i * 150 });
  });
  // the foot: a band of ink across the plate's bottom, the next loop in cream, the next stage in yellow behind an arrow
  const yF = H - FOOT, foot = new Mask(W2, H2); for (let y = yF; y < H; y++) for (let x = 0; x < w; x++) foot.on(x, y);
  const fm = foot.and(inner); base.paint(fm, (x, y) => (y === yF ? ink2 : ink));
  // (on a narrow screen its letters closer, then the arrow left out)
  const foot2 = (tk) => [letters(doc, env.say('LOOP {n}', { n: two(d.loop + 1) }), 'jersey', 2, tk), letters(doc, env.say('STAGE {n}', { n: two(d.next) }), 'jersey', 2, tk)];
  let [lp, nx] = foot2(0); if (lp.w + nx.w + 40 > w - 2 * pad) [lp, nx] = foot2(-1);
  const arrow = lp.w + nx.w + 40 <= w - 2 * pad, lpm = new Mask(W2, H2), nxm = new Mask(W2, H2), nX = w - pad - nx.w;
  setText(lpm, lp, pad, yF + FOOT / 2 + 10); face(base, lpm, cream, paper);
  setText(nxm, nx, nX, yF + FOOT / 2 + 10); face(base, nxm, sets[2].mid, sets[2].hi);
  parts.push({ cv: base.canvas(doc), x: 0, y: 0, at: -1, under: true });
  const am = tri(new Mask(W2, H2), nX - 16, Math.round(yF + FOOT / 2 - 7), 15);
  if (arrow) parts.push({ cv: new Pix(W2, H2).paint(am, sets[2].mid).canvas(doc), x: 0, y: 0, at: 400, blink: 420 });
  // the hero's bars, big: running past the two rules, cut by them
  const th = Math.round(HH * 0.2), Lmax = Math.round((HH + 24) * Math.SQRT2 - th), win = new Mask(W2, H2);
  for (let y = HEAD - 6; y < HEAD + HH; y++) for (let x = 2; x < w - 2; x++) win.on(x, y);
  const hero = new Pix(W2, H2), lit = bars(hero, w / 2, cy, th, [Lmax * 0.84, Lmax, Lmax * 0.84].map(Math.round), [0.4 * th, -0.18 * th, 0.3 * th], true, win.and(inner));
  parts.push({ cv: hero.canvas(doc), x: 0, y: 0, at: -1, under: true });
  // the figures, counting up a row at a time once the title is in
  const sprites = new Map();
  const figure = (text, k, s) => {
    const key = text + '|' + k + '|' + s.mid; let sp = sprites.get(key); if (sp) return sp;
    const t = letters(doc, text, 'jersey', k), p = new Pix(t.w + 4, t.h + 4), m = new Mask(p.w, p.h).put(t, 0, 0);
    p.paint(m.shift(2, 2).minus(m), s.mid); face(p, m, ink, rim);
    sp = { cv: p.canvas(doc), w: t.w, base: t.base }; sprites.set(key, sp); return sp;
  };
  const ease = (f) => 1 - (1 - f) * (1 - f) * (1 - f);
  for (const v of vals) parts.push({ at: v.at, dyn: (u) => { const sp = figure(v.r.at(ease(Math.min(1, u / 560))), v.k, v.s); return { cv: sp.cv, x: w - pad - sp.w, y: v.base - sp.base }; } });
  // the title: ink, the bevel, two pixels of paper round it (cut out of the bars), a hard shadow; its flash is that
  // cut-out in paper, for the stamp
  const K = [5, 4, 3].find((k) => Math.max(...env.rows.map((r) => letters(doc, r, 'jersey', k).w)) * 1.04 <= w - 2 * pad && env.rows.length * 12 * k + 8 <= HH - 16) || 3;
  // (each letter in the slot of the title's own letter there, so the mix-up never runs wider than the title)
  const lh = 12 * K, y0 = Math.round(cy - (env.rows.length * lh - 2 * K) / 2);
  const places = env.rows.map((r) => { const t = letters(doc, r, 'jersey', K); return { x0: Math.round((w - t.w) / 2) - t.ox, at: slots(doc, r, 'jersey', K) }; });
  const title = (rws) => {
    const m = new Mask(W2, H2);
    rws.forEach((r, i) => [...r].forEach((ch, j) => {
      const q = places[i] && places[i].at[j]; if (!q || ch === ' ') return;
      const t = letters(doc, ch, 'jersey', K), a = slots(doc, ch, 'jersey', K)[0].a;
      setText(m, t, places[i].x0 + q.x + Math.round((q.a - a) / 2) + t.ox, y0 + i * lh + 10 * K);
    }));
    const o = m.grow(2), p = new Pix(W2, H2);
    p.paint(o.shift(3, 3).minus(o), alpha(ink, 0.35)); p.paint(o.minus(m), paper); face(p, m, ink, rim);
    return { cv: p.canvas(doc), flash: new Pix(W2, H2).paint(o, paper).canvas(doc), x: 0, y: 0 };
  };
  // a shine down each bar in turn, slowly, once the figures are in
  const sh = 'rgba(' + paper.slice(0, 3).join(',') + ',0.5)';
  const fx = (ctx, t, ox, oy) => {
    if (t < 1400) return;
    const b = lit[Math.floor((t - 1400) / 1100) % 3], u = (((t - 1400) % 1100) / 1100) * (b.len + 40) - b.len / 2 - 20;
    ctx.fillStyle = sh;
    for (let i = 0; i < b.px.length; i += 3) { const du = b.px[i + 2] - u; if (du > -3 && du < 3) ctx.fillRect(ox + b.px[i], oy + b.px[i + 1], 1, 1); }
  };
  return { w: W2, h: H2, parts, title, fx, fxUnder: true, cy, ms: 3800, stamp: (ts) => (ts >= 0 && ts < 70 ? 1.08 : 1) };
};
TAKES.card.g = 1;

export const BADGES = Object.keys(TAKES);

// ======================================================================================================== the engine
/**
 * The badge `kind` for the screen W × H points (the HUD's panels ending at `top`), as one canvas in pixels of two
 * points. env: { doc, root (for the tokens), W, H, top, say, lower, rows (the title's rows), data, still }.
 * title(rows, tint) shows the title as rush-ui.js mixes it; slam() lands it and starts the parts; `ms` is how long
 * the badge runs after the slam.
 */
export function makeBadge(kind, env) {
  const { doc, root, W, H, top } = env, win = doc.defaultView || window, make = TAKES[kind] || TAKES.stripes, g = make.g || G;
  const gw = Math.ceil(W / g), gh = Math.ceil(H / g);
  const cv = doc.createElement('canvas'); cv.width = gw; cv.height = gh; cv.className = 'rush-badge';
  cv.style.width = gw * g + 'px'; cv.style.height = gh * g + 'px';
  const ctx = cv.getContext('2d', { willReadFrequently: true }); ctx.imageSmoothingEnabled = false;
  const css = win.getComputedStyle(root), T = (n) => rgb(css.getPropertyValue('--rush-' + n));
  const room = { w: Math.floor(Math.min(W - 32, 360) / g), h: Math.floor((H - top - 40) / g) };
  const take = make(env, room, { T, doc });
  const ox = Math.floor((gw - take.w) / 2), oy = Math.floor(top / g + Math.max(8, (gh - top / g - take.h) / 2));
  let titleNow = null, slamAt = null, raf = 0, stopped = false;
  const cacheT = new Map();
  const blit = (src, x, y, s = 1, sx, sy) => {
    if (s === 1) { ctx.drawImage(src, ox + x, oy + y); return; }
    const w = Math.max(1, Math.round(src.width * s)), h = Math.max(1, Math.round(src.height * s));
    ctx.drawImage(src, Math.round(ox + sx - (sx - x) * s), Math.round(oy + sy - (sy - y) * s), w, h);
  };
  const back = (f) => { const c = 1.9, u = f - 1; return 1 + (c + 1) * u * u * u + c * u * u; };
  function part(p, ts) {
    const at = p.at < 0 ? -Infinity : p.at;
    if (slamAt == null ? p.at >= 0 : ts < at) return;
    const u = p.at < 0 ? 1e9 : ts - at;
    let src = p.dyn ? p.dyn(u) : p.cv, x = p.x, y = p.y;
    if (src && !src.getContext) { x = src.x; y = src.y; src = src.cv; }       // a dyn part may say where it goes
    if (!src) return;
    if (p.blink && u > 0 && Math.floor(u / p.blink) % 2) return;
    switch (p.how) {
      case 'fade': ctx.globalAlpha = Math.min(1, u / 260); blit(src, x, y); ctx.globalAlpha = 1; break;
      case 'flick': if (u < 300 && [1, 0, 1, 1, 0, 0, 1, 0, 1][Math.floor(u / 34)] === 0) return; blit(src, p.x, p.y); break;
      case 'pop': { const s = u < 50 ? 0.5 : u < 100 ? 1.3 : u < 150 ? 0.9 : 1; blit(src, p.x, p.y, s, p.ox, p.oy);
        if (p.flash && u < 90) { ctx.save(); ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fillRect(0, 0, gw, gh); ctx.restore(); } break; }
      case 'slide': { const f = Math.min(1, Math.floor(u / 33) * 33 / 300), e = back(f); blit(src, Math.round(p.x + p.dx * (1 - e)), Math.round(p.y + p.dy * (1 - e))); break; }
      case 'wipe': { const ww = Math.min(src.width, Math.floor(u / 16) * 8); if (ww > 0) ctx.drawImage(src, 0, 0, ww, src.height, ox + p.x, oy + p.y, ww, src.height); break; }
      default: blit(src, x, y);
    }
  }
  function draw(now) {
    if (stopped) return;
    if (!cv.isConnected && raf) { stopped = true; return; }
    raf = win.requestAnimationFrame(draw);
    ctx.clearRect(0, 0, gw, gh);
    const ts = slamAt == null ? -1 : now - slamAt;
    for (const p of take.parts) if (p.under) part(p, ts);
    if (take.fxUnder && ts >= 0 && take.fx && !env.still) take.fx(ctx, ts, ox, oy);
    if (titleNow) {
      const s = take.stamp ? take.stamp(ts) : ts < 0 ? 1 : ts < 50 ? 1.6 : ts < 100 ? 1.25 : ts < 150 ? 0.92 : 1;
      const src = titleNow.flash && ts >= 0 && ts < 90 ? titleNow.flash : titleNow.cv;
      blit(src, titleNow.x, titleNow.y, s, take.w / 2, take.cy);
    }
    for (const p of take.parts) if (!p.under) part(p, ts);
    if (!take.fxUnder && ts >= 0 && take.fx && !env.still) take.fx(ctx, ts, ox, oy);
  }
  const badge = {
    el: cv,
    /** the title's middle, in points from the top (for the chips) */
    cy: (oy + take.cy) * g,
    ms: take.ms || 3600,
    title(rows, tint = null) {
      const key = rows.join('|') + '#' + tint;
      if (!cacheT.has(key)) { if (cacheT.size > 80) cacheT.clear(); cacheT.set(key, take.title(rows, tint)); }
      titleNow = cacheT.get(key);
      if (!raf) raf = win.requestAnimationFrame(draw);
    },
    slam(still = false) { slamAt = still ? -1e9 : (win.performance || Date).now(); if (!raf) raf = win.requestAnimationFrame(draw); },
    stop() { stopped = true; if (raf) win.cancelAnimationFrame(raf); },
  };
  return badge;
}

// the pieces, for the loop's screen (rush-loop.js)
export { Mask, Pix, letters, setText, slots, rrect, tri, rgb, mix, alpha, two, mmss };
