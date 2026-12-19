// Generate puzzles for themes: random setups, kept only when the checker proves white wins whatever black does, the
// theme's best line does what the theme says, and every white piece on the board matters (take it away and the puzzle
// changes). node gen.mjs <seconds per theme> <out.json> <theme ids...>
import {writeFileSync, existsSync, readFileSync} from 'node:fs';
import {THEMES, CHAPTERS, pick} from './themes.mjs';
import {solve, narrowness, record} from './solve.mjs';
const [, , secs, out, ...ids] = process.argv;
const MAX = +(process.env.MAX || 3e5);
const LEDGES = [['*.__', 16, 17], ['.*__', 17, 16], ['*_._', 16, 18]];   // the trays there are renders for (board/*-01, -10, -02)
const val = f => typeof f === 'function' ? f() : f;
const rnd = ([a, b]) => a + (Math.random() * (b - a + 1) | 0);
function setup(T) {
  const [ledge, hero, goal] = pick(LEDGES), b = [...'................'], col = hero % 4;
  const free = () => {const f = []; for (let i = 0; i < 16; i++) if (b[i] === '.') f.push(i); return f};
  const put = (t, where) => {const f = (where || free()).filter(i => b[i] === '.'); if (!f.length) return false; b[pick(f)] = t; return true};
  const ws = [...val(T.w)], bs = [...val(T.b || [])];
  const fileSq = [12 + col, 8 + col, 4 + col, col];
  for (let k = 0; k < (T.file || 0) && ws.length; k++) put(ws.shift(), fileSq);
  for (const t of ws) if (!put(t)) return null;
  for (const t of bs) if (!put(t, free().filter(i => i > 3 || bs.length > 1 || true))) return null;
  for (let k = rnd(T.stones || [0, 0]); k > 0; k--) put('#');
  const p = {n: 4, rows: 5, hero: 'P', forward: [0, -1], goal, start: b.join('') + ledge};
  if (T.rise) {
    const n = rnd(T.rise), sqs = new Set(); while (sqs.size < n) {const s = Math.random() * 16 | 0; if (p.start[s] !== '#') sqs.add(s)}
    const ats = [...sqs].map(() => (T.late ? 4 : 2) + (Math.random() * (T.late ? 11 : 9) | 0)).sort((a, c) => a - c);
    p.rise = [...sqs].map((s, i) => [s, ats[i]]);
  }
  return p;
}
const stripWhite = (p, i) => ({...p, start: p.start.slice(0, i) + '.' + p.start.slice(i + 1)});
export const why = {};
const no = k => {why[k] = (why[k] || 0) + 1; return null};
function judge(T, p) {
  const t0 = Date.now(), S = solve(p.start, p, MAX); why.ms = (why.ms || 0) + Date.now() - t0; if (S.overflow) return no('overflow'); if (S.forced == null) return no('unwinnable');
  const [lo] = CHAPTERS[T.ch].F; if (S.forced < Math.max(5, lo - (T.ch >= 3 ? 3 : 2))) return no('short');
  const r = record(p, S); if (!r) return no('norecord'); if (!T.ok({...r, forced: S.forced})) return no('theme');
  // every white piece matters
  for (let i = 0; i < 16; i++) if (/[RBNQ]/.test(p.start[i])) {const S2 = solve(stripWhite(p, i).start, stripWhite(p, i), MAX); if (!S2.overflow && S2.forced === S.forced) return no('idle piece')}
  const {nar, only} = narrowness(S);
  return {theme: T.id, goal: p.goal, start: p.start, rise: p.rise, forced: S.forced, nar, only, N: S.N, take: r.take, lose: r.lose, worth: r.worth, par: r.par, fewest: r.fewest, line: r.line};
}
const pool = existsSync(out) ? JSON.parse(readFileSync(out, 'utf8')) : {};
for (const id of ids) {
  const T = THEMES.find(t => t.id === id); if (!T) {console.log('no theme', id); continue}
  const got = pool[id] ||= [], seen = new Set(got.map(x => x.start + JSON.stringify(x.rise || '')));
  const t0 = Date.now(); let tries = 0;
  while (Date.now() - t0 < secs * 1000) {
    tries++; const p = setup(T); if (!p) continue;
    const k = p.start + JSON.stringify(p.rise || ''); if (seen.has(k)) continue; seen.add(k);
    const x = judge(T, p); if (x) got.push(x);
  }
  const fs = {}; for (const x of got) fs[x.forced] = (fs[x.forced] || 0) + 1;
  console.log(JSON.stringify(why)); for (const k in why) delete why[k];
  console.log(id.padEnd(18), 'tries', tries, 'kept', got.length, 'by forced', JSON.stringify(fs));
  writeFileSync(out, JSON.stringify(pool));
}
