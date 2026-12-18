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
  const N = nodes.length, dist = new Int32Array(N).fill(-1);
  for (let d = 1; d <= 60; d++) {
    let ch = 0;
    for (let i = 0; i < N; i++) {
      if (dist[i] >= 0) continue;
      for (const o of succ[i]) {
        if (o === null) {dist[i] = d; ch++; break}
        let ok = true; for (const j of o) if (j < 0 || dist[j] < 0 || dist[j] >= d) {ok = false; break}
        if (ok) {dist[i] = d; ch++; break}
      }
    }
    if (!ch) break;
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

const VAL = {P: 1, N: 3, B: 3, R: 5, Q: 9}, isBlack = t => /^[nbrq]$/.test(t);
// the puzzle record the game reads: the best material win (take, lose, par, line, worth) with black defending off the table
export function record(p, S) {
  const table = new Map(); S.nodes.forEach(([b, c], i) => {if (!p.rise) table.set(b, S.dist[i])});
  useTable(p.goal, p.rise ? null : table);
  const m = material(p.start, p);
  useTable(-1, null);
  if (!m) return null;
  let b = p.start; useTable(p.goal, p.rise ? null : table);
  const boards = [b]; m.path.forEach(([f, t], k) => {b = turn(b, f, t, p, k + 1); boards.push(b)});
  useTable(-1, null);
  if (!solved(b, p)) return null;
  const haul = x => {let v = 0; for (const t of x) if (VAL[t]) v += VAL[t]; for (const t of p.start) if (isBlack(t)) v += VAL[t.toUpperCase()]; for (const t of x) if (isBlack(t)) v -= VAL[t.toUpperCase()]; return v};
  return {take: m.taken, lose: m.lost, worth: haul(b), par: m.moves, fewest: S.forced, forced: S.forced, line: m.path, boards};
}
