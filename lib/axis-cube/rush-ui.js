// Rush Mode's interface (eva01): a 90s arcade cabinet laid over the room. Puzzle Bobble and Sega: chunky outlined
// letters, candy colours, stars, TIME EXTENDED! The rest of the app is paper and ink; this is the one place that goes
// full colour, on purpose.
//
// The letters are the app's own (glyph.js, 5 by 7), drawn the way arcade lettering was: a pixel at a time. A letter's
// pixel is made k arcade pixels wide, so there is room inside it for a face in three stepped bands, a white line on
// every top edge, a thickness down and to the right, a dark outline one pixel round, and a hard shadow. One arcade
// pixel is 2 points on the page, always, so everything on the screen sits on the same grid, as on one machine; a
// canvas holds one cell per arcade pixel and the page shows it larger with hard edges (image-rendering: pixelated).
//
// What is on the screen, and when (the scene says when; see makeRushUI's methods):
//   the title card     RUSH MODE hopping, the best run, a START key
//   the HUD            top left the stage and its goal, top right TIME and the clock, three digits
//   between stages     STAGE 03 above the cube and what to make below it, big, while the cube mixes itself
//   START!             across the middle for 0.7 s; STAGE 03 goes to its corner (the same words, carried there)
//   a stage made       the praise on a burst, stars, TIME EXTENDED!, and +20 flying to the clock
//   ten seconds left   HURRY UP! once, the clock red and beating
//   the end            TIME'S UP!, which then sits over the results card; or YOU BEAT RUSH MODE!
//
// It makes no sound and keeps nothing: the scene does those. Colours are not written here: they are the --rush-
// tokens of rush.css, read off the frame. A move is one animation on one element, transform and opacity only.
import { GLYPH } from './glyph';

const PX = 2;                                      // one arcade pixel, in points
const FACE = 1, SIDE = 2, LINE = 3, RIM = 4, SHADOW = 5;   // what a cell of a drawing is
const RAINBOW = ['red', 'orange', 'gold', 'lime', 'ice', 'purple', 'pink'];   // a letter each, and round again
const LEAN = 0.22;                                 // a word in a hurry leans: this much across for one up
// how a word is drawn at a size: gap between letters, outline, thickness, shadow (all in arcade pixels)
const look = (paint, k, more) => Object.assign({ paint, k, gap: k > 1 ? k : 1, o: 1, e: k >= 5 ? 2 : k >= 3 ? 1 : 0, d: 1, rim: 0, lean: 0 }, more);
const bleed = (L) => ({ l: L.o + L.rim, r: L.e + L.o + L.rim + L.d });   // what hangs outside the faces, before and after

// A letter's own width: the columns it inks. Figures keep all five, so a clock does not shuffle as it counts.
const widths = new Map();
function letter(ch) {
  let m = widths.get(ch); if (m) return m;
  const rows = GLYPH[ch]; if (!rows) return null;
  let bits = 0, x0 = 0, x1 = 4; for (let r = 0; r < 7; r++) bits |= rows[r];
  if (bits && !(ch >= '0' && ch <= '9')) { while (!(bits & (16 >> x0))) x0++; while (!(bits & (16 >> x1))) x1--; }
  m = { rows, x0, w: x1 - x0 + 1 }; widths.set(ch, m); return m;
}
// where each letter of a line stands, in arcade pixels
function setLine(text, L) {
  const cells = []; let x = 0;
  for (const ch of text) {
    if (ch === ' ') { x += (L.k > 1 ? 3 : 4) * L.k; continue; }
    const m = letter(ch); if (!m) continue;
    cells.push({ m, x, ch }); x += m.w * L.k + L.gap;
  }
  const slip = L.lean ? Math.round((7 * L.k - 1) * L.lean) : 0;
  return { cells, w: Math.max(1, x - L.gap) + slip };
}
// the faces of some letters as a grid: 0, or the letter's place in the line plus one
function faces(cells, w, L, from = 0) {
  const k = L.k, H = 7 * k, m = new Uint8Array(w * H);
  for (let n = 0; n < cells.length; n++) {
    const c = cells[n];
    for (let r = 0; r < 7; r++) for (let j = 0; j < c.m.w; j++) if (c.m.rows[r] & (16 >> (c.m.x0 + j))) for (let v = 0; v < k; v++) {
      const y = r * k + v, x = c.x + j * k + (L.lean ? Math.round((H - 1 - y) * L.lean) : 0);
      m.fill(((from + n) % 250) + 1, y * w + x, y * w + x + k);
    }
  }
  return { m, W: w, H };
}
// Shapes, as the same kind of grid. A star of five points; a sparkle of four; a comic burst to stand a word on.
function shape(W, H, inside) {
  const m = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (inside((x + 0.5 - W / 2) / (W / 2), (y + 0.5 - H / 2) / (H / 2))) m[y * W + x] = 1;
  return { m, W, H };
}
const STAR = Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.5 : 1.08; return [Math.cos(a) * r, Math.sin(a) * r + 0.08]; });   // fat, a point up
const star = (n) => shape(n, n, (x, y) => {
  let inside = false;
  for (let i = 0, j = 9; i < 10; j = i++) { const [xi, yi] = STAR[i], [xj, yj] = STAR[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside; }
  return inside;
});
const spark = (n) => shape(n, n, (x, y) => Math.sqrt(Math.abs(x)) + Math.sqrt(Math.abs(y)) <= 1.02 || Math.hypot(x, y) < 0.22);
const burst = (W, H, spikes) => shape(W, H, (x, y) => {
  const a = Math.atan2(y, x), r = Math.hypot(x, y), t = Math.abs(((a / (Math.PI * 2) * spikes) % 1 + 1) % 1 - 0.5) * 2;
  return r <= 0.64 + 0.35 * t;
});

// every way of breaking some words into n lines, to find the one whose widest line is narrowest
function breaks(words, n, wide) {
  if (n <= 1 || words.length <= 1) { const s = words.join(' '); return { lines: [s], w: wide(s) }; }
  let best = null;
  for (let i = 1; i <= words.length - (n - 1); i++) {
    const head = words.slice(0, i).join(' '), rest = breaks(words.slice(i), n - 1, wide), w = Math.max(wide(head), rest.w);
    if (!best || w < best.w) best = { lines: [head, ...rest.lines], w };
  }
  return best;
}

/**
 * The 90s HUD of Rush Mode, in `host` (the app's frame, .axis). Everything goes inside one root element; only its
 * keys take touches. Words pass through `tr`. With `reduceMotion` things appear and go without travel or flashing.
 */
export function makeRushUI(host, { tr = (s) => s, reduceMotion = false, onStart, onDone } = {}) {
  const doc = host.ownerDocument || document, still = !!reduceMotion;
  const div = (cls, into) => { const e = doc.createElement('div'); e.className = cls; if (into) into.append(e); return e; };
  const say = (s, holes) => { let t = String(tr(s)); if (holes) for (const h in holes) t = t.split('{' + h + '}').join(holes[h]); return t.toUpperCase(); };
  const root = div('rush-root' + (still ? ' rush-still' : ''));
  div('rush-veil', root);                                       // the dark behind a card (rush.css brings it up)
  const hud = div('rush-hud', root), fx = div('rush-fx', root);
  fx.setAttribute('aria-live', 'polite');
  host.append(root);

  // ---- the colours: the tokens of rush.css, read off the frame once each
  const tones = new Map();
  function tone(name) {
    let v = tones.get(name); if (v) return v;
    const cs = getComputedStyle(host); v = cs.getPropertyValue('--rush-' + name).trim();
    if (v) tones.set(name, v); else v = cs.color;      // the stylesheet is not in yet: the frame's own ink, and ask again next time
    return v;
  }
  const family = (f) => [tone(f + '-hi'), tone(f), tone(f + '-lo'), tone(f + '-side')];

  // ---- the drawing: a grid of faces into a canvas, with all that makes it arcade lettering
  function draw(cv, body, L, phase = 0) {
    const { m, W, H } = body, pad = bleed(L), CW = W + pad.l + pad.r, CH = H + pad.l + pad.r;
    const who = new Uint8Array(CW * CH), kind = new Uint8Array(CW * CH);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = m[y * W + x]; if (v) { const i = (y + pad.l) * CW + x + pad.l; who[i] = v; kind[i] = FACE; } }
    // its thickness: the faces again, a step down and to the right at a time
    for (let s = 1; s <= L.e; s++) for (let i = 0; i < kind.length; i++) if (kind[i] === FACE && !kind[i + s * CW + s]) { kind[i + s * CW + s] = SIDE; who[i + s * CW + s] = who[i]; }
    // a line round all of it (and a rim round the line), its far corners cut so it reads round
    const grow = (upTo, r, to) => {
      const was = kind.slice();
      for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) {
        const v = was[y * CW + x]; if (!v || v > upTo) continue;
        for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
          if (r > 1 && Math.abs(dx) === r && Math.abs(dy) === r) continue;
          const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= CW || yy >= CH) continue;
          if (!kind[yy * CW + xx]) kind[yy * CW + xx] = to;
        }
      }
    };
    if (L.o) grow(SIDE, L.o, LINE);
    if (L.rim) grow(LINE, L.rim, RIM);
    if (L.d) { const was = kind.slice(); for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) if (was[y * CW + x]) for (let s = 1; s <= L.d; s++) if (x + s < CW && y + s < CH && !kind[(y + s) * CW + x + s]) kind[(y + s) * CW + x + s] = SHADOW; }
    // the colours: a face in three bands from the top (a row of checks where two meet, when there are rows to spare),
    // and white on every top edge
    const ink = tone('ink'), shade = tone('shade'), white = tone('white'), fams = new Map();
    const fam = (n) => { const name = L.paint === 'rainbow' ? RAINBOW[(n - 1 + phase) % RAINBOW.length] : L.paint; let f = fams.get(name); if (!f) fams.set(name, f = family(name)); return f; };
    const b1 = Math.ceil(H * 0.36), b2 = Math.ceil(H * 0.7), fine = L.k >= 3 && !L.plain;
    const at = (x, y) => {
      const i = y * CW + x, kd = kind[i];
      if (!kd) return '';
      if (kd === LINE) return ink; if (kd === SHADOW) return shade; if (kd === RIM) return white;
      const f = fam(who[i]); if (kd === SIDE) return f[3];
      if (L.plain) return f[1];
      const yy = y - pad.l;
      if (L.k >= 2 && kind[i - CW + (L.lean && yy ? Math.round((H - yy) * L.lean) - Math.round((H - 1 - yy) * L.lean) : 0)] !== FACE) return white;
      let band = yy < b1 ? 0 : yy < b2 ? 1 : 2;
      if (fine && (yy === b1 || yy === b2) && ((x + yy) & 1)) band--;
      return f[band];
    };
    if (cv.width !== CW) cv.width = CW; if (cv.height !== CH) cv.height = CH;
    cv.style.width = CW * PX + 'px'; cv.style.height = CH * PX + 'px'; cv.style.left = -pad.l * PX + 'px'; cv.style.top = -pad.l * PX + 'px';
    const g = cv.getContext('2d'); g.clearRect(0, 0, CW, CH);
    for (let y = 0; y < CH; y++) { let from = 0, col = ''; for (let x = 0; x <= CW; x++) { const c = x < CW ? at(x, y) : ''; if (c !== col) { if (col) { g.fillStyle = col; g.fillRect(from, y, x - from, 1); } from = x; col = c; } } }
  }
  // a word: one element, its box the size of its faces; set() inks it again (another word, another size) in place
  function word(text, L) {
    const el = div('rush-w'), cv = doc.createElement('canvas'), w = { el, cv, text: '', L, w: 0, h: 0, set };
    el.append(cv); el.setAttribute('role', 'img');
    function set(t, L2 = w.L, phase = 0) {
      const line = setLine(t, L2), body = faces(line.cells, line.w, L2); draw(cv, body, L2, phase);
      w.text = t; w.L = L2; w.w = body.W * PX; w.h = body.H * PX; el.style.width = w.w + 'px'; el.style.height = w.h + 'px'; el.setAttribute('aria-label', t);
      return w;
    }
    return set(text, L);
  }
  // a word a letter at a time, each on a box of its own, so each can be moved by itself (RUSH hopping, THINK's dots)
  function letters(text, L) {
    const el = div('rush-w'), line = setLine(text, L), parts = [];
    el.setAttribute('role', 'img'); el.setAttribute('aria-label', text);
    line.cells.forEach((c, n) => {
      const box = div('rush-l', el), cv = doc.createElement('canvas'), one = [{ m: c.m, x: 0, ch: c.ch }], slip = L.lean ? Math.round((7 * L.k - 1) * L.lean) : 0;
      box.style.left = c.x * PX + 'px'; box.append(cv); draw(cv, faces(one, c.m.w * L.k + slip, L, n), L); parts.push(box);
    });
    el.style.width = line.w * PX + 'px'; el.style.height = 7 * L.k * PX + 'px';
    return { el, parts, w: line.w * PX, h: 7 * L.k * PX };
  }
  // some lines of words, centred on one another
  function lines(texts, L) {
    const el = div('rush-lines'), b = bleed(L), gap = Math.max(L.k, b.l + b.r + 1) * PX, o = { el, words: [], w: 0, h: 0, L, set };
    el.style.gap = gap + 'px';
    function set(L2, phase = 0) { o.L = L2; o.words.forEach((w, n) => w.set(w.text, L2, phase + n * 2)); size(); el.style.gap = Math.max(L2.k, bleed(L2).l + bleed(L2).r + 1) * PX + 'px'; return o; }
    function size() { const g = Math.max(o.L.k, bleed(o.L).l + bleed(o.L).r + 1) * PX; o.w = Math.max(...o.words.map((w) => w.w)); o.h = o.words.reduce((s, w) => s + w.h, 0) + g * (o.words.length - 1); }
    texts.forEach((t, n) => { const w = word(t, L); w.set(t, L, n * 2); o.words.push(w); el.append(w.el); });
    size(); return o;
  }
  // the largest of some sizes at which a line fits a width, broken into as few lines as it takes
  function fit(text, maxW, ks, maxLines, make) {
    const words = text.split(' ').filter(Boolean);
    for (const k of ks) {
      const L = make(k), b = bleed(L), wide = (s) => setLine(s, L).w;
      for (let n = 1; n <= Math.min(maxLines, words.length); n++) { const br = breaks(words, n, wide); if ((br.w + b.l + b.r) * PX <= maxW) return { L, lines: br.lines }; }
    }
    const L = make(ks[ks.length - 1]); return { L, lines: breaks(words, Math.min(maxLines, words.length), (s) => setLine(s, L).w).lines };
  }
  // a shape as a sprite: a star, a sparkle, a burst
  function sprite(body, L, cls) {
    const el = div(cls || 'rush-w'), cv = doc.createElement('canvas'); el.append(cv); el.setAttribute('aria-hidden', 'true');
    draw(cv, body, L); el.style.width = body.W * PX + 'px'; el.style.height = body.H * PX + 'px';
    return el;
  }
  const STARS = ['gold', 'pink', 'ice', 'lime', 'milk'];
  const starOf = (n, paint, cls) => sprite(n > 9 ? star(n) : spark(n), look(paint, 2, { e: 0 }), cls);

  // ---- what waits and what is up for a while, by group, so a group can be taken down at once (and all, on hide)
  const waits = new Set(), temps = new Set();
  const after = (ms, fn, group) => { const w = { group, id: setTimeout(() => { waits.delete(w); fn(); }, ms) }; waits.add(w); return w; };
  const every = (ms, fn, group) => { const w = { group, tick: true, id: setInterval(fn, ms) }; waits.add(w); return w; };
  function temp(el, group, ms) { const t = { el, group }; temps.add(t); if (ms != null) after(ms, () => { el.remove(); temps.delete(t); }, group); return el; }
  function drop(group) {
    for (const w of [...waits]) if (!group || w.group === group) { (w.tick ? clearInterval : clearTimeout)(w.id); waits.delete(w); }
    for (const t of [...temps]) if (!group || t.group === group) { t.el.remove(); temps.delete(t); }
  }
  // a thing that is up leaves with a quick swell (or at once, asked to keep still)
  function leave(el, group) { if (!el) return; if (still) { el.remove(); return; } const inner = el.querySelector('.rush-pop, .rush-rise') || el; inner.classList.add('rush-leave'); temp(el, group, 190); }
  const place = (el, x, y) => { el.style.left = Math.round(x) + 'px'; el.style.top = Math.round(y) + 'px'; return el; };

  // ---- the frame's size, and what hangs on it
  let W = 390, H = 832, kClock = 4, on = false;
  function measure() {
    W = host.clientWidth || 390; H = host.clientHeight || 832;
    const k = W >= 360 ? 4 : 3; if (k !== kClock) { kClock = k; if (cText != null) inkClock(); }
    if (stageBig) stageBox.style.transform = bigAt();
  }
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => { if (on) measure(); }) : null;
  if (ro) ro.observe(host);
  function show() { if (on) return; on = true; root.classList.add('rush-on'); measure(); }

  // ---- the HUD
  const HUD_L = look('ice', 1), BIG_L = look('ice', 3, { rim: 1 });
  const stageBox = div('rush-stage', hud), stageW = word(' ', HUD_L); stageBox.append(stageW.el);
  const goalBox = div('rush-goal', hud), goalW = word(' ', look('milk', 1)); goalBox.append(goalW.el);
  const clockBox = div('rush-clock', hud), timeW = word(say('TIME'), look('milk', 1)), beatBox = div('rush-clock-beat');
  const clockW = word('000', look('gold', kClock)); clockBox.append(timeW.el, beatBox); beatBox.append(clockW.el);
  clockW.el.setAttribute('role', 'timer');
  let cText = null, cHot = false, beating = false, stageN = 0, stageTxt = '', stageBig = false, stageUp = false, stageAnim = null, landing = false, sayEl = null;
  let kept = null;                                              // the best run the title was told of: a run that clears more is a record
  function inkClock() { clockW.set(cText, look(cHot ? 'red' : 'gold', kClock)); }
  // STAGE 03 is one element. Between stages it is drawn large and stands over the cube; at START! it shrinks to its
  // corner and is inked again there at the corner's size. Nothing stands in for it on the way.
  const bigAt = () => { const b = bleed(BIG_L); return 'translate(' + (Math.round((W - stageW.w) / 2) - 16) + 'px, ' + (Math.round(H * 0.25) - 16 - b.r * PX - stageW.h - 14) + 'px) scale(1)'; };
  const small = 'translate(0px, 0px) scale(' + HUD_L.k / BIG_L.k + ')';
  const land = () => { landing = false; stageW.set(stageTxt || ' ', HUD_L); stageBox.style.transform = ''; };
  function stageStop() { if (stageAnim) { stageAnim.cancel(); stageAnim = null; } drop('stage'); if (landing) land(); }
  function stageOut(move) {                                     // to the middle, large
    stageStop(); stageW.set(stageTxt, BIG_L); stageBig = true; stageBox.style.transform = bigAt();
    if (still || !stageBox.animate) return;
    stageAnim = move ? stageBox.animate([{ transform: small }, { transform: bigAt() }], { duration: 420, easing: 'cubic-bezier(0.3, 1.3, 0.5, 1)' })
      : stageBox.animate([{ transform: bigAt().replace('scale(1)', 'scale(0.3)'), opacity: 0 }, { transform: bigAt(), opacity: 1 }], { duration: 300, easing: 'cubic-bezier(0.3, 1.4, 0.5, 1)' });
  }
  function stageHome(move) {                                    // to its corner, small
    stageStop();
    if (!stageBig || !move || still || !stageBox.animate) { stageBig = false; land(); return; }
    const from = stageBox.style.transform; stageBig = false; landing = true; stageBox.style.transform = small;
    stageAnim = stageBox.animate([{ transform: from }, { transform: small }], { duration: 380, easing: 'cubic-bezier(0.5, 0, 0.3, 1)' });
    after(380, land, 'stage');
  }
  function setStage(stage) {
    stageN = stage.n; stageTxt = say('STAGE {n}', { n: String(stage.n).padStart(2, '0') });
    goalW.set(say(stage.goal || ''));
  }

  // ---- stars thrown out of a point
  function throwStars(x, y, n, reach, group) {
    if (still) return;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.5, r = reach * (0.7 + Math.random() * 0.5), big = i % 3 !== 1;
      const s = starOf(big ? 13 : 9, STARS[i % STARS.length], 'rush-star'); s.style.setProperty('--rush-dx', Math.round(Math.cos(a) * r) + 'px'); s.style.setProperty('--rush-dy', Math.round(Math.sin(a) * r * 0.8) + 'px');
      s.style.setProperty('--rush-turn', (i % 2 ? -1 : 1) * (90 + Math.round(Math.random() * 140)) + 'deg'); s.style.animationDelay = Math.round(Math.random() * 60) + 'ms';
      place(s, x - (big ? 13 : 9), y - (big ? 13 : 9)); fx.append(s); temp(s, group, 800);
    }
  }
  // a big word in the middle of somewhere: it pops, it stays as long as it is told, it goes
  function banner(text, { paint, ks, maxLines = 1, cx = W / 2, cy, top, bottom, anim = 'rush-pop', group = 'moment', ms, more, under, cycle }) {
    const f = fit(text, W - 24, ks, maxLines, (k) => look(paint, k, more)), ln = lines(f.lines, f.L), b = bleed(f.L);
    const at = div('rush-at'), mv = div(anim, at); mv.append(ln.el);
    const y = top != null ? top + b.l * PX : bottom != null ? bottom - b.r * PX - ln.h : cy - ln.h / 2;
    if (under) { const u = under(ln); mv.prepend(u); }
    place(at, cx - ln.w / 2, y); fx.append(at); temp(at, group, ms);
    if (cycle && !still) { let p = 0; every(110, () => ln.set(ln.L, ++p), group); }
    return { at, mv, ln, x: Math.round(cx - ln.w / 2), y: Math.round(y) };
  }

  // ---- the cards
  let sheet = null;
  function card() {
    const sh = div('rush-sheet', root), c = div('rush-card rush-rise');
    const bg = div('rush-card-bg', c); div('rush-card-rim', c);
    temp(sh, 'card'); sheet = sh;
    return { sh, c, bg, inner: Math.min(W - 32, 340) - 38 };
  }
  function key(cls, text, fn) {
    const b = doc.createElement('button'); b.type = 'button'; b.className = 'rush-key ' + cls; b.setAttribute('aria-label', text);
    const w = word(text, look('milk', 2)), hold = div(''); hold.append(w.el); b.append(hold);
    b.addEventListener('click', fn);                            // every tap is passed on: the scene decides whether it is ready for it
    return { b, hold };
  }
  function dropCard() { if (!sheet) return; const c = sheet.querySelector('.rush-card'); const sh = sheet; sheet = null; for (const t of [...temps]) if (t.el === sh) temps.delete(t); drop('card'); if (c && !still && on) { c.classList.add('rush-leave'); temp(sh, 'gone', 190); } else sh.remove(); }

  const ui = {
    el: root,
    /** The title card: RUSH MODE, the best run on this device (stages cleared, or null), a START key. */
    title({ best = null } = {}) {
      drop(); stageStop(); show(); kept = best; stageBig = false; stageUp = false; land(); sayEl = null;
      root.classList.add('rush-veiled'); root.classList.remove('rush-hud-on', 'rush-goal-on', 'rush-hot');
      const { sh, c, bg, inner } = card(); div('rush-rays', bg);
      const logo = div('rush-logo', c), names = say('RUSH MODE').split(' ');
      const kBig = [5, 4, 3].find((k) => (setLine('RUSH', look('gold', k, { lean: LEAN })).w + 8) * PX <= inner - 12) || 3;
      for (const n of names) {
        if (n === 'RUSH') { const r = letters(n, look('gold', kBig, { lean: LEAN, rim: 1, e: 2 })); r.parts.forEach((p, i) => { const cv = p.firstChild, hop = div('rush-hop', p); hop.append(cv); hop.style.animationDelay = i * 110 + 'ms'; }); logo.append(r.el); }
        else logo.append(word(n, look('ice', Math.max(2, kBig - 2), { rim: 1 })).el);
      }
      [[-0.02, 0.02, 15, 'pink', 0], [0.86, -0.03, 13, 'gold', 300], [0.93, 0.34, 9, 'milk', 600], [0.04, 0.4, 9, 'ice', 150], [0.8, 0.52, 13, 'lime', 450]].forEach(([x, y, n, p, wait]) => {
        const s = starOf(n, p, 'rush-twinkle'); s.style.left = Math.round(x * (inner + 32)) + 'px'; s.style.top = Math.round(y * 300) + 'px'; s.style.animationDelay = wait + 'ms'; c.append(s);
      });
      const row = div('rush-row rush-row-mid', c); row.append(word(say('BEST'), look('pink', 1)).el, word(best == null ? '--' : String(best).padStart(2, '0'), look('gold', 2)).el);
      const k = key('rush-key-go', say('START'), () => { if (onStart) onStart(); }); k.hold.className = 'rush-blink-slow'; c.append(k.b);
      sh.append(c);
    },
    /** Between stages, the clock stopped: STAGE 03 and what the stage says, big, while the cube mixes. */
    intro(stage) {
      show(); dropCard(); drop('moment'); drop('say'); sayEl = null;
      root.classList.remove('rush-veiled', 'rush-goal-on'); root.classList.add('rush-hud-on');
      const moved = stageUp && !stageBig; setStage(stage); stageOut(moved); stageUp = true;
      after(still ? 0 : 140, () => {
        const text = say(stage.say || ''), dots = /\.\.\.$/.test(text);
        if (dots) {                                             // THINK...: one line, its dots on boxes of their own
          const L = fit(text, W - 24, [4, 3, 2], 1, (k) => look('gold', k, { rim: 1 })).L, ls = letters(text, L), at = div('rush-at'), mv = div('rush-pop', at);
          ls.parts.slice(-3).forEach((p, i) => p.classList.add('rush-dot-' + (i + 1)));
          mv.append(ls.el); place(at, (W - ls.w) / 2, H * 0.55 + 16 + bleed(L).l * PX); fx.append(at); temp(at, 'say'); sayEl = at;
        } else sayEl = banner(text, { paint: 'gold', ks: [4, 3, 2], maxLines: 2, top: H * 0.55 + 16, group: 'say', more: { rim: 1 } }).at;
        const r = sayEl.getBoundingClientRect(), o = root.getBoundingClientRect();
        [[-30, -14, 13, 'pink', 0], [r.width + 6, r.height - 14, 13, 'ice', 350], [r.width - 2, -24, 9, 'milk', 600]].forEach(([x, y, n, p, wait]) => {
          if (r.left - o.left + x < 2 || r.left - o.left + x + n * PX > W - 2) return;
          const s = starOf(n, p, 'rush-twinkle'); s.style.left = x + 'px'; s.style.top = y + 'px'; s.style.animationDelay = wait + 'ms'; sayEl.append(s);
        });
      }, 'say');
    },
    /** START! (in with a bounce, about 0.7 s, then gone); the HUD is live: clock, stage label, goal. */
    go(stage) {
      show(); dropCard(); drop('moment'); const was = sayEl; drop('say'); sayEl = null; if (was && !still) { fx.append(was); leave(was, 'moment'); }
      root.classList.remove('rush-veiled'); root.classList.add('rush-hud-on', 'rush-goal-on');
      if (stage && (stage.n !== stageN || !stageTxt)) setStage(stage);
      stageHome(stageUp); stageUp = true;
      banner(say('START!'), { paint: 'lime', ks: [5, 4, 3], cy: H * 0.4, anim: 'rush-word', ms: 700, more: { rim: 1, lean: LEAN } }).mv.style.setProperty('--rush-t', '0.7s');
      throwStars(W / 2, H * 0.4, 10, Math.min(W * 0.46, 190), 'moment');
      if (!still) temp(div('rush-flash', fx), 'moment', 300);
    },
    /** Every frame, with clockText(run.time): nothing is done unless the text (or its colour) changed. */
    clock(text, hurry) {
      const hot = hurry == null ? beating : !!hurry;
      if (text === cText && hot === cHot) return;
      cText = text; cHot = hot; inkClock();
    },
    /** A stage made: the word of praise pops on its burst, TIME EXTENDED!, and "+20" flies to the clock. */
    clear({ bonus = 20, praise = '', streak = 1 } = {}) {
      show(); drop('moment'); const was = sayEl; drop('say'); sayEl = null; if (was) was.remove();
      const cy = H * 0.4, paint = streak >= 4 ? 'rainbow' : ['pink', 'ice', 'purple'][Math.max(0, streak - 1)], PAD = 17;   // the burst, past the word on every side
      const p = banner(say(praise), { paint, ks: [5, 4, 3], maxLines: 2, cy, anim: 'rush-word', ms: 1100, more: { rim: 1 }, cycle: paint === 'rainbow',
        under: (ln) => { const bw = Math.min(Math.floor((W - 12) / PX), ln.w / PX + 44), bh = ln.h / PX + PAD * 2, s = sprite(burst(bw, bh, 14), look('gold', 1, { e: 2, d: 2, rim: 1, plain: true }), 'rush-at'); s.style.left = Math.round((ln.w - bw * PX) / 2) + 'px'; s.style.top = -PAD * PX + 'px'; return s; } });
      p.mv.style.setProperty('--rush-t', '1.1s');
      throwStars(W / 2, cy, 12, Math.min(W * 0.48, 200), 'moment');
      const foot = p.y + p.ln.h + PAD * PX;
      if (streak >= 2) banner(say('STREAK ×{n}', { n: streak }), { paint: 'milk', ks: [2, 1], top: foot + 6, anim: 'rush-word', ms: 1100 }).mv.style.setProperty('--rush-t', '1.1s');
      const ext = banner(say('TIME EXTENDED!'), { paint: 'gold', ks: [2], maxLines: 2, top: Math.max(H * 0.55 + 16, foot + 44), anim: 'rush-pop', ms: 1500, more: { gap: 3 } });
      if (!still) ext.ln.el.classList.add('rush-blink-5');
      // +20: it pops over the praise and flies to the clock, to land under the digits, never on them
      const L = look('lime', 3, { rim: 1 }), w = word('+' + bonus, L), at = div('rush-at'), fxEl = div('rush-fly-x', at), fy = div('rush-fly-y', fxEl), pop = div('rush-bonus', fy); pop.append(w.el);
      const under = 14 + timeW.h + 8 + clockW.h + 16, x0 = (W - w.w) / 2, y0 = p.y - PAD * PX - 8 - w.h;
      if (still) place(at, W - 18 - w.w, under); else { place(at, x0, y0); at.style.setProperty('--rush-dx', Math.round(W - 18 - w.w * 0.75 - x0) + 'px'); at.style.setProperty('--rush-dy', Math.round(under - w.h * 0.25 - y0) + 'px'); }
      fx.append(at); temp(at, 'bonus', 1000);
    },
    /** HURRY UP! once, the clock red and beating; off: back to calm. */
    hurry(flag) {
      const to = !!flag; if (to === beating) return; beating = to; show();
      root.classList.toggle('rush-hot', to);
      if (cText != null && cHot !== to) { cHot = to; inkClock(); }
      if (!to) return;
      const b = banner(say('HURRY UP!'), { paint: 'red', ks: [2, 1], bottom: H * 0.25 - 10, anim: 'rush-slide', ms: 1500, more: { rim: 1, lean: LEAN } });
      b.mv.style.setProperty('--rush-far', W + 'px'); if (!still) b.ln.el.classList.add('rush-blink');
    },
    /** TIME'S UP! and then the results card: stages cleared, best streak, the time each stage took, NEW RECORD!, OK. */
    over(result) {
      const res = result || {}, log = res.log || [];
      show(); dropCard(); drop(); stageStop(); sayEl = null; beating = false;
      root.classList.remove('rush-hot'); root.classList.add('rush-veiled');
      if (cText != null && !cHot) { cHot = true; inkClock(); }    // out of time: the clock stays red under the words, and still
      const record = res.record != null ? !!res.record : (res.cleared || 0) > (kept || 0);
      const { sh, c } = card(); c.className = 'rush-card rush-wait';
      // the crown: TIME'S UP!, large in the middle, then small over the card: one element, inked again where it lands
      const f = fit(say("TIME'S UP!"), W - 24, [5, 4, 3], 2, (k) => look('red', k, { rim: 1 })), home = look('red', 3, { rim: 1 }), ln = lines(f.lines, home);
      const slot = div('rush-crown', sh), mover = div('rush-crown-move', slot), slam = div('rush-slam', mover); slam.append(ln.el);
      slot.style.width = ln.w + 'px'; slot.style.height = ln.h + 'px'; const hw = ln.w, hh = ln.h;
      // the card
      if (record) { const r = fit(say('NEW RECORD!'), Math.min(W - 32, 340) - 38 - 60, [2, 1], 1, (k) => look('rainbow', k)), row = div('rush-row rush-row-mid', c), w = word(r.lines[0], r.L), bl = div(still ? '' : 'rush-blink-slow'); bl.append(w.el);
        row.append(starOf(13, 'gold'), bl, starOf(13, 'gold')); if (!still) { let ph = 0; every(120, () => w.set(w.text, w.L, ++ph), 'card'); } }
      const stat = (name, n) => { const row = div('rush-row', c); row.append(word(say(name), look('ice', 1)).el, div('rush-lead'), word(String(n).padStart(2, '0'), look('gold', 2)).el); };
      stat('STAGES', res.cleared || 0); stat('BEST STREAK', res.bestStreak || 0);
      if (log.length) {
        div('rush-rule', c);
        const rowsMax = Math.max(2, Math.floor((H - 32 - hh - 16 - (record ? 292 : 258)) / 22)), shown = log.slice(-rowsMax * 3), grid = div('rush-grid', c);
        for (const e of shown) {
          const cell = div('rush-cell', grid), t = e.took >= 99.95 ? String(Math.round(e.took)) : (Math.round(e.took * 10) / 10).toFixed(1);
          cell.append(word(String(e.n).padStart(2, '0'), look('pink', 1)).el, word(t, look(e.how === 'timeup' ? 'red' : 'milk', 1)).el);
        }
      }
      const k = key('rush-key-ok', say('OK'), () => { if (onDone) onDone(); }); c.append(k.b); sh.append(c);
      // large, in the middle of the screen
      ln.set(f.L); mover.style.left = Math.round((hw - ln.w) / 2) + 'px'; mover.style.top = Math.round((hh - ln.h) / 2) + 'px';
      const sr = slot.getBoundingClientRect(), rr = root.getBoundingClientRect(), dy = Math.round(H * 0.4 - (sr.top - rr.top + hh / 2)), far = 'translate(0px, ' + dy + 'px) scale(1)', near = 'translate(0px, 0px) scale(' + home.k / f.L.k + ')';
      mover.style.transform = far;
      if (!still) temp(div('rush-flash', fx), 'card', 300);
      after(still ? 900 : 1300, () => {
        const land = () => { ln.set(home); mover.style.left = '0px'; mover.style.top = '0px'; mover.style.transform = ''; };
        if (still || !mover.animate) land(); else { mover.style.transform = near; mover.animate([{ transform: far }, { transform: near }], { duration: 360, easing: 'cubic-bezier(0.5, 0, 0.3, 1)' }); after(360, land, 'card'); }
        c.className = 'rush-card rush-rise'; root.classList.remove('rush-hud-on', 'rush-goal-on');
        [[-34, 4, 13, 'gold', 0], [hw + 8, hh - 30, 13, 'pink', 300], [hw + 2, -10, 9, 'milk', 550]].forEach(([x, y, n, p, wait]) => { const st = starOf(n, p, 'rush-twinkle'); st.style.left = x + 'px'; st.style.top = y + 'px'; st.style.animationDelay = wait + 'ms'; slot.append(st); });
      }, 'card');
    },
    /** YOU BEAT RUSH MODE!: the whole screen, about three seconds, then it lifts by itself. */
    beat() {
      show(); dropCard(); drop('moment'); drop('say'); sayEl = null;
      root.classList.add('rush-veiled');
      const lay = div('rush-at'); lay.style.inset = '0'; lay.style.overflow = 'hidden'; lay.style.borderRadius = 'inherit'; root.insertBefore(lay, fx); temp(lay, 'card'); sheet = lay;
      div('rush-rays-beat', lay); div('rush-rays-flip', lay);
      if (!still) for (let i = 0; i < 16; i++) { const s = starOf(i % 3 ? 13 : 9, STARS[i % STARS.length], 'rush-rain'); s.style.left = Math.round((i * 0.618 % 1) * (W - 26)) + 'px'; s.style.setProperty('--rush-fall', H + 80 + 'px'); s.style.setProperty('--rush-turn', (i % 2 ? -1 : 1) * 360 + 'deg'); s.style.animationDuration = 1.6 + (i % 5) * 0.28 + 's'; s.style.animationDelay = -Math.round(i * 211 % 2000) + 'ms'; lay.append(s); }
      const b = banner(say('YOU BEAT RUSH MODE!'), { paint: 'rainbow', ks: [4, 3, 2], maxLines: 4, cy: H * 0.42, group: 'card', more: { rim: 1 }, cycle: true });
      lay.append(b.at);
      throwStars(W / 2, H * 0.42, 14, Math.min(W * 0.5, 210), 'card');
      after(3200, () => { root.classList.remove('rush-veiled'); dropCard(); }, 'card');
    },
    /** Everything off: nothing left waiting. */
    hide() {
      drop(); stageStop(); sheet = null; sayEl = null; on = false; beating = false; stageBig = false; stageUp = false; stageTxt = ''; stageN = 0; cHot = false; cText = null; land(); root.className = 'rush-root' + (still ? ' rush-still' : '');
    },
    /** Off, and everything it added taken away. */
    dispose() { ui.hide(); if (ro) ro.disconnect(); root.remove(); },
  };
  return ui;
}
