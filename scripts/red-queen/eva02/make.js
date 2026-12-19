// eva02, the puzzle maker (Marcos, 19 Dec: "Give me an eva02 with a 8x4 (tall) board and put a piece picker on the
// bottom of the ui. Make it so you can read where I place the pieces"). The tall tray, 4 wide and 8 deep with its ledge
// below, rendered as the game's is (render-set.py, RS_ROWS=8), the game's sprites standing on it by their foot, and a
// picker of eight keys a row, white above, black below, folded into a floating key at the foot until it is wanted. A tap on a key picks it, a tap on a square
// sets it there (again, takes it off); a piece is dragged from a key to a square, from a square to another, or off the
// tray to take it away. Each sketch is saved as it changes: to the artifact's db (sketches/<id>), where Claude reads it,
// and to this device.
import sprite from './sprites.js';
import tall from './tall/tall.js';
import {haptic} from './haptic.js';

const $ = (id) => document.getElementById(id);
const rs = $('rs'), board = $('board'), shell = $('shell'), stage = $('stage'), picks = $('picks'), bar = $('bar'), fabK = $('fabK');
for (const [k, v] of Object.entries({...sprite.css, ...tall.css})) rs.style.setProperty('--' + k, v);
$('trayLight').src = 'tall/light.webp'; $('trayDark').srcset = 'tall/dark.webp';

const W = 4, H = 9, N = W * H, LEDGE = W * (H - 1);   // eight rows of the field, then the ledge (rank 1)
const sq = (i) => 'abcd'[i % W] + (H - Math.floor(i / W));
// a piece's letter, as the game writes its boards, and its picture. Two players, a crowned queen each, on par (Marcos,
// 19 Dec: "let's do the darker red queen and lighter red queen approach", after trying the game's crimson for both with
// only the bead swapped): scarlet for white (@), garnet for black (&), the bead boxwood or ebony; and black has pawns (p)
const P = {
  '*': ['p', 'pawn', 'white'], '@': ['red-q-light', 'red queen', 'white'], R: ['r', 'rook', 'white'], B: ['b', 'bishop', 'white'],
  N: ['n', 'knight', 'white'], Q: ['q', 'queen', 'white'],
  p: ['black-p', 'pawn', 'black'], '&': ['black-red-q', 'red queen', 'black'], r: ['black-r', 'rook', 'black'], b: ['black-b', 'bishop', 'black'],
  n: ['black-n', 'knight', 'black'], q: ['black-q', 'queen', 'black'], '#': ['block', 'stone', 'stone'],
};
const ROW1 = ['*', '@', 'R', 'B', 'N', 'Q', 'goal', 'erase'], ROW2 = ['p', '&', 'r', 'b', 'n', 'q', '#'];
const NAMES = {'*': 'Pawn', '@': 'Red Q', R: 'Rook', B: 'Bishop', N: 'Knight', Q: 'Queen', goal: 'Square', p: 'Pawn', '&': 'Red Q', r: 'Rook', b: 'Bishop', n: 'Knight', q: 'Queen', '#': 'Stone', erase: 'Erase'};
const fig = (t) => t === '#' ? '<span class="shade block"></span><span class="figure block"></span>'
  : `<span class="shade"><img src="shadows/${P[t][0]}.webp" alt="" draggable="false"></span><span class="figure"><img src="pieces/${P[t][0]}-front.webp" alt="" draggable="false"></span>`;

// ---------- the sketch ----------
const KEY = 'rq-eva02';
const blank = () => ({id: 's' + Date.now().toString(36), n: 1, cells: Array(N).fill('.'), goal: -1, updatedAt: 0});
// the first look: Marcos's own first sketch (19 Dec), a short game's opening, his stand-in pawns on b8–d8 made black's
// ("I didn't have options for a black pawn, so the ones above are the black pawns"). Only shown; nothing is saved until
// something is placed. No red square (Marcos, 19 Dec: "No red square").
const first = () => {const s = blank(); ['rn&b', 'bppp', '....', '....', '....', '....', '....', 'B***', 'RN@B'].forEach((row, r) => [...row].forEach((t, c) => {s.cells[r * W + c] = t})); return s};
function sq2i(s) {return (H - +s.slice(1)) * W + 'abcd'.indexOf(s[0])}
let cur = load() || first(), dirty = false, list = [];
function load() {try {const s = JSON.parse(localStorage.getItem(KEY) || 'null'); return s?.cells?.length === N ? s : null} catch {return null}}

// what Claude reads: every piece by its square, the red square, and the board as rows, top to bottom
function doc(s) {
  const pieces = [];
  s.cells.forEach((t, i) => {if (t !== '.') pieces.push({sq: sq(i), p: t, side: P[t][2], piece: P[t][1]})});
  const by = (side) => pieces.filter((x) => x.side === side).map((x) => `${x.piece} ${x.sq}`).join(', ') || 'none';
  const rows = []; for (let r = 0; r < H; r++) rows.push(s.cells.slice(r * W, r * W + W).map((t, c) => t === '.' && r * W + c === s.goal ? '_' : t).join(''));
  return {n: s.n, title: 'Sketch ' + s.n, cols: W, rows: H, ranks: 'a9..d2 the field (8 rows), a1..d1 the ledge',
    board: rows, goal: s.goal >= 0 ? sq(s.goal) : null, pieces,
    text: `White: ${by('white')}. Black: ${by('black')}. Stones: ${by('stone')}. Red square: ${s.goal >= 0 ? sq(s.goal) : 'none'}.`,
    legend: '* white pawn, p black pawn, @ white red queen (scarlet), & black red queen (garnet), RBNQ white, rbnq black, # stone, _ red square, . empty',
    updatedAt: s.updatedAt};
}

// ---------- saving: here at once, to the db one write at a time ----------
let db = null, writing = Promise.resolve(), timer = 0;
const state = (t, warn) => {const e = $('skState'); e.textContent = t; e.classList.toggle('warn', !!warn)};
function changed() {
  dirty = true; cur.updatedAt = Date.now();
  try {localStorage.setItem(KEY, JSON.stringify(cur))} catch {}
  clearTimeout(timer); state(db ? 'saving' : 'this phone');
  timer = setTimeout(save, 500);
}
function save() {
  if (!db) return;
  const s = structuredClone(cur);
  writing = writing.then(() => db.doc('sketches/' + s.id).set(doc(s))).then(() => {
    if (s.updatedAt === cur.updatedAt) state('saved');
    const at = list.findIndex((x) => x.id === s.id); const row = {id: s.id, ...doc(s)};
    if (at < 0) list.unshift(row); else list[at] = row;
  }, (e) => state(e?.code === 'quota_exceeded' ? 'full' : 'not saved', true));
}
const fromDoc = (id, d) => {
  const s = blank(); s.id = id; s.n = d.n || 1; s.updatedAt = d.updatedAt || 0;
  (d.board || []).forEach((row, r) => [...row].forEach((t, c) => {const i = r * W + c; if (t === '_') s.goal = i; else if (P[t]) s.cells[i] = t}));
  if (d.goal) s.goal = sq2i(d.goal);
  return s;
};
(async () => {
  try {db = await window.claude?.use?.('db')} catch {db = null}
  if (!db) {state(cur.updatedAt ? 'this phone' : ''); return}
  state(cur.updatedAt ? 'saved' : '');
  try {
    const snap = await db.collection('sketches').orderBy('updatedAt', 'desc').limit(60).get();
    list = snap.docs.map((d) => ({id: d.id, ...d.data()}));
    const top = list[0];
    // the newest sketch, wherever it was made, unless this one has been touched since
    if (top && !dirty && (top.updatedAt || 0) > (cur.updatedAt || 0)) {cur = fromDoc(top.id, top); paint(true)}
    if (cur.updatedAt && !list.some((x) => x.id === cur.id)) save();   // made here while the db was away
  } catch {}
})();
const nextN = () => Math.max(cur.n, ...list.map((x) => x.n || 0)) + 1;

// ---------- the board ----------
const cellsEl = [];
for (let i = 0; i < N; i++) {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'cell' + (i >= LEDGE ? ' ledge' : ''); b.dataset.i = i;
  b.setAttribute('aria-label', sq(i)); board.append(b); cellsEl.push(b);
}
const shown = [];
function paint(all) {
  for (let i = 0; i < N; i++) {
    const t = cur.cells[i], el = cellsEl[i];
    el.classList.toggle('goal', i === cur.goal);
    if (!all && shown[i] === t) continue;
    shown[i] = t;
    el.innerHTML = (t === '.' ? '' : fig(t)) + `<span class="coord${(i % W + Math.floor(i / W)) % 2 ? ' on-dark' : ''}" aria-hidden="true">${sq(i)}</span>`;
    el.setAttribute('aria-label', sq(i) + (t === '.' ? '' : ' ' + P[t][2] + ' ' + P[t][1]));
  }
  $('skName').textContent = 'SKETCH ' + cur.n;
}
function land(i) {const el = cellsEl[i]; el.classList.remove('land'); void el.offsetWidth; el.classList.add('land'); setTimeout(() => el.classList.remove('land'), 400)}
function put(i, t) {
  if (t === 'goal') {cur.goal = cur.goal === i ? -1 : i; tock(cur.goal === i ? 1 : 0)}
  else if (t === 'erase') {if (cur.cells[i] !== '.') cur.cells[i] = '.'; else if (cur.goal === i) cur.goal = -1; else return; tock(0)}
  else {const off = cur.cells[i] === t; cur.cells[i] = off ? '.' : t; paint(); if (!off) land(i); tock(off ? 0 : 1)}
  haptic(8); paint(); changed();
}

// ---------- the picker ----------
// folded, it is a round key at the foot showing the piece last picked; a tap opens it, 2xpop (make.css), and its close
// key grows in where the round one was. A tap on a square sets the picked piece only while it is open.
let tool = null, last = '*', open = false;
const keys = {};
for (const t of [...ROW1, ...ROW2, 'close']) {
  const k = document.createElement('button'); k.type = 'button'; k.className = 'pick' + (t === 'close' ? ' x' : ''); k.dataset.t = t;
  k.setAttribute('aria-label', t === 'close' ? 'Fold the picker' : t === 'goal' ? 'Red square' : t === 'erase' ? 'Erase' : `${P[t][2]} ${P[t][1]}`);
  k.innerHTML = t === 'close' ? '<svg class="ic" viewBox="0 0 24 24"><path d="M7 7l10 10M17 7 7 17"/></svg>'
    : (t === 'erase' ? '<svg class="ic" viewBox="0 0 24 24"><path d="M9 20h10"/><path d="M15.5 4.5l4 4-9.5 9.5H6l-2-2L15.5 4.5z"/><path d="M10 10l4 4"/></svg>'
    : t === 'goal' ? '<span class="pc tile"></span>' : `<span class="pc">${fig(t)}</span>`) + `<span class="nm">${NAMES[t]}</span>`;
  picks.append(k); keys[t] = k;
}
const face = (t) => {$('fabPc').className = 'pc' + (t === 'goal' ? ' tile' : t === 'erase' ? ' ic' : '');
  $('fabPc').innerHTML = t === 'goal' ? '' : t === 'erase' ? keys.erase.querySelector('svg').outerHTML : fig(t)};
const choose = (t) => {tool = t; last = t; face(t); for (const [x, k] of Object.entries(keys)) k.setAttribute('aria-pressed', x === t)};
function fold(o) {
  if (o === open) return; open = o;
  bar.classList.toggle('open', o); rs.classList.toggle('picking', o);
  fabK.setAttribute('aria-expanded', o); picks.inert = !o; fabK.inert = o;
  if (o) choose(last); else {tool = null; for (const k of Object.values(keys)) k.setAttribute('aria-pressed', false)}
  haptic(o ? 8 : 6); tock(o ? 1 : 0);
}
const span = () => rs.style.setProperty('--pw', rs.clientWidth - 16 + 'px');
addEventListener('resize', span); span(); face(last); picks.inert = true;
fabK.onclick = () => fold(true); keys.close.onclick = () => fold(false);
addEventListener('keydown', (e) => {if (e.key === 'Escape' && open) fold(false)});

// ---------- touch: a tap, or a piece carried ----------
let g = null;
const cellAt = (x, y) => {const e = document.elementFromPoint(x, y)?.closest?.('.cell'); return e && board.contains(e) ? +e.dataset.i : -1};
addEventListener('pointerdown', (e) => {
  if (e.button > 0 || g) return;
  const k = e.target.closest?.('.pick'), c = e.target.closest?.('.cell');
  if (k && k.dataset.t === 'close' || !k && open && e.target.closest?.('#bar')) g = {src: 'bar', x0: e.clientX, y0: e.clientY, id: e.pointerId};
  else if (k) g = {src: 'pick', t: k.dataset.t, x0: e.clientX, y0: e.clientY, id: e.pointerId};
  else if (c && board.contains(c)) {
    const i = +c.dataset.i, t = cur.cells[i];
    g = {src: 'cell', from: i, t: t !== '.' ? t : cur.goal === i ? 'goal' : null, x0: e.clientX, y0: e.clientY, id: e.pointerId};
  }
});
addEventListener('pointermove', (e) => {
  if (!g || e.pointerId !== g.id || g.src === 'bar') return;
  if (!g.held) {
    if (!g.t || g.t === 'erase' || Math.hypot(e.clientX - g.x0, e.clientY - g.y0) < 8) return;
    const cw = cellsEl[0].getBoundingClientRect();
    const h = document.createElement('div'); h.className = 'held' + (g.t === '#' ? ' block' : g.t === 'goal' ? ' tile' : '');
    h.style.width = cw.width + 'px'; h.style.height = cw.height + 'px';
    if (g.t !== 'goal') h.innerHTML = fig(g.t);
    rs.append(h); g.held = h; haptic(6);
    if (g.src === 'cell') cellsEl[g.from].classList.add('carried');
  }
  g.held.style.left = e.clientX + 'px'; g.held.style.top = e.clientY - 10 + 'px';
  const i = cellAt(e.clientX, e.clientY);
  if (i !== g.over) {if (g.over >= 0) cellsEl[g.over]?.classList.remove('over'); g.over = i; if (i >= 0) cellsEl[i].classList.add('over')}
});
function end(e) {
  if (!g || e.pointerId !== g.id) return;
  const s = g; g = null;
  if (s.src === 'bar') {   // the close key, or the panel pulled down or swiped right
    const dx = e.clientX - s.x0, dy = e.clientY - s.y0;
    if (e.type !== 'pointercancel' && (dy > 40 || dx > 60)) fold(false);   // a tap on the close key folds it on its click, below,
    return;                                                                  // so the click can't land on the round key it leaves
  }
  if (s.over >= 0) cellsEl[s.over]?.classList.remove('over');
  if (!s.held) {   // a tap
    if (s.src === 'pick') {choose(s.t); haptic(6)} else if (tool) put(s.from, tool);
    return;
  }
  s.held.remove();
  const to = e.type === 'pointercancel' ? s.from ?? -1 : cellAt(e.clientX, e.clientY);
  if (s.src === 'cell') {
    cellsEl[s.from].classList.remove('carried');
    if (to === s.from) return;
    if (s.t === 'goal') cur.goal = to;   // off the tray, no red square
    else {cur.cells[s.from] = '.'; if (to >= 0) cur.cells[to] = s.t}
  } else {
    if (to < 0) return;
    if (s.t === 'goal') cur.goal = to; else cur.cells[to] = s.t;
  }
  paint(); if (to >= 0 && s.t !== 'goal') land(to); tock(to >= 0 ? 1 : 0); haptic(8); changed();
}
addEventListener('pointerup', end); addEventListener('pointercancel', end);
board.addEventListener('contextmenu', (e) => e.preventDefault()); bar.addEventListener('contextmenu', (e) => e.preventDefault());

// ---------- a wooden tock, quiet ----------
let ac = null;
function tock(up) {
  try {
    ac ??= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
    const t = ac.currentTime, n = ac.createBufferSource(), buf = ac.createBuffer(1, ac.sampleRate * .06, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ac.sampleRate * .008));
    const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = up ? 1500 : 900; f.Q.value = 4;
    const v = ac.createGain(); v.gain.value = .35; n.buffer = buf; n.connect(f).connect(v).connect(ac.destination); n.start(t);
  } catch {}
}

// ---------- a new sketch, and the list of them ----------
$('new').onclick = () => {
  clearTimeout(timer); if (dirty) save();
  cur = blank(); cur.n = nextN(); dirty = false; paint(true); state(''); haptic(8);
  try {localStorage.setItem(KEY, JSON.stringify(cur))} catch {}
};
const sheet = $('list');
function openList() {
  const rows = $('rows'); rows.textContent = '';
  const all = list.some((x) => x.id === cur.id) || !cur.updatedAt ? list : [{id: cur.id, ...doc(cur)}, ...list];
  if (!all.length) {const p = document.createElement('small'); p.textContent = 'Nothing saved yet'; p.style.cssText = 'display:block;padding:18px 12px'; rows.append(p)}
  for (const x of all) {
    const b = document.createElement('button'); b.type = 'button'; if (x.id === cur.id) b.className = 'on';
    const n = document.createElement('b'); n.textContent = x.n ?? '?';
    const m = document.createElement('small'); m.textContent = `${(x.pieces || []).length} pieces · ${x.updatedAt ? new Date(x.updatedAt).toLocaleString([], {month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'}) : ''}`;
    b.append(n, m); b.onclick = () => {if (x.id !== cur.id) {clearTimeout(timer); if (dirty) save(); cur = fromDoc(x.id, x); dirty = false; paint(true); state('saved'); try {localStorage.setItem(KEY, JSON.stringify(cur))} catch {}} closeList()};
    rows.append(b);
  }
  sheet.hidden = false; sheet.classList.add('out'); requestAnimationFrame(() => requestAnimationFrame(() => sheet.classList.remove('out')));
}
function closeList() {sheet.classList.add('out'); setTimeout(() => {sheet.hidden = true; sheet.querySelector('.list-in').style.transform = ''}, 320)}
$('sk').onclick = openList; $('listX').onclick = closeList;
sheet.addEventListener('click', (e) => {if (e.target === sheet) closeList()});
{  // pulled down or swiped right, it goes
  const inner = sheet.querySelector('.list-in'); let s0 = null;
  inner.addEventListener('pointerdown', (e) => {s0 = {x: e.clientX, y: e.clientY, top: $('rows').scrollTop}});
  inner.addEventListener('pointermove', (e) => {if (!s0) return; const dy = e.clientY - s0.y, dx = e.clientX - s0.x;
    if (dx > 12 && dx > Math.abs(dy)) inner.style.transform = `translateX(${dx}px)`; else if (dy > 0 && s0.top <= 0) inner.style.transform = `translateY(${dy}px)`});
  const up = (e) => {if (!s0) return; const dy = e.clientY - s0.y, dx = e.clientX - s0.x, top = s0.top; s0 = null;
    if (dx > 80 && dx > Math.abs(dy) || dy > 80 && top <= 0) closeList(); else inner.style.transform = ''};
  inner.addEventListener('pointerup', up); inner.addEventListener('pointercancel', up);
}

// ---------- the tray at the puzzle board's zoom (Marcos, 19 Dec: "can we make the board the same zoom size as the puzzle
// board?"): the game sizes its tray as style.css's .board-shell does, so a square here is the size a square is there;
// the tall tray is the same squares, twice as many rows. Taller than the screen, the view scrolls ----------
function fit() {
  const v = innerWidth, h = document.documentElement.clientHeight, game = {ar: .97543, fw: .83721};   // the 4×4 tray (sprites.js)
  const gameS = Math.min(v - 24, (h - 300) * game.ar, 460), square = gameS * game.fw / 4;
  shell.style.setProperty('--s', square * 4 / (parseFloat(tall.css.fw) / 100) + 'px');
}
new ResizeObserver(fit).observe(stage); addEventListener('resize', fit);
paint(true); fit();
window.__rqMake = {get: () => doc(cur), cur: () => cur};   // for the bench
