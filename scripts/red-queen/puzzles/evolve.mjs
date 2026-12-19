// Grow puzzles for a theme instead of waiting for random boards to be good (gen.mjs): start from the theme's best puzzles
// so far (or any theme's, moved onto this theme's ledge) and random boards, then change them a little at a time (a piece
// moved, a stone added or taken away, a piece swapped for another of the theme's, a block's timing) and keep the
// change when the puzzle is still a forced win, still the theme, every white piece still matters, and it is no easier.
// Hard boards are rare and they sit next to each other: a walk that keeps climbing finds them where random draws don't.
// node evolve.mjs <seconds> <out.json> <theme id> [seed pool.json ...]
import {writeFileSync, existsSync, readFileSync} from 'node:fs';
import {THEMES, CHAPTERS, pick, spec as themeSpec, fits} from './themes.mjs';
import {solve, narrowness, record, clever, opensOnCapture, blackMatters} from './solve.mjs';
const [, , secs, out, id, ...seedFiles] = process.argv;
const T = THEMES.find(t => t.id === id); if (!T) throw new Error('no theme ' + id);
// black defends off the whole game's table, built on the phone as the puzzle opens: a puzzle with black stays small
const CAP_B = +(process.env.CAP_B || 3e5), CAP_W = +(process.env.CAP_W || 3e5);
// ledges with a tray rendered for them: one pawn in a pocket and the red square in another, or two or three pawns
// (keys 021 and 0231) and the red square always free between them
const LEDGES = {1: [['*.__', [16], 17], ['.*__', [17], 16], ['*_._', [16], 18]], 2: [['*.*_', [16, 18], 17]], 3: [['*.**', [16, 18, 19], 17]]};
const ledges = LEDGES[T.ledges || 1];
const val = f => typeof f === 'function' ? f() : f;
const rnd = ([a, b]) => a + (Math.random() * (b - a + 1) | 0);
// what the theme allows: its pieces and how many, and the ones it always has
const spec = themeSpec(T);
const stones = T.stones || [0, 0], F = T.F || CHAPTERS[Math.max(0, T.ch)].F;
const P0 = {n: 4, rows: 5, hero: 'P', forward: [0, -1]};
function setup() {
  const [ledge, , goal] = pick(ledges), b = [...'................'];
  const free = () => {const f = []; for (let i = 0; i < 16; i++) if (b[i] === '.') f.push(i); return f};
  const put = t => {const f = free(); if (!f.length) return false; b[pick(f)] = t; return true};
  for (const t of [...val(T.w), ...val(T.b || [])]) if (!put(t)) return null;
  for (let k = rnd(stones); k > 0; k--) put('#');
  const p = {...P0, goal, start: b.join('') + ledge};
  if (T.rise) {
    const n = rnd(T.rise), sqs = new Set(); while (sqs.size < n) {const s = Math.random() * 16 | 0; if (p.start[s] !== '#') sqs.add(s)}
    p.rise = [...sqs].map(s => [s, (T.late ? 4 : 2) + (Math.random() * (T.late ? 11 : 9) | 0)]).sort((a, c) => a[1] - c[1]);
  }
  return p;
}
const count = (b, re) => [...b.slice(0, 16)].filter(t => re.test(t)).length;
function mutate(p) {
  const b = [...p.start]; let rise = p.rise?.map(r => [...r]);
  const cells = re => {const f = []; for (let i = 0; i < 16; i++) if (re.test(b[i])) f.push(i); return f};
  for (let m = 1 + (Math.random() * 2.2 | 0); m > 0; m--) {
    const op = pick(['move', 'move', 'move', 'stone', 'type', 'type', 'count', ...(rise ? ['rise', 'rise'] : []), ...(ledges.length > 1 ? ['ledge'] : [])]);
    if (op === 'move') {const f = cells(/[^.]/), e = cells(/\./); if (f.length && e.length) {const a = pick(f), c = pick(e); b[c] = b[a]; b[a] = '.'}}
    else if (op === 'stone') {const s = cells(/#/), e = cells(/\./); if ((Math.random() < .5 || s.length <= stones[0]) && s.length < stones[1] + 1 && e.length) b[pick(e)] = '#'; else if (s.length > Math.max(0, stones[0] - 1)) b[pick(s)] = '.'}
    else if (op === 'type') {const ws = cells(/[RBNQ]/), bs = cells(/[nbrq]/), all = [...ws.map(i => [i, spec.wset]), ...bs.map(i => [i, spec.bset])]; if (all.length) {const [i, set] = pick(all); b[i] = pick([...set])}}
    else if (op === 'count') {
      const white = !spec.bset.size || Math.random() < .5, set = white ? spec.wset : spec.bset, [lo, hi] = white ? spec.w : spec.b, have = cells(white ? /[RBNQ]/ : /[nbrq]/), e = cells(/\./);
      if (!set.size) continue;
      if ((Math.random() < .5 || have.length <= lo) && have.length < hi && e.length) b[pick(e)] = pick([...set]); else if (have.length > lo) b[pick(have)] = '.';
    }
    else if (op === 'rise') {const r = pick(rise); if (Math.random() < .5) r[1] = Math.max(2, Math.min(15, r[1] + pick([-2, -1, 1, 2]))); else {const e = cells(/[.]/); if (e.length) r[0] = pick(e)}}
    else if (op === 'ledge') {const [l] = pick(ledges); for (let k = 0; k < 4; k++) b[16 + k] = l[k]}
  }
  const goal = ledges.find(([l]) => l === b.slice(16).join(''))?.[2] ?? p.goal;
  if (rise) {rise = rise.filter(r => b[r[0]] !== '#'); if (!rise.length) return null; rise.sort((a, c) => a[1] - c[1])}
  return {...P0, goal, start: b.join(''), ...(rise ? {rise} : {})};
}
// a board from another theme, made this theme's: its pieces swapped for the theme's and brought to the theme's count
function fit(p) {
  const b = [...p.start], cells = re => {const f = []; for (let i = 0; i < 16; i++) if (re.test(b[i])) f.push(i); return f};
  for (const [re, set, [lo, hi]] of [[/[RBNQ]/, spec.wset, spec.w], [/[nbrq]/, spec.bset, spec.b]]) {
    for (const i of cells(re)) if (!set.has(b[i])) b[i] = set.size ? pick([...set]) : '.';
    let have = cells(re); while (have.length > hi) {b[pick(have)] = '.'; have = cells(re)}
    while (have.length < lo) {const e = cells(/\./); if (!e.length) return null; b[pick(e)] = pick([...set]); have = cells(re)}
  }
  for (const [t, n] of Object.entries(spec.must)) {const re = new RegExp('[' + t + ']'); while (cells(re).length < n) {const o = cells(/[RBNQ]/.test(t) ? /[RBNQ]/ : /[nbrq]/).filter(i => b[i] !== t); if (!o.length) return null; b[pick(o)] = t}}
  if (T.rise && !p.rise) return null; if (!T.rise && p.rise) return null;
  return {...p, start: b.join('')};
}
const why = {};
const no = k => {why[k] = (why[k] || 0) + 1; return null};
const D = x => x.forced + .4 * x.nar;
// how good a puzzle is for this theme: its difficulty, and for a material theme what it has at stake
// a move-around theme climbs on how clever it is (solve.mjs clever), not how long
const score = x => T.clever ? (x.clever ?? -99) : D(x) + (T.material ? .6 * Math.min(x.stake, 9) : 0);
const strip = (p, i) => ({...p, start: p.start.slice(0, i) + '.' + p.start.slice(i + 1)});
// a quick look (is it a win, how hard) and, only for a board worth keeping, the full look
function look(p, floor = -Infinity) {
  const nb = count(p.start, /[nbrq]/);
  if (!fits(spec, p.start)) return no('pieces');
  const black = nb > 0, S = solve(p.start, p, black ? CAP_B : CAP_W);
  if (S.overflow) return no('overflow'); if (S.forced == null) return no('unwinnable');
  if (S.forced < Math.max(5, F[0] - 3)) return no('short'); if (T.intro && S.forced > F[1]) return no('long');
  const {nar, only} = narrowness(S), x0 = {forced: S.forced, nar, stake: 9};
  if (!T.clever && score(x0) < floor) return no('easier');
  const r = record(p, S, +(process.env.MCAP || 4e5)); if (!r) return no('norecord');
  const x = {theme: T.id, goal: p.goal, start: p.start, ...(p.rise ? {rise: p.rise} : {}), forced: S.forced, nar, only, N: S.N, take: r.take, lose: r.lose, worth: r.worth, stake: r.stake, par: r.par, fewest: r.fewest, line: r.line};
  if (T.clever && !black) {const c = clever(S, p); x.clever = c.score; x.cl = c; if (c.spare) return {...x, off: true}}
  if (score(x) < floor) return no('easier');
  if (!T.ok({...r, forced: S.forced, nar, only})) return {...x, off: true};
  // against black as it plays (Marcos, 19 Dec): no opening on a free bite, and every black piece in the game
  if (black && !T.bite && opensOnCapture(r)) return no('opens on capture');
  // every white piece matters (a material theme's pieces may be there only to be kept: they matter by what they're worth)
  if (!T.material && !T.clever) for (let i = 0; i < 16; i++) if (/[RBNQ]/.test(p.start[i])) {const q = strip(p, i), S2 = solve(q.start, q, black ? CAP_B : CAP_W); if (!S2.overflow && S2.forced === S.forced) return no('idle piece')}
  if (T.needRise) {const S2 = solve(p.start, {...p, rise: undefined}, CAP_W); if (S2.forced === S.forced) return no('idle block')}
  if (black && !T.food && !blackMatters(p, r)) return no('idle black');
  return x;
}
const pool = existsSync(out) ? JSON.parse(readFileSync(out, 'utf8')) : {};
const kept = pool[T.id] ||= [], seen = new Set(kept.map(x => x.start + JSON.stringify(x.rise || '')));
const key = p => p.start + JSON.stringify(p.rise || '');
// seeds: this theme's puzzles from earlier pools, and for a new theme the boards of the ones it grows out of
const pop = [];
const add = x => {if (!x || x.off && pop.length > 4) return; pop.push(x); pop.sort((a, b) => score(b) - score(a) - (b.off ? 6 : 0) + (a.off ? 6 : 0)); if (pop.length > 14) pop.length = 14};
const t0 = Date.now(), left = () => Date.now() - t0 < secs * 1000;
const seedBoards = [];
for (const f of seedFiles) for (const [k, v] of Object.entries(JSON.parse(readFileSync(f, 'utf8')))) if (k === T.id || (process.env.SEEDS || '').split(',').includes(k)) seedBoards.push(...v);
seedBoards.sort((a, b) => D(b) - D(a));
for (const s of seedBoards.slice(0, +(process.env.NSEED || 14))) {
  if (!left()) break;
  let p = {...P0, goal: s.goal, start: s.start, ...(s.rise ? {rise: s.rise} : {})};
  if (!ledges.some(([l]) => l === s.start.slice(16))) {const [l, , g] = pick(ledges); p = {...p, start: s.start.slice(0, 16) + l, goal: g}}
  p = fit(p); if (!p) continue;
  const x = look(p); if (x) {add({...x, p}); if (!x.off && !seen.has(key(p))) {seen.add(key(p)); kept.push(x)}}
}
for (let k = 0; k < 400 && pop.length < 3 && left(); k++) {const p = setup(); if (p) {const x = look(p); if (x) add({...x, p})}}
let tries = 0, best = pop[0] ? score(pop[0]) : 0, stale = 0;
while (left() && pop.length) {
  tries++;
  const parent = pop[Math.min(pop.length - 1, Math.floor(Math.random() ** 2 * pop.length))];
  const p = mutate(parent.p); if (!p || seen.has(key(p))) continue; seen.add(key(p));
  const x = look(p, parent.off ? -Infinity : score(parent) - .6); if (!x) {stale++; continue}
  add({...x, p});
  if (!x.off) {kept.push(x); if (score(x) > best + .01) {best = score(x); stale = 0}}
  // a near miss (some material at stake, not enough) is kept aside, for a theme that comes up short
  else if (T.material && x.stake >= 1) (pool[T.id + '~'] ||= []).push(x);
  // stuck on a hill: start a fresh walk from a random board
  if (++stale > 600) {stale = 0; for (let k = 0; k < 200; k++) {const q = setup(); const y = q && look(q); if (y) {pop.splice(pop.length >> 1); add({...y, p: q}); break}}}
  if (tries % 50 === 0) writeFileSync(out, JSON.stringify(pool));
}
writeFileSync(out, JSON.stringify(pool));
const top = kept.map(score).sort((a, b) => b - a);
console.log(T.id.padEnd(20), 'tries', tries, 'kept', kept.length, 'top', top.slice(0, 10).map(d => d.toFixed(1)).join(' '), JSON.stringify(why));
