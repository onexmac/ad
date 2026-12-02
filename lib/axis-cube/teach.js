// Master Mode's teacher (eva01): a 3×3 as it is seen, and the way a beginner solves it, a step at a time.
//
// It knows nothing of the room: no DOM, no three.js. The scene hands it the cube as it stands (any mix: it is read, not
// remembered) and gets back a plan, a list of small steps (chunks), each with the lesson it belongs to, the moves, in the
// order a person learning would make them, and two things to say: why (said while the step is shown, done for the
// player) and text, what to do and how (for the player's own go). The method is the one everybody learns first, layer
// by layer, cut into ten lessons, each with its own why, said while its first step is shown:
//   1 know your cube (the middles, yellow on top, a look all round)   2 the daisy (white edges round the yellow middle)
//   3 the white cross   4 the trick (four moves, and a first white corner with them)   5 the other white corners
//   6 the middle layer   7 the yellow cross   8 the yellow edges   9 the yellow corners home   10 and turned
// with yellow on top and white underneath all the way. This app turns rows and columns, so the top, the bottom, the
// left and the right: never the face toward the viewer, nor the back. Whatever a method does with the front is done
// here by flipping the cube so that the front is the right, turning the right column, and flipping back; and the cube
// is flipped, too, whenever the piece being worked on would otherwise be out of sight.
//
// The frame is the viewer's: +x to the right, +y up, +z toward the eye. A move is { a, s, d }: about axis a (0 x, 1 y,
// 2 z), the layer on side s (1, -1; 2 is the whole cube: a flip), a quarter turn, d = 1 the right-handed way about the
// axis and -1 the other (so R, U and F, clockwise as their faces are looked at, are all d = -1). A piece is known by its
// home cell in the solved cube (its colours: +x blue, -x green, +y yellow, -y white, +z orange, -z red, the scene's
// FACE_N) and stands at one of the 24 turns of a cube, a number.

const G = [[1, 0, 0, 0, 0, -1, 0, 1, 0], [0, 0, 1, 0, 1, 0, -1, 0, 0], [0, -1, 0, 1, 0, 0, 0, 0, 1]];   // a quarter about x, y, z
const mul = (A, B) => { const C = new Array(9); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) C[r * 3 + c] = A[r * 3] * B[c] + A[r * 3 + 1] * B[3 + c] + A[r * 3 + 2] * B[6 + c]; return C; };
const app = (M, v) => [M[0] * v[0] + M[1] * v[1] + M[2] * v[2], M[3] * v[0] + M[4] * v[1] + M[5] * v[2], M[6] * v[0] + M[7] * v[1] + M[8] * v[2]];
const tr = (A) => [A[0], A[3], A[6], A[1], A[4], A[7], A[2], A[5], A[8]];

// the 24 turns, and how they compose
const R24 = [[1, 0, 0, 0, 1, 0, 0, 0, 1]], IDX = new Map([[R24[0].join(), 0]]);
for (let i = 0; i < R24.length; i++) for (const g of G) { const m = mul(g, R24[i]), k = m.join(); if (!IDX.has(k)) { IDX.set(k, R24.length); R24.push(m); } }
const MULT = R24.map((a) => R24.map((b) => IDX.get(mul(a, b).join())));
const QUARTER = G.map((g) => ({ 1: IDX.get(g.join()), [-1]: IDX.get(tr(g).join()) }));
const INV = R24.map((r) => IDX.get(tr(r).join()));

const FACE = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const faceOf = (v) => FACE.findIndex((f) => f[0] === v[0] && f[1] === v[1] && f[2] === v[2]);
const RIGHT = 0, LEFT = 1, UP = 2, DOWN = 3, FRONT = 4;
const BLUE = 0, YELLOW = 2, WHITE = 3;   // by home face (green 1, orange 4, red 5)
export const COLOURS = ['blue', 'green', 'yellow', 'white', 'orange', 'red'];
// The words (Marcos, 2 Dec: "Put the instructions of master mode in Spanish as well"): every sentence here is the English,
// said through SAY, which the scene points at its own tr() (es.js), so a step reads in the player's language. A step's
// words are worked out each time they are read, never kept, so a switch of language turns them where they stand.
const fill = (s, v) => { if (v) for (const k in v) s = s.split('{' + k + '}').join(v[k]); return s; };
let SAY = fill;
export function setSay(fn) { SAY = fn || fill; }
const name = (f) => SAY(COLOURS[f]);
const says = (...parts) => parts.filter(Boolean).map((p) => SAY(p)).join(' ');   // sentences, each said on its own, one after another

// the 26 pieces, by home cell; where each stands at each turn; its stickers (the faces its home cell touches)
const HOMES = [];
for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) if (x || y || z) HOMES.push([x, y, z]);
const ID = (h) => HOMES.findIndex((q) => q[0] === h[0] && q[1] === h[1] && q[2] === h[2]);
const POS = HOMES.map((h) => R24.map((r) => app(r, h)));
const STK = HOMES.map((h) => FACE.map((f, k) => (f[0] * h[0] + f[1] * h[1] + f[2] * h[2] === 1 ? k : -1)).filter((k) => k >= 0));
const DIR = R24.map((r) => FACE.map((f) => faceOf(app(r, f))));   // DIR[o][f]: where a sticker of home face f points at turn o
const kind = (h) => (h[0] ? 1 : 0) + (h[1] ? 1 : 0) + (h[2] ? 1 : 0);
const CENTRES = HOMES.map((h, i) => (kind(h) === 1 ? i : -1)).filter((i) => i >= 0);
const edgesOf = (y) => HOMES.map((h, i) => (kind(h) === 2 && h[1] === y ? i : -1)).filter((i) => i >= 0);
const cornersOf = (y) => HOMES.map((h, i) => (kind(h) === 3 && h[1] === y ? i : -1)).filter((i) => i >= 0);
const W_EDGES = edgesOf(-1), M_EDGES = edgesOf(0), Y_EDGES = edgesOf(1), W_CORNERS = cornersOf(-1), Y_CORNERS = cornersOf(1);
// The cube's own turn (where its middles stand: a middle turned in place stays in place), and every piece's turn told
// from it, so that a flip of the whole cube changes nothing
const frameOf = (S) => { for (let o = 0; o < 24; o++) if (CENTRES.every((c) => POS[c][o].join() === POS[c][S[c]].join())) return o; return 0; };
const fromMiddles = (S) => { const w = INV[frameOf(S)]; return S.map((o) => MULT[w][o]); };
/** What a step is about, by piece: those of its lesson that it leaves somewhere else (or turned another way), with the
 *  middles they are measured against. Kept bright while the step is taught and the rest greyed: the grey is the
 *  instruction. A step that moves none of its lesson's own (a flip, a look round): the lesson's. */
function stepFocus(lesson, S0, S1) {
  const a = fromMiddles(S0), b = fromMiddles(S1), of = focusOf(lesson);
  const moved = of.filter((i) => !CENTRES.includes(i) && a[i] !== b[i]);
  return moved.length ? moved.concat(of.filter((i) => CENTRES.includes(i))) : of;
}
/** A piece of the scene's, by its home cell: the number the teacher knows it by (-1: not one of the 26). */
export const pieceId = (cell0) => ID(cell0);
/** What a lesson builds, by piece: kept bright while it is taught, the rest dimmed, so the goal stands out. With
 *  them, the middles they are measured against. */
export function focusOf(lesson) {
  const cen = (f) => ID(FACE[f]), sides = [0, 1, 4, 5].map(cen), yel = cen(YELLOW), wht = cen(WHITE);
  switch (lesson) {
    case 1: return CENTRES.slice();
    case 2: return W_EDGES.concat(yel);
    case 3: return W_EDGES.concat(wht, sides);
    case 4: case 5: return W_CORNERS.concat(W_EDGES, wht, sides);
    case 6: return M_EDGES.concat(sides);
    case 7: return Y_EDGES.concat(yel);
    case 8: return Y_EDGES.concat(yel, sides);
    case 9: case 10: return Y_CORNERS.concat(yel, sides);
    default: return HOMES.map((_, i) => i);
  }
}

/* ───────── the cube ───────── */

export const solvedCube = () => HOMES.map(() => 0);
export const key = (S) => String.fromCharCode(...S.map((o) => 65 + o));
/** The scene's 3×3: its pieces ({ cell0, M }, in its own frame) and V, its frame as the viewer sees it (9 numbers). */
export function fromApp(pieces, V) {
  const S = solvedCube();
  for (const p of pieces) { const i = ID(p.cell0); if (i >= 0) S[i] = IDX.get(mul(V, p.M).join()); }
  return S;
}
export function apply(S, m) {
  const r = QUARTER[m.a][m.d];
  for (let i = 0; i < S.length; i++) if (m.s === 2 || POS[i][S[i]][m.a] === m.s) S[i] = MULT[r][S[i]];
  return S;
}
export const inverse = (m) => ({ a: m.a, s: m.s, d: -m.d });
const after = (S, moves) => { const T = S.slice(); for (const m of moves) apply(T, m); return T; };

const TOKENS = { R: [0, 1, -1], L: [0, -1, 1], U: [1, 1, -1], D: [1, -1, 1], F: [2, 1, -1], B: [2, -1, 1], x: [0, 2, -1], y: [1, 2, -1], z: [2, 2, -1] };
/** "R U R' U2 y'" as moves (a half turn is two quarters). */
export function parse(text) {
  const out = [];
  for (const t of text.split(/\s+/).filter(Boolean)) {
    const [a, s, d] = TOKENS[t[0]], inv = t.includes("'"), m = { a, s, d: inv ? -d : d };
    out.push(m); if (t.includes('2')) out.push({ ...m });
  }
  return out;
}
/** A move in words, as this app makes it. */
export function words(m) {
  if (m.s === 2) return SAY(m.a === 1 ? (m.d < 0 ? 'Flip the cube left' : 'Flip the cube right') : m.a === 0 ? (m.d < 0 ? 'Tip the cube back' : 'Tip the cube forward') : (m.d < 0 ? 'Roll the cube right' : 'Roll the cube left'));
  if (m.a === 1) return SAY(m.s > 0 ? (m.d < 0 ? 'Top row left' : 'Top row right') : (m.d < 0 ? 'Bottom row left' : 'Bottom row right'));
  if (m.a === 0) return SAY(m.s > 0 ? (m.d < 0 ? 'Right column up' : 'Right column down') : (m.d < 0 ? 'Left column up' : 'Left column down'));
  return SAY(m.d < 0 ? 'Front clockwise' : 'Front anticlockwise');   // (never asked for: this app does not turn the front)
}
/** The gesture that makes a move here: a row or a column of dots (pos 1: the top one, the right one) slid by (dx, dy)
 *  (dy up), the dial turned (cw), or the whole cube: flipped sideways, tipped (left of the line) or rolled (right of it). */
export function gesture(m) {
  if (m.s === 2) return m.a === 1 ? { kind: 'flip', dx: m.d, dy: 0 } : m.a === 0 ? { kind: 'tip', dx: 0, dy: -m.d } : { kind: 'roll', dx: 0, dy: m.d };
  if (m.a === 1) return { kind: 'row', pos: m.s, dx: m.d, dy: 0 };
  if (m.a === 0) return { kind: 'col', pos: m.s, dx: 0, dy: -m.d };
  return { kind: 'dial', cw: m.d < 0 };
}
/** The scene's own turn for a move: which of its axes, which side, which way (V: its frame as the viewer sees it). */
export function toBody(m, V) {
  for (let k = 0; k < 3; k++) { const v = V[m.a * 3 + k]; if (v) return { axis: k, side: m.s === 2 ? 2 : v * m.s, dir: v * m.d }; }
  return null;
}
/** A turn of the scene's (its axis, a side, a quarter the right-handed way) as the viewer sees it. */
export function fromBody(axis, side, V) {
  for (let a = 0; a < 3; a++) { const v = V[a * 3 + axis]; if (v) return { a, s: v * side, d: v }; }
  return null;
}
/** The flips that take the cube from one way of standing (V0) to another (V1): none, one, two or three quarters. */
export function flipsBetween(V0, V1) {
  const want = V1.join(), seen = new Map([[V0.join(), []]]), queue = [V0];
  const FLIPS = [[1, -1], [1, 1], [0, -1], [0, 1], [2, -1], [2, 1]];
  while (queue.length) {
    const V = queue.shift(), path = seen.get(V.join());
    if (V.join() === want) return path;
    for (const [a, d] of FLIPS) { const W = mul(d > 0 ? G[a] : tr(G[a]), V); if (!seen.has(W.join())) { seen.set(W.join(), path.concat({ a, s: 2, d })); queue.push(W); } }
  }
  return [];
}
export const turnV = (V, m) => mul(m.d > 0 ? G[m.a] : tr(G[m.a]), V);

const centres = (S) => { const c = new Array(6); for (const i of CENTRES) c[faceOf(POS[i][S[i]])] = STK[i][0]; return c; };
const okAt = (cen, i, o) => STK[i].every((f) => cen[DIR[o][f]] === f);          // every sticker on the face of its own colour
const ok = (S, i, cen) => okAt(cen || centres(S), i, S[i]);
const at = (S, i) => POS[i][S[i]];
const isAt = (S, i, p) => { const q = at(S, i); return q[0] === p[0] && q[1] === p[1] && q[2] === p[2]; };
const pieceAt = (S, p) => { for (let i = 0; i < S.length; i++) if (isAt(S, i, p)) return i; return -1; };
const colourAt = (S, p, face) => { const i = pieceAt(S, p); return STK[i].find((f) => DIR[S[i]][f] === face); };
export const isSolved = (S) => { const cen = centres(S); return S.every((o, i) => okAt(cen, i, o)); };

/* ───────── the method ───────── */

export const LESSONS = [
  null,
  { title: 'KNOW YOUR CUBE', short: 'Yellow on top, white under.', goal: 'Yellow on top, white underneath, and a look all round.', face: { side: 'TOP', grid: '....Y....' }, why: "The six middles never move, so they say where everything goes. Every lesson starts the same way: yellow on top, white underneath." },
  { title: 'THE DAISY', short: 'White edges round yellow.', goal: 'Four white edges round the yellow middle, like petals.', face: { side: 'TOP', grid: '.W.WYW.W.' }, why: 'The white edges go first. Parked round the yellow middle they are out of the way, and each can drop to its place later in one move.' },
  { title: 'THE WHITE CROSS', short: 'A white cross underneath.', goal: 'A white cross underneath, each arm on its own colour.', face: { side: 'BOTTOM', grid: '.W.WWW.W.' }, why: "Each petal drops onto its own colour's middle, so the white cross lands with its sides already matching." },
  { title: 'THE TRICK', short: 'The first white corner home.', goal: 'The first white corner home, with four moves.', face: { side: 'BOTTOM', grid: 'WW.WWW.W.' }, why: 'Four moves that touch only the front right corner and the top. Repeat them and a white corner always drops home.' },
  { title: 'WHITE CORNERS', short: 'The white layer done.', goal: 'All four white corners home: the white layer done.', face: { side: 'BOTTOM', grid: 'WWWWWWWWW' }, why: 'The same trick for the other three corners. When all four are in, the whole white layer is done.' },
  { title: 'THE MIDDLE LAYER', short: 'The middle row in.', goal: 'The middle row: its four edges in, two layers done.', face: { side: 'FRONT', grid: '...RRRRRR' }, why: 'The edges with no yellow belong in the middle row. These moves walk one in and put the white layer back as it was.' },
  { title: 'THE YELLOW CROSS', short: 'A yellow cross on top.', goal: 'A yellow cross on top.', face: { side: 'TOP', grid: '.Y.YYY.Y.' }, why: 'Now the yellow edges face up, without breaking the two finished layers: a dot becomes an L, an L a line, a line a cross.' },
  { title: 'YELLOW EDGES', short: 'Arms over their middles.', goal: 'Each arm of the yellow cross over its own middle.', face: { side: 'FRONT', grid: '.R.RRRRRR' }, why: 'The yellow cross is up. Now its sides have to match the middles below them.' },
  { title: 'CORNERS HOME', short: 'Corners in their own spots.', goal: 'Every yellow corner in its own spot, however turned.', face: { side: 'TOP', grid: '*Y*YYY*Y*' }, why: "Corners go to their spots first, however they are turned. Turning them right comes last." },
  { title: 'CORNERS TURNED', short: 'Every corner yellow up.', goal: 'Every corner yellow side up: solved.', face: { side: 'TOP', grid: 'YYYYYYYYY' }, why: 'The last moves turn each corner in place until its yellow is up. The bottom gets messy in between, and comes back on its own.' },
];
const Y1 = parse('y'), Y3 = parse("y'"), Y2 = parse('y y'), U1 = parse('U'), U3 = parse("U'"), U2 = parse('U U');
// (the front never turns here: where the method says F, the cube is flipped right, the right column turned, and the cube
// flipped back; where it turns the front in the second half of a move, the cube is flipped once and the half finished there)
const SEXY = parse("R U R' U'"), INSERT_R = parse("U R U' R' y U' L' U L"), INSERT_L = parse("U' L' U L y' U R U' R'");
const CROSS = parse("y' R y R U R' U' y' R' y"), SUNE = parse("R U R' U R U U R'"), NIKLAS = parse("U R U' L' U R' U' L"), TWIST = parse("R' D' R D");

// the fewest whole-cube flips about the upright (or turns of the top) after which test holds: none, one either way, two
function turnsTo(S, options, test) {
  for (const mv of options) if (test(after(S, mv))) return mv;
  return null;
}
const flipTo = (S, test) => turnsTo(S, [[], Y1, Y3, Y2], test);
const topTo = (S, test) => turnsTo(S, [[], U1, U3, U2], test);

const isPetal = (i, o) => POS[i][o][1] === 1 && DIR[o][DOWN] === UP;   // a white edge in the top layer, its white up
const lessonOf = (S) => {
  const cen = centres(S), all = (list) => list.every((i) => okAt(cen, i, S[i]));
  if (!all(W_EDGES)) return W_EDGES.some((i) => !okAt(cen, i, S[i]) && !isPetal(i, S[i])) ? 2 : 3;
  if (!all(W_CORNERS)) return W_CORNERS.some((i) => okAt(cen, i, S[i])) ? 5 : 4;   // the first corner is the trick's lesson; the rest, the corners'
  if (!all(M_EDGES)) return 6;
  if (!Y_EDGES.every((i) => DIR[S[i]][UP] === UP)) return 7;
  if (!all(Y_EDGES)) return 8;
  if (!Y_CORNERS.every((i) => placed(S, i, cen))) return 9;
  return 10;
};
// a corner between its own three colours, however it is turned
function placed(S, i, cen) {
  const p = [0, 0, 0];
  for (const f of STK[i]) { const d = FACE[cen.indexOf(f)]; p[0] += d[0]; p[1] += d[1]; p[2] += d[2]; }
  return isAt(S, i, p);
}

// The daisy: the fewest moves (the top and bottom rows, the left and right columns, and the cube flipped about its
// upright) that bring one more white edge up beside the yellow middle, leaving every petal already there, and every
// edge already home, as it was. The cube's own turning is part of the search: its last number is how it has been flipped.
const DAISY_MOVES = ['U', "U'", 'D', "D'", 'R', "R'", 'L', "L'", 'y', "y'"].map((t) => parse(t)[0]);
function daisyPath(S, target, cen0) {
  const start = W_EDGES.map((i) => S[i]).concat(0), tn = W_EDGES.indexOf(target), cens = new Map();
  const cenAt = (f) => { if (!cens.has(f)) { const c = new Array(6); for (let d = 0; d < 6; d++) c[DIR[f][d]] = cen0[d]; cens.set(f, c); } return cens.get(f); };
  const keep = W_EDGES.map((i, n) => (okAt(cen0, i, start[n]) ? 2 : isPetal(i, start[n]) ? 1 : 0));
  const done = (st) => isPetal(target, st[tn]) && W_EDGES.every((i, n) => keep[n] === 0 || (keep[n] === 2 ? okAt(cenAt(st[4]), i, st[n]) : isPetal(i, st[n])));
  const seen = new Map([[start.join(), null]]);
  let layer = [start];
  for (let depth = 0; depth < 9 && layer.length; depth++) {
    const next = [];
    for (const st of layer) {
      if (done(st)) { const path = []; for (let k = st.join(); seen.get(k); k = seen.get(k).from) path.unshift(seen.get(k).m); return path; }
      for (const m of DAISY_MOVES) {
        const r = QUARTER[m.a][m.d], nx = st.map((o, n) => (m.s === 2 || (n < 4 && POS[W_EDGES[n]][o][m.a] === m.s) ? MULT[r][o] : o)), k = nx.join();
        if (!seen.has(k)) { seen.set(k, { from: st.join(), m }); next.push(nx); }
      }
    }
    layer = next;
  }
  return null;
}

/** The whole way from here to solved, in steps: [{ lesson, kind, text, why, moves }]. intro: from the very start, with the
 *  first lesson's look all round the cube. */
export function plan(S0, opts) {
  const S = S0.slice(), out = [], intro = !!(opts && opts.intro);
  // a step's text and why: English, or a function that says it (with its colours), read in the language of the moment
  const lazy = (t) => (typeof t === 'function' ? t : () => (t ? SAY(t) : ''));
  const emit = (lesson, kindOf, text, moves, why) => {
    if (!moves.length) return;
    const S0 = S.slice(); for (const m of moves) apply(S, m);
    const c = { lesson, kind: kindOf, moves: moves.map((m) => ({ ...m })), focus: stepFocus(lesson, S0, S) };
    Object.defineProperty(c, 'text', { get: lazy(text), enumerable: true });
    Object.defineProperty(c, 'why', { get: lazy(why), enumerable: true });
    out.push(c);
  };
  let toured = !intro;
  for (let guard = 0; guard < 300 && !isSolved(S); guard++) {
    const cen = centres(S), lesson = lessonOf(S);
    if (cen[UP] !== YELLOW) {                             // yellow on top, white underneath, all the way
      const where = cen.indexOf(YELLOW);
      const flips = where === DOWN ? parse('x x') : where === FRONT ? parse('x') : where === RIGHT ? parse("z'") : where === LEFT ? parse('z') : parse("x'");
      emit(toured ? lessonOf(after(S, flips)) : 1, 'orient', 'Turn the whole cube until the yellow middle is on top and white underneath: slide on the cube to flip it.', flips,
        'Every step is told from one hold, yellow on top and white underneath. The middles never move, so the hold always works.');
      continue;
    }
    if (!toured) { toured = true; emit(1, 'tour', opts && opts.tourRight ? 'Flip the cube right four times, and look at each side as it comes to the front.' : 'Flip the cube left four times, and look at each side as it comes to the front.', parse(opts && opts.tourRight ? "y' y' y' y'" : 'y y y y'), 'Each side passes the front once. Knowing where the colours sit is how you find the pieces later.'); continue; }
    if (lesson === 2) {
      // the white edge that takes the fewest moves
      let best = null;
      for (const t of W_EDGES) {
        if (okAt(cen, t, S[t]) || isPetal(t, S[t])) continue;
        const path = daisyPath(S, t, cen);
        if (path && (!best || path.length < best.length)) best = path;
      }
      if (best) { emit(2, 'daisy', best[0].s === 2 ? 'Flip the cube to bring the next white edge round, then up beside the yellow middle, its white on top.' : 'Bring this white edge up beside the yellow middle, its white on top. Four of them make the daisy.', best,
        'Up beside the yellow it waits out of the way: the moves for the next edges cannot knock it off.'); continue; }
    }
    if (lesson <= 3) {
      // a petal: the cube flipped until its other colour's middle is on the right, the top turned until it is over it, the right column twice
      let best = null;
      for (const i of W_EDGES) {
        if (!isPetal(i, S[i]) || okAt(cen, i, S[i])) continue;
        const c = STK[i].find((f) => f !== WHITE), fl = flipTo(S, (T) => centres(T)[RIGHT] === c), T = after(S, fl), tp = topTo(T, (Q) => isAt(Q, i, [1, 1, 0]));
        if (!best || fl.length + tp.length < best.fl.length + best.tp.length) best = { c, fl, tp };
      }
      if (best) {
        const c = best.c, said = best.fl.length + best.tp.length ? () => SAY('Bring the {c} middle to the right, and the white-{c} petal over it. Then the right column, twice: down it goes.', { c: name(c) })
          : () => SAY('The white-{c} petal is over its own middle. Now the right column, twice: down it goes.', { c: name(c) });
        emit(3, 'petal', said, best.fl.concat(best.tp, parse('R R')), 'Over its own middle, two turns take it straight down to the white, and the other petals stay where they are.'); continue;
      }
    }
    if (lesson === 4 || lesson === 5) {
      const todo = W_CORNERS.filter((i) => !okAt(cen, i, S[i])), top = todo.filter((i) => at(S, i)[1] === 1);
      // the trick as often as it takes to drop corner i in (1, 3 or 5 times from above its home; 2 or 4 from in it, twisted): 0 if it never does
      const reps = (T, i) => { const Q = T.slice(); for (let n = 1; n <= 5; n++) { for (const m of SEXY) apply(Q, m); if (ok(Q, i)) return n; } return 0; };
      const again = (n) => { for (let k = 1; k < n; k++) emit(lesson, 'trick', k === n - 1 ? 'Once more, the same four, and it is home.' : 'Not home yet: the same four moves again.', SEXY, 'The same trick again. Each round turns the corner a little further; it takes one, three or five.'); };
      if (top.length) {
        // a white corner in the top layer: its home (between its two side colours) to the front right, the corner right above it
        let best = null;
        for (const i of top) {
          const [c1, c2] = STK[i].filter((f) => f !== WHITE);
          const fl = flipTo(S, (T) => { const c = centres(T); return (c[FRONT] === c1 && c[RIGHT] === c2) || (c[FRONT] === c2 && c[RIGHT] === c1); });
          const tp = topTo(after(S, fl), (Q) => isAt(Q, i, [1, 1, 1]));
          if (!best || fl.length + tp.length < best.fl.length + best.tp.length) best = { i, c1, c2, fl, tp };
        }
        const { c1, c2 } = best;
        if (best.fl.length + best.tp.length) emit(lesson, 'corner-find', () => SAY('The white-{a}-{b} corner lives between the {a} and {b} middles. Bring that spot to the front right, the corner right above it.', { a: name(c1), b: name(c2) }), best.fl.concat(best.tp),
          'The trick only works at the front right, so the corner has to wait there, right above its home.');
        const n = reps(S, best.i) || 1;
        emit(lesson, 'trick', n > 1 ? 'The trick: right column up, top row left, right column down, top row right. Repeat until the corner drops in, white down.' : 'The trick: right column up, top row left, right column down, top row right. The corner drops in, white down.', SEXY,
          'The trick moves this one corner and the top, nothing else, so the white already in place stays put.');
        again(n);
      } else {
        const i = todo[0], fl = flipTo(S, (T) => isAt(T, i, [1, -1, 1])), n = reps(after(S, fl), i) || 1;
        emit(lesson, 'trick', () => says(fl.length && 'Flip the cube.', 'A white corner sits wrong below. The trick lifts it out: right column up, top row left, right column down, top row right.'), fl.concat(SEXY),
          'A corner stuck in the wrong spot below has to come up first. Then it goes home like any other.');
        again(n);
      }
      continue;
    }
    if (lesson === 6) {
      const todo = M_EDGES.filter((i) => !okAt(cen, i, S[i])), top = todo.filter((i) => at(S, i)[1] === 1);
      if (top.length) {
        let best = null;
        for (const i of top) {
          const ct = STK[i].find((f) => DIR[S[i]][f] === UP), cs = STK[i].find((f) => f !== ct);
          const fl = flipTo(S, (T) => centres(T)[FRONT] === cs), tp = topTo(after(S, fl), (Q) => isAt(Q, i, [0, 1, 1]));
          if (!best || fl.length + tp.length < best.fl.length + best.tp.length) best = { i, ct, cs, fl, tp };
        }
        const { cs, ct } = best;
        if (best.fl.length + best.tp.length) emit(6, 'edge-find', () => SAY("The {s}-{t} edge has no yellow. Bring the {s} middle to face you, the edge's {s} side right over it.", { s: name(cs), t: name(ct) }), best.fl.concat(best.tp),
          'Lined up over its own middle, it only has to go left or right.');
        const right = centres(S)[RIGHT] === best.ct;
        emit(6, right ? 'insert-right' : 'insert-left', right ? () => SAY('It goes right, beside {c}. Four moves, flip the cube left, four more: it walks in.', { c: name(ct) }) : () => SAY('It goes left, beside {c}. The same, mirrored: four moves, flip right, four more.', { c: name(ct) }), right ? INSERT_R : INSERT_L,
          'The first four make room, the flip and the last four put the white layer back: only the edge has moved.');
      } else {
        const i = todo[0], fl = flipTo(S, (T) => isAt(T, i, [1, 0, 1]));
        emit(6, 'insert-right', () => says(fl.length && 'Flip the cube.', 'An edge sits wrong in the middle layer. The same moves take it out to the top.'), fl.concat(INSERT_R),
          'An edge in the wrong slot has to come out first. Then it goes in like any other.');
      }
      continue;
    }
    if (lesson === 7) {
      // dot, L, line, cross: the moves once, twice or three times, the top turned each time so the yellow edges lie
      // right for it (an L at the back left, a line from left to right). Which way is right is found by trying them.
      const upCount = (T) => Y_EDGES.filter((i) => DIR[T[i]][UP] === UP).length, TOPS = [[], U1, U3, U2];
      const ways = (T, left) => {                         // the fewest rounds from T to the cross: [[top turns], ...] or null
        if (upCount(T) === 4) return [];
        if (!left) return null;
        let best = null;
        for (const tp of TOPS) { const rest = ways(after(T, tp.concat(CROSS)), left - 1); if (rest && (!best || rest.length + 1 < best.length)) best = [tp].concat(rest); }
        return best;
      };
      const rounds = ways(S, 3) || [[]];
      rounds.forEach((tp, n) => {
        const said = () => says(tp.length && 'Turn the top so the yellow edges lie right.', n > 0 ? 'The same again: front turn, the trick, front turn back.' : 'Flip right, right up, flip back: that turns the front. Then the trick, and the front back.');
        emit(7, 'cross', said, tp.concat(CROSS), 'Turning the front, the trick and the front back flips yellow edges up, and leaves the layers below as they were.');
      });
      continue;
    }
    if (lesson === 8) {
      const matched = (T) => { const c = centres(T); return Y_EDGES.filter((i) => okAt(c, i, T[i])).length; };
      const home = topTo(S, (T) => matched(T) === 4);
      if (home) { emit(8, 'align', 'Turn the top row until every yellow edge matches the middle below it.', home, 'Sometimes a turn of the top is all it takes.'); continue; }
      // two match: the cube held whichever way lets seven moves (and a turn of the top) finish it; none does when the two are opposite
      let best = null;
      for (const tp of [[], U1, U3, U2]) for (const fl of [[], Y1, Y3, Y2]) {
        if (best) break;
        const T = after(S, tp.concat(fl, SUNE));
        if (matched(after(S, tp)) >= 2 && topTo(T, (Q) => matched(Q) === 4)) best = { tp, fl };
      }
      const b8 = best;
      if (b8) emit(8, 'swap', () => says(b8.tp.length ? 'Turn the top until two edges match their middles.' : 'Two edges match their middles.', b8.fl.length && 'Flip them to the back and the right.', 'Seven moves swap the other two.'), b8.tp.concat(b8.fl, SUNE),
        'Seven moves swap two edges of the top, and leave everything else where it was.');
      else emit(8, 'swap', 'The matching edges face each other. The seven moves once, and two will sit side by side.', SUNE, 'Facing each other the seven moves cannot finish them, but once round puts two side by side.');
      continue;
    }
    if (lesson === 9) {
      const allPlaced = (T) => { const c = centres(T); return Y_CORNERS.every((i) => placed(T, i, c)); };
      let best = null;
      for (const fl of [[], Y1, Y3, Y2]) for (const reps of [1, 2]) {
        if (best) break;
        const moves = fl.concat(NIKLAS, reps === 2 ? NIKLAS : []);
        if (Y_CORNERS.some((i) => placed(S, i, cen)) && allPlaced(after(S, moves))) best = { fl, reps };
      }
      if (best) {
        const flipped = best.fl.length > 0;
        emit(9, 'cycle', () => says(flipped ? 'One corner is between its own colours. Flip it to the front right.' : 'The front right corner is between its own colours.', 'Eight moves send the other three round.'), best.fl.concat(NIKLAS), 'Eight moves send three corners round, one spot each, and leave the front right one where it is.');
        if (best.reps === 2) emit(9, 'cycle', 'Round once more: the same eight moves.', NIKLAS, 'Eight moves send three corners round, one spot each, and leave the front right one where it is.');
      } else emit(9, 'cycle', 'No corner is between its own colours yet. The eight moves once, and one will be.', NIKLAS, 'With none home, the eight moves once bring one home: then the rest go round it.');
      continue;
    }
    // 10: each corner in turn at the front right, twisted until its yellow is up; only the top row moves between them
    const yellowUp = (T, p) => colourAt(T, p, UP) === YELLOW, SPOTS10 = [[1, 1, 1], [1, 1, -1], [-1, 1, -1], [-1, 1, 1]];
    let first = true;
    for (let n = 0; n < 12 && SPOTS10.some((p) => !yellowUp(S, p)); n++) {
      if (!yellowUp(S, [1, 1, 1])) {
        emit(10, 'twist', first ? 'The cube will look broken. It is not. Right column down, bottom row left, right column up, bottom row right.' : 'This corner now: right column down, bottom row left, right column up, bottom row right.', TWIST,
          'Four moves twist the front right corner in place. The bottom gets messy, and comes back when the top is done.');
        emit(10, 'twist', 'And again, the same four.', TWIST, 'Twice round turns the corner a third of the way. Keep going until its yellow is up.');
        first = false;
      } else {
        const tp = turnsTo(S, [U1, U3, U2], (T) => !yellowUp(T, [1, 1, 1]));
        emit(10, 'next', 'Yellow is up. Turn ONLY the top row: the next twisted corner to the front right. Do not flip the cube.', tp || U1,
          'Only the top moves now, so the bottom stays as the twists left it, waiting to come back.');
      }
    }
    const home = topTo(S, isSolved);
    if (home && home.length) emit(10, 'home', 'Turn the top row home. That is it: solved.', home, 'One turn of the top and every colour meets its middle.');
    if (!isSolved(S)) break;                               // (not from a cube that can be solved)
  }
  return { chunks: out, solved: isSolved(S) };
}
export const lesson = lessonOf;
