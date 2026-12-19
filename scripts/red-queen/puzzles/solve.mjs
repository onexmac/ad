// Red Queen's puzzle checker: the whole game from a start, white to move at every node, black free to answer anything
// (standing still too), with rising blocks counted by move number. It says how many moves white needs against black's
// best defence (forced), or that it can't force the win, and reads the puzzle's metrics off the solved game.
// The same rules as the game (public/kit/red-queen/engine.js, forced.js); forced.js has no blocks, so a puzzle with
// blocks has no black pieces, and the two always agree.
import {moves, apply, solved, rise as riseAt, lost, isSentry, useTable, turn} from '../../../public/kit/red-queen/engine.js';
import {blackAnswers} from '../../../public/kit/red-queen/forced.js';
import {material} from '../../../public/kit/red-queen/solve.js';

const wall = t => t === '#' || t === '_';
export const whiteMoves = (b, p) => {const out = []; for (let f = 0; f < b.length; f++) {const t = b[f]; if (t === '.' || wall(t) || isSentry(t)) continue; for (const to of moves(b, p, f)) out.push([f, to])} return out};

// the solved game: nodes are (board, move number while blocks are still to come); dist is white's moves to the win
export function solve(start, p, MAX = 4e5) {
  const last = Math.max(0, ...(p.rise || []).map(r => r[1]));
  const key = (b, c) => last ? b + '|' + Math.min(c, last) : b;
  const id = new Map([[key(start, 0), 0]]), nodes = [[start, 0]], succ = [];
  for (let k = 0; k < nodes.length; k++) {
    const [b, c] = nodes[k], opts = [];
    if (!lost(b)) for (const [f, to] of whiteMoves(b, p)) {
      let a = apply(b, f, to, p);
      if (solved(a, p)) {opts.push(null); continue}
      if (last) a = riseAt(a, p, c + 1).b;
      if (lost(a)) {opts.push([-1]); continue}
      const kids = [];
      for (const r of blackAnswers(a, p)) {
        if (lost(r)) {kids.push(-1); break}
        const kk = key(r, c + 1); let j = id.get(kk);
        if (j === undefined) {if (nodes.length >= MAX) return {overflow: true, N: nodes.length}; j = nodes.length; id.set(kk, j); nodes.push([r, c + 1])}
        kids.push(j);
      }
      opts.push(kids);
    }
    succ.push(opts);
  }
  // retrograde: a white move is settled once every black answer to it is, at one more than the longest of them; a
  // position at its first settled move. Answers settle in order of their count, so the last to settle is the longest.
  const N = nodes.length, dist = new Int32Array(N).fill(-1), left = [], par = [], rev = Array.from({length: N}, () => []);
  let buckets = [[]];
  for (let i = 0; i < N; i++) for (const o of succ[i]) {
    if (o === null) {(buckets[1] ||= []).push(i); continue}
    if (o.includes(-1)) continue;
    const ks = [...new Set(o)], k = left.length; left.push(ks.length); par.push(i);
    for (const j of ks) rev[j].push(k);
  }
  for (let d = 1; d < buckets.length && d <= 80; d++) for (const i of buckets[d] || []) {
    if (dist[i] >= 0) continue; dist[i] = d;
    for (const k of rev[i]) if (--left[k] === 0 && dist[par[k]] < 0) (buckets[d + 1] ||= []).push(par[k]);
  }
  return {N, forced: dist[0] >= 0 ? dist[0] : null, dist, nodes, succ, id, key};
}

// how narrow the way is: down the line of best play (white's first best move, black's longest defence), at each turn
// log2 of all white's moves over the ones that keep the best count. A puzzle with one good move among twenty is harder
// than one where half the moves work.
export function narrowness(S) {
  let i = 0, nar = 0, only = 0, steps = 0;
  while (i >= 0 && S.dist[i] > 0 && steps < 60) {
    const d = S.dist[i], opts = S.succ[i]; let good = 0, pick = null;
    const val = o => o === null ? 1 : o.some(j => j < 0 || S.dist[j] < 0) ? -1 : 1 + Math.max(...o.map(j => S.dist[j]));
    for (const o of opts) if (val(o) === d) {good++; pick ??= o}
    nar += Math.log2(opts.length / Math.max(1, good)); if (good === 1) only++;
    steps++;
    if (pick === null) break;
    let next = -1, worst = -1; for (const j of pick) if (S.dist[j] > worst) {worst = S.dist[j]; next = j}
    i = next;
  }
  return {nar: +nar.toFixed(2), only};
}

// material in points, as the game counts it (game.js haul): your pieces standing and the black ones taken, every pawn and
// red queen a point less the one you crown (a puzzle may start with up to three pawns)
const VAL = {P: 1, N: 3, B: 3, R: 5, Q: 9, '*': 1, '@': 1}, isBlack = t => /^[nbrq]$/.test(t);
const haulOf = (p, x) => {let v = -1; for (const t of x) if (VAL[t]) v += VAL[t]; for (const t of p.start) if (isBlack(t)) v += VAL[t.toUpperCase()]; for (const t of x) if (isBlack(t)) v -= VAL[t.toUpperCase()]; return v};
// the careless win: always a fastest move, black answering as the game does (off the table, grabbing what it can where
// that costs it nothing). What it ends with, against the best material win, is what the puzzle has at stake (Marcos,
// 19 Dec: "the key on grand master is to ... master material")
export function quick(p, S) {
  const last = Math.max(0, ...(p.rise || []).map(r => r[1]));
  let b = p.start, c = 0;
  for (let k = 0; k < 80 && !solved(b, p) && !lost(b); k++) {
    let best = null, bv = Infinity;
    for (const [f, to] of whiteMoves(b, p)) {
      let a = apply(b, f, to, p); if (solved(a, p)) {best = [f, to]; bv = 0; break}
      if (last) a = riseAt(a, p, c + 1).b; if (lost(a)) continue;
      let v = 0; for (const r of blackAnswers(a, p)) {if (lost(r)) {v = Infinity; break} const j = S.id.get(S.key(r, c + 1)); v = Math.max(v, j === undefined || S.dist[j] < 0 ? Infinity : S.dist[j])}
      if (v < bv) {bv = v; best = [f, to]}
    }
    if (!best) break;
    b = turn(b, best[0], best[1], p, ++c);
  }
  return solved(b, p) ? haulOf(p, b) : null;
}
// the puzzle record the game reads: the best material win (take, lose, par, line, worth) with black defending off the table
export function record(p, S, cap) {
  const table = new Map(); S.nodes.forEach(([b, c], i) => {if (!p.rise) table.set(b, S.dist[i])});
  useTable(p.goal, p.rise ? null : table);
  const m = material(p.start, p, cap);
  useTable(-1, null);
  if (!m) return null;
  let b = p.start; useTable(p.goal, p.rise ? null : table);
  const boards = [b]; m.path.forEach(([f, t], k) => {b = turn(b, f, t, p, k + 1); boards.push(b)});
  useTable(-1, null);
  if (!solved(b, p)) return null;
  const worth = haulOf(p, b);
  useTable(p.goal, p.rise ? null : table); const q = quick(p, S); useTable(-1, null);
  return {take: m.taken, lose: m.lost, worth, stake: q == null ? 0 : Math.max(0, worth - q), par: m.moves, fewest: S.forced, forced: S.forced, line: m.path, boards};
}

// ---- 19 Dec: every puzzle rated against black as it plays (black.js), and three checks that come with it ----
const PTS = {Q: 9, R: 5, B: 3, N: 3, '*': 1, '@': 1};
const whitePts = b => {let v = 0; for (const t of b.slice(0, 16)) v += PTS[t] || 0; return v};
// the best material win against black as it plays: its moves and the white points it gives up
export function rate(p, cap = 4e5) {
  const m = material(p.start, p, cap); if (!m) return null;
  let b = p.start; m.path.forEach(([f, t], k) => {b = turn(b, f, t, p, k + 1)});
  return solved(b, p) ? {par: m.moves, gave: whitePts(p.start) - whitePts(b), path: m.path} : null;
}
// the best line opens by taking a black piece (Marcos, 19 Dec: "eat the black piece on first move, let's remove those")
export const opensOnCapture = r => /[nbrq]/.test(r.boards[0][r.line[0][1]]);
// every black piece matters (Marcos, 19 Dec: "Remove the trapped pieces ones"): take it off and white's best win against
// black as it plays gets shorter or gives up less. A piece that changes neither is only there to be eaten, or is boxed in.
export function blackMatters(p, r, cap = 4e5) {
  const base = rate(p, cap); if (!base) return false;
  for (let i = 0; i < 16; i++) if (/[nbrq]/.test(p.start[i])) {
    const q = {...p, start: p.start.slice(0, i) + '.' + p.start.slice(i + 1)}, s = rate(q, cap);
    if (s && s.par >= base.par && s.gave >= base.gave) return false;
  }
  return true;
}
// How clever a move-around puzzle is (Marcos, 19 Dec: "How good/clever can we make gridlock move around puzzles?"), read
// off the solved game (no black: every node has one child per move). What a person feels as cleverness, not length:
//   one right order: how many shortest solutions there are (one is best);
//   moves that look wrong: a piece goes back to a square it left, the red queen steps away from the red square;
//   the loop (Rush hour 161, the bishops turning through a2, b3, a4, b1): squares that two different pieces pass through;
//   traps: a pawn push on the way that looks like progress but costs two moves or more, or the puzzle;
//   no spare pieces: every white piece moves in the solution (one that never moves is a stone).
export function clever(S, p) {
  const N = S.N, dist = S.dist, ways = new Float64Array(N);
  // shortest solutions, counted from the end
  const order = [...Array(N).keys()].filter(i => dist[i] > 0).sort((a, b) => dist[a] - dist[b]);
  for (const i of order) {let w = 0; for (const o of S.succ[i]) {if (o === null) {if (dist[i] === 1) w += 1; continue} const j = o[0]; if (j >= 0 && dist[j] === dist[i] - 1) w += ways[j]} ways[i] = w}
  const sols = ways[0];
  // one shortest line, followed with the pieces' identities
  const W0 = whiteMoves(S.nodes[0][0], p);
  let i = 0, b = S.nodes[0][0], back = 0, away = 0, traps = 0;
  const at = new Map(), visits = new Map(), moved = new Set(), hist = new Map();
  for (let k = 0; k < b.length; k++) if (/[RBNQ*]/.test(b[k])) {at.set(k, k); hist.set(k, [k])}
  for (let step = 0; step < 60 && dist[i] > 0; step++) {
    const moves = whiteMoves(b, p), opts = S.succ[i], d = dist[i]; let pick = -1;
    for (let m = 0; m < opts.length; m++) {const o = opts[m]; const v = o === null ? 0 : o[0] >= 0 ? dist[o[0]] : -1;
      if (pick < 0 && (o === null ? d === 1 : v === d - 1)) pick = m;
      if (b[moves[m][0]] === '*' && o !== null && (v < 0 || v >= d + 1)) traps++}
    const [f, t] = moves[pick], id = at.get(f);
    if (b[f] === '@') {const g = p.goal, n = p.n, cd = (a, c) => Math.max(Math.abs(a % n - c % n), Math.abs((a / n | 0) - (c / n | 0))); if (cd(t, g) > cd(f, g)) away++}
    if (hist.get(id).includes(t) && b[f] !== '*') back++;
    hist.get(id).push(t); moved.add(id); at.delete(f); at.set(t, id);
    (visits.get(t) || visits.set(t, new Set()).get(t)).add(id);
    if (opts[pick] === null) break;
    i = opts[pick][0]; b = S.nodes[i][0];
  }
  const shared = [...visits.values()].filter(s => s.size >= 2).length;
  const spare = [...hist.keys()].filter(id => !moved.has(id)).length;
  // one right order: the share of turns with a single best move (moves that could go in either order count as freedom)
  const {only} = narrowness(S), oneWay = only / Math.max(1, S.forced);
  const score = S.forced + 1.5 * back + 1.5 * away + 2 * shared + 1.2 * Math.min(traps, 6) + 8 * oneWay - 6 * spare;
  return {sols, only, back, away, shared, traps, spare, score: +score.toFixed(1), root: W0.length};
}
