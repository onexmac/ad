// The booklet (How to Play in the menu; 3.0.0): how to play, as the little printed manual that came in the box. Cream paper, ink
// drawings, a tab on every card, the page number in a circle. Each move is a card with a small drawing that plays it,
// on twelves as old animation did: a gloved hand makes the gesture and the cube answers.
//
// It reads top to bottom in one scroll that snaps card by card, a section's head together with its first card (that
// one drawn a little shorter, so both fit); the contents jump to a section. A pull down from the top, a push on past
// the end, a slide to the right, OK or Escape puts it away. Only the drawings in view are drawn, each from its start as it comes into view, and only when
// its picture changes: twelve times a second at most.
//
//   const bk = makeBooklet(host, { haptic, sound });   bk.open();  bk.close();  bk.isOpen();
//
// Nothing here teaches the Crazy 3×3.
import { GLYPH } from './glyph';
import { GLOVE } from './glove';

const Q = Math.PI / 2, FPS = 12;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (k) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
const out = (k) => 1 - Math.pow(1 - k, 3);
const span = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const TAU = Math.PI * 2;

/* ───────── a little 3D: the cube's pieces, turned and seen from a little above and to the right ───────── */

const mul = (A, B) => { const C = new Array(9); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) C[r * 3 + c] = A[r * 3] * B[c] + A[r * 3 + 1] * B[3 + c] + A[r * 3 + 2] * B[6 + c]; return C; };
const app = (M, v) => [M[0] * v[0] + M[1] * v[1] + M[2] * v[2], M[3] * v[0] + M[4] * v[1] + M[5] * v[2], M[6] * v[0] + M[7] * v[1] + M[8] * v[2]];
function rot(axis, a) {
  const c = Math.cos(a), s = Math.sin(a);
  if (axis === 0) return [1, 0, 0, 0, c, -s, 0, s, c];
  if (axis === 1) return [c, 0, s, 0, 1, 0, -s, 0, c];
  return [c, -s, 0, s, c, 0, 0, 0, 1];
}
const I3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const viewOf = (tilt, turn) => mul(rot(0, tilt), rot(1, turn));
const VIEW = viewOf(0.46, -0.62);                      // in hand: a little from above and from the right
const TOP_VIEW = viewOf(0.98, -0.5);                   // on the ottoman: looked down on
const LIGHT = (() => { const v = [-0.35, 0.85, 0.55], l = Math.hypot(...v); return v.map((x) => x / l); })();

// A cube of n: its pieces at doubled coordinates (-(n-1) … n-1, in twos) and their stickers, by the face they face
function makeCube(n) {
  const h = n - 1, cubies = [];
  for (let x = -h; x <= h; x += 2) for (let y = -h; y <= h; y += 2) for (let z = -h; z <= h; z += 2) {
    if (Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) !== h) continue;
    const st = [];
    if (x === h) st.push({ n: [1, 0, 0], c: 'r' }); if (x === -h) st.push({ n: [-1, 0, 0], c: 'l' });
    if (y === h) st.push({ n: [0, 1, 0], c: 'u' }); if (y === -h) st.push({ n: [0, -1, 0], c: 'd' });
    if (z === h) st.push({ n: [0, 0, 1], c: 'f' }); if (z === -h) st.push({ n: [0, 0, -1], c: 'b' });
    cubies.push({ p: [x, y, z], st });
  }
  return { n, h, cubies };
}
const round3 = (v) => v.map((x) => Math.round(x));
function turnCube(c, m) {                               // a quarter turn, kept: m = { axis, layers, dir }
  const R = rot(m.axis, m.dir * Q);
  for (const q of c.cubies) if (m.layers.includes(q.p[m.axis])) { q.p = round3(app(R, q.p)); q.st = q.st.map((s) => ({ n: round3(app(R, s.n)), c: s.c })); }
}
// Moves one after another from t0, each `each` seconds: the ones done are kept, the one under way returned as a turn
function play(c, moves, t, t0, each) {
  for (let i = 0; i < moves.length; i++) {
    const k = span(t, t0 + i * each, t0 + (i + 1) * each);
    if (k >= 1) { turnCube(c, moves[i]); continue; }
    return k > 0 ? { axis: moves[i].axis, layers: moves[i].layers, ang: moves[i].dir * Q * ease(k) } : null;
  }
  return null;
}
const undo = (moves) => moves.slice().reverse().map((m) => ({ ...m, dir: -m.dir }));
function mixOf(n, count, seed) {                       // a mix that is the same every time it is drawn
  let s = seed;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const L = n === 2 ? [-1, 1] : n === 4 ? [-3, -1, 1, 3] : [-2, 2], moves = [];
  let last = null;
  while (moves.length < count) {
    const m = { axis: Math.floor(rnd() * 3), layers: [L[Math.floor(rnd() * L.length)]], dir: rnd() < 0.5 ? -1 : 1 };
    if (last && last.axis === m.axis && last.layers[0] === m.layers[0]) continue;
    moves.push(m); last = m;
  }
  return moves;
}
function mixed(n, moves) { const c = makeCube(n); for (const m of moves) turnCube(c, m); return c; }

/* ───────── drawing, in ink ───────── */

function hexRgb(hex) { const v = parseInt(hex.replace('#', ''), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; }
const shadeOf = (rgb, k) => `rgb(${Math.round(rgb[0] * k)},${Math.round(rgb[1] * k)},${Math.round(rgb[2] * k)})`;
function dotsOf(g, P) {                                 // the halftone of a printed shadow: a dot every four pixels
  if (g.bkDots) return g.bkDots;
  const c = document.createElement('canvas'); c.width = c.height = 4;
  const x = c.getContext('2d'); x.fillStyle = P.ink; x.beginPath(); x.arc(1, 1, 0.9, 0, TAU); x.fill();
  g.bkDots = g.createPattern(c, 'repeat');
  return g.bkDots;
}
function poly(g, pts) { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.closePath(); }
function rrect(g, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

// The cube: o = { x, y (its middle on the canvas), s (pixels a piece), W (the whole turned), turn (a layer under way),
// view, open (0 … 1: its pieces apart, as when it mixes), shadow }
function drawCube(g, P, cube, o) {
  const view = o.view || VIEW, VW = mul(view, o.W || I3), half = 0.47, spread = 1 + (o.open || 0) * 0.32;
  const faces = [];
  for (const q of cube.cubies) {
    const M = o.turn && o.turn.layers.includes(q.p[o.turn.axis]) ? mul(VW, rot(o.turn.axis, o.turn.ang)) : VW;
    const ctr = q.p.map((v) => v * 0.5 * spread);
    for (let a = 0; a < 3; a++) for (const sg of [-1, 1]) {
      const nrm = [0, 0, 0]; nrm[a] = sg;
      const nv = app(M, nrm);
      if (nv[2] <= 0.015) continue;
      const b = (a + 1) % 3, d = (a + 2) % 3;
      const corner = (u, v, k) => { const p = ctr.slice(); p[a] += sg * half; p[b] += u * k; p[d] += v * k; return app(M, p); };
      const quad = (k) => [corner(-1, -1, k), corner(1, -1, k), corner(1, 1, k), corner(-1, 1, k)];
      const body = quad(half);
      const st = q.st.find((s) => s.n[0] === nrm[0] && s.n[1] === nrm[1] && s.n[2] === nrm[2]);
      faces.push({ z: (body[0][2] + body[1][2] + body[2][2] + body[3][2]) / 4, body, nv, st: st ? quad(0.385) : null, c: st && st.c });
    }
  }
  faces.sort((A, B) => A.z - B.z);
  const X = (v) => [o.x + v[0] * o.s, o.y - v[1] * o.s];
  if (o.shadow !== false) {                             // its shadow on what is under it
    g.fillStyle = P.shade; g.beginPath(); g.ellipse(o.x, o.y + cube.n * o.s * (o.shadowAt || 0.95), cube.n * o.s * 0.62, cube.n * o.s * 0.15, 0, 0, TAU); g.fill();
  }
  g.lineJoin = 'round';
  for (const f of faces) {
    poly(g, f.body.map(X)); g.fillStyle = P.ink; g.fill(); g.strokeStyle = P.ink; g.lineWidth = 1.2; g.stroke();
    if (!f.st) continue;
    const k = 0.72 + 0.28 * Math.max(0, f.nv[0] * LIGHT[0] + f.nv[1] * LIGHT[1] + f.nv[2] * LIGHT[2]);
    const pts = f.st.map(X);
    poly(g, pts); g.fillStyle = shadeOf(P.sticker[f.c], k); g.fill();
    if (k < 0.82) { g.save(); g.globalAlpha = Math.min(0.22, (0.82 - k) * 1.6); g.fillStyle = dotsOf(g, P); g.fill(); g.restore(); }   // the shadowed side, in halftone
    g.strokeStyle = P.ink; g.lineWidth = 0.9; g.stroke();
    if (k > 0.86 && o.s > 9) {                           // a glint along the sticker's top left, as a print shows gloss
      const [a, b, , d] = pts;
      g.strokeStyle = P.glint; g.lineWidth = Math.max(1, o.s * 0.06); g.lineCap = 'round'; g.beginPath();
      g.moveTo(lerp(a[0], d[0], 0.25) + (b[0] - a[0]) * 0.12, lerp(a[1], d[1], 0.25) + (b[1] - a[1]) * 0.12);
      g.lineTo(lerp(a[0], d[0], 0.25) + (b[0] - a[0]) * 0.45, lerp(a[1], d[1], 0.25) + (b[1] - a[1]) * 0.45); g.stroke();
    }
  }
}
// where a point of the cube (in its own units, a piece being 1) falls on the canvas
const cubePoint = (o, v) => { const p = app(mul(o.view || VIEW, o.W || I3), v); return [o.x + p[0] * o.s, o.y - p[1] * o.s]; };

/* ───────── the hand ─────────
   The glove (glove.js) is a picture for each pose, seen from the back of the hand, drawn with its fingertip where
   the hand touches. How it moves is the old animators' way, on twelves:
     anticipation     it lifts a little before it comes down, and pulls back a little before it slides
     squash, stretch  the frame it lands on is the hard press, squashed along its length; it stretches as it lets go,
                      and along its way as it moves
     slow in and out  a slide starts slowly out of its pull back and is fastest in the middle
     follow through   a slide goes a little past its end and comes back; the cuff trails the fingertip and swings on
                      after it stops; let go, the hand drifts on the way it was going
     arcs             it comes in, goes between touches and leaves on a bowed path, never a straight line
     smear            a frame in which it moves far is drawn stretched, with fainter copies of itself behind
   A script (handScript) says where it touches and when; the drawings ask it how far a slide has got (k, which runs
   under 0 in the pull back and past 1 in the overshoot) so that what is slid follows the finger. */
const gloves = {};
if (typeof Image !== 'undefined') for (const k of Object.keys(GLOVE)) { const im = new Image(); im.decoding = 'async'; im.src = GLOVE[k].src; gloves[k] = { ...GLOVE[k], img: im }; }
const GLOVE_S = 0.29;                                  // a pixel of the glove's pictures, in a drawing's
const F = 1 / FPS;                                     // a frame
// touches: a slide from a to b (down at a, away a moment after b), a tap, a hold
const slide = (a, b, from, to, more) => ({ t0: a, s0: a + 0.1, s1: b, t1: b + 0.12, from, to, ...more });
const tap = (a, at, down = 0.17) => ({ t0: a, t1: a + down, from: at });
const hold = (a, b, at) => ({ t0: a, t1: b, from: at });
function bowed(p0, p1, m, bow) {                        // from p0 to p1 on a path bowed upward (or to the right, going straight up or down)
  const dx = p1[0] - p0[0], dy = p1[1] - p0[1];
  let nx = dy, ny = -dx; if (ny > 0 || (ny === 0 && nx < 0)) { nx = -nx; ny = -ny; }
  const cx = (p0[0] + p1[0]) / 2 + nx * bow, cy = (p0[1] + p1[1]) / 2 + ny * bow, q = 1 - m;
  return [q * q * p0[0] + 2 * q * m * cx + m * m * p1[0], q * q * p0[1] + 2 * q * m * cy + m * m * p1[1]];
}
const AWAY = 0.75, away = (u) => Math.pow(u, 2.6);   // going away: slowly at first, gathering speed over a handful of frames
function handScript(w, h, touches, o = {}) {
  const E = o.enter || [w + 44, h + 60], n = o.n || 1;
  const T = touches.map((c) => {
    const from = c.from, to = c.to || c.from, d = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const ux = d > 1 ? (to[0] - from[0]) / d : 0, uy = d > 1 ? (to[1] - from[1]) / d : 0, drift = d > 1 ? (c.flick ? 20 : 8) : 0;
    return { ...c, from, to, d, s0: c.s0 ?? c.t0 + F, s1: c.s1 ?? c.t1 - F, end: [to[0] + ux * drift, to[1] + uy * drift] };
  });
  // how far a slide has got: back a little first, then off, slowly and then fast, a little past its end, and back to it
  const kOf = (c, t) => {
    if (c.d <= 1) return t >= c.t0 ? 1 : 0;
    const u = span(t, c.s0, c.s1), back = Math.min(0.12, 7 / c.d), over = Math.min(0.1, 7 / c.d), A = 0.18, B = 0.7;
    if (u <= 0) return 0;
    if (u < A) return -back * Math.sin(u / A * Math.PI / 2);
    if (c.flick) return -back + (1 + back) * Math.pow((u - A) / (1 - A), 1.7);   // a flick has no end to settle on: it is let go at full speed
    if (u < B) { const v = (u - A) / (B - A); return -back + (1 + over + back) * v * v * (3 - 2 * v); }
    const v = (u - B) / (1 - B); return 1 + over * (1 - v) * (1 - v);
  };
  const at = (t) => {
    let i = -1; for (let j = 0; j < T.length; j++) if (t >= T[j].t0) i = j;
    const c = i >= 0 ? T[i] : null;
    if (c && t < c.t1) {                                // touching
      const k = kOf(c, t);
      return { x: c.from[0] + (c.to[0] - c.from[0]) * k, y: c.from[1] + (c.to[1] - c.from[1]) * k, lift: 0, press: 1, k, i, n };
    }
    const prev = c, next = T[i + 1] || null, tA = prev ? prev.t1 : -1e9, tB = next ? next.t0 : 1e9;
    // in the air. Its height: a pop as it lets go, settling; and higher again just before it comes down
    let lift = 1;
    if (prev) { const r = (t - tA) / F; lift = r < 1 ? 1.3 : 1 + 0.3 * Math.max(0, 1 - (r - 1) / 2); }
    if (next) { const a = (tB - t) / F; if (a <= 1) lift = Math.max(lift, 1.6); else if (a <= 2) lift = Math.max(lift, 1 + 0.6 * (2 - a)); }
    // and where: on from where it let go, drifting the way it was going, to where it touches next (or in from, or away to, the corner)
    let P0 = E;
    if (prev) { const u = out(span(t, tA, tA + 2 * F)); P0 = [lerp(prev.to[0], prev.end[0], u), lerp(prev.to[1], prev.end[1], u)]; }
    let xy;
    if (prev && next && tB - tA <= 1.15) { const a = tA + F, b = tB - 2 * F; xy = bowed(P0, next.from, b > a ? ease(span(t, a, b)) : (t >= b ? 1 : 0), 0.16); }   // gathering speed, then settling
    else if (prev && next) xy = t < (tA + tB) / 2 ? bowed(P0, E, away(span(t, tA + F, tA + F + Math.min(AWAY, (tB - tA) / 2 - 2 * F))), 0.2) : bowed(E, next.from, out(span(t, tB - 2 * F - 0.5, tB - 2 * F)), 0.2);
    else if (next) xy = bowed(E, next.from, out(span(t, Math.max(o.t0 ?? 0, tB - 2 * F - 0.5), tB - 2 * F)), 0.2);
    else if (prev) xy = bowed(P0, E, away(span(t, tA + F, o.c ?? tA + F + AWAY)), 0.2);   // away from the cube: gathering speed, smeared once it has it
    else xy = E;
    return { x: xy[0], y: xy[1], lift, press: 0, k: prev ? 1 : 0, i: -1, n };
  };
  return { at, k: (i, t) => kOf(T[i], t), touches: T, n, s: o.s || 1, marks: o.marks !== false };
}
// Where the hand is among its touches, in frames: a till it next comes down, d since this one came down (c), r since it
// last let go.
function beat(S, t) {
  let a = Infinity, d = -1, r = Infinity, c = null;
  for (const x of S.touches) {
    if (t < x.t0) a = Math.min(a, Math.ceil((x.t0 - t) / F - 1e-6));
    else if (t < x.t1) { d = Math.floor((t - x.t0) / F + 1e-6); c = x; }
    else r = Math.min(r, Math.floor((t - x.t1) / F + 1e-6));
  }
  return { a, d, r, c };
}
// The glove at t, by its script: what its touches leave (a ripple where each lands, the dashes of a slide), its shadow
// while it is in the air, and the hand itself, by the old animators' rules. Anticipation: before it comes down, with
// the time for it, it twists away, turns, clenches into a fist; then it jabs, smeared. Squash: it lands
// pressing hard, the finger squashed short and fat and the hand squeezing into it, trembling while it holds, and a
// slide starts with that squeeze before it goes. Stretch and follow-through: it springs off stretched, and a slide
// dragging it rightward leans it back, the finger trailing. It comes in fast and settles, and goes away gathering
// speed; once it has the speed it is a smear frame (glove.js), the hand's own shape torn back along its way, turned
// onto it.
// Its finger never bends. Returns where it is.
function drawGlove(g, P, S, t) {
  const p = S.at(t), p1 = S.at(t - F), p2 = S.at(t - 2 * F), p3 = S.at(t - 3 * F);
  if (S.marks) for (const c of S.touches) tapMark(g, P, c.from[0], c.from[1], span(t, c.t0 + 0.02, c.t0 + 0.5));
  if (p.press && S.touches[p.i].d > 1 && t >= S.touches[p.i].s0) trail(g, P, S.touches[p.i].from[0], S.touches[p.i].from[1], p.x, p.y);
  const vx = p.x - p1.x, vy = p.y - p1.y, speed = Math.hypot(vx, vy);   // a frame's travel
  // the cuff trails the fingertip: the hand turns about its tip by how fast it crosses its own length, and swings on after
  const across = (a, b) => ((a.x - b.x) - (a.y - b.y)) * 0.7071;
  const lag = clamp(0.014 * (0.55 * across(p, p1) + 0.33 * across(p1, p2) + 0.12 * across(p2, p3)), -0.5, 0.5);
  const hit = p.press && !p1.press, hit2 = p.press && p1.press && !p2.press, off = !p.press && p1.press;
  const b = beat(S, t), wind = b.a <= 4 && b.r + b.a >= 6, c = b.c;
  const sliding = c && c.d > 1 && t >= c.s0 + F && t < c.s1;   // past its first squeeze, on its way
  const dragged = sliding && (c.to[0] - c.from[0]) / c.d > 0.5;
  // as it gets its speed (the first frames of a fast move through the air): a smear frame, torn back along its way,
  // toward where it points or away, turned so that its tear runs the way it goes
  const sp1 = Math.hypot(p1.x - p2.x, p1.y - p2.y), sp2 = Math.hypot(p2.x - p3.x, p2.y - p3.y);
  const launch = speed > 18 && (sp1 <= 18 || sp2 <= 18);
  const fast = !p.press && S.n !== 2 && launch ? (vx * -0.8 + vy * -0.6 > 0 ? 'smearTo' : 'smearAway') : null;
  const pose = S.n === 2 ? (p.press ? 'twoDown' : 'two')
    : p.press ? (dragged ? 'spring' : sliding ? 'one' : 'press')
    : fast || (wind && b.a === 2 ? 'fist' : wind && b.a === 3 ? 'turn' : wind && b.a === 4 ? 'twist' : b.r === 0 ? 'spring' : 'one');
  const G = gloves[pose];
  if (!G || !G.img.complete || !G.img.naturalWidth) return p;
  const held = p.press && b.d >= 2 && pose !== 'one' && pose !== 'spring', shake = held ? (b.d % 2 ? 0.7 : -0.7) : 0;   // squeezing: it trembles
  const sq = hit ? [0.88, 1.08] : hit2 ? [0.95, 1.04] : held ? [0.97, 1.02] : off ? [1.06, 0.96] : [1, 1];   // along its length and across: squashed as it lands, stretched as it leaves
  const st = speed > 5 && !fast ? 1 + Math.min(0.12, (speed - 5) / 120) : 1, th = Math.atan2(vy, vx);   // stretched along its way, a little
  let align = 0;                                        // a smear's tear lies along the hand's length: turned onto its way
  if (fast) { const a = th - (fast === 'smearTo' ? Math.atan2(-0.6, -0.8) : Math.atan2(0.6, 0.8)); align = Math.atan2(Math.sin(a), Math.cos(a)); }
  const one = (gg, x, y, lift) => {
    const sc = GLOVE_S * S.s * (1 + 0.05 * lift);
    gg.save();
    gg.translate(x - 3 * lift + shake, y - 9 * lift - shake);   // in the air it is up off what it points at
    if (st > 1) { gg.rotate(th); gg.scale(st, 1 / Math.sqrt(st)); gg.rotate(-th); }   // stretched along its way
    gg.rotate(fast ? align : lag);
    gg.rotate(Math.PI / 4); gg.scale(sq[0], sq[1]); gg.rotate(-Math.PI / 4);          // its length runs from its fingertip down and to the right
    gg.scale(sc, sc); gg.drawImage(G.img, -G.tip[0], -G.tip[1]);
    gg.restore();
  };
  if (!p.press) { g.save(); g.fillStyle = P.shade; g.beginPath(); g.ellipse(p.x + 2 + 5 * p.lift, p.y + 3 + 4 * p.lift, 5 + 2 * p.lift, 2.2 + p.lift, 0, 0, TAU); g.fill(); g.restore(); }
  one(g, p.x, p.y, p.lift);
  return p;
}
function tapMark(g, P, x, y, k) {                       // the rings of a tap, spreading
  if (k <= 0 || k >= 1) return;
  g.save(); g.strokeStyle = P.rust; g.lineWidth = 2; g.globalAlpha = 1 - k;
  for (const r of [5 + 15 * k, 2 + 8 * k]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); }
  g.restore();
}
function trail(g, P, x0, y0, x1, y1) {                  // where the finger has been: dashes, and the way it goes
  const d = Math.hypot(x1 - x0, y1 - y0); if (d < 6) return;
  g.save(); g.strokeStyle = P.rust; g.lineWidth = 2.4; g.lineCap = 'round'; g.setLineDash([2, 6]);
  g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.restore();
}
function arrow(g, P, x0, y0, x1, y1, w = 5, col) {      // a fat printed arrow
  const a = Math.atan2(y1 - y0, x1 - x0), d = Math.hypot(x1 - x0, y1 - y0), hd = Math.min(d * 0.5, w * 2.6);
  g.save(); g.translate(x0, y0); g.rotate(a);
  g.beginPath(); g.moveTo(0, -w / 2); g.lineTo(d - hd, -w / 2); g.lineTo(d - hd, -w * 1.3); g.lineTo(d, 0); g.lineTo(d - hd, w * 1.3); g.lineTo(d - hd, w / 2); g.lineTo(0, w / 2); g.closePath();
  g.fillStyle = col || P.teal; g.fill(); g.strokeStyle = P.ink; g.lineWidth = 1.6; g.lineJoin = 'round'; g.stroke();
  g.restore();
}
function holdRing(g, P, x, y, k, r = 22) {              // a hold filling, round the finger
  if (k <= 0) return;
  g.save(); g.lineWidth = 4; g.lineCap = 'round';
  g.strokeStyle = P.shade; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke();
  g.strokeStyle = P.rust; g.beginPath(); g.arc(x, y, r, -Q, -Q + TAU * Math.min(1, k)); g.stroke();
  g.restore();
}
function sparkle(g, P, x, y, r, k) {                    // a four-pointed star, as a print shows a shine
  if (k <= 0 || k >= 1) return;
  const s = r * Math.sin(k * Math.PI);
  g.save(); g.translate(x, y); g.fillStyle = P.gold; g.strokeStyle = P.ink; g.lineWidth = 1.2;
  g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, l = i % 2 ? s * 0.28 : s; g.lineTo(Math.cos(a) * l, Math.sin(a) * l); } g.closePath(); g.fill(); g.stroke();
  g.restore();
}
// The machine's letters (Cube OS), s pixels a pixel; returns the width
function pxText(g, text, x, y, s, col, align = 'left') {
  const w = (text.length * 6 - 1) * s;
  let x0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  g.fillStyle = col;
  for (const ch of text) {
    const rows = GLYPH[ch];
    if (rows) for (let r = 0; r < 7; r++) for (let j = 0; j < 5; j++) if (rows[r] & (16 >> j)) g.fillRect(Math.round(x0 + j * s), Math.round(y + r * s), s, s);
    x0 += 6 * s;
  }
  return w;
}
// The line at the top right of the game, in its box: paper, ink, and a lip; inverted for a clock that has stopped
function hudBox(g, P, text, right, top, s = 1.5, inv = false) {
  const w = (text.length * 6 - 1) * s + 12, h = 7 * s + 10, x = right - w;
  g.fillStyle = P.ink; rrect(g, x + 2, top + 2, w, h, 4); g.fill();
  g.fillStyle = inv ? P.ink : P.screen; g.strokeStyle = P.ink; g.lineWidth = 1.5; rrect(g, x, top, w, h, 4); g.fill(); g.stroke();
  pxText(g, text, x + 6, top + 5, s, inv ? P.screen : P.ink);
  return x;
}
const clockText = (sec) => { const m = Math.floor(sec / 60), s = Math.floor(sec % 60); return `00:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`; };
// The rings under the cube, laid out as its face; lit(r, c) says which are lit
function drawPad(g, P, cx, cy, n, gap, lit) {
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const [x, y] = padAt(cx, cy, n, gap, r, c);
    g.beginPath(); g.arc(x, y, gap * 0.3, 0, TAU);
    if (lit && lit(r, c)) { g.fillStyle = P.teal; g.fill(); }
    g.strokeStyle = P.ink; g.lineWidth = 1.5; g.stroke();
  }
}
const padAt = (cx, cy, n, gap, r, c) => [cx + (c - (n - 1) / 2) * gap, cy + (r - (n - 1) / 2) * gap];
// The ottoman, seen from above and in front: its rosewood shell, the leather, the button in its middle
function drawOttoman(g, P, cx, cy, w, h) {
  g.fillStyle = P.shade; g.beginPath(); g.ellipse(cx, cy + h * 0.62, w * 0.55, h * 0.22, 0, 0, TAU); g.fill();
  g.fillStyle = P.wood; g.strokeStyle = P.ink; g.lineWidth = 1.8; rrect(g, cx - w / 2 - 6, cy - h / 2 - 2, w + 12, h + 14, h * 0.42); g.fill(); g.stroke();
  g.fillStyle = P.leather; rrect(g, cx - w / 2, cy - h / 2, w, h, h * 0.4); g.fill(); g.stroke();
  g.save(); g.globalAlpha = 0.22; g.fillStyle = dotsOf(g, P); rrect(g, cx - w / 2, cy, w, h / 2, h * 0.4); g.fill(); g.restore();
  g.strokeStyle = P.ink; g.lineWidth = 1; g.globalAlpha = 0.5;
  for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + dx * w * 0.16, cy + dy * h * 0.18); g.stroke(); }
  g.globalAlpha = 1; g.fillStyle = P.leather; g.beginPath(); g.arc(cx, cy, 3.2, 0, TAU); g.fill(); g.stroke();
}
// The ICM (3.4.4; the iCube until then): the friendly old machine, a system unit with two drives and the monitor on it,
// its screen showing rows of the high scores, drawn square on. s: its size (1: 68 px wide). Its parts are where the
// room's model has them, which took them off a photograph: the monitor to the right of the unit's middle, the grey
// panel round the glass and its strip of knobs, the drives in a dark bay, a row of slots at the left.
function drawICube(g, P, x, y, s, rows = true) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = P.shade; g.beginPath(); g.ellipse(-3, 40, 37, 5, 0, 0, TAU); g.fill();
  g.strokeStyle = P.ink; g.lineWidth = 1.8 / s; g.lineJoin = 'round';
  // the unit: its front, the bay with a drive in each half (a slot, a latch), the slots and the badge
  g.fillStyle = P.icmCase; rrect(g, -37, 21, 68, 19, 3); g.fill(); g.stroke();
  g.fillStyle = P.ink; rrect(g, -15.7, 24, 43, 12, 1.5); g.fill();
  g.fillStyle = P.icmBezel;
  for (const dx of [-4.9, 16.5]) { g.fillRect(dx - 8, 27.6, 16, 1.2); g.fillRect(dx - 2.2, 29.2, 4.4, 3.2); }
  g.fillStyle = P.ink; for (let k = 0; k < 8; k++) g.fillRect(-34.6 + k * 2.1, 32.2, 1, 5.4);
  g.lineWidth = 1 / s; rrect(g, -33.8, 25.6, 3.6, 4.2, 1.5); g.stroke(); g.lineWidth = 1.8 / s;
  // the monitor's foot, and the monitor: its face, the grey panel set into it, the glass, the badge and two knobs
  g.fillStyle = P.icmCase; g.fillRect(-12, 18, 32, 3); g.strokeRect(-12, 18, 32, 3);
  rrect(g, -21.5, -17.4, 51, 35.4, 4); g.fill(); g.stroke();
  g.save(); g.globalAlpha = 0.25; g.fillStyle = dotsOf(g, P); rrect(g, 13, -17.4, 16.5, 35.4, 4); g.fill(); g.restore();
  g.fillStyle = P.icmBezel; rrect(g, -17.9, -12.5, 42.3, 27.5, 2); g.fill(); g.stroke();
  g.fillStyle = P.screen; rrect(g, -14.8, -11.6, 31.7, 23.9, 1.1); g.fill(); g.stroke();   // 2 less its 0.9 gap at the top (harmonics)
  if (rows) { g.fillStyle = P.ink; g.fillRect(-11.5, -8.4, 25, 3); for (let i = 0; i < 4; i++) g.fillRect(-11.5, -2.6 + i * 3.6, i === 0 ? 22 : 16 - i * 2.4, 1.6); }
  g.fillStyle = P.screen; rrect(g, 19.4, -8.4, 3, 3, 1); g.fill();
  g.fillStyle = P.ink; for (const ky of [5.2, 9.6]) { g.beginPath(); g.arc(20.9, ky, 1.6, 0, TAU); g.fill(); }
  g.restore();
}
// The ICM's screen, close: paper in the grey panel round it, in its letters
function drawScreen(g, P, x, y, w, h) {
  g.fillStyle = P.icmBezel; g.strokeStyle = P.ink; g.lineWidth = 2; rrect(g, x - 10, y - 10, w + 20, h + 22, 16); g.fill(); g.stroke();
  g.fillStyle = P.screen; rrect(g, x, y, w, h, 8); g.fill(); g.stroke();
}
function veil(g, P, w, h, k) { if (k <= 0) return; g.save(); g.globalAlpha = k; g.fillStyle = P.veil; g.fillRect(0, 0, w, h); g.restore(); }

// The bee (the app's bug report), as it is drawn there: k ink, m its middle block, e its eye; w and y hollow or yellow
const BEE = ['....kk.kk....', '...kwwkwwk...', '...kwwkwwk...', '....kkkkk....', '..kkkkkkkk...', '.kyykmmkyyk..', 'kyeykmmkyykk.', 'kyyykmmkyyk.k', '.kyykmmkyyk..', '..kkkkkkkk...'];
function drawBee(g, P, x, y, u, full) {
  BEE.forEach((row, r) => [...row].forEach((ch, c) => {
    const col = ch === 'k' || ch === 'm' || ch === 'e' ? P.ink : ch === 'y' && full ? P.gold : null;
    if (col) { g.fillStyle = col; g.fillRect(Math.round(x + (c - 6.5) * u), Math.round(y + (r - 5) * u), u, u); }
  }));
}

/* ───────── the drawings, one a move: each draws its picture at t seconds into its loop ───────── */

// In hand: the cube in the middle, its rings under it
const hand = (w, h, n = 3) => { const s = Math.min(w * 0.115, h * 0.13) * (3 / n); return { x: w / 2, y: h * 0.37, s, shadow: false, px: w / 2, py: h * 0.84, gap: Math.min(19, h * 0.095) * (3 / Math.max(3, n)) }; };
const SOLVED = { 2: makeCube(2), 3: makeCube(3), 4: makeCube(4) };
const MIX = { 3: mixOf(3, 9, 7), 2: mixOf(2, 7, 11) };
const ANIMS = {
  cover: { len: 12, h: 230, plain: true, draw(g, P, w, h, t) {
    const L = { x: w / 2, y: h * 0.48, s: Math.min(w, h) * 0.13 };
    const moves = [{ axis: 1, layers: [2], dir: 1 }, { axis: 0, layers: [2], dir: -1 }, { axis: 1, layers: [2], dir: -1 }, { axis: 0, layers: [2], dir: 1 }];
    const c = makeCube(3); let turn = null;
    moves.forEach((m, i) => { const k = span(t, 1 + i * 2.6, 1.55 + i * 2.6); if (k >= 1) turnCube(c, m); else if (k > 0 && !turn) turn = { ...m, ang: m.dir * Q * ease(k) }; });
    drawCube(g, P, c, { ...L, W: mul(rot(1, TAU * t / 12), I3), turn, shadowAt: 1.05 });
    for (let i = 0; i < 3; i++) sparkle(g, P, w / 2 + [-0.32, 0.34, 0.26][i] * w, h * [0.2, 0.3, 0.78][i], 9, span(t % 4, i * 1.2, i * 1.2 + 0.8));
  } },

  pick: { len: 3.8, fade: true, draw(g, P, w, h, t) {
    const oy = h * 0.62, k = ease(span(t, 0.9, 2.2));
    drawOttoman(g, P, w / 2, oy, w * 0.76, h * 0.46);
    const spots = [[-0.26, 0.02, 2], [0, -0.06, 3], [0.26, 0.03, 4]];
    spots.forEach(([dx, dy, n], i) => {
      if (i === 1) return;
      drawCube(g, P, SOLVED[n], { x: w / 2 + dx * w, y: oy + dy * h, s: h * 0.07 * (3 / n) * 0.9, view: TOP_VIEW, shadowAt: 0.7 });
    });
    const view = viewOf(lerp(0.98, 0.46, k), lerp(-0.5, -0.62, k));
    drawCube(g, P, SOLVED[3], { x: w / 2, y: lerp(oy - h * 0.06, h * 0.32, k), s: lerp(h * 0.063, h * 0.11, k), view, shadowAt: lerp(0.7, 1.6, k) });
    drawGlove(g, P, handScript(w, h, [tap(0.62, [w / 2 + 4, oy - h * 0.04], 0.22)]), t);
  } },

  name: { len: 3.4, fade: true, draw(g, P, w, h, t) {
    const oy = h * 0.62, cx = w / 2 - w * 0.2;
    drawOttoman(g, P, w / 2, oy, w * 0.76, h * 0.46);
    drawCube(g, P, SOLVED[2], { x: cx, y: oy, s: h * 0.065 * 1.35, view: TOP_VIEW, shadowAt: 0.7 });
    drawCube(g, P, SOLVED[3], { x: w / 2 + w * 0.2, y: oy - h * 0.02, s: h * 0.06, view: TOP_VIEW, shadowAt: 0.7 });
    drawGlove(g, P, handScript(w, h, [hold(0.6, 2.6, [cx + 3, oy - 4])]), t);
    if (t > 1.0 && t < 2.6) {                           // its name, over it, while the finger stays
      const pop = out(span(t, 1.0, 1.15)), bw = 64, bh = 22, by = oy - h * 0.36;
      g.save(); g.translate(cx, by); g.scale(pop, pop);
      g.fillStyle = P.screen; g.strokeStyle = P.ink; g.lineWidth = 1.5; rrect(g, -bw / 2, -bh / 2, bw, bh, 6); g.fill(); g.stroke();
      poly(g, [[-5, bh / 2], [5, bh / 2], [0, bh / 2 + 6]]); g.fill(); g.stroke();
      g.fillStyle = P.screen; g.fillRect(-4, bh / 2 - 1.5, 8, 3);
      pxText(g, '2×2', 0, -5, 1.5, P.ink, 'center');
      g.restore();
    }
  } },

  putBack: { len: 4.0, fade: true, draw(g, P, w, h, t) {
    const L = hand(w, h), mark = h * 0.72, S = handScript(w, h, [slide(0.55, 1.6, [L.x + 4, L.y], [L.x + 4, mark + 16])]);
    const k = S.at(t).k, drop = ease(span(t, 1.75, 2.6));   // the cube comes down with the finger
    const oy = lerp(h + 60, h * 0.86, ease(span(t, 1.7, 2.5)));
    drawOttoman(g, P, w / 2, oy, w * 0.7, h * 0.3);
    g.save(); g.setLineDash([4, 5]); g.strokeStyle = span(t, 1.25, 1.3) > 0 && t < 1.8 ? P.rust : P.soft; g.lineWidth = 1.5;
    if (t < 1.8) { g.beginPath(); g.moveTo(w * 0.2, mark); g.lineTo(w * 0.8, mark); g.stroke(); }
    g.restore();
    const cy = lerp(L.y, L.y + h * 0.22, k), s = lerp(L.s, L.s * 0.78, clamp(k, 0, 1));
    drawCube(g, P, SOLVED[3], { x: L.x, y: lerp(cy, oy - h * 0.07, drop), s: lerp(s, h * 0.06, drop), view: viewOf(lerp(0.46, 0.98, drop), lerp(-0.62, -0.5, drop)), shadowAt: lerp(1.0, 0.7, drop) });
    drawGlove(g, P, S, t);
  } },

  clackRow: { len: 3.0, draw(g, P, w, h, t, loop) {
    const L = hand(w, h), [x0, y0] = padAt(L.px, L.py, 3, L.gap, 0, 0), [x1] = padAt(L.px, L.py, 3, L.gap, 0, 2);
    const S = handScript(w, h, [slide(0.5, 1.45, [x0, y0], [x1, y0])]), f = S.at(t);   // the layer turns with the finger: back a little, round, a little past, and home
    drawCube(g, P, SOLVED[3], { ...L, turn: { axis: 1, layers: [2], ang: (loop % 4) * Q + Q * f.k } });
    drawPad(g, P, L.px, L.py, 3, L.gap, (r) => f.press && r === 0);
    drawGlove(g, P, S, t);
  } },

  clackCol: { len: 3.0, draw(g, P, w, h, t, loop) {
    const L = hand(w, h), [x0, y0] = padAt(L.px, L.py, 3, L.gap, 2, 2), [, y1] = padAt(L.px, L.py, 3, L.gap, 0, 2);
    const S = handScript(w, h, [slide(0.5, 1.45, [x0, y0], [x0, y1])]), f = S.at(t);
    drawCube(g, P, SOLVED[3], { ...L, turn: { axis: 0, layers: [2], ang: -(loop % 4) * Q - Q * f.k } });
    drawPad(g, P, L.px, L.py, 3, L.gap, (r, c) => f.press && c === 2);
    drawGlove(g, P, S, t);
  } },

  flipSide: { len: 3.0, draw(g, P, w, h, t, loop) {
    const L = hand(w, h), S = handScript(w, h, [slide(0.5, 1.45, [L.x + w * 0.2, L.y + 4], [L.x - w * 0.2, L.y + 4])]);
    drawCube(g, P, SOLVED[3], { ...L, W: rot(1, -(loop % 4) * Q - Q * S.at(t).k) });
    drawPad(g, P, L.px, L.py, 3, L.gap);
    drawGlove(g, P, S, t);
  } },

  flipOver: { len: 3.0, line: true, draw(g, P, w, h, t, loop) {
    const L = hand(w, h), x = L.x - L.s * 1.1, S = handScript(w, h, [slide(0.5, 1.45, [x, L.y + L.s * 1.6], [x, L.y - L.s * 1.6])]);
    edgeLine(g, P, L, h);
    drawCube(g, P, SOLVED[3], { ...L, W: rot(0, -(loop % 4) * Q - Q * S.at(t).k) });
    drawPad(g, P, L.px, L.py, 3, L.gap);
    drawGlove(g, P, S, t);
  } },

  edgeSlide: { len: 3.0, draw(g, P, w, h, t, loop) {   // a slide from just outside the dots, over them: the whole cube turns
    const L = hand(w, h), x0 = L.px - L.gap * 1.5 - 12, x1 = L.px + L.gap * 1.5 + 14;
    const S = handScript(w, h, [slide(0.5, 1.45, [x0, L.py], [x1, L.py])]);
    drawCube(g, P, SOLVED[3], { ...L, W: rot(1, (loop % 4) * Q + Q * S.at(t).k) });
    drawPad(g, P, L.px, L.py, 3, L.gap);
    g.save(); g.strokeStyle = P.teal; g.lineWidth = 2; g.setLineDash([3, 4]);   // the dots' edge
    rrect(g, L.px - L.gap * 1.5, L.py - L.gap * 1.5, L.gap * 3, L.gap * 3, 6); g.stroke(); g.restore();
    drawGlove(g, P, S, t);
  } },

  roll: { len: 3.0, draw(g, P, w, h, t, loop) {
    const L = hand(w, h), ex = edgeLine(g, P, L, h), x = Math.min(w - 26, ex + w * 0.16);
    const S = handScript(w, h, [slide(0.5, 1.45, [x, h * 0.86], [x, h * 0.3])]);   // from the lower right, below the cube even
    drawCube(g, P, SOLVED[3], { ...L, W: rot(2, (loop % 4) * Q + Q * S.at(t).k) });
    drawPad(g, P, L.px, L.py, 3, L.gap);
    drawGlove(g, P, S, t);
  } },

  pullUp: { len: 4.2, fade: true, draw(g, P, w, h, t) {
    const S = handScript(w, h, [slide(0.55, 1.5, [w * 0.62, h * 0.12], [w * 0.62, h * 0.12 + h * 0.352])]);
    const D = h * 0.78, pull = S.at(t).k * 0.34, go = ease(span(t, 1.6, 2.5)), lift = lerp(pull, 1, go) * D;
    drawOttoman(g, P, w / 2, h * 0.64 + lift, w * 0.76, h * 0.42);
    [[-0.24, 0.02, 2], [0, -0.04, 3], [0.24, 0.03, 4]].forEach(([dx, dy, n]) => drawCube(g, P, SOLVED[n], { x: w / 2 + dx * w, y: h * 0.64 + dy * h + lift, s: h * 0.06 * (3 / n) * 0.9, view: TOP_VIEW, shadowAt: 0.7 }));
    g.strokeStyle = P.soft; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, h * 0.7 - D + lift); g.lineTo(w, h * 0.7 - D + lift); g.stroke();   // the sideboard's top
    drawICube(g, P, w / 2, h * 0.45 - D + lift, lerp(1.0, 1.45, go));
    drawGlove(g, P, S, t);
  } },

  tapICube: { len: 4.0, fade: true, draw(g, P, w, h, t) {
    const z = ease(span(t, 1.25, 2.1)), ix = lerp(w * 0.18, w / 2, z), iy = lerp(h * 0.42, h * 0.5, z);
    g.strokeStyle = P.soft; g.lineWidth = 1.5; g.globalAlpha = 1 - z; g.beginPath(); g.moveTo(0, h * 0.62); g.lineTo(w * 0.42, h * 0.62); g.stroke(); g.globalAlpha = 1;
    drawICube(g, P, ix, iy, lerp(0.62, 2.1, z));
    if (z < 1) { g.save(); g.globalAlpha = 1 - z; drawCube(g, P, SOLVED[3], { x: w * 0.64, y: h * 0.42, s: h * 0.1 }); g.restore(); }
    const tx = w * 0.18, ty = h * 0.4;
    drawGlove(g, P, handScript(w, h, [tap(0.62, [tx, ty], 0.18)]), t);
    for (let i = 0; i < 3; i++) if (t > 0.82 + i * 0.09 && t < 1.25) { g.fillStyle = P.rust; g.beginPath(); g.arc(tx - 8 + i * 8, ty - 26, 2.4, 0, TAU); g.fill(); }   // the wait: a double tap's time
  } },

  beatClock: { len: 4.2, fade: true, draw(g, P, w, h, t) {
    const L = hand(w, h), done = t >= 1.55, [x0, y0] = padAt(L.px, L.py, 3, L.gap, 0, 0), [x1] = padAt(L.px, L.py, 3, L.gap, 0, 2);
    const S = handScript(w, h, [slide(0.6, 1.5, [x0, y0], [x1, y0])]), f = S.at(t);
    drawCube(g, P, SOLVED[3], { ...L, turn: { axis: 1, layers: [2], ang: -Q + Q * f.k } });
    drawPad(g, P, L.px, L.py, 3, L.gap, (r) => f.press && r === 0);
    const sec = done ? 42 : 41 + Math.min(0.99, t / 1.55);
    hudBox(g, P, clockText(sec), w - 8, 8, 1.2, done && Math.floor((t - 1.55) * 4) % 2 === 0 && t < 2.6);
    drawGlove(g, P, S, t);
    [[-1.6, -1.1], [1.7, -0.8], [1.4, 1.2], [-1.5, 0.9]].forEach(([dx, dy], i) => sparkle(g, P, L.x + dx * L.s, L.y + dy * L.s, 9, span(t, 1.6 + i * 0.12, 2.3 + i * 0.12)));
  } },

  initials: { len: 5.2, fade: true, draw(g, P, w, h, t) {
    const sx = 18, sy = 14, sw = w - 36, sh = h - 30;
    drawScreen(g, P, sx, sy, sw, sh);
    const s = Math.max(1, Math.min(2, Math.floor(sw / 120)));
    pxText(g, 'NEW TIME', sx + 10, sy + 10, s, P.ink); pxText(g, '00:00:42', sx + sw - 10, sy + 10, s, P.ink, 'right');
    const typed = ['A', 'C', 'E'].filter((_, i) => t > 0.95 + i * 0.7).join('');
    const fly = ease(span(t, 3.5, 4.2)), ry = lerp(sy + 30, sy + 10, fly);
    for (let i = 0; i < 3; i++) { const x = sx + sw / 2 - 30 + i * 22; pxText(g, typed[i] || '_', x, ry, s + 1, P.ink); }
    const keys = 'ABCDEFGHIJKLMN', cols = 7, kw = (sw - 20) / cols, kh = Math.min(20, (sh - 70) / 3), ky = sy + 58;
    const keyAt = (i) => [sx + 10 + (i % cols) * kw + kw / 2, ky + Math.floor(i / cols) * (kh + 4) + kh / 2];
    g.globalAlpha = 1 - fly;
    [...keys].forEach((ch, i) => { const [x, y] = keyAt(i); g.strokeStyle = P.ink; g.lineWidth = 1.2; rrect(g, x - kw / 2 + 2, y - kh / 2, kw - 4, kh, 3); g.stroke(); pxText(g, ch, x, y - 3.5, 1, P.ink, 'center'); });
    const yes = [sx + sw / 2, ky + 2 * (kh + 4) + kh / 2];
    g.fillStyle = P.ink; rrect(g, yes[0] - 26, yes[1] - kh / 2, 52, kh, 3); g.fill(); pxText(g, 'YES', yes[0], yes[1] - 3.5, 1, P.screen, 'center');
    g.globalAlpha = 1;
    drawGlove(g, P, handScript(w, h, [tap(0.9, keyAt(0)), tap(1.6, keyAt(2)), tap(2.3, keyAt(4)), tap(3.05, yes, 0.2)], { c: 4.0 }), t);   // A, C, E, and YES
  } },

  topFive: { len: 4.8, fade: true, draw(g, P, w, h, t) {
    const X = w / 2 + 10, S = handScript(w, h, [slide(0.55, 1.5, [X, h * 0.78], [X, h * 0.3]), slide(2.5, 3.3, [X, h * 0.22], [X, h * 0.85])]);
    const away = clamp(S.k(1, t), 0, 1), sc = lerp(1, 0.35, away);   // the list scrolls with the first slide; the second, down, takes the screen away
    g.save(); g.translate(w / 2, h / 2); g.scale(sc, sc); g.translate(-w / 2, -h / 2); g.globalAlpha *= 1 - away * 0.9;
    const sx = 30, sy = 14, sw = w - 60, sh = h - 30;
    drawScreen(g, P, sx, sy, sw, sh);
    g.save(); rrect(g, sx, sy, sw, sh, 8); g.clip();
    const s = sw > 220 ? 1.5 : 1, scroll = S.k(0, t) * (sh - 34);
    pxText(g, 'TOP 10  3×3', sx + sw / 2, sy + 8, s, P.ink, 'center');
    const names = ['ACE', 'BOB', 'JIM', 'ZOE', 'LIA', 'TOM', 'EVA', 'MAX', 'ROY', 'SUE'];
    names.forEach((nm, i) => { const y = sy + 26 + i * ((sh - 34) / 5) - scroll; if (y < sy + 20 || y > sy + sh - 8) return; pxText(g, `${i + 1} ${nm} 00:0${Math.floor(i / 4)}:${String(30 + i * 3).padStart(2, '0')}`, sx + 10, y, s, P.ink); });
    g.restore(); g.restore();
    drawGlove(g, P, S, t);
  } },

  pause: { len: 4.8, fade: true, draw(g, P, w, h, t) {
    const L = hand(w, h), paused = t > 0.85, dark = span(t, 0.85, 1.05) * (1 - span(t, 2.65, 2.85));
    drawCube(g, P, SOLVED[3], { ...L, turn: { axis: 1, layers: [2], ang: -Q * 0.5 + 0.1 } });
    const glow = t > 2.9 && Math.floor((t - 2.9) * 5) % 2 === 0 && t < 3.7;
    drawPad(g, P, L.px, L.py, 3, L.gap, () => glow);
    const x = hudBox(g, P, clockText(67 + (paused ? 0.9 : t)), w - 8, 8, 1.2);
    hudBox(g, P, paused ? '‖' : '▶', x - 6, 8, 1.2);
    veil(g, P, w, h, dark * 0.85);
    if (dark > 0) { g.save(); g.globalAlpha *= dark; pxText(g, '‖', w / 2, h * 0.3, 4, P.screen, 'center'); pxText(g, 'PAUSE', w / 2, h * 0.3 + 40, 3, P.screen, 'center'); g.restore(); }
    drawGlove(g, P, handScript(w, h, [tap(0.75, [w - 40, 22], 0.2), tap(2.55, [w * 0.4, h * 0.6], 0.2)]), t);   // the clock; then, later, anywhere
  } },

  mixIt: { len: 4.6, fade: true, draw(g, P, w, h, t) {
    const L = hand(w, h), held = t > 0.55 && t < 1.55, open = span(t, 1.4, 1.55) * (1 - span(t, 3.2, 3.4));
    const c = makeCube(3), turn = play(c, MIX[3], t, 1.55, 0.17);
    drawCube(g, P, c, { ...L, turn, open: Math.max(open, held ? 0.25 * span(t, 0.55, 1.4) : 0) });
    hudBox(g, P, t < 1.4 ? 'MIX IT' : t < 3.3 ? 'MIXING...' : 'READY', w - 8, 8, 1.2);
    const glow = t > 3.45 && Math.floor((t - 3.45) * 5) % 2 === 0 && t < 4.2;
    drawPad(g, P, L.px, L.py, 3, L.gap, () => glow);
    const f = drawGlove(g, P, handScript(w, h, [hold(0.5, 1.62, [L.x + 4, L.y + 2])]), t);
    if (held) holdRing(g, P, f.x, f.y, span(t, 0.6, 1.4));
  } },

  giveUp: { len: 4.6, fade: true, draw(g, P, w, h, t) {
    const L = hand(w, h), held = t > 0.55 && t < 1.55, open = span(t, 1.4, 1.55) * (1 - span(t, 3.2, 3.4));
    const c = mixed(3, MIX[3]), turn = play(c, undo(MIX[3]), t, 1.55, 0.17);
    drawCube(g, P, c, { ...L, turn, open: Math.max(open, held ? 0.25 * span(t, 0.55, 1.4) : 0) });
    hudBox(g, P, t < 1.4 ? 'READY' : t < 3.3 ? 'GAME OVER' : 'MIX IT', w - 8, 8, 1.2);
    drawPad(g, P, L.px, L.py, 3, L.gap);
    const f = drawGlove(g, P, handScript(w, h, [hold(0.5, 1.62, [L.x + 4, L.y + 2])]), t);
    if (held) holdRing(g, P, f.x, f.y, span(t, 0.6, 1.4));
  } },

  remix: { len: 6.0, fade: true, h: 230, draw(g, P, w, h, t) {
    const L = hand(w, h * 0.88), held = t > 0.55 && t < 2.65;
    const open = span(t, 1.4, 1.55) * (1 - span(t, 4.4, 4.6));
    // the solve, from 1.55; at 2.6 (two seconds held) it turns round and mixes again from wherever it has got to
    const c = mixed(3, MIX[3]), back = undo(MIX[3]), solved = Math.floor(clamp((Math.min(t, 2.6) - 1.55) / 0.17, 0, back.length));
    let turn = null;
    if (t < 2.6) turn = play(c, back, t, 1.55, 0.17);
    else { for (const m of back.slice(0, solved)) turnCube(c, m); turn = play(c, mixOf(3, 10, 23), t, 2.7, 0.17); }
    drawCube(g, P, c, { ...L, turn, open: Math.max(open, held ? 0.25 * span(t, 0.55, 1.4) : 0) });
    hudBox(g, P, t < 1.4 ? 'READY' : t < 2.6 ? 'GAME OVER' : t < 4.5 ? 'MIXING...' : 'READY', w - 8, 8, 1.2);
    drawGlove(g, P, handScript(w, h, [hold(0.5, 2.72, [L.x + 4, L.y + 2])]), t);
    // the hold's time, as a bar along the foot: its first mark solves (0.8 s), its second remixes (2 s)
    const bx = 22, bw = w - 44, by = h - 26, k = span(t, 0.6, 2.6);
    g.strokeStyle = P.ink; g.lineWidth = 1.5; rrect(g, bx, by, bw, 8, 4); g.stroke();
    if (held || t >= 2.6) { g.fillStyle = P.rust; rrect(g, bx, by, Math.max(8, bw * (t >= 2.6 ? 1 : k)), 8, 4); g.fill(); g.stroke(); }
    for (const [at, word] of [[0.4, 'SOLVE'], [1, 'REMIX']]) { const x = bx + bw * at; g.beginPath(); g.moveTo(x, by - 4); g.lineTo(x, by + 12); g.stroke(); pxText(g, word, Math.min(x, w - 8 - 29), by - 13, 1, P.ink, at === 1 ? 'right' : 'center'); }
  } },

  wide: { len: 3.4, draw(g, P, w, h, t, loop) {
    const L = hand(w, h), [x0, y0] = padAt(L.px, L.py, 3, L.gap, 0, 0), [x1] = padAt(L.px, L.py, 3, L.gap, 0, 2);
    const S = handScript(w, h, [tap(0.55, [x0, y0], 0.13), { t0: 0.88, s0: 1.0, s1: 1.75, t1: 1.86, from: [x0, y0], to: [x1, y0] }], { n: 2 }), f = S.at(t);   // a tap, and a slide right after it: with two fingers, to say double
    drawCube(g, P, SOLVED[3], { ...L, turn: { axis: 1, layers: [2, 0], ang: (loop % 4) * Q + Q * S.k(1, t) } });
    drawPad(g, P, L.px, L.py, 3, L.gap, (r) => f.press && (f.i === 1 ? r < 2 : r === 0));
    drawGlove(g, P, S, t);
  } },

  wide4: { len: 3.4, draw(g, P, w, h, t, loop) {
    const L = hand(w, h, 4), [x0, y0] = padAt(L.px, L.py, 4, L.gap, 1, 0), [x1] = padAt(L.px, L.py, 4, L.gap, 1, 3);
    const S = handScript(w, h, [tap(0.55, [x0, y0], 0.13), { t0: 0.88, s0: 1.0, s1: 1.75, t1: 1.86, from: [x0, y0], to: [x1, y0] }], { n: 2 }), f = S.at(t);
    drawCube(g, P, SOLVED[4], { ...L, turn: { axis: 1, layers: [1, -1], ang: (loop % 4) * Q + Q * S.k(1, t) } });
    drawPad(g, P, L.px, L.py, 4, L.gap, (r) => f.press && (f.i === 1 ? r === 1 || r === 2 : r === 1));
    drawGlove(g, P, S, t);
  } },

  halfTurn: { len: 3.4, draw(g, P, w, h, t, loop) {
    const L = hand(w, h), k = ease(span(t, 1.0, 1.8));
    drawCube(g, P, SOLVED[3], { ...L, W: rot(1, (loop % 2) * Math.PI + Math.PI * k) });
    drawPad(g, P, L.px, L.py, 3, L.gap);
    const tx = L.x + w * 0.3, ty = L.y;
    drawGlove(g, P, handScript(w, h, [tap(0.55, [tx, ty], 0.12), tap(0.8, [tx, ty], 0.13)], { n: 2 }), t);   // two taps, and with two fingers, just because
  } },

  faceTap: { len: 3.0, draw(g, P, w, h, t, loop) {
    const L = hand(w, h), k = ease(span(t, 0.85, 1.55));
    drawCube(g, P, SOLVED[3], { ...L, W: rot(0, (loop % 4) * Q + Q * k) });
    drawPad(g, P, L.px, L.py, 3, L.gap);
    drawGlove(g, P, handScript(w, h, [tap(0.6, cubePoint(L, [0, 1.5, 0]), 0.18)]), t);
  } },

  fling: { len: 4.0, draw(g, P, w, h, t, loop) {
    const L = hand(w, h), spin = 1 - Math.exp(-3 * span(t, 0.75, 3.2)), land = 6 * Q;
    const S = handScript(w, h, [{ t0: 0.42, s0: 0.5, s1: 0.75, t1: 0.77, from: [L.x + w * 0.12, L.y + 4], to: [L.x - w * 0.18, L.y + 4], flick: true }]);   // let go at full speed
    const ang = t < 0.75 ? Q * 0.3 * S.k(0, t) : lerp(Q * 0.3, land, spin / (1 - Math.exp(-3)));
    drawCube(g, P, SOLVED[3], { ...L, W: rot(1, -(loop % 2) * Math.PI - ang) });
    drawPad(g, P, L.px, L.py, 3, L.gap);
    drawGlove(g, P, S, t);
    if (t > 0.8 && t < 2.2) { g.save(); g.globalAlpha *= 1 - span(t, 1.4, 2.2); arrow(g, P, L.x + L.s * 0.9, L.y - L.s * 2.4, L.x - L.s * 0.9, L.y - L.s * 2.4, 4); g.restore(); }   // round and round
  } },


  ready: { len: 3.4, fade: true, small: true, draw(g, P, w, h, t) {
    const L = hand(w, h), j = span(t, 0.8, 1.5);
    drawCube(g, P, SOLVED[3], { ...L, s: L.s * 0.9, W: rot(2, Math.sin(j * Math.PI * 4) * 0.12 * (1 - j)) });
    const glow = t > 1.0 && Math.floor((t - 1.0) * 5) % 2 === 0 && t < 1.8;
    drawPad(g, P, L.px, L.py, 3, L.gap * 0.9, () => glow);
    const x = hudBox(g, P, 'READY', w - 6, 6, 1.2);
    drawGlove(g, P, handScript(w, h, [tap(0.62, [x + 18, 16], 0.18)], { s: 0.85 }), t);
  } },

  insert: { len: 3.6, fade: true, small: true, draw(g, P, w, h, t) {
    const oy = h * 0.66;
    drawOttoman(g, P, w / 2, oy, w * 0.82, h * 0.42);
    [[-0.26, 0.02, 2], [0, -0.05, 3], [0.26, 0.03, 4]].forEach(([dx, dy, n], i) => {
      const k = span(t, 1.0 + i * 0.25, 1.4 + i * 0.25), wob = Math.sin(k * Math.PI * 3) * 0.18 * (1 - k);
      drawCube(g, P, SOLVED[n], { x: w / 2 + dx * w, y: oy + dy * h - Math.sin(k * Math.PI) * 5, s: h * 0.055 * (3 / n), view: viewOf(0.98, -0.5 + wob), shadowAt: 0.7 });
    });
    const x = hudBox(g, P, 'INSERT CUBE', w - 6, 6, 1);
    drawGlove(g, P, handScript(w, h, [tap(0.62, [x + 26, 14], 0.18)], { s: 0.85 }), t);
  } },

  cubeOS: { len: 3.8, fade: true, small: true, draw(g, P, w, h, t) {
    const bx = w - 30, by = h - 30;
    const up = out(span(t, 0.85, 1.15)), wide = out(span(t, 1.1, 1.45)), mh = 4 * 16 + 10, mw = lerp(44, w * 0.8, wide);
    if (up > 0) {                                       // the menu: up out of the button, then out to the left
      g.fillStyle = P.screen; g.strokeStyle = P.ink; g.lineWidth = 1.5; rrect(g, bx + 22 - mw, by - 26 - mh * up, mw, mh * up, 10); g.fill(); g.stroke();
      if (wide > 0.9) ['CONTROLS', 'AUDIO', 'HOW TO PLAY', 'CUBE OS'].forEach((word, i) => pxText(g, word, bx + 22 - mw + 10, by - 26 - mh + 8 + i * 16, 1.2, P.ink));
    }
    g.fillStyle = P.ink; rrect(g, bx - 20, by - 18, 44, 44, 11); g.fill();
    g.fillStyle = P.screen; g.strokeStyle = P.ink; rrect(g, bx - 22, by - 22, 44, 44, 11); g.fill(); g.stroke();
    drawCube(g, P, SOLVED[2], { x: bx, y: by, s: 7, shadow: false });
    drawGlove(g, P, handScript(w, h, [tap(0.62, [bx, by], 0.18)], { s: 0.85 }), t);
  } },

  bee: { len: 4.8, fade: true, small: true, draw(g, P, w, h, t) {
    const hx = 26, hy = 24, up = out(span(t, 0.7, 1.0)) * (1 - span(t, 3.1, 3.4)), k = span(t, 0.75, 2.75);   // its corner, the upper left (3.0.9); its window drops down
    const px = lerp(hx, Math.min(w - 56, hx + 34), up), py = lerp(hy, Math.min(h - 56, hy + h * 0.5), up);
    g.fillStyle = P.gold; g.strokeStyle = P.ink; g.lineWidth = 1.5; g.beginPath(); g.arc(hx, hy, 3.5, 0, TAU); g.fill(); g.stroke();
    if (up > 0) {
      g.save(); g.globalAlpha *= up; g.fillStyle = P.screen; g.beginPath(); g.arc(px, py, 34, 0, TAU); g.fill(); g.stroke();
      g.lineWidth = 4; g.strokeStyle = P.gold; g.lineCap = 'round'; g.beginPath(); g.arc(px, py, 25, -Q, -Q + TAU * k); g.stroke(); g.restore();
    }
    drawBee(g, P, px, py, 3, t > 0.7 && t < 3.3);
    drawGlove(g, P, handScript(w, h, [hold(0.65, 2.9, [hx, hy])], { s: 0.85, marks: false }), t);
    if (t > 3.2) {                                      // and thanks
      const a = span(t, 3.2, 3.4);
      g.save(); g.globalAlpha *= a; const tw = Math.min(w - 20, 150);
      g.fillStyle = P.screen; g.strokeStyle = P.ink; g.lineWidth = 1.5; rrect(g, w / 2 - tw / 2, h - 40, tw, 26, 7); g.fill(); g.stroke();
      pxText(g, 'GRACIAS!', w / 2, h - 32, 1.4, P.ink, 'center'); g.restore();
    }
  } },

  closing: { len: 10, h: 190, plain: true, draw(g, P, w, h, t) {
    const oy = h * 0.66;
    drawOttoman(g, P, w / 2, oy, w * 0.78, h * 0.44);
    [[-0.27, 0.03, 2], [-0.09, -0.07, 3], [0.09, -0.06, 4], [0.27, 0.02, 3]].forEach(([dx, dy, n], i) => {
      const k = span((t + i * 0.7) % 5, 1, 1.5), hop = Math.sin(k * Math.PI) * 6;
      drawCube(g, P, i === 3 ? mixed(3, MIX[3]) : SOLVED[n], { x: w / 2 + dx * w, y: oy + dy * h - hop, s: h * 0.056 * (3 / n), view: TOP_VIEW, shadowAt: 0.7 });
    });
  } },
};
// the line where the right face begins, from the top of the picture to the bottom
function edgeLine(g, P, L, h) {
  const [x] = cubePoint(L, [1.5, 0, 1.5]);
  g.save(); g.strokeStyle = P.teal; g.lineWidth = 2; g.setLineDash([5, 5]); g.beginPath(); g.moveTo(x, 4); g.lineTo(x, h - 4); g.stroke(); g.restore();
  return x;
}

export const BOOKLET_QA = { ANIMS, handScript, drawGlove, tap, slide, hold };   // for a look at a drawing on its own

/* ───────── the gestures' signs, for a card's row of keys ───────── */

function drawSign(g, P, kind, s, col) {
  const c = s / 2; g.strokeStyle = col || P.card; g.fillStyle = col || P.card; g.lineWidth = 2; g.lineCap = 'round'; g.lineJoin = 'round';
  const dot = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
  const ring = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); };
  const arr = (a) => { g.save(); g.translate(c, c); g.rotate(a); g.beginPath(); g.moveTo(-s * 0.3, 0); g.lineTo(s * 0.28, 0); g.moveTo(s * 0.1, -s * 0.18); g.lineTo(s * 0.3, 0); g.lineTo(s * 0.1, s * 0.18); g.stroke(); g.restore(); };
  if (kind === 'tap') { dot(c, c, s * 0.12); ring(c, c, s * 0.28); }
  else if (kind === 'double') { dot(c - s * 0.14, c, s * 0.09); dot(c + s * 0.14, c, s * 0.09); ring(c - s * 0.14, c, s * 0.2); ring(c + s * 0.14, c, s * 0.2); }
  else if (kind === 'hold') { ring(c, c, s * 0.3); g.beginPath(); g.moveTo(c, c); g.lineTo(c, c - s * 0.2); g.moveTo(c, c); g.lineTo(c + s * 0.14, c + s * 0.06); g.stroke(); }
  else if (kind === 'long') { ring(c, c, s * 0.3); g.beginPath(); g.arc(c, c, s * 0.18, -Q, Q * 2.4); g.stroke(); dot(c, c, s * 0.06); }
  else if (kind === 'right') arr(0); else if (kind === 'left') arr(Math.PI); else if (kind === 'up') arr(-Q); else if (kind === 'down') arr(Q);
  else if (kind === 'fling') { arr(Math.PI); g.beginPath(); g.moveTo(c + s * 0.1, c - s * 0.3); g.lineTo(c + s * 0.36, c - s * 0.3); g.moveTo(c + s * 0.18, c + s * 0.3); g.lineTo(c + s * 0.4, c + s * 0.3); g.stroke(); }
  else if (kind === 'line') { g.setLineDash([3, 3]); g.beginPath(); g.moveTo(c, s * 0.14); g.lineTo(c, s * 0.86); g.stroke(); }
  else if (kind === 'then') { g.beginPath(); g.moveTo(c - s * 0.16, c); g.lineTo(c + s * 0.16, c); g.moveTo(c, c - s * 0.16); g.lineTo(c, c + s * 0.16); g.stroke(); }
}

/* ───────── the pages ───────── */

const BASICS = 'THE BASICS', ADVANCED = 'ADVANCED PLAY';
const PAGES = [
  { kind: 'cover' },
  { kind: 'contents' },
  { title: 'PICKING A CUBE', part: BASICS, sign: 'tap', intro: 'Your cubes wait on the ottoman like puppies at the pound. Pick one, play with it, and put it back when you are done. They don\'t mind.', cards: [
    { name: 'Pick It Up', sub: 'Tap a cube', anim: 'pick', keys: ['tap'], text: 'Tap any cube on the ottoman. It floats up into the light, and the camera comes down to say hello.' },
    { name: 'What\'s Its Name?', sub: 'Hold a resting cube', anim: 'name', keys: ['hold'], text: 'Keep a finger on a cube that is resting and it tells you its name. Polite little things.' },
    { name: 'Put It Back', sub: 'Slide it straight down', anim: 'putBack', keys: ['down'], text: 'Slide the cube in your hand straight down, past the mark, and it goes home. Stop short and it bounces back, as if it wasn\'t quite ready to leave.' },
  ] },
  { title: 'CLACKS', part: BASICS, sign: 'right', intro: 'A clack turns one layer. Under the cube sit the dots (that is their name: the dots), laid out like the face you are looking at. Every dot is a handle.', cards: [
    { name: 'Turn a Row', sub: 'Slide along a row of dots', anim: 'clackRow', keys: ['right'], text: 'Slide sideways along a row of dots and its layer turns with your finger. Let go and it snaps onto the nearest quarter turn. Clack.' },
    { name: 'Turn a Column', sub: 'Slide up or down a column', anim: 'clackCol', keys: ['up'], text: 'Up or down a column of dots turns that slice. Flick it and it keeps spinning on its own, like a good fidget toy.' },
  ] },
  { title: 'MOVING THE CUBE', part: BASICS, sign: 'left', intro: 'A slide on the cube, or anywhere beside it, turns the whole thing, so you can snoop on its other sides. It always lands square to you. It is a cube: it likes right angles.', cards: [
    { name: 'Sideways', sub: 'Slide left or right', anim: 'flipSide', keys: ['left'], text: 'Slide left or right, on the cube or anywhere beside it, and it turns about its upright.' },
    { name: 'From the Edges', sub: 'Start just outside the dots', anim: 'edgeSlide', keys: ['right'], text: 'A slide that starts beside the dots, right at their edge, moves the whole cube, even as it rides over them. Only a slide that starts on a dot clacks. The dots are picky like that.' },
    { name: 'Tip', sub: 'Up or down, left of the line', anim: 'flipOver', keys: ['line', 'up'], text: 'An invisible line stands where the cube\'s right face begins, from the top of the screen to the bottom. Left of it, a slide up or down tips the cube over, toward you or away.' },
    { name: 'Roll', sub: 'Up or down, right of the line', anim: 'roll', keys: ['line', 'up'], text: 'Right of the line, anywhere from the top to the very bottom, below the cube too, it rolls instead, as if you had shoved its right face.' },
    { name: 'About Face', sub: 'Double tap beside the cube', anim: 'halfTurn', keys: ['double'], text: 'Two quick taps beside the cube turn it halfway round: the side you tapped goes to the back, in a huff. Tap above or below it and it flips over.' },
    { name: 'Face Me', sub: 'Tap a face', anim: 'faceTap', keys: ['tap'], text: 'Tap any face you can see and it turns to look at you. Rude to stare, but fine.' },
    { name: 'Fling', sub: 'A quick slide, let go', anim: 'fling', keys: ['fling'], text: 'Let go of a slide at speed and the cube keeps spinning, slowing down until it lands on a face. Wheee.' },
  ] },
  { title: 'THE CAMERA', part: BASICS, sign: 'down', intro: 'The ICM on the sideboard is never far away. It is old, but it remembers everyone\'s times.', cards: [
    { name: 'Up to the ICM', sub: 'From the ottoman, pull down', anim: 'pullUp', keys: ['down'], text: 'Pull down anywhere off the cubes. The camera follows your finger; let go past the mark, or flick, and up it goes to the ICM.' },
    { name: 'Tap the ICM', sub: 'With a cube in hand', anim: 'tapICube', keys: ['tap'], text: 'With a cube in hand, tap the ICM. It waits a blink, in case you meant a double tap, and then its screen comes close. Manners.' },
  ] },
  { title: 'HIGH SCORES', part: BASICS, sign: 'tap', intro: 'Every cube keeps its fastest times on the ICM, for everybody who plays. Yes, everybody. No pressure.', cards: [
    { name: 'Beat the Clock', sub: 'Solve it by hand', anim: 'beatClock', keys: ['right'], text: 'The clock starts with your first clack and stops on your last. Turning the whole cube is free: only a clack starts it.' },
    { name: 'Sign Your Name', sub: 'Three letters, then YES', anim: 'initials', keys: ['tap', 'tap', 'tap'], text: 'Make the list and the ICM asks for your initials. Three letters, then YES, and your row drops into the table. Choose wisely: it is forever (until someone faster shows up).' },
    { name: 'The Top Ten', sub: 'Slide to scroll, slide down to leave', anim: 'topFive', keys: ['up', 'down'], text: 'Close up, slide up and down to read the list. To come away, slide down or to the right, tap BACK, or tap the screen twice. We gave you options.' },
  ] },
  { title: 'PAUSE', part: BASICS, sign: 'tap', intro: 'Something came up? Pizza is here? The clock can wait.', cards: [
    { name: 'Take a Break', sub: 'Tap the clock', anim: 'pause', keys: ['tap', 'tap'], text: 'Tap the clock, or the ▶︎ beside it, and the room goes dark. Tap anywhere to come back: the clock stays stopped until your next turn. We don\'t count bathroom breaks.' },
  ], note: 'The clock also stops by itself when you put the cube down or leave the game.' },
  { title: 'MIX & REMIX', part: BASICS, sign: 'hold', intro: 'Pressing and holding the cube does the mixing for you. And, if it comes to that, the giving up.', cards: [
    { name: 'Mix It', sub: 'Hold a solved cube', anim: 'mixIt', keys: ['hold'], text: 'Hold a solved cube. It opens up, shuffles itself, and waits for you: READY. Tapping MIX IT does the same, if holding things isn\'t your thing.' },
    { name: 'Give Up', sub: 'Hold a mixed cube', anim: 'giveUp', keys: ['hold'], text: 'Hold a mixed cube and it solves itself: GAME OVER. That time doesn\'t count. We won\'t tell anyone.' },
    { name: 'Remix', sub: 'Keep holding, two seconds', anim: 'remix', keys: ['long'], text: 'Keep holding past the solve. At two seconds it changes its mind and mixes again, READY for a fresh go. Slide away while it solves and the solve stands.' },
  ] },
  { title: 'WIDE TURNS', part: ADVANCED, sign: 'double', intro: 'Two layers at once, for the moves that need them, and for showing off.', cards: [
    { name: 'Two Layers', sub: 'Tap a dot, then slide from it', anim: 'wide', keys: ['tap', 'then', 'right'], text: 'Tap a dot and slide from it right away: its layer turns together with the middle one. From the middle row, it grabs the outer row on your finger\'s side.' },
    { name: 'The 4×4', sub: 'Tap a middle row, then slide', anim: 'wide4', keys: ['tap', 'then', 'right'], text: 'On the 4×4, a middle row or column of dots turns both middle layers together. Twice the clack.' },
  ] },
  { title: 'ODDS & ENDS', part: ADVANCED, sign: 'tap', intro: 'Little things the room does, for those who poke at everything. We see you.', grid: true, cards: [
    { name: 'READY', sub: 'Tap it', anim: 'ready', keys: ['tap'], text: 'The cube does a little jiggle and its dots light up, to show you where to turn.' },
    { name: 'INSERT CUBE', sub: 'Tap it', anim: 'insert', keys: ['tap'], text: 'The cubes on the ottoman shake one after another, as if to say: pick me!' },
    { name: 'Cube OS', sub: 'Its button', anim: 'cubeOS', keys: ['tap'], text: 'The button at the lower right: Controls, Audio, these Instructions, and every high score.' },
    { name: 'The Bee', sub: 'Hold it', anim: 'bee', keys: ['long'], text: 'Something wrong? With a cube in hand, hold the bee two seconds, until her ring closes, to report it. She is very understanding.' },
  ] },
  { title: 'THE OTHER CUBES', part: ADVANCED, sign: 'tap', intro: 'Finish a cube by hand and the next one drops onto the ottoman, out of nowhere. Some of them have ideas of their own.', cards: [
    { name: 'Axis & Ghost', sub: 'Shape-shifters', keys: ['right'], text: 'They change shape as they turn. They are solved when they look solved: every piece turned alike. Shape first, colour later.' },
    { name: 'Puppet Cube', sub: 'One big corner', keys: ['right'], text: 'One corner is a single big block. A turn that would cut through it is refused, with a shake of the head.' },
    { name: 'The 4×4', sub: 'Four rows of dots', keys: ['tap', 'then', 'right'], text: 'Four rows and four columns of dots. Tap a middle one, then slide, to turn both middle layers together.' },
    { name: 'Square-1', sub: 'Twelfths and slashes', keys: ['right', 'up'], text: 'A row turns the top or the bottom a twelfth at a time, and the middle row flips the middle. A column slashes, a half turn, but only while the cut is clear. Otherwise: no, no.' },
    { name: 'Locked Cubes', sub: 'Dark ones', keys: ['down'], text: 'A dark cube is locked: its card says how many more to finish first. Pull it down, or flick it, to put it back. It is not mad, just waiting.' },
  ] },
  { kind: 'back' },
];

/* ───────── the booklet ───────── */

// Its look is A, Cube OS's own (Marcos's pick of the three tried): paper and ink, windows with striped title bars,
// keys on a lip. The drawings take its colours from the stylesheet's tokens (.bk-a).
const theme = 'a';

// The drawings' colours, read from the look's tokens on an element of the booklet's (it must be in the page)
function palette(el) {
  const cs = getComputedStyle(el), tok = (n) => cs.getPropertyValue(n).trim();
  return {
    paper: tok('--bk-paper'), card: tok('--bk-card'), ink: tok('--bk-ink'), soft: tok('--bk-soft'), teal: tok('--bk-teal'), tealInk: tok('--bk-teal-ink'),
    rust: tok('--bk-rust'), gold: tok('--bk-gold'), leather: tok('--bk-leather'), wood: tok('--bk-wood'), glove: tok('--bk-glove'), gloveShade: tok('--bk-glove-shade'), shade: tok('--bk-shade'),
    veil: tok('--bk-veil'), icmCase: tok('--bk-icm-case'), icmBezel: tok('--bk-icm-bezel'), screen: tok('--bk-screen'), glint: tok('--bk-glint'), panel: tok('--bk-panel'),
    title: tok('--bk-title'), tabSign: tok('--bk-tab-sign'), keySign: tok('--bk-key-sign'), badgeSign: tok('--bk-badge-sign'), chip: tok('--bk-chip'),   // what is drawn on the page's own pieces
    sticker: { u: hexRgb(tok('--bk-s-u')), d: hexRgb(tok('--bk-s-d')), f: hexRgb(tok('--bk-s-f')), b: hexRgb(tok('--bk-s-b')), r: hexRgb(tok('--bk-s-r')), l: hexRgb(tok('--bk-s-l')) },
  };
}

// One card's drawing out of the booklet, with the keys under it and its words, in the booklet's look: for a setting
// that wants to show what it changes (Controls' Disable Roll). play(true) starts it from its beginning; play(false)
// stops it. Its drawing plays as the booklet's do, a dozen frames a second.
export function cardDemo(parent, anim, ctx) {
  const reduce = !!(ctx && ctx.reduceMotion), def = ANIMS[anim];
  let cd = null;
  for (const pg of PAGES) for (const c of pg.cards || []) if (!cd && c.anim === anim) cd = c;
  const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const el = make('div', 'bk bk-a bk-demo'); parent.append(el);
  const P = palette(el), dpr = Math.min(window.devicePixelRatio || 1, 2);
  const c = make('canvas', 'bk-anim'); c.setAttribute('aria-hidden', 'true'); c.style.height = (def.h || (def.small ? 136 : 200)) + 'px';
  const row = make('div', 'bk-keys'); row.append(make('i'));
  for (const k of cd.keys) {
    const key = make('span', 'bk-key'), sc = make('canvas'), kd = Math.min(window.devicePixelRatio || 1, 3);
    sc.width = sc.height = Math.round(18 * kd); sc.style.width = sc.style.height = '18px'; sc.setAttribute('aria-hidden', 'true');
    const g = sc.getContext('2d'); g.setTransform(kd, 0, 0, kd, 0, 0); drawSign(g, P, k, 18, P.keySign);
    key.append(sc); row.append(key);
  }
  row.append(make('i'));
  el.append(c, row, make('p', 'bk-text', cd.text));
  let raf = 0, since = 0, last = -1, w = 0, h = 0;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (!w) { w = c.clientWidth; h = c.clientHeight; if (!w) return; c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); last = -1; }
    const at = (now - since) / 1000, len = def.len, loop = Math.floor(at / len), t = reduce ? len * 0.45 : Math.floor((at - loop * len) * FPS) / FPS;
    const key = loop * 1000 + Math.round(t * FPS);
    if (key === last) return;
    last = key;
    const g = c.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    g.save(); if (def.fade && !reduce) g.globalAlpha = Math.min(1, t / 0.25, (len - t) / 0.25);
    def.draw(g, P, w, h, t, reduce ? 0 : loop); g.restore();
  }
  return {
    el,
    play(on) {
      if (on) { since = performance.now(); last = -1; w = 0; if (!raf) raf = requestAnimationFrame(frame); }
      else if (raf) { cancelAnimationFrame(raf); raf = 0; }
    },
  };
}

// Master Mode's first-time card (eva01): its card of keys, the words beside it and the cube in hand, and the glove trying
// each key in turn while a caption says what it does: the lesson's number (the list of ten drops out of it), the (i)
// (the words go and come back), play (I do the step; tapped again while I play, two keys come in at the card's top to
// go a move back or on), and the hand (your go, a finger of light showing each move; tapped, two fingers: no finger,
// just the words). icons: the scene's pixel pictures, 13 on a side, so the keys look as they do on the card.
const MD = { len: 15.4 };
const M_START = mixOf(3, 9, 23), M_U = { axis: 1, layers: [2], dir: 1 }, M_R = { axis: 0, layers: [2], dir: -1 };
const MD_CUBES = [mixed(3, M_START), mixed(3, M_START.concat([M_U])), mixed(3, M_START.concat([M_U, M_R]))];
function drawMaster(g, P, w, h, t, I) {
  const KW = 36, KH = 34, cx0 = w - KW - 10, cy0 = 10;
  const grow = ease(span(t, 8.1, 8.45)) * (1 - ease(span(t, 9.95, 10.3)));            // the two keys play brings in, and takes away
  const lit = (from, to) => t >= from && t < to;
  const listK = ease(span(t, 1.15, 1.5)) * (1 - ease(span(t, 2.55, 2.85))), num = t >= 2.6 ? 3 : 1;
  const wordsOn = !(t >= 3.85 && t < 5.05), playOn = lit(6.35, 8.05) || lit(9.95, 10.45), stepping = lit(8.05, 9.95);
  const manual = t >= 10.5, two = t >= 12.05, handOn = manual;
  const bitmap = (rows, x, y, u, col) => { g.fillStyle = col; rows.forEach((r, yy) => { for (let xx = 0; xx < r.length; xx++) if (r[xx] === '#') g.fillRect(x + xx * u, y + yy * u, u, u); }); };
  // the words, to the card's left (gone while the (i) has put them away)
  const px = 8, pw = cx0 - px - 10, ph = 66;
  if (wordsOn) {
    g.fillStyle = P.paper; g.strokeStyle = P.ink; g.lineWidth = 2; rrect(g, px, cy0, pw, ph, 10); g.fill(); g.stroke();
    pxText(g, num + '/10 ' + (num === 3 ? 'WHITE CROSS' : 'KNOW IT'), px + 8, cy0 + 7, 1, P.ink);
    g.fillStyle = P.ink; g.fillRect(px + 8, cy0 + 18, pw - 16, 2);
    g.fillStyle = P.soft; [0.92, 0.78, 0.6].forEach((k, i) => g.fillRect(px + 8, cy0 + 25 + i * 8, (pw - 16) * k, 3));
    g.fillRect(px + 8, cy0 + 52, (pw - 16) * (manual ? 0.7 : 0.45), 3);
  }
  // the cube in hand: the step shown (the top row, and a move on by forward), turned back for the player's go
  const cx = (px + cx0) / 2, cy = h * 0.5, cs = Math.min(w, h) * 0.075;
  let cube = MD_CUBES[0], turn = null;
  if (t >= 6.6 && t < 7.5) turn = { axis: 1, layers: [2], ang: M_U.dir * Q * ease(span(t, 6.6, 7.5)) };
  else if (t >= 7.5 && t < 9.05) cube = MD_CUBES[1];
  else if (t >= 9.05 && t < 9.6) { cube = MD_CUBES[1]; turn = { axis: 0, layers: [2], ang: M_R.dir * Q * ease(span(t, 9.05, 9.6)) }; }
  else if (t >= 9.6 && t < 10.5) {                      // the show over: back where the step starts, quickly
    if (t < 10.05) cube = MD_CUBES[2];
    else if (t < 10.25) { cube = MD_CUBES[1]; turn = { axis: 0, layers: [2], ang: M_R.dir * Q * (1 - ease(span(t, 10.05, 10.25))) }; }
    else { cube = MD_CUBES[0]; turn = { axis: 1, layers: [2], ang: M_U.dir * Q * (1 - ease(span(t, 10.25, 10.45))) }; }
  }
  drawCube(g, P, cube, { x: cx, y: cy, s: cs, turn, shadowAt: 1.2 });
  // the finger of light on the player's go, until two fingers put it away
  if (manual && !two) {
    const u = ((t - 10.6) % 1.2) / 1.2, a = cubePoint({ x: cx, y: cy, s: cs }, [2.2, 2.2, 2.6]), b = cubePoint({ x: cx, y: cy, s: cs }, [-2.2, 2.2, 2.6]);
    if (u > 0.08 && u < 0.7) { const k = ease((u - 0.08) / 0.62); g.fillStyle = P.gold; g.strokeStyle = P.ink; g.lineWidth = 2; g.beginPath(); g.arc(lerp(a[0], b[0], k), lerp(a[1], b[1], k) - 4, 8, 0, TAU); g.fill(); g.stroke(); }
  }
  // the card: the two keys play brings in at its top push the rest down
  const keys = [];
  if (grow > 0.01) keys.push({ ic: [I.box, I.back], k: grow }, { ic: [I.box, I.fwd], k: grow });
  keys.push({ ic: [I.box, I.num(num)] }, { ic: wordsOn ? [I.ring, I.i] : [I.iOff] }, { ic: manual ? [I.playInv] : [I.box, I.play], on: playOn }, { ic: [two ? I.two : I.hand], on: handOn && !playOn });
  const at = []; let y = cy0 + 2;
  for (const kq of keys) { const hh = KH * (kq.k ?? 1); at.push({ y, hh }); y += hh; }
  g.fillStyle = P.paper; g.strokeStyle = P.ink; g.lineWidth = 2; rrect(g, cx0, cy0, KW, y - cy0 + 2, 11); g.fill();
  g.save(); rrect(g, cx0, cy0, KW, y - cy0 + 2, 11); g.clip();
  keys.forEach((kq, i) => {
    const { y: ky, hh } = at[i];
    if (kq.on) { g.fillStyle = P.ink; g.fillRect(cx0, ky, KW, hh); }
    if (i > 0 && !kq.on && !keys[i - 1].on) { g.fillStyle = P.soft; g.globalAlpha = 0.5; g.fillRect(cx0 + 8, ky - 1, KW - 16, 2); g.globalAlpha = 1; }
    if (hh > 8) for (const rows of kq.ic) bitmap(rows, cx0 + (KW - 26) / 2, ky + (hh - 26) / 2, 2, kq.on ? P.paper : P.ink);
  });
  g.restore(); rrect(g, cx0, cy0, KW, y - cy0 + 2, 11); g.stroke();
  // the list of lessons, out of the number's key
  if (listK > 0.01) {
    const lw = 118 * Math.min(1, listK * 1.6), lh = 118 * listK, lx = cx0 + KW - lw, ly = at[0].y;
    g.fillStyle = P.paper; g.strokeStyle = P.ink; rrect(g, lx, ly, lw, lh, 11); g.fill(); g.stroke();
    g.save(); rrect(g, lx, ly, lw, lh, 11); g.clip();
    for (let r = 0; r < 10; r++) { const ry = ly + 6 + r * 11; if (r === 2 && t >= 2.25) { g.fillStyle = P.ink; g.fillRect(lx + 4, ry - 2, lw - 8, 11); } pxText(g, String(r + 1).padStart(2, ' '), lx + 8, ry, 1, r === 2 && t >= 2.25 ? P.paper : P.ink); g.fillStyle = r === 2 && t >= 2.25 ? P.paper : P.soft; g.fillRect(lx + 26, ry + 2, lw - 40, 3); }
    g.restore();
  }
  // what is being shown, in the machine's letters
  const CAP = [[0.6, 3.3, 'THE LESSON', 'TAP FOR THE LIST'], [3.3, 6.0, 'THE WORDS', 'ON OR OFF'], [6.0, 7.95, 'PLAY', 'WATCH ME DO THE STEP'],
    [7.95, 10.5, 'PLAY AGAIN', 'GO STEP BY STEP'], [10.5, 12.0, 'THE HAND', 'YOUR GO, WITH A FINGER'], [12.0, MD.len, 'TAP THE HAND', 'JUST THE WORDS']];
  const cap = CAP.find((c) => t >= c[0] && t < c[1]);
  if (cap) {
    g.save(); g.globalAlpha = Math.min(span(t, cap[0], cap[0] + 0.2), 1 - span(t, cap[1] - 0.15, cap[1]));
    pxText(g, cap[2], w / 2, h - 38, 2, P.ink, 'center'); pxText(g, cap[3], w / 2, h - 19, 2, P.soft, 'center');
    g.restore();
  }
  // the glove, trying each key
  const S = handScript(w, h, [tap(1.0, [cx0 + KW / 2, cy0 + 2 + KH / 2]), tap(2.2, [cx0 + KW - 58, cy0 + 2 + 6 + 2 * 11 + 3]), tap(3.7, [cx0 + KW / 2, cy0 + 2 + KH * 1.5]), tap(4.9, [cx0 + KW / 2, cy0 + 2 + KH * 1.5]),
    tap(6.2, [cx0 + KW / 2, cy0 + 2 + KH * 2.5]), tap(7.9, [cx0 + KW / 2, cy0 + 2 + KH * 2.5]), tap(8.8, [cx0 + KW / 2, cy0 + 2 + KH * 1.5]), tap(9.85, [cx0 + KW / 2, cy0 + 2 + KH * 4.5]), tap(11.9, [cx0 + KW / 2, cy0 + 2 + KH * 3.5])]);
  drawGlove(g, P, S, t);
}
/** Master Mode's first-time card: the keys in use, as How to Play shows its moves. Returns { el, play(on) }. */
export function masterDemo(parent, ctx) {
  const reduce = !!(ctx && ctx.reduceMotion), I = ctx.icons;
  const el = document.createElement('div'); el.className = 'bk bk-a bk-demo mm-demo'; parent.append(el);
  const P = palette(el), dpr = Math.min(window.devicePixelRatio || 1, 2);
  const c = document.createElement('canvas'); c.className = 'bk-anim'; c.setAttribute('aria-hidden', 'true'); c.style.height = (ctx.h || 232) + 'px'; el.append(c);
  let raf = 0, since = 0, last = -1, w = 0, h = 0;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (!w) { w = c.clientWidth; h = c.clientHeight; if (!w) return; c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); last = -1; }
    const at = (now - since) / 1000, loop = Math.floor(at / MD.len), t = reduce ? 9 : Math.floor((at - loop * MD.len) * FPS) / FPS, key = loop * 1000 + Math.round(t * FPS);
    if (key === last) return;
    last = key;
    const g = c.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    g.save(); if (!reduce) g.globalAlpha = Math.min(1, t / 0.3, (MD.len - t) / 0.3);
    drawMaster(g, P, w, h, t, I); g.restore();
  }
  return {
    el,
    at: (t) => { since = performance.now() - t * 1000; last = -1; },   // (a test: the drawing at t seconds)
    play(on) {
      if (on) { since = performance.now(); last = -1; w = 0; if (!raf) raf = requestAnimationFrame(frame); }
      else if (raf) { cancelAnimationFrame(raf); raf = 0; }
    },
  };
}

export function makeBooklet(host, ctx) {
  const haptic = ctx.haptic, sound = ctx.sound, reduce = !!ctx.reduceMotion;
  let el = null, scroller = null, numEl = null, cur = 0, isOpen = false, raf = 0, P = null, seen = null, wired = false;
  const pages = [], canvases = [];

  function pixelCanvas(text, s, col) {                  // the machine's letters as a canvas, s CSS pixels a pixel
    const dpr = Math.min(window.devicePixelRatio || 1, 3), w = (text.length * 6 - 1) * s, h = 7 * s;
    const c = document.createElement('canvas'); c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); c.style.width = w + 'px'; c.style.height = h + 'px';
    const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); pxText(g, text, 0, 0, s, col);
    c.setAttribute('aria-hidden', 'true');
    return c;
  }
  function signCanvas(kind, s, col) {
    const dpr = Math.min(window.devicePixelRatio || 1, 3), c = document.createElement('canvas');
    c.width = c.height = Math.round(s * dpr); c.style.width = c.style.height = s + 'px'; c.setAttribute('aria-hidden', 'true');
    const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); drawSign(g, P, kind, s, col);
    return c;
  }
  function animCanvas(key, page, cls, short) {
    const def = ANIMS[key], c = document.createElement('canvas'); c.className = 'bk-anim' + (cls ? ' ' + cls : ''); c.setAttribute('aria-hidden', 'true');
    c.style.height = Math.round((def.h || (def.small ? 136 : 200)) * (short ? 0.74 : 1)) + 'px';   // short: a section's first card, under its head
    canvases.push({ c, def, page, w: 0, h: 0, last: -1, vis: false, since: 0 });
    return c;
  }
  const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

  function card(cd, page, n, small) {
    const a = make('article', 'bk-card' + (small ? ' small' : '') + (cd.anim ? '' : ' words'));
    const tab = make('div', 'bk-tab'); tab.append(pixelCanvas(String(n), 2, P.tabSign), make('span', 'bk-tab-n', String(n)), signCanvas(cd.keys[cd.keys.length - 1], 16, P.tabSign)); a.append(tab);
    const hd = make('div', 'bk-card-head'); hd.append(make('h3', 'bk-name', cd.name), make('p', 'bk-sub', cd.sub)); a.append(hd);
    if (cd.anim) a.append(animCanvas(cd.anim, page, null, n === 1));
    const row = make('div', 'bk-keys'); row.append(make('i'));
    for (const k of cd.keys) { const key = make('span', 'bk-key'); key.append(signCanvas(k, 18, P.keySign)); row.append(key); }
    row.append(make('i')); a.append(row);
    a.append(make('p', 'bk-text', cd.text));
    return a;
  }
  function build() {
    el = make('div', 'log bk bk-' + theme); el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'How to play'); el.tabIndex = -1;
    host.append(el);
    P = palette(el);
    if (getComputedStyle(el).getPropertyValue('--bk-grain').trim() === '1') el.style.backgroundImage = `url(${grain()})`;   // (3.3.7: its own read, not palette()'s helper, gone from here since 3.3.1)
    scroller = make('div', 'bk-scroll'); el.append(scroller);
    const toc = [];
    PAGES.forEach((pg, i) => {
      const sec = make('section', 'bk-page' + (pg.kind ? ' bk-' + pg.kind : '')); sec.setAttribute('aria-label', pg.title || pg.kind);
      if (pg.kind === 'cover') {
        sec.append(make('p', 'bk-kicker', 'Instructions'));
        sec.append(title('THE CUBES', 6, 'bk-cover-title'));
        sec.append(make('p', 'bk-edition', 'First edition'));
        sec.append(animCanvas('cover', i, 'bk-hero'));
        sec.append(make('p', 'bk-intro', 'Eight puzzles in a home library at dusk, a lamp on and an ICM glowing. Snacks not included.'));
        sec.append(make('p', 'bk-fine', 'Please read these instructions before playing, and keep them somewhere safe (they live in Cube OS\'s menu, so that part is easy). Scroll down to read on.'));
      } else if (pg.kind === 'contents') {
        sec.append(head('CONTENTS', 'tap', null));
        const list = make('div', 'bk-toc'); sec.append(list); toc.push(list);
      } else if (pg.kind === 'back') {
        sec.append(title('THANK YOU', 4, 'bk-back-title'), title('FOR PLAYING!', 4, 'bk-back-title'));
        sec.append(animCanvas('closing', i, 'bk-hero'));
        sec.append(make('p', 'bk-intro', 'Now go and turn something.'));
        sec.append(make('p', 'bk-fine', 'The Cubes · Cube OS'));
      } else {
        sec.append(head(pg.title, pg.sign, pg.part, pg.intro));
        const box = make('div', pg.grid ? 'bk-grid' : 'bk-cards');
        pg.cards.forEach((cd, j) => box.append(card(cd, i, j + 1, pg.grid)));
        sec.append(box);
        if (pg.note) sec.append(make('p', 'bk-note', pg.note));
      }
      const num = make('div', 'bk-folio'); if (i > 0) num.append(pixelCanvas(String(i), 2, P.chip)); if (i > 0) sec.append(num);
      scroller.append(sec); pages.push(sec);
    });
    // the contents: each part, its pages, a tap takes you there
    for (const part of [BASICS, ADVANCED]) {
      toc[0].append(make('h4', 'bk-part', part));
      PAGES.forEach((pg, i) => {
        if (pg.part !== part) return;
        const b = make('button', 'bk-line'); b.type = 'button';
        b.append(make('span', 'bk-line-name', pg.title[0] + pg.title.slice(1).toLowerCase()), make('span', 'bk-dots'), make('span', 'bk-line-num', String(i)));
        b.addEventListener('click', () => { go(i); });
        toc[0].append(b);
      });
    }
    // the foot: OK puts it away (and nothing else: the scroll and the contents are the way about)
    const foot = make('div', 'bk-foot');
    numEl = make('span', 'bk-num');                     // (where you are: kept, though not shown)
    const ok = make('button', 'bk-btn'); ok.type = 'button'; ok.setAttribute('aria-label', 'Close the instructions'); ok.append(pixelCanvas('OK', 2, P.ink));
    ok.addEventListener('click', () => { if (close()) sound.select(); }); foot.append(ok);
    el.append(foot);
    // which drawings are in view: each starts from its beginning as it comes in
    seen = new IntersectionObserver((list) => {
      for (const e of list) { const v = canvases.find((q) => q.c === e.target); if (!v) continue; if (e.isIntersecting && !v.vis) { v.since = performance.now(); v.last = -1; } v.vis = e.isIntersecting; }
    }, { root: scroller, threshold: 0.15 });
    for (const v of canvases) seen.observe(v.c);
    scroller.addEventListener('scroll', where, { passive: true });
    gestures();
    if (!wired) { wired = true; window.addEventListener('resize', () => { if (isOpen) { for (const v of canvases) v.w = 0; where(); } }); }
  }
  // a title, both ways: in the machine's letters, and as words for a look that sets its titles in type
  function title(text, px, cls) {
    const t = make('span', 'bk-t ' + cls); t.append(pixelCanvas(text, px, P.title), make('span', 'bk-t-text', text));
    return t;
  }
  function head(text, sign, part, intro) {
    const h = make('header', 'bk-head');
    const badge = make('span', 'bk-badge'); badge.append(signCanvas(sign, 22, P.badgeSign));
    const top = make('div', 'bk-head-top'); top.append(badge, title(text, 3, 'bk-title')); h.append(top);
    if (part) h.append(make('p', 'bk-kicker', part));
    if (intro) h.append(make('p', 'bk-intro', intro));
    return h;
  }
  function grain() {                                    // paper: a few specks of ink and of light, scattered
    const c = document.createElement('canvas'); c.width = c.height = 160;
    const g = c.getContext('2d');
    let s = 9;
    const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < 900; i++) { g.fillStyle = rnd() < 0.5 ? P.shade : P.glint; g.globalAlpha = 0.25 + rnd() * 0.35; g.fillRect(rnd() * 160, rnd() * 160, 1, 1); }
    return c.toDataURL();
  }

  function mark() {                                    // the section in view, in its circle at the foot
    numEl.replaceChildren(pixelCanvas(cur === 0 ? '·' : String(cur), 2, P.chip));
    numEl.setAttribute('aria-label', 'Section ' + cur + ' of ' + (PAGES.length - 1));
  }
  function where() {                                   // the section whose head has passed a third of the way down
    const line = scroller.scrollTop + scroller.clientHeight * 0.33;
    let i = 0; for (let k = 0; k < pages.length; k++) if (pages[k].offsetTop <= line) i = k;
    if (scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2) i = pages.length - 1;
    if (i !== cur) { cur = i; mark(); }
  }
  function go(i) {                                     // to a section's head
    i = clamp(i, 0, PAGES.length - 1);
    scroller.scrollTo({ top: pages[i].offsetTop, behavior: reduce ? 'auto' : 'smooth' });
    if (i !== cur) { cur = i; mark(); haptic.select(); }
  }
  function gestures() {
    let gs = null;
    // as every overlay: a slide to the right, a pull down from the top, or a push on past the end (a fresh one, that
    // starts at the end) carries it with the finger, and past a mark puts it away; short of it, it springs back
    el.addEventListener('touchstart', (e) => {
      const t = e.touches[0];
      gs = { x: t.clientX, y: t.clientY, top: scroller.scrollTop <= 0, end: scroller.scrollTop >= scroller.scrollHeight - scroller.clientHeight - 1, mode: '', d: 0 };
    }, { passive: true });
    el.addEventListener('touchmove', (e) => {
      if (!gs) return;
      const t = e.touches[0], dx = t.clientX - gs.x, dy = t.clientY - gs.y;
      if (!gs.mode) {
        if (Math.hypot(dx, dy) < 8) return;
        gs.mode = dx > Math.abs(dy) ? 'side' : gs.top && dy > 0 ? 'down' : gs.end && dy < 0 ? 'past' : 'scroll';
      }
      if (gs.mode === 'scroll') return;
      e.preventDefault();
      gs.d = Math.max(0, gs.mode === 'side' ? dx : gs.mode === 'down' ? dy : -dy);
      el.style.transition = 'none';
      el.style.transform = gs.mode === 'side' ? `translateX(${gs.d}px)` : gs.mode === 'down' ? `translateY(${gs.d * 0.7}px)` : `translateY(${-Math.min(48, gs.d * 0.25)}px)`;
    }, { passive: false });
    const end = () => {
      if (!gs) return;
      const g0 = gs; gs = null;
      if (g0.mode && g0.mode !== 'scroll' && !(g0.d > (g0.mode === 'past' ? 110 : 80) && close())) { el.style.transition = ''; el.style.transform = ''; }
    };
    el.addEventListener('touchend', end); el.addEventListener('touchcancel', end);
    el.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { scroller.scrollBy({ top: 160, behavior: reduce ? 'auto' : 'smooth' }); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { scroller.scrollBy({ top: -160, behavior: reduce ? 'auto' : 'smooth' }); e.preventDefault(); }
      else if (e.key === 'PageDown') { go(cur + 1); e.preventDefault(); } else if (e.key === 'PageUp') { go(cur - 1); e.preventDefault(); }
      else if (e.key === 'Escape' && close()) e.preventDefault();
    });
  }

  function frame(now) {
    raf = 0;
    if (!isOpen) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    for (const v of canvases) {
      if (!v.vis) continue;
      if (!v.w) {                                       // sized once its page is laid out
        const w = v.c.clientWidth, h = v.c.clientHeight; if (!w) continue;
        v.w = w; v.h = h; v.c.width = Math.round(w * dpr); v.c.height = Math.round(h * dpr); v.last = -1;
      }
      const since = (now - v.since) / 1000, len = v.def.len;
      const loop = Math.floor(since / len), t = reduce ? len * 0.45 : Math.floor((since - loop * len) * FPS) / FPS;
      const key = loop * 1000 + Math.round(t * FPS);
      if (key === v.last) continue;
      v.last = key;
      const g = v.c.getContext('2d');
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, v.w, v.h);
      g.save();
      if (v.def.fade && !reduce) g.globalAlpha = Math.min(1, t / 0.25, (len - t) / 0.25);
      v.def.draw(g, P, v.w, v.h, t, reduce ? 0 : loop);
      g.restore();
    }
    raf = requestAnimationFrame(frame);
  }

  function open(already) {                             // already: up when the room comes in (the Sidecar's start), with no rise and no sound
    if (!el) build();
    if (isOpen) return;
    isOpen = true; el.style.transform = '';
    el.style.transition = already ? 'none' : '';
    void el.offsetWidth; el.classList.add('open'); host.classList.add('sheet-up');
    if (already) { void el.offsetWidth; el.style.transition = ''; }
    mark(); for (const v of canvases) { v.since = performance.now(); v.last = -1; }
    if (!already) { haptic.select(); sound.swish(); }
    if (!raf) raf = requestAnimationFrame(frame);
    setTimeout(() => { if (isOpen) el.focus({ preventScroll: true }); }, 50);
  }
  function close() {
    if (!isOpen) return false;
    isOpen = false; el.style.transition = ''; el.style.transform = ''; el.classList.remove('open'); host.classList.remove('sheet-up'); haptic.select();
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    return true;
  }
  return { open, close, isOpen: () => isOpen, go: (i) => go(i), page: () => cur, pages: PAGES.length, scroller: () => scroller };
}
