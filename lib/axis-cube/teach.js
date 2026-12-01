// Master Mode's teacher (eva01): a 3×3 as it is seen, and the way a beginner solves it, a step at a time.
//
// It knows nothing of the room: no DOM, no three.js. The scene hands it the cube as it stands and gets back a plan,
// a list of small steps (chunks), each with the stage it belongs to, what to say, and the moves, in the order a
// person learning would make them. The method is the one everybody learns first, layer by layer:
//   1 the daisy (white edges round the yellow middle)   2 the white cross   3 the white corners
//   4 the middle layer   5 the yellow cross   6 the yellow edges   7 the yellow corners to their places   8 and turned
// with yellow on top and white underneath all the way, and the cube turned as a whole (a flip) whenever the piece being
// worked on would otherwise be out of sight, or out of reach: this app turns rows, columns and the face toward the
// viewer (the dial), never the back.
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

const FACE = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const faceOf = (v) => FACE.findIndex((f) => f[0] === v[0] && f[1] === v[1] && f[2] === v[2]);
const RIGHT = 0, LEFT = 1, UP = 2, DOWN = 3, FRONT = 4;
const BLUE = 0, YELLOW = 2, WHITE = 3;   // by home face (green 1, orange 4, red 5)
export const COLOURS = ['blue', 'green', 'yellow', 'white', 'orange', 'red'];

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
  if (m.s === 2) return m.a === 1 ? (m.d < 0 ? 'Flip the cube left' : 'Flip the cube right') : m.a === 0 ? (m.d < 0 ? 'Tip the cube back' : 'Tip the cube forward') : (m.d < 0 ? 'Roll the cube right' : 'Roll the cube left');
  if (m.a === 1) return (m.s > 0 ? 'Top row ' : 'Bottom row ') + (m.d < 0 ? 'left' : 'right');
  if (m.a === 0) return (m.s > 0 ? 'Right column ' : 'Left column ') + (m.d < 0 ? 'up' : 'down');
  return 'Dial ' + (m.d < 0 ? 'clockwise' : 'anticlockwise');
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

export const STAGES = [
  null,
  { title: 'THE DAISY', goal: 'Four white edges round the yellow middle, like petals.' },
  { title: 'THE WHITE CROSS', goal: 'Each petal down to the bottom, beside its own colour.' },
  { title: 'WHITE CORNERS', goal: 'The four white corners in. The bottom layer is done.' },
  { title: 'THE MIDDLE LAYER', goal: 'Four edges with no yellow, each between its two colours.' },
  { title: 'THE YELLOW CROSS', goal: 'A yellow cross on top. The sides need not match yet.' },
  { title: 'YELLOW EDGES', goal: 'The cross turned so every edge matches its side.' },
  { title: 'PLACE THE CORNERS', goal: 'Each yellow corner between its own three colours.' },
  { title: 'TURN THE CORNERS', goal: 'Every corner turned yellow up. Solved.' },
];
const Y1 = parse('y'), Y3 = parse("y'"), Y2 = parse('y y'), U1 = parse('U'), U3 = parse("U'"), U2 = parse('U U');
const SEXY = parse("R U R' U'"), INSERT_R = parse("U R U' R' U' F' U F"), INSERT_L = parse("U' L' U L U F U' F'");
const CROSS = parse("F R U R' U' F'"), SUNE = parse("R U R' U R U U R'"), NIKLAS = parse("U R U' L' U R' U' L"), TWIST = parse("R' D' R D");

// the fewest whole-cube flips about the upright (or turns of the top) after which test holds: none, one either way, two
function turnsTo(S, options, test) {
  for (const mv of options) if (test(after(S, mv))) return mv;
  return null;
}
const flipTo = (S, test) => turnsTo(S, [[], Y1, Y3, Y2], test);
const topTo = (S, test) => turnsTo(S, [[], U1, U3, U2], test);

const isPetal = (i, o) => POS[i][o][1] === 1 && DIR[o][DOWN] === UP;   // a white edge in the top layer, its white up
const stageOf = (S) => {
  const cen = centres(S), all = (list) => list.every((i) => okAt(cen, i, S[i]));
  if (!all(W_EDGES)) return W_EDGES.some((i) => !okAt(cen, i, S[i]) && !isPetal(i, S[i])) ? 1 : 2;
  if (!all(W_CORNERS)) return 3;
  if (!all(M_EDGES)) return 4;
  if (!Y_EDGES.every((i) => DIR[S[i]][UP] === UP)) return 5;
  if (!all(Y_EDGES)) return 6;
  if (!Y_CORNERS.every((i) => placed(S, i, cen))) return 7;
  return 8;
};
// a corner between its own three colours, however it is turned
function placed(S, i, cen) {
  const p = [0, 0, 0];
  for (const f of STK[i]) { const d = FACE[cen.indexOf(f)]; p[0] += d[0]; p[1] += d[1]; p[2] += d[2]; }
  return isAt(S, i, p);
}

// The daisy: the fewest turns of the top, the bottom, the right and left columns and the dial that bring one more white
// edge up beside the yellow middle, leaving every petal already there (and every edge already home) as it was.
const DAISY_MOVES = ['U', "U'", 'D', "D'", 'R', "R'", 'F', "F'", 'L', "L'"].map((t) => parse(t)[0]);
function daisyPath(S, target, cen) {
  const start = W_EDGES.map((i) => S[i]), keep = W_EDGES.map((i, n) => (okAt(cen, i, start[n]) ? 2 : isPetal(i, start[n]) ? 1 : 0)), tn = W_EDGES.indexOf(target);
  const done = (st) => isPetal(target, st[tn]) && W_EDGES.every((i, n) => keep[n] === 0 || (keep[n] === 2 ? okAt(cen, i, st[n]) : isPetal(i, st[n])));
  const seen = new Map([[start.join(), null]]);
  let layer = [start];
  for (let depth = 0; depth < 8 && layer.length; depth++) {
    const next = [];
    for (const st of layer) {
      if (done(st)) { const path = []; for (let k = st.join(); seen.get(k); k = seen.get(k).from) path.unshift(seen.get(k).m); return path; }
      for (const m of DAISY_MOVES) {
        const r = QUARTER[m.a][m.d], nx = st.map((o, n) => (POS[W_EDGES[n]][o][m.a] === m.s ? MULT[r][o] : o)), k = nx.join();
        if (!seen.has(k)) { seen.set(k, { from: st.join(), m }); next.push(nx); }
      }
    }
    layer = next;
  }
  return null;
}

/** The whole way from here to solved, in steps: [{ stage, kind, text, moves }]. */
export function plan(S0) {
  const S = S0.slice(), out = [];
  const emit = (stage, kindOf, text, moves) => { if (!moves.length) return; out.push({ stage, kind: kindOf, text, moves: moves.map((m) => ({ ...m })) }); for (const m of moves) apply(S, m); };
  const name = (f) => COLOURS[f];
  for (let guard = 0; guard < 300 && !isSolved(S); guard++) {
    const cen = centres(S), stage = stageOf(S);
    if (cen[UP] !== YELLOW) {                             // yellow on top, white underneath, all the way
      const where = cen.indexOf(YELLOW);
      const flips = where === DOWN ? parse('x x') : where === FRONT ? parse('x') : where === RIGHT ? parse("z'") : where === LEFT ? parse('z') : parse("x'");
      emit(stageOf(after(S, flips)), 'orient', 'Turn the whole cube so the yellow middle is on top. Slide on the cube, not on the dots.', flips);   // (the stage as it is once yellow is up)
      continue;
    }
    if (stage === 1) {
      // the white edge that takes the fewest moves, the cube flipped first so that it is in sight (on the front or the right)
      let best = null;
      for (const t of W_EDGES) {
        if (okAt(cen, t, S[t]) || isPetal(t, S[t])) continue;
        for (const fl of [[], Y1, Y3, Y2]) {
          const T = after(S, fl), p = at(T, t);
          if (p[2] !== 1 && p[0] !== 1) continue;
          const path = daisyPath(T, t, centres(T));
          if (path && (!best || fl.length + path.length < best.cost)) best = { cost: fl.length + path.length, moves: fl.concat(path), flipped: fl.length > 0 };
        }
      }
      if (best) { emit(1, 'daisy', best.flipped ? 'Flip the cube to bring a white edge round. Then up it goes, beside the yellow middle, white on top.' : 'A white edge goes up beside the yellow middle, white on top. Four make a daisy.', best.moves); continue; }
    }
    if (stage <= 2) {
      // a petal: the cube flipped until its other colour's middle faces the viewer, the top turned until it is over it, the dial twice
      let best = null;
      for (const i of W_EDGES) {
        if (!isPetal(i, S[i]) || okAt(cen, i, S[i])) continue;
        const c = STK[i].find((f) => f !== WHITE), fl = flipTo(S, (T) => centres(T)[FRONT] === c), T = after(S, fl), tp = topTo(T, (Q) => isAt(Q, i, [0, 1, 1]));
        if (!best || fl.length + tp.length < best.fl.length + best.tp.length) best = { c, fl, tp };
      }
      if (best) {
        const said = (best.fl.length + best.tp.length ? `Bring the ${name(best.c)} middle to face you, and the white-${name(best.c)} petal over it. Then` : `The white-${name(best.c)} petal is over its own middle. Now`) + ' the dial, twice: down it goes.';
        emit(2, 'petal', said, best.fl.concat(best.tp, parse('F F'))); continue;
      }
    }
    if (stage === 3) {
      const todo = W_CORNERS.filter((i) => !okAt(cen, i, S[i])), top = todo.filter((i) => at(S, i)[1] === 1);
      // the trick as often as it takes to drop corner i in (1, 3 or 5 times from above its home; 2 or 4 from in it, twisted): 0 if it never does
      const reps = (T, i) => { const Q = T.slice(); for (let n = 1; n <= 5; n++) { for (const m of SEXY) apply(Q, m); if (ok(Q, i)) return n; } return 0; };
      const again = (n) => { for (let k = 1; k < n; k++) emit(3, 'trick', k === n - 1 ? 'Once more, the same four, and it is home.' : 'Not home yet. The same four moves again.', SEXY); };
      if (top.length) {
        // a white corner in the top layer: its home (between its two side colours) to the front right, the corner right above it
        let best = null;
        for (const i of top) {
          const [c1, c2] = STK[i].filter((f) => f !== WHITE);
          const fl = flipTo(S, (T) => { const c = centres(T); return (c[FRONT] === c1 && c[RIGHT] === c2) || (c[FRONT] === c2 && c[RIGHT] === c1); });
          const tp = topTo(after(S, fl), (Q) => isAt(Q, i, [1, 1, 1]));
          if (!best || fl.length + tp.length < best.fl.length + best.tp.length) best = { i, c1, c2, fl, tp };
        }
        if (best.fl.length + best.tp.length) emit(3, 'corner-find', `The white-${name(best.c1)}-${name(best.c2)} corner lives between the ${name(best.c1)} and ${name(best.c2)} middles. Bring that spot to the front right, and the corner above it.`, best.fl.concat(best.tp));
        const n = reps(S, best.i) || 1;
        emit(3, 'trick', 'The four-move trick: right up, top left, right down, top right.' + (n > 1 ? ' Repeat until the corner drops in, white down.' : ' The corner drops in, white down.'), SEXY);
        again(n);
      } else {
        const i = todo[0], fl = flipTo(S, (T) => isAt(T, i, [1, -1, 1])), n = reps(after(S, fl), i) || 1;
        emit(3, 'trick', (fl.length ? 'Flip the cube. ' : '') + 'A white corner sits wrong in the bottom layer. The four-move trick lifts it: right up, top left, right down, top right.', fl.concat(SEXY));
        again(n);
      }
      continue;
    }
    if (stage === 4) {
      const todo = M_EDGES.filter((i) => !okAt(cen, i, S[i])), top = todo.filter((i) => at(S, i)[1] === 1);
      if (top.length) {
        let best = null;
        for (const i of top) {
          const ct = STK[i].find((f) => DIR[S[i]][f] === UP), cs = STK[i].find((f) => f !== ct);
          const fl = flipTo(S, (T) => centres(T)[FRONT] === cs), tp = topTo(after(S, fl), (Q) => isAt(Q, i, [0, 1, 1]));
          if (!best || fl.length + tp.length < best.fl.length + best.tp.length) best = { i, ct, cs, fl, tp };
        }
        if (best.fl.length + best.tp.length) emit(4, 'edge-find', `The ${name(best.cs)}-${name(best.ct)} edge has no yellow. Bring the ${name(best.cs)} middle to face you, and the edge's ${name(best.cs)} side over it.`, best.fl.concat(best.tp));
        const right = centres(S)[RIGHT] === best.ct;
        emit(4, 'insert', right ? `It goes right, beside ${name(best.ct)}. Eight moves: the top turns away, then the right column and the dial walk it in.` : `It goes left, beside ${name(best.ct)}. The same eight moves, mirrored, with the left column.`, right ? INSERT_R : INSERT_L);
      } else {
        const i = todo[0], fl = flipTo(S, (T) => isAt(T, i, [1, 0, 1]));
        emit(4, 'insert', (fl.length ? 'Flip the cube. ' : '') + 'An edge sits wrong in the middle layer. The same eight moves take it out to the top.', fl.concat(INSERT_R));
      }
      continue;
    }
    if (stage === 5) {
      // dot, L, line, cross: the six moves once, twice or three times, the top turned each time so the yellow edges lie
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
      rounds.forEach((tp) => {
        const now = upCount(S);
        const said = now === 0 ? 'No yellow edge is up: a dot. Six moves: dial clockwise, the four-move trick, dial back.'
          : (tp.length ? 'Turn the top so the yellow edges lie right. ' : '') + 'The same six: dial clockwise, the four-move trick, dial back.';
        emit(5, 'cross', said, tp.concat(CROSS));
      });
      continue;
    }
    if (stage === 6) {
      const matched = (T) => { const c = centres(T); return Y_EDGES.filter((i) => okAt(c, i, T[i])).length; };
      const home = topTo(S, (T) => matched(T) === 4);
      if (home) { emit(6, 'align', 'Turn the top row until every yellow edge matches the middle below it.', home); continue; }
      // two match: the cube held whichever way lets seven moves (and a turn of the top) finish it; none does when the two are opposite
      let best = null;
      for (const tp of [[], U1, U3, U2]) for (const fl of [[], Y1, Y3, Y2]) {
        if (best) break;
        const T = after(S, tp.concat(fl, SUNE));
        if (matched(after(S, tp)) >= 2 && topTo(T, (Q) => matched(Q) === 4)) best = { tp, fl };
      }
      if (best) emit(6, 'swap', (best.tp.length ? 'Turn the top until two edges match their middles. ' : 'Two edges match their middles. ') + (best.fl.length ? 'Flip them to the back and the right. ' : '') + 'Seven moves swap the other two.', best.tp.concat(best.fl, SUNE));
      else emit(6, 'swap', 'The matching edges face each other. The seven moves once, and two will sit side by side.', SUNE);
      continue;
    }
    if (stage === 7) {
      const allPlaced = (T) => { const c = centres(T); return Y_CORNERS.every((i) => placed(T, i, c)); };
      let best = null;
      for (const fl of [[], Y1, Y3, Y2]) for (const reps of [1, 2]) {
        if (best) break;
        const moves = fl.concat(NIKLAS, reps === 2 ? NIKLAS : []);
        if (Y_CORNERS.some((i) => placed(S, i, cen)) && allPlaced(after(S, moves))) best = { fl, reps };
      }
      if (best) {
        emit(7, 'cycle', (best.fl.length ? 'One corner is between its own colours. Flip it to the front right. ' : 'The front right corner is between its own colours. ') + 'Eight moves send the other three round.', best.fl.concat(NIKLAS));
        if (best.reps === 2) emit(7, 'cycle', 'Round once more: the same eight moves.', NIKLAS);
      } else emit(7, 'cycle', 'No corner is between its own colours yet. The eight moves once, and one will be.', NIKLAS);
      continue;
    }
    // 8: each corner in turn at the front right, twisted until its yellow is up; only the top row moves between them
    const yellowUp = (T, p) => colourAt(T, p, UP) === YELLOW, SPOTS8 = [[1, 1, 1], [1, 1, -1], [-1, 1, -1], [-1, 1, 1]];
    let first = true;
    for (let n = 0; n < 12 && SPOTS8.some((p) => !yellowUp(S, p)); n++) {
      if (!yellowUp(S, [1, 1, 1])) {
        emit(8, 'twist', first ? 'The last trick. The cube will look broken. It is not. Right down, bottom left, right up, bottom right.' : 'This corner now: right down, bottom left, right up, bottom right.', TWIST);
        emit(8, 'twist', 'And again, the same four.', TWIST);
        first = false;
      } else {
        const tp = turnsTo(S, [U1, U3, U2], (T) => !yellowUp(T, [1, 1, 1]));
        emit(8, 'next', 'Yellow is up. Now ONLY the top row: the next twisted corner to the front right. Do not flip the cube.', tp || U1);
      }
    }
    const home = topTo(S, isSolved);
    if (home && home.length) emit(8, 'home', 'Turn the top row home. That is it: solved.', home);
    if (!isSolved(S)) break;                               // (not from a cube that can be solved)
  }
  return { chunks: out, solved: isSolved(S) };
}
export const stage = stageOf;
