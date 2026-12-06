// The loop's end (ADVANCE RE-ROLL!, after stage 25) as a whole screen, cyberpunk at 32 bits (Marcos, 6 Dec, over a
// neon wireframe hologram, a CRT title, a cyberpunk data panel and a neon sign: "Let's go crazy, cyberpunk 32bits ui,
// that echoes the og titles but better quality, we could have a spinning hollow rubik cube"; then "Too much info. I
// just care about time left."). The room, the dots and the HUD go dark behind a screen of its own, drawn at a point to
// the pixel: the call and the title in the og titles' letters (Jersey in four sunset bands, slanted a pixel a row, a
// side line and its depth, glowing), a hollow 3×3 cube spinning as a hologram over its projector with a layer turning
// now and then, and one figure, the time left, big, in a frame, with CONTINUE under it (Marcos: "A tad smaller the
// cube so we got room for continue button"): the screen waits for it. Nothing shakes: the screen comes on as a tube
// does, the title's letters mix and it stamps once, the figure counts up, the key comes up, and on a tap it goes off
// as a tube does. Its words (Marcos, 6 Dec: "Raise the continue more and lower the advance re-roll and change the
// text to Loop 01 / Cleared"): LOOP 01 CLEARED, its call クリア!, set lower, and the key higher. Behind the cube the og
// titles' starburst; at the foot, while the title mixes, the two hatched bars sit together in the middle; once it
// stamps, one springy cascade: the bars part and the time left's frame opens between them, the figure counts up, and
// CONTINUE's box pops in a tile of orange and the key runs out of it.
import { Mask, Pix, letters, slots, rgb, mix, tri } from './rush-badge.js';

const SLANT = 0.2;                                   // the titles' slant: a fifth of a pixel across for each one up
const css = (c, a = 1) => 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + (c[3] / 255) * a + ')';
const ease = (f) => 1 - (1 - f) * (1 - f) * (1 - f);
const TURN = 170;                                    // a layer's turn on the hologram, in ms
const snap = (f) => { const c = 1.6, u = f - 1; return 1 + (c + 1) * u * u * u + c * u * u; };   // out, past, and back
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// a mask with room round it (for its line, its depth and its glow), its baseline kept
function padded(m, p) { const o = new Mask(m.w + 2 * p, m.h + 2 * p).put(m, p, p); o.base = (m.base || 0) + p; o.ox = m.ox || 0; return o; }
// slanted as the titles are: each of the face's rows (k points tall) a fifth of its height further right than the one
// under it, counted from two rows under the baseline so nothing goes left
function slant(m, k) {
  const lift = Math.round((Math.ceil(m.base / k) + 3) * k * SLANT), o = new Mask(m.w + lift, m.h);
  m.each((x, y) => { const r = Math.floor((m.base - 1 - y) / k) + 2; o.on(x + Math.round(Math.max(0, r) * k * SLANT), y); });
  o.base = m.base; o.ox = m.ox; return o;
}
// the og letters' dress: a side line round the face, its depth down and right, the face in four sunset bands (v(y),
// 0 to 1 down a row's caps) with a pixel of light along every top edge and each band's first row, every second row a
// shade darker, and a glow
function dress(doc, m, v, o) {
  const { line = 2, deep = 3, glow = 12, sun, side, deepC, glowC, hi, dark } = o;
  const out = line ? m.grow(line) : m;
  let ext = new Mask(m.w, m.h); for (let i = 1; i <= deep; i++) ext = ext.or(out.shift(i, i));
  const p = new Pix(m.w, m.h);
  p.paint(ext.minus(out), deepC); if (line) p.paint(out.minus(m), side);
  m.each((x, y) => {
    const a = v(y), b = clamp(Math.floor(a * 4), 0, 3), b0 = clamp(Math.floor(v(y - 1) * 4), 0, 3);
    let c = sun[b];
    if (!m.at(x, y - 1)) c = mix(c, hi, 0.55); else if (b !== b0) c = mix(c, hi, 0.28);
    if (y & 1) c = mix(c, dark, 0.14);
    p.px(x, y, c);
  });
  const cv = p.canvas(doc);
  if (!glow) return cv;
  const g = doc.createElement('canvas'); g.width = m.w; g.height = m.h; const x = g.getContext('2d');
  x.shadowColor = glowC; x.shadowBlur = glow; x.drawImage(cv, 0, 0);
  return g;
}
// a mask in one colour, as a canvas (the title's split at the stamp)
const flat = (doc, m, c) => new Pix(m.w, m.h).paint(m, c).canvas(doc);

// ---- the hologram: a 3×3 cube's lattice, the edges on the surface of each box it is drawn as (the whole cube, or,
// while a layer turns, that layer and the rest), and a sticker inset in each cell of the cube's own faces
const BOXES = new Map();
function lattice(lo, hi) {
  const key = lo.join() + '|' + hi.join(); let b = BOXES.get(key); if (b) return b;
  const L = [], S = [], at = (p) => p.map((q) => q - 1.5);
  for (let d = 0; d < 3; d++) {
    const e = (d + 1) % 3, f = (d + 2) % 3;
    for (let a = lo[d]; a < hi[d]; a++) for (let u = lo[e]; u <= hi[e]; u++) for (let w = lo[f]; w <= hi[f]; w++) {
      if (u !== lo[e] && u !== hi[e] && w !== lo[f] && w !== hi[f]) continue;
      const p = [0, 0, 0], q = [0, 0, 0]; p[d] = a; p[e] = u; p[f] = w; q[d] = a + 1; q[e] = u; q[f] = w;
      L.push(at(p), at(q));
    }
    for (const s of [lo[d], hi[d]]) {
      if (s !== 0 && s !== 3) continue;                                         // a cut through the cube: no stickers
      for (let u = lo[e]; u < hi[e]; u++) for (let w = lo[f]; w < hi[f]; w++) {
        const g = 0.17, c = [[u + g, w + g], [u + 1 - g, w + g], [u + 1 - g, w + 1 - g], [u + g, w + 1 - g]].map(([a, bb]) => { const p = [0, 0, 0]; p[d] = s; p[e] = a; p[f] = bb; return at(p); });
        for (let i = 0; i < 4; i++) S.push(c[i], c[(i + 1) % 4]);
      }
    }
  }
  b = { L, S }; BOXES.set(key, b); return b;
}
function turn(p, axis, a) {
  if (!a) return p;
  const c = Math.cos(a), s = Math.sin(a), [x, y, z] = p;
  if (axis === 0) return [x, y * c - z * s, y * s + z * c];
  if (axis === 1) return [x * c + z * s, y, -x * s + z * c];
  return [x * c - y * s, x * s + y * c, z];
}

/**
 * The loop's end screen for a frame W × H points. env: { doc, root (for the tokens), W, H, say, rows (the title's
 * rows), data: { time }, still, burst ('cube' or 'title': where the starburst sits) }. As rush-badge.js's badges: title(rows) shows the title as rush-ui.js mixes it,
 * slam() lands it, `ms` is how long the screen runs after the slam, `cy` the title's middle; outro() turns it off.
 */
export function makeLoop(env) {
  const { doc, root, say, rows: ROWS, data, still, call = 'クリア!', burst = 'cube' } = env, win = doc.defaultView || window;
  const W = Math.round(env.W), H = Math.round(env.H);
  const cs = win.getComputedStyle(root), T = (n) => rgb(cs.getPropertyValue('--rush-' + n));
  const C = {
    bg: T('cy-bg'), dot: T('cy-dot'), panel: T('cy-panel'), red: T('cy-red'), red2: T('cy-red-2'), deep: T('cy-deep'),
    orange: T('cy-orange'), amber: T('cy-amber'), yellow: T('cy-yellow'), teal: T('cy-teal'), teal2: T('cy-teal-2'),
    text: T('cy-text'), ink: T('cy-ink'), sun: [1, 2, 3, 4].map((i) => T('sun-' + i)), side: T('side'),
  };
  const white = [255, 255, 255, 255], black = [0, 0, 0, 255];
  const cv = doc.createElement('canvas'); cv.width = W; cv.height = H; cv.className = 'rush-badge rush-loop';
  cv.style.width = W + 'px'; cv.style.height = H + 'px';
  const ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false;
  const layer = (w = W, h = H) => { const c = doc.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return [c, x]; };
  const cw = Math.min(W - 32, 400), x0 = Math.round((W - cw) / 2);

  // ---- what goes where, top down: a rule, the call (クリア!), the title, the hologram, the time left's frame, CONTINUE
  // (on a short screen the title and the figure a size down, so the cube keeps its room)
  const K = [5, 4, 3].find((k) => Math.max(...ROWS.map((r) => letters(doc, r, 'jersey', k).w)) * 1.04 + 2.4 * k + 10 <= cw && (H >= 640 || k <= 4)) || 3;
  const roomy = H >= 700, kanaM = letters(doc, call, 'kana', 2), yRule = roomy ? 56 : 46, yKana = yRule + 14, lh = 12 * K;   // (a short screen keeps the cube its room)
  const yTitle = yKana + kanaM.h + 10, titleH = ROWS.length * lh - 2 * K;
  const left = String(Math.max(0, Math.ceil(data.time || 0))).padStart(3, '0');
  const DK = [7, 6, 5].find((k) => letters(doc, left, 'jersey', k).w + 3.2 * k + 64 <= cw && (H >= 700 || k <= 6) && (H >= 620 || k <= 5) && (H >= 600 || k <= 4)) || 4;
  const KH = H >= 640 ? 52 : 46, ky = H - (roomy ? 56 : 40) - KH - 4;                               // the key, its edge four more under it
  const FH = 8 + 22 + 12 + 10 * DK + 14, fy = ky - 14 - FH;
  const hy = yTitle + titleH + 10, hh = Math.max(80, fy - 10 - hy);
  const S = clamp(Math.min(hh / 6.8, (cw / 7.1) * 0.86), 12, 44), hcx = W / 2, hcy = hy + (hh - 6.6 * S) / 2 + 3.13 * S;   // (the wall's top 3.1 above the middle, the dashed ring 3.5 under it)
  const PITCH = 0.42, D = 12, YB = -2.35, LIFT = 0.4;           // the cube floats a little over its projector

  // ---- the ground: near black, a field of dots, dark at the corners
  const [bgC, bg] = layer();
  bg.fillStyle = css(C.bg, 0.96); bg.fillRect(0, 0, W, H);
  bg.fillStyle = css(C.dot); for (let y = 3; y < H; y += 6) for (let x = 3; x < W; x += 6) bg.fillRect(x, y, 1, 1);
  const vg = bg.createRadialGradient(W / 2, H * 0.45, Math.min(W, H) * 0.3, W / 2, H * 0.45, Math.max(W, H) * 0.75);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.6)'); bg.fillStyle = vg; bg.fillRect(0, 0, W, H);
  // and over everything, every second row a little darker, as a tube draws it
  const [scC, sc] = layer(); sc.fillStyle = 'rgba(0,0,0,0.16)'; for (let y = 1; y < H; y += 2) sc.fillRect(0, y, W, 1);

  // ---- the hologram's projection: a point (y up, z out of the screen) turned by the yaw, tipped toward the eye
  const proj = (p, yaw, cx = hcx, cy = hcy, s = S, persp = true) => {
    const cy0 = Math.cos(yaw), sy0 = Math.sin(yaw), x1 = p[0] * cy0 + p[2] * sy0, z1 = -p[0] * sy0 + p[2] * cy0;
    const cp = Math.cos(PITCH), sp = Math.sin(PITCH), y2 = p[1] * cp - z1 * sp, z2 = p[1] * sp + z1 * cp, f = persp ? D / (D - z2) : 1;
    return [cx + x1 * s * f, cy - y2 * s * f, z2];
  };
  const ring = (x, R, y, n = 96, yaw = 0, from = 0, to = Math.PI * 2) => {
    x.beginPath();
    for (let i = 0; i <= n; i++) { const t = from + ((to - from) * i) / n, q = proj([R * Math.cos(t), y, R * Math.sin(t)], yaw); if (i) x.lineTo(q[0], q[1]); else x.moveTo(q[0], q[1]); }
  };
  // the still parts of it: the floor's grid fading out, the teal wall behind on the right, the projector's disc
  const [hoC, ho] = layer();
  ho.lineWidth = 1;
  for (let a = -6; a <= 6; a++) for (let b = -6; b < 6; b++) for (const [p, q] of [[[a, YB, b], [a, YB, b + 1]], [[b, YB, a], [b + 1, YB, a]]]) {
    const r = Math.hypot((p[0] + q[0]) / 2, (p[2] + q[2]) / 2), al = clamp(1 - r / 6.2, 0, 1) * 0.55; if (al <= 0.02) continue;
    const P1 = proj(p, 0), P2 = proj(q, 0); ho.strokeStyle = css(C.red2, al); ho.beginPath(); ho.moveTo(P1[0], P1[1]); ho.lineTo(P2[0], P2[1]); ho.stroke();
  }
  const WR = 3.15, WT = YB + 4.9, wFrom = -2.05, wTo = 0.3;
  for (let i = 0; i <= 6; i++) { const y = YB + ((WT - YB) * i) / 6; ring(ho, WR, y, 48, 0, wFrom, wTo); ho.strokeStyle = css(C.teal, i === 6 ? 0.55 : 0.22); ho.stroke(); }
  for (let t = wFrom; t <= wTo + 1e-6; t += (wTo - wFrom) / 14) { const a = proj([WR * Math.cos(t), YB, WR * Math.sin(t)], 0), b = proj([WR * Math.cos(t), WT, WR * Math.sin(t)], 0); ho.strokeStyle = css(C.teal, 0.2); ho.beginPath(); ho.moveTo(a[0], a[1]); ho.lineTo(b[0], b[1]); ho.stroke(); }
  const DR = 2.35;
  ring(ho, DR, YB); ho.fillStyle = css(C.panel, 0.75); ho.fill();
  ho.save(); ring(ho, DR, YB); ho.clip(); ho.strokeStyle = css(C.red, 0.35);
  for (let a = -DR; a <= DR + 1e-6; a += DR / 5) { for (const [p, q] of [[[a, YB, -DR], [a, YB, DR]], [[-DR, YB, a], [DR, YB, a]]]) { const P1 = proj(p, 0), P2 = proj(q, 0); ho.beginPath(); ho.moveTo(P1[0], P1[1]); ho.lineTo(P2[0], P2[1]); ho.stroke(); } }
  ho.restore();
  const stack = [C.yellow, C.amber, C.orange, C.red, C.red2, C.deep];
  ho.shadowColor = css(C.orange, 0.8); ho.shadowBlur = 6; ho.lineWidth = 1.3;
  for (let i = stack.length - 1; i >= 0; i--) { ring(ho, DR * (1 - i * 0.012), YB - i * 0.1); ho.strokeStyle = css(stack[i]); ho.stroke(); }
  ho.shadowBlur = 0;
  // its frame: a bracket at each corner of the hologram's room
  ho.fillStyle = css(C.teal2);
  for (const [bx, by, sx, sy] of [[x0, hy, 1, 1], [x0 + cw - 1, hy, -1, 1], [x0, hy + hh - 1, 1, -1], [x0 + cw - 1, hy + hh - 1, -1, -1]]) {
    ho.fillRect(sx > 0 ? bx : bx - 11, by, 12, 1); ho.fillRect(bx, sy > 0 ? by : by - 11, 1, 12);
  }

  // ---- the og titles' starburst (Marcos, 6 Dec: "Can we have the polygon from the other uis behind it"): a square and a
  // diamond in stairs of four points, in square halftone, as rush-ui.js's burst: two sprite frames take turns every
  // quarter second (a fatter square, a smaller diamond) and the dots step every 0.4 s. Read two ways, both kept for
  // him to compare ("Put them on Loop Screen both so I can see the difference"): behind the cube (env.burst 'cube',
  // as big as the hologram's room takes, a little dimmed so the cube reads), or behind the title as on the other
  // screens ('title': the call and the title as one block, sized by the title blocks' rule, at full strength)
  const BP = 4, onTitle = burst === 'title', tallT = yTitle + titleH - yKana + 8;
  const longT = Math.max(...ROWS.map((r) => letters(doc, r, 'jersey', K).w));
  const bAt = onTitle ? [W / 2, yKana - 4 + tallT / 2] : proj([0, LIFT, 0], 0);
  const bs = Math.max(16, Math.floor((onTitle ? Math.min(cw, Math.max(128, tallT * 1.55, longT * 0.62)) : Math.min(S * 7.2, 2 * (bAt[1] - hy) + 16, cw * 0.92)) / 8) * 8), bA = onTitle ? 1 : 0.72;
  const burstC = (() => {
    const i = Math.round((bs * 0.22) / BP) * BP, j = Math.round((bs * 0.05) / BP) * BP;
    const dia = (e) => { const m = new Mask(e, e); for (let y = 0; y < e; y += BP) { const d = Math.min(BP, e - y), r = Math.round(((0.5 - Math.abs((y + d / 2) / e - 0.5)) * e) / BP) * BP; for (let yy = y; yy < y + d; yy++) for (let x = e / 2 - r; x < e / 2 + r; x++) m.on(x, yy); } return m; };
    const sprite = (sq, d, ph) => {
      const p = new Pix(bs, bs), dot = (x, y, o) => p.px(o + x, o + y, ((x - ph) & 7) < 4 && ((y - ph) & 7) < 4 ? C.red : C.deep);
      for (let y = 0; y < bs - 2 * sq; y++) for (let x = 0; x < bs - 2 * sq; x++) dot(x, y, sq);
      dia(bs - 2 * d).each((x, y) => dot(x, y, d));
      return p.canvas(doc);
    };
    const i2 = Math.max(0, i - 2 * j);
    return [[sprite(i, 0, 0), sprite(i, 0, 4)], [sprite(i2, j, 0), sprite(i2, j, 4)]];
  })();

  // ---- the frames: the rule at the top, drawn once; at the foot the time left's frame, its label and its hatches,
  // each a layer of its own, for they move: the two hatched bars sit together in the middle while the title mixes,
  // then part, and the frame grows open between them (Marcos, 6 Dec: "This bar should be together in the center with
  // the other one and then open to make room for the time left box")
  const hl = (p, x, y, w, c) => { for (let i = 0; i < w; i++) p.px(x + i, y, c); };
  const vl = (p, x, y, h, c) => { for (let i = 0; i < h; i++) p.px(x, y + i, c); };
  const sqr = (p, x, y, s, c) => { for (let j = 0; j < s; j++) hl(p, x, y + j, s, c); };
  const ui = new Pix(W, H);
  hl(ui, x0, yRule, cw, C.red2); hl(ui, Math.round(W / 2 - 40), yRule - 1, 80, C.red); hl(ui, Math.round(W / 2 - 40), yRule, 80, C.red);
  sqr(ui, x0, yRule - 2, 5, C.red); sqr(ui, x0 + cw - 5, yRule - 2, 5, C.red);
  for (let i = 0; i < 6; i++) { vl(ui, x0 + 12 + i * 4, yRule - 3, 3, C.red2); vl(ui, x0 + cw - 13 - i * 4, yRule - 3, 3, C.red2); }
  const uiC = ui.canvas(doc);
  // the frame: cut corners, two pixels of red, a pixel of dark red three in, brighter brackets on its corners. Its
  // ends (CAP) are drawn as they are and the run between them is one column of it stretched, so it grows at any width
  const chamfer = (m, x, y, w, h, c) => { for (let j = 0; j < h; j++) { const a = j < c ? c - j : 0, b = j >= h - c ? j - (h - c) + 1 : 0; for (let i = a; i < w - b; i++) m.on(x + i, y + j); } return m; };
  const dw = letters(doc, left, 'jersey', DK).w + Math.round(2.4 * DK), fw = clamp(dw + 64, 190, cw), fx = Math.round((W - fw) / 2), CAP = 24;
  const fr = new Pix(W, H), fOut = chamfer(new Mask(W, H), fx, fy, fw, FH, 10), fIn = fOut.shrink().shrink(), fIn2 = fIn.shrink().shrink().shrink();
  fr.paint(fIn, C.panel, 0.92); fr.paint(fOut.minus(fIn), C.red); fr.paint(fIn2.minus(fIn2.shrink()), C.red2);
  for (const [bx, by, sx, sy] of [[fx + fw - 1, fy, -1, 1], [fx, fy + FH - 1, 1, -1]]) { for (let i = 0; i < 16; i++) { fr.px(bx + sx * i, by, C.yellow); fr.px(bx + sx * i, by + sy, C.yellow); fr.px(bx, by + sy * i, C.yellow); fr.px(bx + sx, by + sy * i, C.yellow); } }
  const frC = fr.canvas(doc);
  // the label, its letters apart, a dot each side
  const lab = letters(doc, say('TIME LEFT'), 'jersey', 2, 1), lx = Math.round((W - lab.w) / 2), lb = fy + 8 + 20, lp = new Pix(W, H);
  lp.paint(lab, C.teal, 1, lx, lb - lab.base); sqr(lp, lx - 10, lb - 12, 3, C.teal); sqr(lp, lx + lab.w + 7, lb - 12, 3, C.teal);
  const labC = lp.canvas(doc);
  // the hatches each side of the frame (each drawn where it ends up, and from where it starts: the middle, a seam of
  // four between them), and the arrows pointing in at it (drawn as they blink, below)
  const hw = Math.floor((cw - fw) / 2) - 8 - 16, hH = FH - 44, hY = fy + 22, arrows = [], hatC = [];
  if (hw >= 12) for (const side of [-1, 1]) {
    const hx = side < 0 ? x0 : fx + fw + 8 + 16, p = new Pix(W, H);
    for (let j = 0; j < hH; j++) for (let i = 0; i < hw; i++) if (((i + j) % 7) < 3) p.px(hx + i, hY + j, C.red2);
    hl(p, hx, hY - 4, hw, C.red2); hl(p, hx, hY + hH + 3, hw, C.red2);
    sqr(p, side < 0 ? hx : hx + hw - 4, hY - 9, 4, C.red);
    hatC.push({ cv: p.canvas(doc), x: hx, from: side < 0 ? Math.round(W / 2) - 2 - hw : Math.round(W / 2) + 2 });
    arrows.push({ x: side < 0 ? x0 + hw + 4 : fx + fw + 10, y: Math.round(hY + hH / 2 - 7), side });
  }
  const arrowC = arrows.map((a) => { const m = tri(new Mask(10, 15), 0, 0, 15); const mm = a.side < 0 ? m : (() => { const o = new Mask(10, 15); m.each((x, y) => o.on(9 - x, y)); return o; })(); return { a, cv: new Pix(10, 15).paint(mm, C.yellow).canvas(doc) }; });

  // ---- CONTINUE: an orange key on a deeper edge (the SECURITY HOLD row), a black box with a teal arrow at its left, the
  // word in ink; pressed, it sits down on its edge. Drawn here; rush-ui.js lays a real button over it (key, press).
  // It grows out of its box (Marcos, 6 Dec: "From this black box we grow the continue"): the box pops in a tile of
  // orange, then the key runs out of it to the right and the word slides in; so the box, the key and the word are
  // drawn apart, and the key as its two ends with one column of it stretched between
  const KG = 14, kWord = say('CONTINUE');
  let kt = letters(doc, kWord, 'jersey', 3, 1); if (kt.w + KH + 40 > cw) kt = letters(doc, kWord, 'jersey', 2, 1);
  const kw = clamp(kt.w + KH + 48, 210, cw), kx = Math.round((W - kw) / 2), box = KH - 12;
  const kW = kw + 2 * KG, kH = KH + 4 + 2 * KG, LC = KG + KH, RC = KG + 12;
  const keyArt = (down) => {
    const d = down ? 3 : 0, p = new Pix(kW, kH);
    const face = chamfer(new Mask(kW, kH), KG, KG + d, kw, KH, 9), edge = chamfer(new Mask(kW, kH), KG, KG + 4, kw, KH, 9).minus(face);
    p.paint(edge, mix(C.orange, black, 0.5));
    face.each((x, y) => { const top = !face.at(x, y - 1), lft = !face.at(x - 1, y); let c = top || lft ? mix(C.orange, C.yellow, 0.55) : C.orange; if (y & 1) c = mix(c, black, 0.06); p.px(x, y, c); });
    const [g, gx] = layer(kW, kH); gx.shadowColor = css(C.orange, 0.6); gx.shadowBlur = 12; gx.drawImage(p.canvas(doc), 0, 0);
    return g;
  };
  const wordC = (() => {
    const p = new Pix(kW, kH), tm = new Mask(kW, kH).put(kt, KG + box + 12 + Math.round((kw - box - 12 - kt.w) / 2), KG + Math.round((KH - kt.h) / 2));
    p.paint(tm.shift(0, 1).minus(tm), mix(C.orange, C.yellow, 0.5)); p.paint(tm, C.ink);
    return p.canvas(doc);
  })();
  const keyUp = keyArt(false), keyDown = keyArt(true), kTri = (() => { const th = Math.round(box * 0.5) | 1, m = tri(new Mask(th, th), 0, 0, th); return { cv: new Pix(th, th).paint(m, C.teal).canvas(doc), s: th }; })();
  // the key wk points wide from its left end, its glow round it
  const drawKey = (art, wk) => {
    const X = kx - KG, Y = ky - KG, all = Math.max(LC + RC, Math.round(wk) + 2 * KG), mid = all - LC - RC;
    ctx.drawImage(art, 0, 0, LC, kH, X, Y, LC, kH);
    if (mid > 0) ctx.drawImage(art, LC, 0, 1, kH, X + LC, Y, mid, kH);
    ctx.drawImage(art, kW - RC, 0, RC, kH, X + all - RC, Y, RC, kH);
  };
  // after the slam, one cascade, each part springing in before the last has settled (Marcos, 6 Dec: "Don't make it
  // delay so long before it pops, cascade springy fade in has to overlap"): the bars part and the frame opens, the
  // figure counts up inside it, CONTINUE's box pops, the key runs out of it, the arrows blink
  // (CONTINUE's part as the artifact's comment agent made it on the page while this was done here, merged: the box
  // pops in a tile of orange, the key stretches out of it on a damped spring, the word slides in as it settles)
  const OPEN_AT = 60, OPEN_MS = 440, COUNT_AT = 180, COUNT_MS = 620, ARROWS_AT = 560;
  const BOX_AT = 260, BOX_MS = 300, GROW_AT = 410, GROW_MS = 360, WORD_AT = 560, WORD_MS = 220;
  const KEY_AT = 620;                                    // the real button is live once the word is in
  const spring = (f, c = 1.2) => { if (f <= 0) return 0; if (f >= 1) return 1; const u = f - 1; return 1 + (c + 1) * u * u * u + c * u * u; };
  const wobble = (f, k = 6.5, o = 8) => (f <= 0 ? 0 : f >= 1 ? 1 : 1 - Math.exp(-k * f) * Math.cos(o * f));   // a damped spring
  // the key at its shortest, its box in it: the tile that pops
  const wk0 = KH + 12, tileC = (() => {
    const [c, x] = layer(kW, kH), all = LC + RC;
    x.drawImage(keyUp, 0, 0, LC, kH, 0, 0, LC, kH); x.drawImage(keyUp, kW - RC, 0, RC, kH, all - RC, 0, RC, kH);
    x.fillStyle = css(C.ink); x.fillRect(KG + 6, KG + 6, box, box);
    return c;
  })();
  let pressed = false;

  // ---- the call: クリア! in the dotted kana, teal, glowing
  const kp = padded(kanaM, 8), kn = new Pix(kp.w, kp.h); kn.paint(kp.grow(1).minus(kp), C.ink);
  kp.each((x, y) => kn.px(x, y, !kp.at(x, y - 1) ? mix(C.teal, white, 0.5) : y & 1 ? mix(C.teal, C.teal2, 0.35) : C.teal));
  const [knC, knx] = layer(kp.w, kp.h); knx.shadowColor = css(C.teal, 0.85); knx.shadowBlur = 9; knx.drawImage(kn.canvas(doc), 0, 0);
  const kX = Math.round((W - kp.w) / 2), kY = yKana - 8;

  // ---- the title: each letter in the slot of the title's own letter there (the mix-up never runs wider than it)
  const M = 22, TH = titleH + 2 * M, mid = Math.round(5 * K * SLANT + 2 * K * SLANT);
  const places = ROWS.map((r) => { const t = letters(doc, r, 'jersey', K); return { x0: Math.round((W - t.w) / 2) - t.ox, at: slots(doc, r, 'jersey', K) }; });
  const glyphs = new Map();
  const glyph = (ch) => { let g = glyphs.get(ch); if (!g) { const t = letters(doc, ch, 'jersey', K); g = { m: slant(padded(t, 0), K), ox: t.ox, a: slots(doc, ch, 'jersey', K)[0].a }; glyphs.set(ch, g); } return g; };
  const tDress = { line: 2, deep: 3, glow: 14, sun: C.sun, side: C.side, deepC: mix(C.side, black, 0.45), glowC: css(C.orange, 0.75), hi: white, dark: black };
  const vRow = (y) => (((y - M) % lh) + lh) % lh / (10 * K);
  const cacheT = new Map();
  const titleOf = (rws) => {
    const key = rws.join('|'); let t = cacheT.get(key); if (t) return t;
    const m = new Mask(W, TH);
    rws.forEach((r, i) => [...r].forEach((ch, j) => {
      const q = places[i] && places[i].at[j]; if (!q || ch === ' ') return;
      const g = glyph(ch); m.put(g.m, places[i].x0 + q.x + Math.round((q.a - g.a) / 2) + g.ox - mid, M + i * lh + 10 * K - g.m.base);
    }));
    t = { cv: dress(doc, m, vRow, tDress), m };
    if (cacheT.size > 60) cacheT.clear(); cacheT.set(key, t); return t;
  };
  let titleNow = null, split = null;

  // ---- the time left: og figures, counting up in the frame as it opens
  const fDress = { line: 2, deep: 3, glow: 12, sun: C.sun, side: C.side, deepC: mix(C.side, black, 0.45), glowC: css(C.orange, 0.7), hi: white, dark: black };
  const figs = new Map();
  const figure = (text) => {
    let f = figs.get(text); if (f) return f;
    const t = letters(doc, text, 'jersey', DK), m = slant(padded(t, 16), DK), top = m.base - 10 * DK;
    f = { cv: dress(doc, m, (y) => (y - top) / (10 * DK), fDress), w: t.w, base: m.base, pad: 16 }; figs.set(text, f); return f;
  };
  const fBase = fy + FH - 14, fMid = Math.round(5 * DK * SLANT + 2 * DK * SLANT);

  // ---- the frame by frame
  const t0 = still ? -1e9 : win.performance.now();
  let slamAt = null, raf = 0, stopped = false, twist = null, nextTwist = 700;
  const cols = [C.deep, C.red2, C.red, C.orange, C.amber, C.yellow];
  const up = (p) => [p[0], p[1] + LIFT, p[2]];
  const bucket = (z) => clamp(Math.floor(((z + 2.7) / 5.4) * cols.length), 0, cols.length - 1);
  function cube(t, a) {
    const yaw = still ? 0.62 : 0.62 + t * 0.00055;
    let parts;
    if (twist && !still) {
      // (a speedcuber's clack, Marcos: "Have the cube clack faster": a quick turn that lands a touch past and snaps back)
      const u = clamp((t - twist.at) / TURN, 0, 1), ang = snap(u) * (Math.PI / 2) * twist.dir, ax = twist.axis, l = twist.layer;
      const lo = [0, 0, 0], hi = [3, 3, 3]; lo[ax] = l; hi[ax] = l + 1;
      parts = [{ box: lattice(lo, hi), ang }];
      if (l > 0) { const h2 = [3, 3, 3]; h2[ax] = l; parts.push({ box: lattice([0, 0, 0], h2), ang: 0 }); }
      if (l < 2) { const l2 = [0, 0, 0]; l2[ax] = l + 1; parts.push({ box: lattice(l2, [3, 3, 3]), ang: 0 }); }
      if (u >= 1) { twist = null; nextTwist = t + 90 + Math.random() * 240; }
      parts.forEach((p) => { p.axis = ax; });
    } else {
      parts = [{ box: lattice([0, 0, 0], [3, 3, 3]), ang: 0, axis: 1 }];
      if (!still && t >= nextTwist) { const r = Math.random(); twist = { at: t, axis: r < 0.6 ? 1 : r < 0.8 ? 0 : 2, layer: Math.floor(Math.random() * 3), dir: Math.random() < 0.5 ? 1 : -1 }; }
    }
    const lines = cols.map(() => []), stick = cols.map(() => []);
    for (const p of parts) for (const [list, into] of [[p.box.L, lines], [p.box.S, stick]]) for (let i = 0; i < list.length; i += 2) {
      const A = proj(up(turn(list[i], p.axis, p.ang)), yaw), B = proj(up(turn(list[i + 1], p.axis, p.ang)), yaw);
      into[bucket((A[2] + B[2]) / 2)].push(A, B);
    }
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    const pass = (sets, w, al) => sets.forEach((segs, i) => { if (!segs.length) return; ctx.strokeStyle = css(cols[i], al * a); ctx.lineWidth = w; ctx.beginPath(); for (let j = 0; j < segs.length; j += 2) { ctx.moveTo(segs[j][0], segs[j][1]); ctx.lineTo(segs[j + 1][0], segs[j + 1][1]); } ctx.stroke(); });
    pass(lines, 5, 0.1); pass(lines, 2.4, 0.3); pass(lines, 1, 0.95);
    pass(stick, 2, 0.12); pass(stick, 1, 0.5);
    ctx.restore();
  }
  function rings(t, a) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const spin = still ? 0 : -t * 0.00022;
    ring(ctx, 3.0, YB, 120); ctx.strokeStyle = css(C.red, 0.7 * a); ctx.lineWidth = 1; ctx.stroke();
    ctx.beginPath();
    for (let i = 0; i < 60; i++) {
      const th = spin + (i / 60) * Math.PI * 2, big = i % 5 === 0, r0 = big ? 2.92 : 3.0, r1 = big ? 3.28 : 3.11;
      const p = proj([r0 * Math.cos(th), YB, r0 * Math.sin(th)], 0), q = proj([r1 * Math.cos(th), YB, r1 * Math.sin(th)], 0);
      ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]);
    }
    ctx.strokeStyle = css(C.red, 0.8 * a); ctx.stroke();
    ring(ctx, 3.5, YB + 0.04, 120); ctx.setLineDash([6, 5]); ctx.lineDashOffset = still ? 0 : t * 0.012; ctx.strokeStyle = css(C.teal, 0.75 * a); ctx.stroke(); ctx.setLineDash([]);
    // two small cubes floating on the left, one on the right, each turning its own way
    const minis = [[x0 + cw * 0.13, hy + hh * 0.24, 0.24, 1.0, 0.7], [x0 + cw * 0.08, hy + hh * 0.46, 0.15, -0.8, 1.1], [x0 + cw * 0.86, hy + hh * 0.2, 0.12, 0.6, -0.9]];
    for (const [mx, my, sz, ra, rb] of minis) {
      const s = S * sz * 3, tt = still ? 0 : t * 0.001, bob = still ? 0 : Math.sin(tt * 1.3 + mx) * 3;
      const V = []; for (let i = 0; i < 8; i++) V.push(turn(turn([i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1], 0, tt * ra), 1, tt * rb));
      ctx.beginPath();
      for (let i = 0; i < 8; i++) for (const b of [1, 2, 4]) if (!(i & b)) { const p = proj(V[i], 0, mx, my + bob, s / 2, false), q = proj(V[i | b], 0, mx, my + bob, s / 2, false); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); }
      ctx.lineWidth = 3; ctx.strokeStyle = css(C.red, 0.15 * a); ctx.stroke(); ctx.lineWidth = 1; ctx.strokeStyle = css(C.red, 0.9 * a); ctx.stroke();
    }
    ctx.restore();
  }
  function draw(now) {
    if (stopped) return;
    if (!cv.isConnected && raf) { stopped = true; return; }
    raf = win.requestAnimationFrame(draw);
    const t = now - t0, ts = slamAt == null ? -1 : now - slamAt;
    ctx.clearRect(0, 0, W, H);
    // it comes on as a tube does: the dark first, a bright line running down and the frames behind it, the hologram
    ctx.globalAlpha = clamp(t / 260, 0, 1); ctx.drawImage(bgC, 0, 0);
    const ha = clamp((t - 150) / 550, 0, 1);
    if (ha > 0) { ctx.globalAlpha = ha * bA; ctx.drawImage(burstC[still ? 0 : Math.floor(t / 250) % 2][still ? 0 : Math.floor(t / 400) % 2], Math.round(bAt[0] - bs / 2), Math.round(bAt[1] - bs / 2)); }
    ctx.globalAlpha = ha; ctx.drawImage(hoC, 0, 0); ctx.globalAlpha = 1;
    if (ha > 0) { rings(t, ha); cube(t, ha); }
    const scan = clamp((t / 480) * H, 0, H);
    if (scan >= H) ctx.drawImage(uiC, 0, 0); else if (scan > 0) ctx.drawImage(uiC, 0, 0, W, Math.ceil(scan), 0, 0, W, Math.ceil(scan));
    ctx.globalAlpha = clamp((t - 100) / 300, 0, 1); ctx.drawImage(knC, kX, kY); ctx.globalAlpha = 1;
    // the foot, as far down as the scan has come: the bars together in the middle until the title lands, then parting
    // as the frame opens between them, the figure counting up inside it
    if (scan > 0) {
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, Math.ceil(scan)); ctx.clip();
      const p = ts < 0 ? 0 : spring(clamp((ts - OPEN_AT) / OPEN_MS, 0, 1));
      for (const h of hatC) ctx.drawImage(h.cv, Math.round(h.from + (h.x - h.from) * p) - h.x, 0);
      const wf = Math.round(fw * p), L = Math.round(W / 2 - wf / 2);
      if (wf >= 2) {
        ctx.save(); ctx.beginPath(); ctx.rect(L, fy, wf, FH); ctx.clip();
        ctx.drawImage(frC, fx, fy, CAP, FH, L, fy, CAP, FH);
        if (wf > 2 * CAP) ctx.drawImage(frC, fx + CAP, fy, 1, FH, L + CAP, fy, wf - 2 * CAP, FH);
        ctx.drawImage(frC, fx + fw - CAP, fy, CAP, FH, L + wf - CAP, fy, CAP, FH);
        ctx.restore();
        // while it opens, a thin teal line on each of its edges, fading as it settles (from the artifact's comment
        // agent, which did the bars on the page itself while this was done here; merged)
        if (p < 1) { ctx.fillStyle = css(C.teal, 0.85 * (1 - p)); ctx.fillRect(L, fy, 1, FH); ctx.fillRect(L + wf - 1, fy, 1, FH); }
        ctx.save(); ctx.beginPath(); ctx.rect(L + 3, fy, wf - 6, FH); ctx.clip();
        ctx.globalAlpha = clamp(p * 1.6, 0, 1); ctx.drawImage(labC, 0, 0);
        const n = Math.round(+left * ease(clamp((ts - COUNT_AT) / COUNT_MS, 0, 1))), f = figure(String(n).padStart(3, '0'));
        ctx.drawImage(f.cv, Math.round((W - f.w) / 2) - f.pad - fMid, fBase - f.base);
        ctx.restore();
      }
      for (const { a, cv: ac } of arrowC) if (ts >= ARROWS_AT && Math.floor((ts - ARROWS_AT) / 520) % 2 === 0) ctx.drawImage(ac, a.x, a.y);
      ctx.restore();
      if (scan < H) { ctx.fillStyle = css(C.teal, 0.7); ctx.fillRect(0, Math.floor(scan), W, 2); }
    }
    // CONTINUE: its box pops in a tile of orange, from the box's middle; the key stretches out of it; the word slides in
    if (ts >= BOX_AT) {
      const d = pressed ? 3 : 0;
      if (ts < GROW_AT) {
        const s2 = wobble(clamp((ts - BOX_AT) / BOX_MS, 0, 1), 5, 9.5), cX = kx + 6 + box / 2, cY = ky + 6 + box / 2, X0 = kx - KG, Y0 = ky - KG;
        if (s2 > 0.01) { ctx.globalAlpha = clamp((ts - BOX_AT) / 50, 0, 1); ctx.drawImage(tileC, 0, 0, LC + RC, kH, Math.round(cX - (cX - X0) * s2), Math.round(cY - (cY - Y0) * s2), Math.round((LC + RC) * s2), Math.round(kH * s2)); ctx.globalAlpha = 1; }
      } else {
        const lb = clamp((ts - WORD_AT) / WORD_MS, 0, 1);
        drawKey(pressed ? keyDown : keyUp, wk0 + (kw - wk0) * wobble(clamp((ts - GROW_AT) / GROW_MS, 0, 1)));
        ctx.fillStyle = css(C.ink); ctx.fillRect(kx + 6, ky + 6 + d, box, box);
        if (lb > 0) { ctx.globalAlpha = lb; ctx.drawImage(wordC, kx - KG - Math.round(10 * (1 - wobble(lb))), ky - KG + d); ctx.globalAlpha = 1; }
        if (still || Math.floor((ts - GROW_AT) / 560) % 2 === 0) ctx.drawImage(kTri.cv, kx + 6 + Math.round((box - kTri.s) / 2) + 1, ky + d + 6 + Math.round((box - kTri.s) / 2));
      }
    }
    if (titleNow) {
      const s = ts >= 0 && ts < 70 ? 1.08 : 1, ty = yTitle - M;
      if (s === 1) ctx.drawImage(titleNow.cv, 0, ty);
      else { const w = Math.round(W * s), h = Math.round(TH * s); ctx.drawImage(titleNow.cv, Math.round(W / 2 - w / 2), Math.round(ty + TH / 2 - h / 2), w, h); }
      if (split && ts >= 0 && ts < 220) {
        const f = 1 - ts / 220, d = Math.round(1 + 3 * f);
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.55 * f;
        ctx.drawImage(split[0], -d, ty); ctx.drawImage(split[1], d, ty); ctx.restore();
      }
    }
    ctx.drawImage(scC, 0, 0);
  }
  return {
    el: cv,
    /** the title's middle, in points from the top (for the chips) */
    cy: yTitle + titleH / 2,
    ms: 3800,
    /** CONTINUE, in points from the frame's top left (its edge under it included), and when it is up, in ms after the slam */
    key: { x: kx, y: ky, w: kw, h: KH + 4, at: KEY_AT },
    press(on) { pressed = !!on; },
    title(rws) { titleNow = titleOf(rws); if (!raf) raf = win.requestAnimationFrame(draw); },
    slam(s = false) {
      slamAt = s ? -1e9 : win.performance.now();
      if (titleNow) { const g = titleNow.m.grow(2); split = [flat(doc, g, C.red), flat(doc, g, C.teal)]; }
      if (!raf) raf = win.requestAnimationFrame(draw);
    },
    /** off as a tube goes off: the picture squeezed to a bright line, the line to a dot, gone */
    outro() {
      if (still || !cv.animate) return;
      cv.style.transformOrigin = '50% 50%';
      cv.animate([{ transform: 'scale(1, 1)', filter: 'brightness(1)', opacity: 1 }, { transform: 'scale(1, 0.006)', filter: 'brightness(4)', opacity: 1, offset: 0.65 }, { transform: 'scale(0, 0.006)', filter: 'brightness(4)', opacity: 0 }], { duration: 280, easing: 'ease-in', fill: 'forwards' });
    },
    stop() { stopped = true; if (raf) win.cancelAnimationFrame(raf); },
  };
}
