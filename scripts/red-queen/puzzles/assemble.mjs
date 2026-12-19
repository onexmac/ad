// Lay the 200 out (themes.mjs has the plan): for each chapter, each of its four themes gives four puzzles inside the
// chapter's forced range, easiest first, spread across it; then the mix, one more from each theme near the top of the
// range. The hand-made puzzles keep their place in their themes. Writes public/kit/red-queen/levels.js.
// node assemble.mjs <pool.json ...>
import {readFileSync, writeFileSync} from 'node:fs';
import {THEMES, CHAPTERS} from './themes.mjs';
// the nine puzzles made by hand before the 200 (17 Dec), kept as they were
const hand = JSON.parse(readFileSync(new URL('./hand.json', import.meta.url), 'utf8'));
import {solve, narrowness} from './solve.mjs';
const pool = {};
for (const f of process.argv.slice(2)) for (const [k, v] of Object.entries(JSON.parse(readFileSync(f, 'utf8')))) (pool[k] ||= []).push(...v);
const D = x => x.forced + .4 * x.nar;
// black defends from the whole game's table, built on the phone as the puzzle opens: a puzzle with black keeps that
// game small enough to build in a couple of seconds where the theme has enough of them
const light = x => !/[nbrq]/.test(x.start) || x.N <= 13e4;
const handBy = {};
for (const p of hand) {
  const T = THEMES.find(t => t.name === p.name); if (!T) continue;
  const S = solve(p.start, p, 2e6), {nar, only} = narrowness(S);
  (handBy[T.id] ||= []).push({theme: T.id, goal: p.goal, start: p.start, rise: p.rise, forced: p.forced, nar, only, take: p.take, lose: p.lose, worth: p.worth, par: p.par, fewest: p.fewest, line: p.line, hand: true});
}
const used = new Set(), out = [], report = [];
let prev = 0; // the last chapter's median D: a chapter's picks stay near or above it, so every chapter is harder than the one before
const ledge = x => x.start.slice(16);
// a chapter takes the harder part of each theme's pool, more so the later it is (Marcos, 18 Dec: "it bumps difficulty"):
// difficulty is the moves forced and how narrow the way is (D), and the picks spread over that part, easiest first
function choose(list, n, ci, top = false) {
  const s = list.filter(x => !used.has(x.start)).sort((a, b) => D(a) - D(b)), got = [];
  if (!s.length) return got;
  const lo = Math.min(.9, .12 + .085 * ci), span = s.length - 1;
  for (let k = 0; k < n; k++) {
    const q = top ? Math.min(1, lo + (1 - lo) * .9) : lo + (1 - lo) * (n === 1 ? .5 : .05 + .85 * k / (n - 1));
    const at = Math.round(q * span);
    let c = null; for (let d = 0; d <= span && !c; d++) for (const j of [at + d, at - d]) {const x = s[j]; if (x && !used.has(x.start) && (!got.length || ledge(x) !== ledge(got.at(-1)) || d > 6)) {c = x; break}}
    if (!c) break; got.push(c); used.add(c.start);
  }
  return got;
}
CHAPTERS.forEach((C, ci) => {
  const ts = THEMES.filter(t => t.ch === ci), floor = C.F[0] - (ci >= 3 ? 3 : 0), rows = [];
  for (const T of ts) {
    const all = (pool[T.id] || []).filter(x => x.forced >= floor && (ci < 1 || x.nar >= 4) && D(x) >= prev - 2 && light(x));
    const hands = (handBy[T.id] || []); for (const h of hands) used.add(h.start);
    const picks = choose(all, 4 - hands.length, ci);
    // a thin theme loosens its bar before it comes up short: first the narrowness, then two moves off the floor
    if (picks.length + hands.length < 4) picks.push(...choose((pool[T.id] || []).filter(x => x.forced >= floor && D(x) >= prev - 4), 4 - hands.length - picks.length, ci));
    if (picks.length + hands.length < 4) picks.push(...choose((pool[T.id] || []).filter(x => x.forced >= floor - 2), 4 - hands.length - picks.length, ci));
    const row = [...picks, ...hands].sort((a, b) => D(a) - D(b));
    rows.push({T, row}); report.push(`${C.name.padEnd(12)} ${T.id.padEnd(18)} pool ${String(all.length).padStart(5)}  forced ${row.map(x => x.forced + (x.hand ? '*' : '')).join(' ')}  D ${row.map(x => D(x).toFixed(1)).join(' ')}`);
  }
  for (const {T, row} of rows) for (const x of row) out.push({x, T, ci, mix: false});
  const mix = [];
  for (const {T} of rows) {const [m] = choose((pool[T.id] || []).filter(x => x.forced >= floor && D(x) >= prev && light(x)), 1, ci, true) ; if (m) mix.push({x: m, T})}
  // a theme with nothing left for the mix hands its place to the deepest of the others
  for (const {T} of [...rows].sort((a, b) => (pool[b.T.id] || []).length - (pool[a.T.id] || []).length)) if (mix.length < 4) {const [m] = choose((pool[T.id] || []).filter(x => x.forced >= floor), 1, ci, true); if (m) mix.push({x: m, T})}
  mix.sort((a, b) => D(a.x) - D(b.x));
  for (const {x, T} of mix) out.push({x, T, ci, mix: true});
  const all = [...rows.flatMap(r => r.row), ...mix.map(m => m.x)].map(D).sort((a, b) => a - b);
  prev = all[all.length >> 1] || prev;
  report.push(`${C.name.padEnd(12)} ${'mix'.padEnd(18)} forced ${mix.map(m => m.x.forced).join(' ')}  · chapter ${all.length} puzzles, median D ${all[all.length >> 1]?.toFixed(1)}`);
});
const head = `// Red Queen's puzzles, written by scripts/red-queen/puzzles/assemble.mjs: do not edit by hand, change the themes or the
// generator and run it again. A 4×4 tray with a ledge beneath it: the pawn starts in one of the ledge's pockets and the
// red square is the other (Marcos, 16 Dec: they "start always away ... below the 4x4"). '#' stone, '_' ledge wood,
// lowercase a black piece, '*' the pawn.
// Every puzzle is a forced win (Marcos, 17 Dec: "the puzzle should be independent from black logic"): white wins whatever
// black does, standing still included, proved on the whole game from the start (scripts/red-queen/puzzles/solve.mjs,
// the same rules as forced.js); forced is the moves it takes against black's best defence, and every white piece on the
// board is needed for it. 200 of them (Marcos, 18 Dec), in ten chapters of twenty: Kinder, School, University, then a
// chapter per four themes, each theme four puzzles easiest first and the chapter closing on a mix of the four, every
// chapter harder than the last. The nine made by hand on 17 Dec keep their places in their themes.
// Rating (Marcos, 17 Dec: "favor material saved vs moves"): take and lose are the black pieces taken and white pieces
// lost in the best material win, par its moves; fewest the fewest moves of any win; line the best win move by move
// (Eva plays from it at once while you are on it); worth the material that win ends with, in points (knight and bishop
// 3, rook 5, queen 9; your pieces standing and the black ones taken), which the result's material reads against.
`;
const fmt = ({x, T, ci, mix}) => JSON.stringify({...{n: 4, rows: 5, hero: 'P', forward: [0, -1]}, name: T.name, theme: T.id, chapter: ci, ...(mix ? {mix: true} : {}), goal: x.goal, start: x.start, ...(x.rise ? {rise: x.rise} : {}), take: x.take, lose: x.lose, worth: x.worth, par: x.par, fewest: x.fewest, forced: x.forced, line: x.line});
const chap = `// The chapters and themes the puzzles belong to (scripts/red-queen/puzzles/themes.mjs)
export const chapters=${JSON.stringify(CHAPTERS.map(c => ({name: c.name, es: c.es})))};
export const themes=${JSON.stringify(Object.fromEntries(THEMES.map(t => [t.id, {name: t.name, es: t.es}])))};
`;
writeFileSync(new URL('../../../public/kit/red-queen/levels.js', import.meta.url), head + chap + 'export const puzzles=[\n' + out.map(o => ' ' + fmt(o)).join(',\n') + '\n];\n');
console.log(report.join('\n')); console.log('puzzles', out.length);
