// Rush Mode's interface (eva01): a cartridge's title screen and its poster laid over the room, every shape of it in
// pixels (N · Cart pixel on the HUD board, Marcos's pick, 5 Dec; I · Cartridge before it). The rest of the app is
// paper and ink; this is the one place that goes full colour, on purpose.
//
// Everything stands on a grid of 4 points. A word is Jersey 10 at a whole number of points to its pixel (p): sunset
// bands a pixel row apart, cut by scanlines, a dark line one pixel round it and one more under it, slanted a pixel at a
// time (three slices of it, set over by two pixels, one and none). Now and then it jumps a pixel and splits red and
// blue for a beat; a white shine steps through it. Over a big word, its call in green katakana (DotGothic16), as on a
// Japanese cartridge; behind it a starburst in square halftone that changes between two sprite frames instead of
// turning. Panels, keys, tags and pills have corners in steps, and a ring a pixel wide; a panel's glow is a checker a
// pixel outside it. Pops, flights and flashes go in steps too, as sprites do. Small print is Silkscreen. The three
// faces are the app's own files (public/kit/axis-cube), cut down to what Rush says.
//
// What is on the screen, and when (the scene says when; see makeRushUI's methods):
//   the title          ラッシュモード, RUSH hopping a letter at a time on its starburst, the best run, a START key
//   the HUD            top left the stage's panel (STAGE 03 on its tag, the goal in it), top right TIME and the clock
//   between stages     STAGE 03 above the cube and what to make below it, big, while the cube mixes itself
//   START!             across the middle for 0.7 s; STAGE 03 goes to its tag (the same words, carried there)
//   a stage made       the praise on its starburst, chips thrown
//   its bonus          TIME EXTENDED! hung from the clock's panel, +20s under it (mid size, the titles' letters), popped
//                      as the next cube's mix ends; at START! the +20s goes up into the digits
//   the run's colours  by fives: green, blue, electric yellow crackling, fire, gold for the 20th, candy stripes
//                      for the bonus five (stage.phase); the clock's panel is the pause key
//   ten seconds left   HURRY UP! sliding through, a red checker at the frame's edge, the clock's panel red, beating
//   a loop's end       ADVANCE RE-ROLL!, its titles mixed up as a cube is, then on into the next loop
//   paused             one panel: PAUSE, the clock as it stood in the title's letters, CONTINUE, QUIT
//   the end            TIME'S UP!, which then sits over the results panel
//
// It makes no sound and keeps nothing: the scene does those. Colours are not written here: they are the --rush-
// tokens of rush.css, by class. While a stage is played nothing moves but the stage's small diamond's dots, and the
// clock once it is time to hurry. A move is one animation on one element.

import { makeBadge } from './rush-badge.js';
import { makeLoop } from './rush-loop.js';
import { makeCubo } from './cubo.js';
import { upText } from './rush.js';

const P = 4;                                       // a shape's pixel, in points
const EM = 1400 / 75;                              // Jersey 10: its font size for a pixel of one point
const PANEL_TOP = 28, PANEL_H = 84, SIDE = 16;     // the HUD: where the panels sit, how tall, how far in from the sides
const OWN = 20;                                    // a panel's, a card's and a key's own corner (l: 3, 1, 1 pixels)

// A shape in stairs, as a clip-path: f gives half its width at each height (0 to 1 down, 0 to 0.5 across).
const shapes = new Map();
function stairs(w, h, f, name) {
  const id = name + w + 'x' + h; let s = shapes.get(id); if (s) return s;
  const cx = w / 2, R = [], L = [];
  for (let y = 0; y < h - 0.5; y += P) {
    const d = Math.min(P, h - y), hw = Math.round((f((y + d / 2) / h) * w) / P) * P;
    R.push(`${cx + hw}px ${y}px`, `${cx + hw}px ${y + d}px`); L.unshift(`${cx - hw}px ${y + d}px`, `${cx - hw}px ${y}px`);
  }
  s = 'polygon(' + R.concat(L).join(',') + ')'; shapes.set(id, s); return s;
}
const DIA = (v) => 0.5 - Math.abs(v - 0.5);
const diamond = (s) => stairs(s, s, DIA, 'dia');

// A corner in steps: how far in each row of 4 points is, from the corner's edge inward, for a quarter ellipse of
// radii rx and ry. 20 gives 12, 4, 4; 16 gives 8, 4; 12 gives 4: a pixel ring round one leaves the next inside it.
function corner(rx, ry = rx) {
  const out = [];
  for (let yc = P / 2; yc < ry; yc += P) {
    const v = (ry - yc) / ry, x = Math.round((rx * (1 - Math.sqrt(Math.max(0, 1 - v * v)))) / P) * P;
    if (x <= 0) break; out.push(x);
  }
  return out;
}
// the outline of a box with those corners (top left, top right, bottom right, bottom left), t points in from its edge,
// in percentages and points so it holds at any size
function loop(c, t) {
  const A = (v) => t + v + 'px', B = (v) => 'calc(100% - ' + (t + v) + 'px)', pts = [], [tl, tr, br, bl] = c;
  pts.push([A(0), A(tl.length * P)]);
  for (let i = tl.length - 1; i >= 0; i--) pts.push([A(tl[i]), A((i + 1) * P)], [A(tl[i]), A(i * P)]);
  for (let i = 0; i < tr.length; i++) pts.push([B(tr[i]), A(i * P)], [B(tr[i]), A((i + 1) * P)]);
  pts.push([B(0), A(tr.length * P)], [B(0), B(br.length * P)]);
  for (let i = br.length - 1; i >= 0; i--) pts.push([B(br[i]), B((i + 1) * P)], [B(br[i]), B(i * P)]);
  for (let i = 0; i < bl.length; i++) pts.push([A(bl[i]), B(i * P)], [A(bl[i]), B((i + 1) * P)]);
  pts.push([A(0), B(bl.length * P)]);
  return pts.map((q) => q.join(' '));
}
const fillPath = (c, t = 0) => 'polygon(' + loop(c, t).join(',') + ')';
const ringPath = (o, i, to = 0, ti = P) => { const a = loop(o, to), b = loop(i, ti); return 'polygon(evenodd,' + a.join(',') + ',' + a[0] + ',' + b.join(',') + ',' + b[0] + ')'; };

// Each word's call in katakana, by the English the code says it in. In Spanish the word changes and the call stays:
// it is the cartridge's art, not its text (the face holds only these, rush-kana.woff2).
const KANA = {
  'RUSH MODE': 'ラッシュモード', 'START!': 'スタート!', 'STAGE': 'ステージ',
  'ONE FACE!': 'ひとつのめん', 'TWO FACES!': 'ふたつのめん', 'BEAT BEAT!': 'どきどき!', 'THINK...': 'かんがえて…',
  'ONE FACE': 'ひとつのめん', 'TWO FACES': 'ふたつのめん', 'LAST FACE': 'ラストのめん', 'WHOLE CUBE': 'ぜんぶのめん',
  'NICE!': 'ナイス!', 'GREAT!': 'グレート!', 'AWESOME!': 'オーサム!', 'UNREAL!': 'アンリアル!',
  'TIME EXTENDED!': 'じかんえんちょう!', 'HURRY UP!': 'いそげ!', "TIME'S UP!": 'タイムアップ',
  'NEW RECORD!': 'しんきろく!', 'CANDY CANE!': 'キャンディ!', 'THREE FACES': 'みっつのめん', 'ADVANCE RE-ROLL!': 'リロール!', 'LOOP CLEARED': 'クリア!',
  PAUSE: 'ポーズ', 'EASY MODE': 'イージーモード', 'ALL CLEAR!': 'オールクリア!', 'NICE TRY!': 'ナイストライ!',
};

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
 * The cartridge HUD of Rush Mode, in `host` (the app's frame, .axis). Everything goes inside one root element; only
 * its keys take touches. Words pass through `tr`. With `reduceMotion` things appear and go without travel or flashing.
 */
export function makeRushUI(host, { tr = (s) => s, reduceMotion = false, sign: signKind = 'cyber', onStart, onDone, onPause, onContinue, onQuit, onMode, easy: easyOn = false } = {}) {
  const doc = host.ownerDocument || document, still = !!reduceMotion;
  const div = (cls, into) => { const e = doc.createElement('div'); if (cls) e.className = cls; if (into) into.append(e); return e; };
  const say = (s, holes) => { let t = String(tr(s)); if (holes) for (const h in holes) t = t.split('{' + h + '}').join(holes[h]); return t.toUpperCase(); };
  const root = div('rush-root' + (still ? ' rush-still' : ''));
  const veilEl = div('rush-veil', root);                         // the dark behind a card (rush.css brings it up)
  div('rush-tv', root);                                         // on the title, the iCube's light through that dark (tv(), rush.css)
  const probe = div('rush-probe', root);                        // as wide as the frame's corner (--vvv-radius)
  const hud = div('rush-hud', root), fx = div('rush-fx', root);
  const alarm = div('rush-alarm', hud); div('rush-alarm-a', alarm); div('rush-alarm-b', alarm);   // the red at the frame's edge, in a hurry
  fx.setAttribute('aria-live', 'polite');
  host.append(root);
  // the three faces: asked for now, so they are in before the first word (they are a few kilobytes each)
  if (doc.fonts && doc.fonts.load) for (const [f, t] of [['37px "Rush Jersey"', 'A'], ['16px "Rush Silk"', 'A'], ['16px "Rush Kana"', 'ラ'], ['26px "Rush Script"', 'a'], ['32px "Rush Block"', 'A']]) doc.fonts.load(f, t).catch(() => {});

  // ---- measuring: a line of the letters at a pixel size, its slant (two pixels) and its line (one each side)
  // included. Before the face is in, the fallback measures wider, so a word only ever comes out smaller than it could.
  const pen = doc.createElement('canvas').getContext('2d');
  function wide(text, p) { const fs = p * EM; if (!pen) return text.length * fs * 0.45 + 4 * p; pen.font = `${fs}px "Rush Jersey", monospace`; return pen.measureText(text).width + 4 * p; }
  /** How wide a row of letter cells is (each its own word, outline and all, overlapping its neighbour by 2p). */
  function cellsWide(text, p) { return [...text].reduce((a, c) => a + wide(c, p), 0) - 2 * p * (text.length - 1); }
  // the largest of some pixel sizes at which a line fits a width, broken into as few lines as it takes; with few, as
  // few lines as can be, at the largest size that fits them
  const lineH = (p) => 14 * p, kanaFor = (p) => (p >= 5 ? 32 : 16);
  function fit(text, maxW, sizes, maxLines, few, maxH = Infinity, kana = false) {
    const words = text.split(' ').filter(Boolean), most = Math.min(maxLines, words.length);
    const tries = few ? [...Array(most).keys()].flatMap((i) => sizes.map((p) => [p, i + 1])) : sizes.flatMap((p) => [...Array(most).keys()].map((i) => [p, i + 1]));
    for (const [p, n] of tries) {
      if (n * lineH(p) + (kana ? kanaFor(p) + 6 : 0) > maxH) continue;
      const br = breaks(words, n, (s) => wide(s, p)); if (br.w <= maxW) return { p, lines: br.lines };
    }
    const p = sizes[sizes.length - 1]; return { p, lines: breaks(words, Math.min(maxLines, words.length), (s) => wide(s, p)).lines };
  }

  // ---- the pieces
  // a word: one element; set() writes it again in place (another text, size or heat), and only what changed. Its
  // letters are in it four times: once to give it its size, unseen, and three times as the slices of its slant.
  function word(text, p, { hot = false, shine = true } = {}) {
    const el = div('rush-w' + (shine ? ' rush-shine' : '')), sp = div('rush-sp', el), ex = div('rush-ex', sp), spans = [];
    const span = (into, cls) => { const t = doc.createElement('span'); t.className = 'rush-t' + (cls ? ' ' + cls : ''); into.append(t); spans.push(t); };
    span(ex, 'rush-gh'); for (const s of ['rush-s1', 'rush-s2', 'rush-s3']) span(div('rush-sl ' + s, ex));
    for (const t of spans.slice(1)) t.setAttribute('aria-hidden', 'true');
    const w = {
      el, text: null, p: 0, hot: null,
      get size() { return w.p; },
      set(tx = w.text, q = w.p, h = w.hot) {
        if (tx !== w.text) { for (const t of spans) t.textContent = tx; w.text = tx; }
        if (q !== w.p) { el.style.fontSize = q * EM + 'px'; el.style.setProperty('--p', q + 'px'); w.p = q; }
        if (h !== w.hot) { el.classList.toggle('rush-hot', !!h); w.hot = h; }
        return w;
      },
    };
    return w.set(text, p, !!hot);
  }
  // a call in katakana: decoration, the word under it says the same. Its line is a pixel of its own (size/16) all round.
  const kana = (text, size, hot) => { const e = div('rush-kana' + (hot ? ' rush-hot' : '')); e.textContent = text; e.style.fontSize = size + 'px'; e.style.setProperty('--q', Math.max(1, Math.round(size / 16)) + 'px'); e.setAttribute('aria-hidden', 'true'); return e; };
  // a starburst: a square and a diamond in stairs, in square halftone; a second sprite frame (a fatter square, a
  // smaller diamond) takes its place every quarter second. Centred on whatever holds it.
  function burst(size, tone) {
    const s = Math.max(16, Math.round(size / 8) * 8), b = div('rush-burst' + (tone ? ' rush-' + tone : '')), i = Math.round((s * 0.22) / P) * P, j = Math.round((s * 0.05) / P) * P;
    const sprite = (cls, sq, d) => { const f = div('rush-sprite-' + cls, b), a = div('rush-ht', f), c = div('rush-ht', f); a.style.inset = sq + 'px'; c.style.inset = d + 'px'; c.style.clipPath = diamond(s - 2 * d); return f; };
    sprite('a', i, 0); sprite('b', Math.max(0, i - 2 * j), j);
    b.style.width = b.style.height = s + 'px'; b.style.margin = -s / 2 + 'px 0 0 ' + -s / 2 + 'px'; b.setAttribute('aria-hidden', 'true');
    return b;
  }
  // a pill: small words on a shape of their own (STREAK ×2, TIME EXTENDED!, NEW RECORD!)
  const pill = (text, tone) => { const e = div('rush-pill rush-small' + (tone ? ' rush-pill-' + tone : '')); e.textContent = text; return e; };
  // a frame: a fill inside a ring a pixel wide, both in steps, and a checker glow a pixel outside (shown by class).
  // Its corners are its own (OWN), but those named in near (tl, tr) sit inside the frame's own corner and are drawn
  // from it: the frame's radius less the gaps, never less than its own.
  const frames = new Set();
  function frame(el, near) {
    el.classList.add('rush-frame');
    const f = { el, near, glow: div('rush-lay rush-glow'), fill: div('rush-lay rush-fill'), ring: div('rush-lay rush-ring'), key: '' };
    el.prepend(f.glow, f.fill, f.ring); frames.add(f); shape(f); return el;
  }
  let vvv = 0;
  function shape(f) {
    const r = (k) => { const g = f.near && f.near[k]; if (!g || !vvv) return [OWN, OWN]; return [Math.max(OWN, vvv - g[0]), Math.max(OWN, vvv - g[1])]; };
    const rr = [r('tl'), r('tr'), [OWN, OWN], [OWN, OWN]], key = rr.join(); if (key === f.key) return; f.key = key;
    const o = rr.map(([x, y]) => corner(x, y)), i = rr.map(([x, y]) => corner(x - P, y - P)), g = rr.map(([x, y]) => corner(x + P, y + P));
    f.fill.style.clipPath = fillPath(i, P); f.ring.style.clipPath = ringPath(o, i); f.glow.style.clipPath = ringPath(g, o, 0, P);
  }
  // a stepped triangle pointing right, blinking (a key's)
  const tri = (into) => div('rush-tri' + (still ? '' : ' rush-blink-slow'), into);
  // a block: the call in katakana over the lines, centred on one another, a starburst behind
  function block(text, { k, sizes, maxLines = 1, few = false, maxW = W - 40, maxH, hot = false, tone, shape: bg = true, burstMax = W - 40, kSize }) {
    const f = fit(text, maxW, sizes, maxLines, few, maxH, !!k), el = div('rush-block'), col = div('rush-lines', el), words = [];
    if (k) col.append(kana(k, kSize || kanaFor(f.p), hot));
    for (const l of f.lines) { const w = word(l, f.p, { hot }); words.push(w); col.append(w.el); }
    if (bg) {                                                   // as tall as the block, or most of a long line's width
      const tall = f.lines.length * lineH(f.p) + (k ? kanaFor(f.p) : 0), long = Math.max(...f.lines.map((l) => wide(l, f.p)));
      el.prepend(burst(Math.min(burstMax, Math.max(128, tall * 1.55, long * 0.62)), tone || (hot ? 'hot' : '')));
    }
    return { el, col, words, f };
  }

  // ---- what waits and what is up for a while, by group, so a group can be taken down at once (and all, on hide)
  const waits = new Set(), temps = new Set();
  const after = (ms, fn, group) => { const w = { group, id: setTimeout(() => { waits.delete(w); fn(); }, ms) }; waits.add(w); return w; };
  function temp(el, group, ms) { const t = { el, group }; temps.add(t); if (ms != null) after(ms, () => { el.remove(); temps.delete(t); }, group); return el; }
  function drop(group) {
    for (const w of [...waits]) if (!group || w.group === group) { clearTimeout(w.id); waits.delete(w); }
    for (const t of [...temps]) if (!group || t.group === group) { t.el.remove(); temps.delete(t); }
  }
  // a thing that is up leaves in two sprite steps, swelling (or at once, asked to keep still)
  function leave(el, group) { if (!el) return; if (still) { el.remove(); return; } const inner = el.querySelector('.rush-pop, .rush-rise, .rush-word') || el; inner.classList.add('rush-leave'); temp(el, group, 190); }
  const place = (el, x, y) => { el.style.left = Math.round(x) + 'px'; el.style.top = Math.round(y) + 'px'; return el; };
  // a big word somewhere across the frame: it pops, it stays as long as it is told, it goes. Centred across; set
  // by its middle (cy), its top or its bottom; never higher than minTop (on a short screen, the HUD's panels)
  function banner(text, { cy, top, bottom, minTop = -Infinity, anim = 'rush-pop', group = 'moment', ms, ...o }) {
    const b = block(text, o), at = div('rush-at rush-across'), mv = div(anim, at); mv.append(b.el);
    at.style.width = W + 'px'; fx.append(at); temp(at, group, ms);
    const h = b.el.offsetHeight, t = top != null ? top : bottom != null ? bottom - h : cy - h / 2;
    at.style.top = Math.round(Math.max(minTop, t)) + 'px';
    return { at, mv, b, h };
  }

  // ---- chips thrown out of a point: small diamonds in stairs, flying in steps
  const CHIPS = ['gold', 'green', 'pink', 'cream'];
  function throwChips(x, y, n, reach, group) {
    if (still) return;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.5, r = reach * (0.7 + Math.random() * 0.5), s = i % 3 === 1 ? 16 : 24;
      const c = div('rush-chip rush-chip-' + CHIPS[i % CHIPS.length]); c.style.width = c.style.height = s + 'px'; c.style.clipPath = diamond(s);
      c.style.setProperty('--rush-dx', Math.round((Math.cos(a) * r) / P) * P + 'px'); c.style.setProperty('--rush-dy', Math.round((Math.sin(a) * r * 0.8) / P) * P + 'px');
      c.style.animationDelay = Math.round(Math.random() * 60) + 'ms';
      place(c, x - s / 2, y - s / 2); fx.append(c); temp(c, group, 800);
    }
  }

  // ---- the frame's size, and what hangs on it
  let W = 390, H = 832, on = false;
  const clockP = () => (W >= 360 ? 4 : 3);
  let diaSize = 0;
  function measure() {
    W = host.clientWidth || 390; H = host.clientHeight || 832;
    root.classList.toggle('rush-narrow', W < 360);
    const v = probe.offsetWidth; if (v !== vvv) { vvv = v; for (const f of frames) shape(f); }
    const d = W >= 360 ? 40 : 32; if (d !== diaSize) { diaSize = d; pdiaHt.style.clipPath = diamond(d); }
    if (cText != null) inkClock();
    if (stageBig) stageBox.style.transform = bigAt();
    fitGoal();
    if (titleRe && sheet && sheet.querySelector('.rush-slot')) titleRe();
  }
  let titleRe = null;
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => { if (on) measure(); }) : null;
  if (ro) ro.observe(host);
  function show() { if (on) return; on = true; root.classList.add('rush-on'); measure(); }

  // ---- the HUD: two poster panels, their top outer corners drawn from the frame's. The stage's holds a small diamond
  // whose dots step and the goal; its tag is STAGE 03, which is an element of its own (below), carried. The clock's
  // holds TIME on its tag and three digits.
  const stagePanel = frame(div('rush-panel rush-panel-l', hud), { tl: [SIDE, PANEL_TOP] }), pdia = div('rush-pdia', stagePanel);
  const pdiaHt = div('rush-ht', pdia);
  const goalCol = div('rush-goal', stagePanel), goalK = kana('', 16), goalT = div('rush-goal-t rush-small'); goalCol.append(goalK, goalT);
  const timePanel = frame(div('rush-panel rush-panel-r', hud), { tr: [SIDE, PANEL_TOP] }), timeTag = div('rush-tag rush-small', timePanel), beatBox = div('rush-clock-beat', timePanel);
  timeTag.textContent = say('TIME'); timeTag.append(Object.assign(doc.createElement('span'), { className: 'rush-pz' }));   // (two bars: the panel pauses)
  timePanel.setAttribute('role', 'button'); timePanel.setAttribute('aria-label', say('PAUSE'));
  timePanel.addEventListener('click', () => { if (onPause) onPause(); });   // (the scene decides whether there is anything to pause)
  const clockW = word('000', 4, { shine: false }), stageBox = div('rush-stage rush-tagged', hud), stageW = word(' ', 3, { shine: false });
  beatBox.append(clockW.el); clockW.el.classList.add('rush-clock'); clockW.el.setAttribute('role', 'timer'); stageBox.append(stageW.el);
  let cText = null, cHot = false, beating = false, stageN = 0, stageTxt = '', stageBig = false, stageUp = false, stageAnim = null, landing = false, says = [], goalTxt = '';
  let kept = null;                                              // the best run the title was told of: a run that makes more points is a record
  function inkClock() {
    let p = clockP();                                   // (Easy's clock, 12:07, is wider than three digits: a size down, or two)
    if (cText && cText.length > 3) { const room = (W >= 360 ? 152 : 120) - 24; p = [clockP(), 3, 2].find((q) => cellsWide(cText, q) <= room) || 2; }
    clockW.set(cText, p, cHot);
  }
  // the goal fits the room the clock leaves it, in one line or, failing that, two (and then without its call)
  function fitGoal() {
    if (!goalTxt) return;
    // the frame less the clock's panel, the sides and the gap; the panel's padding, the diamond and its gap
    const room = W - 2 * SIDE - (W >= 360 ? 152 : 120) - 8 - 12 - diaSize - 10 - 12;
    let w = goalTxt.length * 11; if (pen) { pen.font = '16px "Rush Silk", monospace'; w = pen.measureText(goalTxt).width; }
    stagePanel.classList.toggle('rush-goal-two', w > room);
  }
  // STAGE 03 is one element. Between stages it is large, banded, and stands over the cube; at START! it shrinks to
  // the panel's top line and becomes its tag there. Nothing stands in for it on the way.
  const HUD_FOOT = PANEL_TOP + PANEL_H;                         // where the panels end
  const bigP = () => (H < 760 ? 3 : 4), small = () => 'translate(0px, 0px) scale(' + 1 / bigP() + ')';
  const callOver = () => H >= 760;                              // room over it for its call (ステージ 03), on a tall screen
  let pushTo = 0;                                               // a +20s hanging low enough to want its room: the top it leaves the big STAGE (its box's)
  const bigTop = () => Math.max(HUD_FOOT + 8 + (callOver() ? 40 : 0), Math.round(H * 0.25) - 18 - stageBox.offsetHeight, pushTo);
  const bigAt = () => 'translate(' + (Math.round((W - stageBox.offsetWidth) / 2) - stageBox.offsetLeft) + 'px, ' + (bigTop() - stageBox.offsetTop) + 'px) scale(1)';
  const land = () => { landing = false; stageBox.classList.add('rush-tagged'); stageW.set(stageTxt || ' ', 1); stageBox.style.transform = ''; };
  function stageStop() { if (stageAnim) { stageAnim.cancel(); stageAnim = null; } drop('stage'); if (landing) land(); }
  function stageOut(move) {                                     // to the middle, large
    stageStop(); stageBox.classList.remove('rush-tagged'); stageW.set(stageTxt, bigP()); stageBig = true; stageBox.style.transform = bigAt();
    if (still || !stageBox.animate) return;
    stageAnim = move ? stageBox.animate([{ transform: small() }, { transform: bigAt() }], { duration: 420, easing: 'steps(7, end)' })
      : stageBox.animate([{ transform: bigAt().replace('scale(1)', 'scale(0.5)'), opacity: 0 }, { transform: bigAt().replace('scale(1)', 'scale(1.25)'), opacity: 1, offset: 0.5 }, { transform: bigAt(), opacity: 1 }], { duration: 300, easing: 'steps(2, end)' });
  }
  function stageHome(move) {                                    // to its tag, small
    stageStop();
    if (!stageBig || !move || still || !stageBox.animate) { stageBig = false; land(); return; }
    const from = stageBox.style.transform; stageBig = false; landing = true; stageBox.style.transform = small();
    stageAnim = stageBox.animate([{ transform: from }, { transform: small() }], { duration: 380, easing: 'steps(6, end)' });
    after(380, land, 'stage');
  }
  const PHASES = ['blue', 'volt', 'fire', 'chrome', 'orange', 'purple', 'bolt', 'gilt', 'candy', 'mint'];   // (green is the poster's own: no class)
  function setPhase(phase) { for (const ph of PHASES) root.classList.toggle('rush-' + ph, phase === ph); }
  function setStage(stage) {
    setPhase(stage.phase);
    sparks(); flames(); glints(); cane();
    stageN = stage.n; stageTxt = say('STAGE {n}', { n: String(stage.n).padStart(2, '0') });
    goalTxt = say(stage.goal || ''); goalT.textContent = goalTxt; goalK.textContent = KANA[stage.goal] || ''; fitGoal();
  }

  // ---- what a stage made earns (Marcos, 5 Dec: "It should pop almost when the mixed up is done and then go into the
  // clock as everything starts"; and, the same day, "Time extended has to be a simpler indication that goes below the
  // timer (with the same splash as the main titles while mixed)"): TIME EXTENDED! in a gold pill hung from the foot of
  // the clock's panel, on a small starburst, and under it +20s in the titles' letters and shine, mid size (5 Dec), both popping as the titles do,
  // as the next cube's mix ends. At START! the +20 goes up into the digits, shrinking as it goes in; as it lands the
  // panel flashes gold and the pill goes (the scene holds the seconds back from the digits until then: go() says how
  // long). One element each: popped, held, carried.
  const PAY_MS = 400;
  let owe = null, callEl = null;                                // what is up and not yet paid: { ext, plus }; the stage's call over its title
  function popBonus(n) {
    if (owe && owe.plus.isConnected) return owe;
    if (callEl) { const c = callEl; callEl = null; says = says.filter((e) => e !== c); leave(c, 'say'); }   // (the call has been heard: it makes room)
    const f = fx.getBoundingClientRect(), pr = timePanel.getBoundingClientRect(), cr = clockW.el.getBoundingClientRect();
    const cx = pr.left + pr.width / 2 - f.left, foot = pr.bottom - f.top, dx = cr.left + cr.width / 2 - f.left;
    const ext = div('rush-at'), em = div(still ? 'rush-extbox' : 'rush-pop rush-extbox', ext);
    em.append(burst(56), pill(say('TIME EXTENDED!'), 'gold')); fx.append(ext); temp(ext, 'bonus');
    place(ext, cx - em.offsetWidth / 2, foot - em.offsetHeight / 2);
    const plus = div('rush-at'), fxEl = div('rush-fly-x', plus), fy = div('rush-fly-y', fxEl), pop = div(still ? 'rush-bonus' : 'rush-bonus rush-pop', fy);
    pop.append(word('+' + n + 's', 4).el); fx.append(plus); temp(plus, 'bonus');   // mid size, in the titles' letters and their shine (Marcos, 5 Dec: "a mid size +20s below in the style of the titles")
    const plusTop = foot + em.offsetHeight / 2 + 2;
    place(plus, dx - pop.offsetWidth / 2, plusTop);
    owe = { ext, plus };
    // the big STAGE under it moves down out of its way (5 Dec: at mid size the +20s reached it), one element pushed
    const op = stageBox.offsetParent;
    if (op) { pushTo = Math.round(plusTop + pop.offsetHeight + 10 + f.top - op.getBoundingClientRect().top); push(); }
    return owe;
  }
  function push() {                                             // the big STAGE to where it now belongs, in a few steps
    if (!stageBig || landing) return;
    const from = stageBox.style.transform, to = bigAt(); if (from === to) return;
    stageBox.style.transform = to;
    if (still || !stageBox.animate) return;
    if (stageAnim) stageAnim.cancel();
    stageAnim = stageBox.animate([{ transform: from }, { transform: to }], { duration: 240, easing: 'steps(4, end)' });
  }
  function payBonus(n) {
    const o = popBonus(n); owe = null; pushTo = 0;
    timePanel.classList.remove('rush-plus');
    const land = () => { o.plus.remove(); leave(o.ext, 'bonus'); void timePanel.offsetWidth; timePanel.classList.add('rush-plus'); after(640, () => timePanel.classList.remove('rush-plus'), 'plus'); };   // gold for its flash, then the colour's own ring again (its crackle, its burn, its gleam)
    if (still) { land(); return 0; }
    // from the middle of the +20 to the middle of the digits, as they are now: up on one box, across on the other
    const c = clockW.el.getBoundingClientRect(), r = o.plus.firstChild.getBoundingClientRect();
    o.plus.style.setProperty('--rush-dx', Math.round(c.left + c.width / 2 - (r.left + r.width / 2)) + 'px');
    o.plus.style.setProperty('--rush-dy', Math.round(c.top + c.height / 2 - (r.top + r.height / 2)) + 'px');
    fx.append(o.plus); o.plus.classList.add('rush-pay');        // (moved to the top: over START!)
    after(PAY_MS, land, 'bonus');
    return PAY_MS;
  }
  function dropBonus() { if (owe) { owe.plus.remove(); owe.ext.remove(); owe = null; } pushTo = 0; }

  // ---- the late stages' sparks (volt): every so often one crackles somewhere on a panel's ring
  let sparking = false;
  function sparks() {
    const want = (root.classList.contains('rush-volt') || root.classList.contains('rush-bolt')) && !still;
    if (want === sparking) return;
    sparking = want;
    if (want) spark();
  }
  function spark() {
    if (!sparking) return;
    if (on && root.classList.contains('rush-hud-on') && !root.classList.contains('rush-veiled')) {
      const f = fx.getBoundingClientRect(), r = (Math.random() < 0.5 ? stagePanel : timePanel).getBoundingClientRect();
      let u = Math.random() * 2 * (r.width + r.height), x, y;   // a point on its outline
      if (u < r.width) { x = r.left + u; y = r.top; } else if ((u -= r.width) < r.height) { x = r.right; y = r.top + u; }
      else if ((u -= r.height) < r.width) { x = r.right - u; y = r.bottom; } else { x = r.left; y = r.bottom - (u - r.width); }
      const sp = div('rush-spark' + (Math.random() < 0.35 ? ' rush-spark-z' : '')); place(sp, Math.round((x - f.left) / P) * P, Math.round((y - f.top) / P) * P);
      fx.append(sp); temp(sp, 'spark', 280);
    }
    after(60 + Math.random() * 200, spark, 'spark');
  }

  // ---- the fire stages' flames (fire, 16-19; Marcos, 5 Dec: "ui goes red with pixel flames white yellow red"):
  // tongues of pixel fire licking up off the panels' top edges, white at the heart, then yellow, red at the edge.
  // Each is a sprite of four frames, rising a pixel a frame as it burns down to an ember; a new one every tenth of a
  // second or so, somewhere along a panel's top, clear of its tag. Its pixels are its box's shadows (as a spark's).
  const FLAME = [                                               // top row first; W white, Y yellow, R red. The last row sits on the edge
    ['..R..', '.RYR.', '.RYR.', 'RYWYR', 'RYWYR', '.RYR.'],
    ['...R.', '..RY.', '.RYYR', 'RYWYR', 'RYWYR', '.RYR.'],
    ['.R...', '.RY..', 'RYYR.', 'RYWYR', '.RWR.', '..R..'],
    ['R....', '.....', '..R..', '.RYR.', '.RYR.', '.....'],
  ];
  let burning = false, flameKeys = null;
  function flameFrames() {                                      // [as drawn, mirrored]: each a list of keyframes
    if (flameKeys) return flameKeys;
    const cs = getComputedStyle(root), col = { W: cs.getPropertyValue('--rush-white').trim(), Y: cs.getPropertyValue('--rush-fire-y').trim(), R: cs.getPropertyValue('--rush-fire').trim() };
    const shadows = (rows) => { const out = []; rows.forEach((row, y) => [...row].forEach((ch, x) => { if (col[ch]) out.push((x + 1) * P + 'px ' + (y + 1) * P + 'px 0 ' + col[ch]); })); return out.join(', ') || 'none'; };
    const keys = (mirror) => FLAME.map((rows, i) => ({ offset: i / FLAME.length, easing: 'steps(1, end)', transform: 'translateY(' + -i * P + 'px)', boxShadow: shadows(mirror ? rows.map((r) => [...r].reverse().join('')) : rows) }))
      .concat([{ offset: 1, transform: 'translateY(' + -FLAME.length * P + 'px)', boxShadow: 'none' }]);
    flameKeys = [keys(false), keys(true)];
    return flameKeys;
  }
  // and the rings' fire (rush.css): a tile two pixels wide that the ring's background repeats, its rows from the bottom,
  // white, yellow, orange; a pair of letters is a checker of the two, '.' nothing (the ring's red shows)
  const GAS = ['W', 'W', 'W', 'WY', 'Y', 'Y', 'Y', 'Y', 'YO', 'O', 'O', 'O.'];
  let gasSet = false;
  function gas() {
    if (gasSet || !root.classList.contains('rush-fire')) return;
    const cs = getComputedStyle(root), tok = (n) => cs.getPropertyValue(n).trim();
    const COL = { W: tok('--rush-white'), Y: tok('--rush-fire-y'), O: tok('--rush-fire-o') };
    const px = (c, r, col) => "<rect x='" + c * P + "' y='" + (104 - (r + 1) * P) + "' width='" + P + "' height='" + P + "' fill='" + col + "'/>";
    root.style.setProperty('--rush-gas-d', 'url("data:image/svg+xml,' + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='" + 2 * P + "' height='104' shape-rendering='crispEdges'>"
      + GAS.map((row, r) => [0, 1].map((c) => { const ch = row.length === 1 ? row : row[(c + r) % 2]; return COL[ch] ? px(c, r, COL[ch]) : ''; }).join('')).join('') + '</svg>') + '")');
    gasSet = true;
  }
  function flames() {
    gas();
    const want = root.classList.contains('rush-fire') && !still;
    if (want === burning) return;
    burning = want;
    if (want) flame();
  }
  function flame() {
    if (!burning) return;
    if (on && root.classList.contains('rush-hud-on') && !root.classList.contains('rush-veiled') && fx.animate) {
      const f = fx.getBoundingClientRect(), panel = Math.random() < 0.5 ? stagePanel : timePanel, r = panel.getBoundingClientRect();
      const tag = (panel === timePanel ? timeTag : stageBox).getBoundingClientRect();
      let x = r.left + 2 * P + Math.random() * (r.width - 4 * P);
      if (x > tag.left - 2 * P && x < tag.right + 2 * P) x = tag.right + 2 * P + Math.random() * Math.max(P, r.right - tag.right - 6 * P);   // clear of the tag
      const el = div('rush-flame'); place(el, Math.round((x - f.left) / P) * P - 3 * P, Math.round((r.top - f.top) / P) * P - 6 * P);
      fx.append(el); temp(el, 'flame', 460);
      el.animate(flameFrames()[Math.random() < 0.5 ? 0 : 1], { duration: 440, fill: 'both' });
    }
    after(45 + Math.random() * 75, flame, 'flame');
  }

  // ---- the candy's stripes (rush.css; Marcos, 6 Dec: "the candy cane is more candy cane, bigger stripes"): a tile
  // eight pixels square, on the slant four pixels of the red and four of the white, drawn from the tokens of the colour
  // on (the candy's, or the mint's) for the rings and their outer pixel to repeat and step along
  let caneKey = '';
  function cane() {
    if (!root.classList.contains('rush-candy') && !root.classList.contains('rush-mint')) return;
    const cs = getComputedStyle(root), c = cs.getPropertyValue('--rush-cc').trim(), w = cs.getPropertyValue('--rush-candy-w').trim();
    if (!c || c + w === caneKey) return; caneKey = c + w;
    let r = '';
    const N = 8, red = (d) => d < 4;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) r += "<rect x='" + x * P + "' y='" + y * P + "' width='" + P + "' height='" + P + "' fill='" + (red((x + y) % N) ? c : w) + "'/>";
    root.style.setProperty('--rush-cane-d', 'url("data:image/svg+xml,' + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='" + N * P + "' height='" + N * P + "' shape-rendering='crispEdges'>" + r + '</svg>') + '")');
  }

  // ---- the last ones' glints (chrome; Marcos, 6 Dec: "26 to end shiny silver glow", over an 80s chrome logo with star
  // glints on its letters): now and then a star opens and closes on a panel's ring, most often at a corner, where
  // light would catch it
  let glinting = false;
  function glints() {
    const want = (root.classList.contains('rush-chrome') || root.classList.contains('rush-gilt')) && !still;
    if (want === glinting) return;
    glinting = want;
    if (want) glint();
  }
  function glint() {
    if (!glinting) return;
    if (on && root.classList.contains('rush-hud-on') && !root.classList.contains('rush-veiled')) {
      const f = fx.getBoundingClientRect(), r = (Math.random() < 0.5 ? stagePanel : timePanel).getBoundingClientRect();
      let x, y;
      if (Math.random() < 0.55) { x = Math.random() < 0.5 ? r.left + 2 * P : r.right - 2 * P; y = Math.random() < 0.6 ? r.top : r.bottom; }   // a corner (the ring's step in from it)
      else { let u = Math.random() * 2 * (r.width + r.height);   // or anywhere on the outline
        if (u < r.width) { x = r.left + u; y = r.top; } else if ((u -= r.width) < r.height) { x = r.right; y = r.top + u; }
        else if ((u -= r.height) < r.width) { x = r.right - u; y = r.bottom; } else { x = r.left; y = r.bottom - (u - r.width); } }
      const g = div('rush-glint'); place(g, Math.round((x - f.left) / P) * P, Math.round((y - f.top) / P) * P);
      fx.append(g); temp(g, 'glint', 540);
    }
    after(180 + Math.random() * 340, glint, 'glint');
  }

  // ---- Cubo (cubo.js), wherever he is up: the ones taken down are let go of, timers and all
  const cubos = new Set();
  function cuboAt(into, { u = 4, size } = {}) {
    for (const c of [...cubos]) if (!c.el.isConnected) { c.dispose(); cubos.delete(c); }
    const c = makeCubo(doc, { u, still }); cubos.add(c);
    if (size) { const at = div('rush-cubo-at', into); at.append(c.el); } else into.append(c.el);
    return c;
  }
  const easyLine = (b) => (b && b.st > 0 ? say('{n} STAGES', { n: b.st }) + ' ' + upText(b.sec) : '--');

  // ---- the cards: a sheet over the room, its things in a column in the middle
  let sheet = null;
  // the title in the room (space(), below; eva01's, the app's since 4.0.4): how far each of its pieces stands from the sheet's plane, in pixels
  // toward the eye; the starburst farthest back, START nearest. Seen from where the camera was they make the title as
  // it always was; as the camera moves they part
  const DEPTH = { burst: -330, kana: -60, mode: -25, rush: 10, best: 45, go: 90 };   // (the burst far back: 0.75 m behind the letters, still in front of the iCube; Marcos, 6 Dec: "make the dancing polygon look like it was way behind the rest of the title")
  let spaced = null, tvAt = '';                                  // set at their depths: { f, sheet, layers }
  // the title, once up, off its rise: an animation kept at its last frame holds an opacity, and the browser then lays
  // everything under it flat on the sheet (the starburst came forward, big, as the camera left)
  const risen = (t) => t.classList.replace('rush-rise', 'rush-risen');
  // under a finger (drag()), the same depths as parallax: RUSH goes with the finger, what stands farther back slower and
  // what stands nearer faster, as seen through a lens of 0.8 of the frame's height (the room's camera, near enough)
  const rate = (z) => { const F = 0.8 * H; return (F - DEPTH.rush) / (F - z); };
  function part(sh, x, y, ease) {                     // each piece of the title moved by its own share of (x, y)
    for (const e of sh.querySelectorAll('[data-z]')) {
      const r = rate(+e.dataset.z) - 1;
      e.style.transition = ease || 'none'; e.style.translate = x || y ? (r * x).toFixed(1) + 'px ' + (r * y).toFixed(1) + 'px' : '';
    }
  }
  function key(cls, text, fn, p = 3) {
    const b = doc.createElement('button'); b.type = 'button'; b.className = 'rush-key ' + cls; b.setAttribute('aria-label', text);
    frame(b); tri(b); b.append(word(text, p).el);
    b.addEventListener('click', fn);                            // every tap is passed on: the scene decides whether it is ready for it
    return b;
  }
  function forget(el) { for (const f of [...frames]) if (el.contains(f.el)) frames.delete(f); }
  function dropCard() { root.classList.remove('rush-looping'); if (!sheet) return; const c = sheet.querySelector('.rush-card, .rush-title'); const sh = sheet; sheet = null; forget(sh); for (const t of [...temps]) if (t.el === sh) temps.delete(t); drop('card'); if (c && !still && on) { c.classList.add('rush-leave'); temp(sh, 'gone', 190); } else sh.remove(); }

  // ---- a loop's end as one of the badges (rush-badge.js; the sign option): the title mixed up as the neon sign's is,
  // the badge's colours going round with it, then the slam, and the badge plays its parts
  function badgeRoll(lay, data) {
    const lower = (x, holes) => { let u = String(tr(x)); if (holes) for (const h in holes) u = u.split('{' + h + '}').join(holes[h]); return u; };
    // (the cyber screen's words are LOOP 01 / CLEARED, Marcos, 6 Dec; the badges' ADVANCE RE-ROLL!)
    const rows = signKind === 'cyber' ? [say('LOOP {n}', { n: String(Math.max(0, Math.floor(data.loop))).padStart(2, '0') }), say('CLEARED')] : say('ADVANCE RE-ROLL!').split(' ').filter(Boolean);
    // the cyber screen takes the whole frame: the HUD and the dots go while it is up (rush.css, .rush-looping)
    const bd = signKind === 'cyber' ? makeLoop({ doc, root, W, H, say, rows, data, still, call: KANA['LOOP CLEARED'] }) : makeBadge(signKind, { doc, root, W, H, top: HUD_FOOT, say, lower, rows, data, still });
    if (signKind === 'cyber') root.classList.add('rush-looping');
    const wrap = div('rush-badge-at', lay), jolt = div('', wrap); jolt.append(bd.el); jolt.style.transformOrigin = '50% ' + Math.round(bd.cy) + 'px';
    bd.title(rows);
    // (when it ends the HUD stays down until the next stage's intro, so the last stage's panels never flash back up)
    const was = PHASES.find((ph) => root.classList.contains('rush-' + ph)) || null;
    const done = () => { root.classList.remove('rush-veiled'); setPhase(was); dropCard(); if (signKind === 'cyber') root.classList.add('rush-looping'); bd.stop(); };
    // CONTINUE (the cyber screen, when the scene gives it somewhere to go): a real button over the key the screen draws,
    // live once the key is up; the screen waits for it, then goes off as a tube does and the run goes on
    const hold = signKind === 'cyber' && typeof data.onGo === 'function' && bd.key;
    let liveKey = null;
    if (hold) {
      const k = bd.key, b = doc.createElement('button'); b.type = 'button'; b.className = 'rush-cy-key'; b.setAttribute('aria-label', say('CONTINUE'));
      Object.assign(b.style, { left: k.x + 'px', top: k.y + 'px', width: k.w + 'px', height: k.h + 'px' });
      lay.append(b); lay.classList.add('rush-hold');
      let gone = false;
      const up = () => bd.press(false);
      b.addEventListener('pointerdown', () => { if (b.classList.contains('rush-live')) bd.press(true); });
      for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(ev, up);
      b.addEventListener('click', () => {
        if (gone || !b.classList.contains('rush-live')) return;
        gone = true; up(); b.classList.remove('rush-live');
        const finish = () => { done(); data.onGo(); };
        if (still || !bd.outro) finish(); else { bd.outro(); after(300, finish, 'card'); }
      });
      liveKey = () => b.classList.add('rush-live');
    }
    if (still) { bd.slam(true); if (hold) { liveKey(); return -1; } const MS = 4000; after(MS, done, 'card'); return MS; }
    const CYCLE = [null, 'blue', 'volt', 'fire', 'gilt', 'candy', 'orange', 'purple', 'bolt', 'chrome', 'mint'];
    const TITLES = ['RUSH MODE', 'ONE FACE!', 'TWO FACES!', 'BEAT BEAT!', 'CANDY CANE!', 'LAST FACE', 'TIME EXTENDED!', 'HURRY UP!', 'START!', 'NICE!', 'GREAT!', 'AWESOME!', 'UNREAL!', 'THREE FACES', 'STAGE']
      .map((x) => say(x).replace(/ /g, ''));
    const target = rows.map((r) => [...r]), rnd = (n) => Math.floor(Math.random() * n);
    const kick = () => { jolt.classList.remove('rush-jolt'); void jolt.offsetWidth; jolt.style.setProperty('--rush-jx', (rnd(2) ? 1 : -1) * P * (1 + rnd(3)) + 'px'); jolt.style.setProperty('--rush-jy', (rnd(2) ? 1 : -1) * P * rnd(3) + 'px'); jolt.classList.add('rush-jolt'); };
    const pops = () => {
      const s = 64 + rnd(4) * 24, b = div('rush-at'), m = div('rush-pop', b); m.append(burst(s, ['gold', 'hot', ''][rnd(3)]));
      place(b, 24 + Math.random() * (W - 48), HUD_FOOT + s / 2 + Math.random() * (H - HUD_FOOT - s)); lay.insertBefore(b, wrap); temp(b, 'card', 700);
    };
    // the card holds still (Marcos, 6 Dec: "still too shaky"): no jolts, no shaking, no flashes over the screen,
    // no colours going round; only the title's letters mix, then it stamps once and a few chips fly
    const calm = signKind === 'card' || signKind === 'cyber';
    if (!calm) lay.classList.add('rush-shake');
    const A = 14, B = 12, STEP = 70, shift = target.map((r, i) => (i % 2 ? -1 : 1) * (2 + rnd(Math.max(1, r.length - 3))));
    let k = 0;
    const step = () => {
      if (k < A) {
        if (!calm) setPhase(CYCLE[k % CYCLE.length]);
        bd.title(target.map((r) => { const x = TITLES[rnd(TITLES.length)], o = rnd(x.length); return r.map((_, j) => x[(j + o) % x.length]).join(''); }), calm ? null : k);
        if (!calm) {
          kick(); if (k % 3 === 0) { pops(); throwChips(W / 2, bd.cy, 6, Math.min(W * 0.46, 190), 'card'); }
          if (k % 4 === 0) temp(div('rush-flash', fx), 'card', 300);
        }
      } else if (k < A + B) {
        const u = k - A; if (!calm) setPhase(CYCLE[(k * 3) % CYCLE.length]);
        bd.title(target.map((r, i) => { const left = Math.max(0, Math.abs(shift[i]) - Math.floor(u / 2)), s0 = Math.sign(shift[i]) * left, n = r.length; return r.map((_, j) => r[(((j - s0) % n) + n) % n]).join(''); }), calm ? null : left0(u));
        if (!calm && u % 2 === 0) kick();
      } else {
        bd.title(rows); setPhase(was); bd.slam();
        if (hold) after(bd.key.at, liveKey, 'card');
        if (calm) { if (signKind !== 'cyber') throwChips(W / 2, bd.cy, 12, Math.min(W * 0.5, 220), 'card'); return; }
        temp(div('rush-flash', fx), 'card', 300); lay.classList.remove('rush-shake'); void lay.offsetWidth; lay.classList.add('rush-shake');
        throwChips(W / 2, bd.cy, 22, Math.min(W * 0.5, 220), 'card'); pops(); pops(); pops();
        return;
      }
      k += 1; after(STEP, step, 'card');
    };
    // while the rows turn into place the colours still go round, slower, and settle
    const left0 = (u) => (u < B - 2 ? Math.floor(u / 3) : null);
    after(120, step, 'card');
    if (hold) return -1;                                          // (it waits for CONTINUE)
    const MS = 120 + (A + B) * STEP + bd.ms;
    if (bd.outro) after(MS - 280, () => bd.outro(), 'card');
    after(MS, done, 'card');
    return MS;
  }

  const ui = {
    easy(on) { root.classList.toggle('rush-easy', !!on); },   // an Easy run: its first colours in blues and blue-grey (rush.css)
    el: root,
    /** The title: ラッシュモード, RUSH MODE on its starburst, the best run on this device (in points, or null), START. */
    title({ best = null, easyBest = null, mode: startIn = 'rush' } = {}) {
      root.classList.remove('rush-easy');               // (the title is no run's: Easy's colours come with its run)
      drop(); stageStop(); show(); kept = best; stageBig = false; stageUp = false; land(); says = [];
      root.classList.add('rush-veiled'); root.classList.remove('rush-hud-on', 'rush-goal-on', 'rush-hot', 'rush-looping', ...PHASES.map((ph) => 'rush-' + ph)); sparking = false; burning = false; glinting = false; owe = null; callEl = null;
      const sh = div('rush-sheet', root), t = div('rush-title rush-rise', sh); temp(sh, 'card'); sheet = sh;
      t.addEventListener('animationend', (e) => { if (e.target === t && e.animationName === 'rush-rise') risen(t); });
      // (eva01; Marcos, 17 Dec) Two modes on the title: the one to be played in the middle, the other small in a
      // corner, Rush's at the bottom left and Easy's, Cubo with EASY MODE under him, at the bottom right. A tap on the
      // one in the corner swaps them, each carried to the other's place. The middle's room is held for the taller of
      // the two, so BEST and START never move.
      const slot = div('rush-slot', t);
      const rushM = div('rush-mode rush-mode-rush', sh), easyM = easyOn ? div('rush-mode rush-mode-easy', sh) : null;
      const logo = div('rush-block' + (still ? '' : ' rush-rise'), rushM), col = div('rush-lines', logo), names = say('RUSH MODE').split(' ');
      const big = [8, 7, 6, 5].find((p) => wide('RUSH', p) - 2 * p <= W - 60) || 5;
      const ka = kana(KANA['RUSH MODE'], 32); ka.classList.add('rush-mid'); col.append(ka); ka.dataset.z = DEPTH.kana;
      for (const n of names) {
        if (n === 'RUSH') {                                     // RUSH, a letter at a time, each hopping after the one before
          const row = div('rush-hops', col); row.dataset.z = DEPTH.rush;
          [...n].forEach((ch, i) => { const h = div(still ? '' : 'rush-hop', row); h.style.animationDelay = i * 110 + 'ms'; if (i) h.style.marginLeft = -2 * big + 'px'; h.append(word(ch, big).el); });
        } else { const w = word(n, Math.max(3, Math.round(big / 2))).el; w.dataset.z = DEPTH.mode; col.append(w); }
      }
      const bu = burst(Math.min(W - 60, big * 32)); bu.dataset.z = DEPTH.burst; logo.prepend(bu);
      // EASY MODE: Cubo on Easy's starburst, its call over him, EASY MODE under him (in the corner, its words alone)
      let eb = null, cubo = null;
      if (easyM) {
        eb = div('rush-block' + (still ? '' : ' rush-rise'), easyM); const ecol = div('rush-lines', eb), ek = kana(KANA['EASY MODE'], 32); ek.classList.add('rush-mid'); ecol.append(ek);
        cubo = cuboAt(ecol); cubo.idle(true);
        ecol.append(word(say('EASY MODE'), 4).el);
        const eburst = burst(Math.min(W - 60, 224), 'sky'); eburst.classList.add('rush-mid'); eb.prepend(eburst);
      }
      for (const b of [logo, eb].filter(Boolean)) b.addEventListener('animationend', (e) => { if (e.target === b && e.animationName === 'rush-rise') risen(b); });
      const be = div('rush-small rush-best', t); be.dataset.z = DEPTH.best;
      const go = key('rush-key-go', say('START'), () => { if (onStart) onStart(mode); }); go.dataset.z = DEPTH.go; t.append(go);
      let mode = easyM && startIn === 'easy' ? 'easy' : 'rush';
      const bestText = () => say('BEST') + ' ' + (mode === 'easy' ? easyLine(easyBest) : (best == null ? '--' : String(best)) + ' PTS');
      be.textContent = bestText();
      const M = 16;                                       // the corners' items, this far in from the frame's sides and foot
      const placeOf = (el, mid) => {
        const w = el.offsetWidth, h = el.offsetHeight, sw = sh.clientWidth, shh = sh.clientHeight;
        if (mid) { const x = t.offsetLeft + slot.offsetLeft + (slot.offsetWidth - w) / 2, y = t.offsetTop + slot.offsetTop + (slot.offsetHeight - h) / 2; return 'translate(' + Math.round(x) + 'px, ' + Math.round(y) + 'px) scale(1)'; }
        const k = el === rushM ? Math.min(0.4, 64 / w) : 0.5;
        const x = el === rushM ? M : sw - M - w * k, y = shh - M - h * k;
        return 'translate(' + Math.round(x) + 'px, ' + Math.round(y) + 'px) scale(' + k.toFixed(4) + ')';
      };
      const place = (animate) => {
        const both = [rushM, easyM].filter(Boolean);
        slot.style.width = Math.max(...both.map((e) => e.offsetWidth)) + 'px'; slot.style.height = Math.max(...both.map((e) => e.offsetHeight)) + 'px';
        sh.classList.toggle('rush-easy-on', mode === 'easy');   // (START and BEST in Easy's blues)
        for (const el of both) {
          const mid = (el === easyM) === (mode === 'easy'), from = el.style.transform, to = placeOf(el, mid);
          el.classList.toggle('rush-cornered', !mid); el.setAttribute('role', mid ? '' : 'button');
          if (mid) el.removeAttribute('aria-label'); else el.setAttribute('aria-label', say(el === rushM ? 'RUSH MODE' : 'EASY MODE'));
          el.style.transform = to;
          if (animate && from && from !== to && !still && el.animate) el.animate([{ transform: from }, { transform: to }], { duration: 360, easing: 'steps(6, end)' });
        }
      };
      const swap = (to) => {
        if (to === mode || !sheet || sheet !== sh) return;
        mode = to; place(true);
        be.textContent = bestText(); if (!still) { be.classList.remove('rush-pop'); void be.offsetWidth; be.classList.add('rush-pop'); }
        if (mode === 'easy') cubo.clack();               // he is glad to be picked
        if (onMode) onMode(mode);
      };
      rushM.addEventListener('click', () => { if (rushM.classList.contains('rush-cornered')) swap('rush'); });
      if (easyM) easyM.addEventListener('click', () => { if (easyM.classList.contains('rush-cornered')) swap('easy'); });
      place(false);
      titleRe = () => place(false);                      // (the frame's size changed: everything to its place again)
      ui.titleMode = () => mode;
    },
    /** The title in the room (Marcos, 6 Dec: "If player taps icm on rush mode title screen the title screen
     *  should float in place where is at, camera leaves it behind when zooming in into the icm. Try to layer in
     *  perspective the elements so they feel like they were 3d all along"). The scene places the sheet as a plane in
     *  the room where the camera saw it: `m`, 16 numbers (column-major, as matrix3d takes them), takes the sheet's own
     *  space (pixels from its centre, y down, z toward the eye) to where the camera now sees it, under a perspective of
     *  `f` pixels (the camera's focal length on the frame). Its pieces stand at depths of their own (DEPTH), each moved
     *  and scaled so that from where the camera was nothing has changed; as the camera goes, they part. Nothing fades:
     *  the title stands above the iCube (rush.css), clear of the camera's way to it, and the camera leaves it behind.
     *  `veil`: how much of the dark behind the title is left (it lifts as the camera goes). Null puts everything back
     *  flat, as it was. */
    space(s) {
      const t = sheet && sheet.querySelector('.rush-title');
      if (!s || !t) {
        if (!spaced) return;
        spaced = null; root.classList.remove('rush-3d'); root.style.perspective = ''; veilEl.style.opacity = '';
        if (sheet) { sheet.style.transform = ''; for (const e of sheet.querySelectorAll('[data-z]')) { e.style.translate = ''; e.style.scale = ''; e.style.opacity = ''; e.style.visibility = ''; } }
        return;
      }
      const f = s.f;
      if (!spaced || spaced.f !== f || spaced.sheet !== sheet) {   // the pieces set at their depths, measured flat
        risen(t); sheet.style.transform = ''; root.style.perspective = f.toFixed(1) + 'px'; root.classList.add('rush-3d');
        const r0 = root.getBoundingClientRect(), cx = r0.left + r0.width / 2, cy = r0.top + r0.height / 2, layers = [];
        for (const e of sheet.querySelectorAll('[data-z]')) {
          e.style.transition = ''; e.style.translate = ''; e.style.scale = '';
          const r = e.getBoundingClientRect(), z = +e.dataset.z, x = r.left + r.width / 2 - cx, y = r.top + r.height / 2 - cy;
          e.style.translate = (-x * z / f).toFixed(2) + 'px ' + (-y * z / f).toFixed(2) + 'px ' + z + 'px';
          e.style.scale = ((f - z) / f).toFixed(4);
          layers.push({ e, p: [x * (1 - z / f), y * (1 - z / f), z] });   // its centre where it now stands
        }
        spaced = { f, sheet, layers };
      }
      const m = s.m;
      sheet.style.transform = 'matrix3d(' + m.map((n) => +n.toFixed(6)).join(',') + ')';
      for (const L of spaced.layers) {                          // nothing fades (Marcos, 6 Dec: "don't fade out the rush mode title"): the title sits above the camera's way to the
        const [x, y, z] = L.p, zz = m[2] * x + m[6] * y + m[10] * z + m[14];   // iCube, so the camera passes under it and it slides off the frame. Only a piece the camera has come right up to
        L.e.style.visibility = f - zz < 0.04 * f ? 'hidden' : '';   // is not drawn (CSS cannot draw at or behind the eye); by then it is far past the frame's edge
      }
      veilEl.style.opacity = Math.max(0, Math.min(1, s.veil)).toFixed(3);
    },
    /** On the title: the iCube's screen on the frame (`x0`..`x1`, `y0`..`y1`, fractions of it), where the dark opens
     *  and its light spills, `k` how much (it goes as the camera goes to it); null, none. */
    tv(r) {
      if (!r) { if (tvAt) { tvAt = ''; root.classList.remove('rush-tv-on'); } return; }
      const v = [(r.x0 + r.x1) / 2 * W, (r.y0 + r.y1) / 2 * H, (r.x1 - r.x0) * W, (r.y1 - r.y0) * H].map((n) => Math.round(n * 2) / 2), key = v.join(',') + ',' + r.k.toFixed(2);
      if (key === tvAt) return;                                  // (the camera breathes: written only when it has moved half a pixel)
      tvAt = key;
      root.style.setProperty('--tv-x', v[0] + 'px'); root.style.setProperty('--tv-y', v[1] + 'px');
      root.style.setProperty('--tv-w', v[2] + 'px'); root.style.setProperty('--tv-h', v[3] + 'px'); root.style.setProperty('--tv-k', r.k.toFixed(2));
      root.classList.add('rush-tv-on');
    },
    /** RUSH MODE's title (or PAUSE) under a finger (Marcos, 6 Dec: "when swiping down the title screen of rush mode the
     *  user should be able to go back"): it goes with the finger, down or to the right, and the dark behind it lifts as
     *  it goes; its keys are off while it moves. */
    drag(x, y) {
      const sh = sheet; if (!sh || spaced || !sh.querySelector('.rush-title, .rush-pause')) return;
      const k = Math.min(1, Math.max(x, y) / (0.6 * Math.max(W, H)));
      sh.style.transition = 'none'; sh.style.translate = x.toFixed(1) + 'px ' + y.toFixed(1) + 'px'; sh.style.opacity = (1 - 0.5 * k).toFixed(3);
      part(sh, x, y);
      veilEl.style.transition = 'none'; veilEl.style.opacity = (1 - k).toFixed(3);
      root.classList.add('rush-held');
    },
    /** Let go: out, it flies off the way it was going and fades, the dark with it, and then `done` (the cube goes
     *  down); else it springs back to its place. */
    letGo(out, done) {
      const sh = sheet; if (!sh || !sh.querySelector('.rush-title, .rush-pause')) { if (out && done) done(); return; }
      const [x = 0, y = 0] = (sh.style.translate || '').split(' ').map((v) => parseFloat(v) || 0);
      if (out) {
        const down = y >= x, ms = still ? 0 : 200, gx = down ? x : W + 40, gy = down ? H + 40 : y;
        sh.style.transition = still ? 'none' : 'translate 0.2s cubic-bezier(0.4, 0, 1, 1), opacity 0.2s linear';
        sh.style.translate = gx + 'px ' + gy + 'px'; sh.style.opacity = '0';
        part(sh, gx, gy, still ? 'none' : 'translate 0.2s cubic-bezier(0.4, 0, 1, 1)');   // each piece off at its own pace
        veilEl.style.transition = still ? 'none' : 'opacity 0.2s linear'; veilEl.style.opacity = '0';
        after(ms, () => { if (done) done(); });
        return;
      }
      sh.style.transition = still ? 'none' : 'translate 0.42s cubic-bezier(0.2, 1.3, 0.4, 1), opacity 0.25s ease-out';   // back, on a spring
      sh.style.translate = ''; sh.style.opacity = '';
      part(sh, 0, 0, still ? 'none' : 'translate 0.42s cubic-bezier(0.2, 1.3, 0.4, 1)');
      veilEl.style.transition = still ? 'none' : 'opacity 0.25s ease-out'; veilEl.style.opacity = '';
      root.classList.remove('rush-held');
      after(still ? 0 : 450, () => { if (sheet === sh) { sh.style.transition = ''; for (const e of sh.querySelectorAll('[data-z]')) e.style.transition = ''; } veilEl.style.transition = ''; });
    },
    /** Between stages, the clock stopped: STAGE 03 and what the stage says, big, while the cube mixes. */
    intro(stage) {
      show(); dropCard(); drop('moment'); drop('say'); says = []; callEl = null;
      root.classList.remove('rush-veiled', 'rush-goal-on'); root.classList.add('rush-hud-on');
      const moved = stageUp && !stageBig; setStage(stage); stageOut(moved); stageUp = true;
      after(still ? 0 : 140, () => {
        // the stage's call over it, ステージ 03 (the number as it is said)
        if (callOver()) {
          const ka = div('rush-at rush-across'), km = div('rush-pop', ka); km.append(kana(KANA.STAGE + ' ' + String(stage.n).padStart(2, '0'), 32));
          ka.style.width = W + 'px'; ka.style.top = bigTop() - 40 + 'px'; fx.append(ka); temp(ka, 'say'); says.push(ka); callEl = ka;
        }
        const text = say(stage.say || ''), dots = /\.\.\.$/.test(text);
        const b = banner(dots ? text.replace(/\.\.\.$/, '') : text, { k: KANA[stage.say], sizes: [5, 4, 3], maxLines: 2, few: true, top: H * 0.55 + 16, group: 'say' });
        if (dots) {                                             // THINK...: its dots come up one after another
          const last = b.b.words[b.b.words.length - 1], row = div('rush-dots'); last.el.replaceWith(row); row.append(last.el);
          for (let i = 1; i <= 3; i++) { const d = word('.', last.p); d.el.classList.add('rush-dot-' + i); d.el.style.marginLeft = -2 * last.p + 'px'; row.append(d.el); }
        }
        says.push(b.at);
      }, 'say');
    },
    /** START! (in in sprite steps, about 0.7 s, then gone); the HUD is live: clock, stage on its tag, goal. With a
     *  bonus, the +20 (popped by bonus(), or now if it was not) flies into the clock. Returns the ms until it lands
     *  (0 if there is none, or asked to keep still), for the scene to hold the seconds back from the digits that long. */
    go(stage, { bonus = 0 } = {}) {
      show(); dropCard(); drop('moment'); const was = says; drop('say'); says = []; if (!still) for (const e of was) { fx.append(e); leave(e, 'moment'); }
      root.classList.remove('rush-veiled'); root.classList.add('rush-hud-on', 'rush-goal-on');
      if (stage && (stage.n !== stageN || !stageTxt)) setStage(stage);
      stageHome(stageUp); stageUp = true;
      banner(say('START!'), { k: KANA['START!'], sizes: [6, 5, 4], cy: H * 0.4, anim: 'rush-word', ms: 700 }).mv.style.setProperty('--rush-t', '0.7s');
      throwChips(W / 2, H * 0.4, 10, Math.min(W * 0.46, 190), 'moment');
      if (!still) temp(div('rush-flash', fx), 'moment', 300);
      if (bonus > 0) return payBonus(bonus);
      dropBonus();
      return 0;
    },
    /** Near the end of the next cube's mix, what the stage before earned: TIME EXTENDED! hung from the clock's panel
     *  and +20 under it, held until go() sends the +20 into the digits. */
    bonus(n) { if (n > 0) { show(); popBonus(n); } },
    /** Every frame, with clockText(run.time): nothing is done unless the text (or its heat) changed. */
    clock(text, hurry) {
      const hot = hurry == null ? beating : !!hurry;
      if (text === cText && hot === cHot) return;
      cText = text; cHot = hot; inkClock();
    },
    /** A stage made: the word of praise pops on its starburst, chips thrown (its +20 comes with the next stage: bonus()). */
    clear({ praise = '', streak = 1 } = {}) {
      show(); drop('moment'); drop('say'); drop('bonus'); owe = null; callEl = null; says = [];
      const cy = H * 0.4;
      const p = banner(say(praise), { k: KANA[praise], sizes: [6, 5, 4, 3], maxLines: 2, cy, anim: 'rush-word', ms: 1100, tone: streak >= 3 ? 'gold' : '' });
      p.mv.style.setProperty('--rush-t', '1.1s');
      throwChips(W / 2, cy, 12, Math.min(W * 0.48, 200), 'moment');
      const foot = cy + p.h / 2;
      if (streak >= 2) { const at = div('rush-at rush-across'), mv = div('rush-word', at); mv.append(pill(say('STREAK ×{n}', { n: streak }))); mv.style.setProperty('--rush-t', '1.1s'); at.style.width = W + 'px'; at.style.top = Math.round(foot + 6) + 'px'; fx.append(at); temp(at, 'moment', 1100); }
    },
    /** HURRY UP! sliding through once, the clock's panel red and beating; off: back to calm. */
    hurry(flag) {
      const to = !!flag; if (to === beating) return; beating = to; show();
      root.classList.toggle('rush-hot', to);
      if (cText != null && cHot !== to) { cHot = to; inkClock(); }
      if (!to) return;
      const b = banner(say('HURRY UP!'), { k: KANA['HURRY UP!'], kSize: 32, sizes: [5, 4, 3], hot: true, burstMax: 128, bottom: H * 0.25 - 10, anim: 'rush-slide', ms: 1500 });
      const t = Math.max(HUD_FOOT + 8, HUD_FOOT + 64 - b.h / 2); if (parseFloat(b.at.style.top) < t) b.at.style.top = Math.round(t) + 'px';   // (its starburst, 128 round its middle, clear of the clock)
      b.mv.style.setProperty('--rush-far', W + 'px'); if (!still) b.b.col.classList.add('rush-tear');
    },
    /** TIME'S UP! and then the results: the points (and those of the stage it ended on, by how near it came), stages
     *  cleared, best streak, the time each stage took, NEW RECORD!, OK. */
    over(result) {
      const res = result || {}, log = res.log || [], easy = !!res.easy;
      show(); dropCard(); drop(); stageStop(); says = []; beating = false; owe = null; callEl = null; sparking = false; sparks();
      root.classList.remove('rush-hot'); root.classList.add('rush-veiled');
      if (!easy && cText != null && !cHot) { cHot = true; inkClock(); }    // out of time: the clock stays red under the words, and still
      const record = res.record != null ? !!res.record : (res.points || 0) > (kept || 0);
      // (Easy: ALL CLEAR! for the thirty, NICE TRY! for a run given up)
      const head = easy ? (res.finished ? 'ALL CLEAR!' : 'NICE TRY!') : "TIME'S UP!";
      const sh = div('rush-sheet', root); temp(sh, 'card'); sheet = sh;
      // the crown: TIME'S UP! on its starburst, large in the middle, then small over the card. One element: the
      // same block, carried there and kept at the smaller scale, where its pixel is three points.
      const crown = block(say(head), { k: KANA[head], sizes: [6, 5, 4], maxLines: 2, tone: easy ? 'sky' : '' });
      const slot = div('rush-crown', sh), mover = div('rush-crown-move', slot), slam = div('rush-slam', mover); slam.append(crown.el);
      const c = frame(div('rush-card rush-wait', sh)); div('rush-tag rush-small', c).textContent = say('RESULT');
      if (record) { const row = div('rush-row rush-row-mid', c); row.append(kana(KANA['NEW RECORD!'], 16), pill(say('NEW RECORD!'), 'gold')); if (!still) row.lastChild.classList.add('rush-blink-slow'); }
      const stat = (name, n, fig = String(n).padStart(2, '0')) => { const row = div('rush-row', c); div('rush-small rush-plain', row).textContent = name; div('rush-lead', row); row.append(word(fig, 3).el); return row; };
      if (easy) {
        // Easy's: Cubo, glad or in tears, then how far the run got and how long it took (the board ranks them so)
        const cr = div('rush-cubo-row', c), cb = cuboAt(cr, { size: true });
        if (res.finished) { cb.mood('happy'); cb.idle(true); } else {                                         // given up: he cries, clack clack, cries again (Marcos, 17 Dec), while it is up
          const weep = () => { cb.cry(true); after(still ? 1200 : 2400, () => { cb.cry(false); cb.mood('worried'); if (!still) cb.clack(2, 'worried'); after(still ? 1200 : 1100, weep, 'card'); }, 'card'); };
          weep();
        }
        const sec = Math.max(0, +res.elapsed || 0);
        stat(say('STAGES'), res.cleared || 0, String(res.cleared || 0) + '/' + (res.of || 30));
        stat(say('TIME'), 0, upText(sec) + '.' + Math.floor((sec * 10) % 10));
      } else {
        // the points, first (Marcos, 7 Dec), and under them what the stage it ended on was worth: how near it came, in
        // the steps the scene counts, and its share of what it would have paid
        stat(say('POINTS'), res.points || 0, String(res.points || 0));
        const pct = Math.floor((res.near || 0) * 100);
        if (pct > 0) stat(say('LAST STAGE') + ' ' + pct + '%', 0, '+' + (res.partial || 0));
        stat(say('STAGES'), res.cleared || 0); stat(say('BEST STREAK'), res.bestStreak || 0);
      }
      const ok = key('rush-key-ok', say('OK'), () => { if (onDone) onDone(); }); c.append(ok);
      const bw = crown.el.offsetWidth, bh = crown.el.offsetHeight, k = Math.min(1, 3 / crown.f.p), hw = Math.round(bw * k), hh = Math.round(bh * k);
      slot.style.width = hw + 'px'; slot.style.height = hh + 'px';
      if (log.length) {
        // the time each stage took, as many rows of three as the screen has room for (the last ones)
        const rule = div('rush-rule'), grid = div('rush-grid'); c.insertBefore(rule, ok); c.insertBefore(grid, ok);
        const room = H - 32 - hh - 22 - c.offsetHeight, rowsMax = Math.max(2, Math.floor((room - 12) / 24)), shown = log.slice(-rowsMax * 3);
        for (const e of shown) {
          const cell = div('rush-cell rush-small', grid), t = e.took >= 99.95 ? String(Math.round(e.took)) : (Math.round(e.took * 10) / 10).toFixed(1);
          div('rush-cell-n', cell).textContent = String(e.n).padStart(2, '0'); div('rush-cell-t' + (e.how === 'timeup' ? ' rush-cell-out' : ''), cell).textContent = t;
        }
      }
      // large, in the middle of the screen
      const sr = slot.getBoundingClientRect(), rr = root.getBoundingClientRect(), dy = Math.round(H * 0.4 - (sr.top - rr.top + hh / 2));
      const far = 'translate(' + Math.round((hw - bw) / 2) + 'px, ' + Math.round((hh - bh) / 2 + dy) + 'px) scale(1)', near = 'translate(0px, 0px) scale(' + k + ')';
      mover.style.transform = far;
      if (!still) temp(div('rush-flash', fx), 'card', 300);
      after(still ? 900 : 1300, () => {
        if (still || !mover.animate) mover.style.transform = near; else { mover.style.transform = near; mover.animate([{ transform: far }, { transform: near }], { duration: 360, easing: 'steps(6, end)' }); }
        c.className = 'rush-card rush-frame rush-rise'; root.classList.remove('rush-hud-on', 'rush-goal-on');
      }, 'card');
    },
    /** The clock stopped: one panel over the room, PAUSE on its tag, its call, the clock as it stood (`time`, as the
     *  HUD shows it) in the title's letters hopping on their starburst, the stage, CONTINUE and a small QUIT. For a
     *  run kept from before, `stage` puts its colours up again. */
    pause({ time = '000', stage = null, hot = false } = {}) {
      show(); dropCard(); drop('moment'); drop('say'); drop('bonus'); owe = null; callEl = null; says = []; stageStop();
      root.classList.add('rush-veiled');
      if (stage && stage.n !== stageN) setStage(stage);
      const sh = div('rush-sheet', root); temp(sh, 'card'); sheet = sh;
      const c = frame(div('rush-card rush-pause' + (still ? '' : ' rush-rise'), sh)); div('rush-tag rush-small', c).textContent = say('PAUSE');
      const logo = div('rush-block', c), col = div('rush-lines', logo), digits = String(time);
      const room = Math.min(W - 32, 332) - 64, big = [9, 8, 7, 6, 5, 4].find((p) => cellsWide(digits, p) <= room) || 4;
      col.append(kana(KANA.PAUSE, 32));
      const row = div('rush-hops', col);                        // the digits, a letter at a time, each hopping after the one before (the title's RUSH)
      [...digits].forEach((ch, i) => { const h = div(still ? '' : 'rush-hop', row); h.style.animationDelay = i * 110 + 'ms'; if (i) h.style.marginLeft = -2 * big + 'px'; h.append(word(ch, big, { hot }).el); });
      logo.prepend(burst(Math.min(W - 48, big * 24), hot ? 'hot' : ''));
      if (stage) div('rush-small rush-where', c).textContent = say('STAGE {n}', { n: String(stage.n).padStart(2, '0') });
      c.append(key('rush-key-go', say('CONTINUE'), () => { if (onContinue) onContinue(); }));
      // GIVE UP (eva01; Marcos, 17 Dec: "instead of quit, both screens should read give up. And have Cubo kawaii anime
      // cry"): Cubo beside it, welling up while it is there to be pressed; pressed, he bursts into tears, and then the
      // run is let go
      if (!easyOn) {                                      // (the app, till then: a small QUIT)
        const q = doc.createElement('button'); q.type = 'button'; q.className = 'rush-key-quit rush-small'; q.textContent = say('QUIT');
        q.addEventListener('click', () => { if (onQuit) onQuit(); }); c.append(q);
        return;
      }
      // GIVE UP, alone (Marcos, 17 Dec: "Give up shouldn't have cubo. Just the game over screen"): straight to the
      // results, where Cubo cries
      const q = doc.createElement('button'); q.type = 'button'; q.className = 'rush-key-quit rush-key-give rush-small'; q.textContent = say('GIVE UP');
      q.addEventListener('click', () => { if (onQuit) onQuit(); }); c.append(q);
    },
    /** The pause panel away, the room back. */
    unpause() { dropCard(); root.classList.remove('rush-veiled'); },
    /** A loop cleared: ADVANCE RE-ROLL! (Marcos, 6 Dec: "After we finish the 25 it cannot say you beat rush; let's try:
     *  advance re-roll!", "very over the top the mix up of titles when we show re-roll", and then, with a roadside
     *  motel's neon sign: "something more like this (still same title art of sorts), don't go too away from our style.
     *  But all info in a single badge"). One sign, stacked as those are: the title's panel on top, LOOP 01 CLEAR! on its
     *  tag and ADVANCE RE-ROLL! in the title's letters; LOOP 02 on a capsule over its foot; under it boxes in neon
     *  colours of their own, a figure of the loop in each (the stages, the time left, the time played, what a stage
     *  pays now), the next stage at the bottom, and down their side a pole of bulbs running down to an arrow. The screen
     *  shakes, the poster runs through every colour it has, the game's titles flick through the letters while the boxes
     *  stand unlit, then the rows turn into place as a cube's layers do and the sign slams down; the boxes buzz on one
     *  by one, the bulbs start to run, and one box keeps flickering as an old tube does. Returns how long it is up, in ms. */
    reroll({ loop = 1, pays = 0, time = 0, cleared = 0, played = 0, next = 0, onGo = null } = {}) {
      show(); dropCard(); drop('moment'); drop('say'); says = [];
      root.classList.add('rush-veiled');
      const lay = div('rush-reroll'); root.insertBefore(lay, fx); temp(lay, 'card'); sheet = lay;
      const two = (n) => String(Math.max(0, Math.floor(n))).padStart(2, '0');
      if (signKind !== 'neon') return badgeRoll(lay, { loop, pays, time, cleared, played, next, onGo });
      const SW = Math.min(W - 2 * SIDE, 360);
      const at = div('rush-at rush-across'), mv = div(still ? '' : 'rush-pop', at), jolt = div('', mv), sign = div('rush-sign', jolt);
      sign.style.width = SW + 'px'; at.style.width = W + 'px'; lay.append(at);
      // the sign's other letters: lowercase as written (a pixel cursive), tube letters, bulb letters, and the plaque's,
      // stepping up a pixel every few as a sign hung crooked does
      const lower = (x, holes) => { let u = String(tr(x)); if (holes) for (const h in holes) u = u.split('{' + h + '}').join(holes[h]); return u; };
      const script = (text, big) => { const e = div('rush-script' + (big ? ' rush-script-big' : '')); for (const [i, ch] of [...text].entries()) { const c = doc.createElement('span'); c.textContent = ch; c.style.animationDelay = i * 90 + 'ms'; e.append(c); } e.setAttribute('aria-label', text); return e; };
      const tube = (text) => { const e = div('rush-tube'); e.textContent = text; return e; };
      const bulbs = (text) => { const e = div('rush-bulb'); e.textContent = text; e.dataset.t = text; return e; };
      const small = (into, text) => { const e = div('rush-small rush-nb-t', into); e.textContent = text; return e; };
      // the title's panel: its plaque, the call, the two rows (a starburst behind them once the sign's size is settled)
      const top = frame(div('rush-sign-top', sign)), plaque = div('rush-plaque rush-small', top), says1 = say('LOOP {n} CLEAR!', { n: two(loop) });
      for (let i = 0; i < says1.length; i += 3) { const sg = div('rush-plaque-s', plaque); sg.textContent = says1.slice(i, i + 3); sg.style.transform = 'translateY(' + -P * (i / 3) + 'px)'; }
      const blk = div('rush-block', top), col = div('rush-lines', blk), kn = kana(KANA['ADVANCE RE-ROLL!'], 32);
      col.append(kn);
      const rows = say('ADVANCE RE-ROLL!').split(' ').filter(Boolean);
      // the biggest size whose rows fit, measured as drawn (every letter its own cell), with room for the flicker's wider letters
      let cells = [], p = 7, rowW = 0;
      for (; ; p -= 1) {
        col.querySelectorAll('.rush-hops').forEach((r) => r.remove());
        cells = rows.map((r) => { const row = div('rush-hops', col); return [...r].map((ch, i) => { const h = div('', row); if (i) h.style.marginLeft = -2 * p + 'px'; const w = word(ch, p); h.append(w.el); return w; }); });
        rowW = Math.max(...[...col.querySelectorAll('.rush-hops')].map((r) => r.offsetWidth));
        if (rowW * 1.12 <= SW - 32 || p <= 3) break;
      }
      // the next loop on a capsule over the panel's foot, in tube letters; under it the boxes, each a neon of its own
      // (unlit to begin with), in two rows of a narrow and a wide, the other way round in the second
      const neon = (el, tone) => { el.classList.add('rush-nb', 'rush-nb-' + tone); if (!still) el.classList.add('rush-dark'); return frame(el); };
      const cap = neon(div('rush-sign-cap', sign), 'cyan'); cap.append(tube(say('LOOP {n}', { n: two(loop + 1) })));
      const body = div('rush-sign-body', sign), left = div('rush-sign-left', body), rowA = div('rush-sign-row', left), rowB = div('rush-sign-row', left);
      const box = (row, tone, wide) => neon(div('rush-sign-box' + (wide ? ' rush-wide' : ''), row), tone);
      const t = Math.max(0, Math.ceil(time)), pl = Math.max(0, Math.floor(played)), figs = [];
      const fig = (into, text) => { const w = word(text, 3, { shine: false }); into.append(w.el); figs.push(w); return w; };
      const b1 = box(rowA, 'pink'); small(b1, say('STAGES')); fig(b1, two(cleared));
      const b2 = box(rowA, 'lime', true); b2.append(script(lower('time left')), bulbs(String(t).padStart(3, '0')));
      const b3 = box(rowB, 'volt', true); b3.append(script(lower('played'))); fig(b3, Math.floor(pl / 60) + ':' + String(pl % 60).padStart(2, '0'));
      const b4 = box(rowB, 'orange'); fig(b4, '+' + pays); small(b4, say('SEC A STAGE')).classList.add('rush-wrap');
      const boxes = [b1, b2, b3, b4];
      const foot = neon(div('rush-sign-foot', left), 'pink'), nx = div('rush-sign-next', foot);
      foot.insertBefore(script(lower('next up…'), true), nx); nx.append(tube(say('STAGE {n}', { n: two(next) }))); tri(nx);
      const pole = div('rush-sign-pole rush-nb rush-nb-orange' + (still ? '' : ' rush-dark'), body), bar = frame(div('rush-pole-bar', pole)); div('rush-bulbs', bar);
      const head = div('rush-pole-head', pole), HW = 36, HH = 24;
      const ho = div('rush-pole-o', head), hi = div('rush-pole-i', head);
      ho.style.clipPath = stairs(HW, HH, (v) => 0.5 * (1 - v), 'down'); hi.style.clipPath = stairs(HW - 2 * 2 * P, HH - 3 * P, (v) => 0.5 * (1 - v), 'down');
      hi.style.left = 2 * P + 'px'; hi.style.top = P + 'px'; hi.style.width = HW - 4 * P + 'px'; hi.style.height = HH - 3 * P + 'px';
      // on a short screen, or where a box's letters would not fit: the call off, the figures and the cursive a size down
      const over = () => boxes.concat(foot).some((b) => [...b.children].some((c) => !c.classList.contains('rush-lay') && c.offsetWidth > b.clientWidth - 16));
      if (over() || sign.offsetHeight > H - HUD_FOOT - 48) { sign.classList.add('rush-compact'); kn.remove(); for (const w of figs) w.set(w.text, 2); }
      blk.prepend(burst(Math.min(SW - 8, Math.max(200, rowW * 1.06), top.offsetHeight - 16), 'gold'));   // inside the panel, both its frames
      // in the middle of what is left under the panels, the plaque clear of them
      const hSign = sign.offsetHeight;
      at.style.top = Math.round(Math.max(HUD_FOOT + 36, HUD_FOOT + (H - HUD_FOOT - hSign) / 2)) + 'px';
      const lights = [cap, ...boxes, foot, pole];
      // a glint now and then on a corner of the sign's boxes, once they are lit
      const glint = () => { const el = lights[Math.floor(Math.random() * lights.length)], r = el.getBoundingClientRect(), s0 = sign.getBoundingClientRect();
        const g = div('rush-glint', sign); place(g, (Math.random() < 0.5 ? r.left + 6 : r.right - 6) - s0.left, (Math.random() < 0.5 ? r.top + 6 : r.bottom - 6) - s0.top); temp(g, 'card', 560); };
      const light = (el) => { el.classList.remove('rush-dark'); el.classList.add('rush-lit'); };
      if (still) { const MS = 4000; after(MS, () => { root.classList.remove('rush-veiled'); dropCard(); }, 'card'); return MS; }
      const was = PHASES.find((ph) => root.classList.contains('rush-' + ph)) || null;
      const CYCLE = [null, 'blue', 'volt', 'fire', 'gilt', 'candy', 'orange', 'purple', 'bolt', 'chrome', 'mint'];
      const TITLES = ['RUSH MODE', 'ONE FACE!', 'TWO FACES!', 'BEAT BEAT!', 'CANDY CANE!', 'LAST FACE', 'TIME EXTENDED!', 'HURRY UP!', 'START!', 'NICE!', 'GREAT!', 'AWESOME!', 'UNREAL!', 'THREE FACES', 'STAGE']
        .map((x) => say(x).replace(/ /g, ''));
      const target = rows.map((r) => [...r]), rnd = (n) => Math.floor(Math.random() * n);
      const show1 = (row, chars) => cells[row].forEach((w, i) => w.set(chars[i]));
      const kick = () => { jolt.classList.remove('rush-jolt'); void jolt.offsetWidth; jolt.style.setProperty('--rush-jx', (rnd(2) ? 1 : -1) * P * (1 + rnd(3)) + 'px'); jolt.style.setProperty('--rush-jy', (rnd(2) ? 1 : -1) * P * rnd(3) + 'px'); jolt.classList.add('rush-jolt'); };
      const pops = () => {                                      // a starburst popping somewhere round it, and chips
        const s = 64 + rnd(4) * 24, b = div('rush-at'), m = div('rush-pop', b); m.append(burst(s, ['gold', 'hot', ''][rnd(3)]));
        place(b, 24 + Math.random() * (W - 48), HUD_FOOT + s / 2 + Math.random() * (H - HUD_FOOT - s)); lay.insertBefore(b, at); temp(b, 'card', 700);
      };
      const cy = parseFloat(at.style.top) + top.offsetHeight / 2;
      lay.classList.add('rush-shake');
      let k = 0;
      // the titles flicking through it: every row a piece of a title of the game's, a different one each step
      const A = 14, B = 12, STEP = 70, LIT = 150;
      const shift = target.map((r, i) => (i % 2 ? -1 : 1) * (2 + rnd(Math.max(1, r.length - 3))));   // how far each row is turned out of place
      const step = () => {
        if (k < A) {
          setPhase(CYCLE[k % CYCLE.length]);
          target.forEach((r, i) => { const x = TITLES[rnd(TITLES.length)], o = rnd(x.length); show1(i, r.map((_, j) => x[(j + o) % x.length])); });
          kick(); if (k % 3 === 0) { pops(); throwChips(W / 2, cy, 6, Math.min(W * 0.46, 190), 'card'); }
          if (k % 4 === 0) temp(div('rush-flash', fx), 'card', 300);
        } else if (k < A + B) {
          // the rows turn into place, a letter a step, as a cube's layers are turned back (the flicker gone row by row)
          const u = k - A; setPhase(CYCLE[(k * 3) % CYCLE.length]);
          target.forEach((r, i) => { const left = Math.max(0, Math.abs(shift[i]) - Math.floor(u / 2)), s0 = Math.sign(shift[i]) * left, n = r.length;
            show1(i, r.map((_, j) => r[(((j - s0) % n) + n) % n])); });
          if (u % 2 === 0) kick();
        } else {
          target.forEach((r, i) => show1(i, r)); setPhase(was);
          mv.classList.remove('rush-pop'); void mv.offsetWidth; mv.classList.add('rush-slam');
          temp(div('rush-flash', fx), 'card', 300); lay.classList.remove('rush-shake'); void lay.offsetWidth; lay.classList.add('rush-shake');
          throwChips(W / 2, cy, 22, Math.min(W * 0.5, 220), 'card'); pops(); pops(); pops();
          // the neons buzz on, one after another, down the sign; then one of the boxes keeps flickering
          lights.forEach((el, i) => after(420 + i * LIT, () => light(el), 'card'));
          after(420 + lights.length * LIT + 600, () => { const b = boxes[rnd(boxes.length)]; b.classList.remove('rush-lit'); b.classList.add('rush-tired'); }, 'card');
          for (let g = 0; g < 8; g++) after(420 + lights.length * LIT + 200 + g * 230, glint, 'card');
          return;
        }
        k += 1; after(STEP, step, 'card');
      };
      after(120, step, 'card');
      const MS = 120 + (A + B) * STEP + 420 + lights.length * LIT + 1900;
      after(MS, () => { root.classList.remove('rush-veiled'); setPhase(was); dropCard(); }, 'card');
      return MS;
    },
    /** Everything off: nothing left waiting. */
    hide() {
      for (const c of cubos) c.dispose(); cubos.clear(); titleRe = null;
      ui.space(null); ui.tv(null); drop(); veilEl.style.opacity = ''; veilEl.style.transition = ''; stageStop(); if (sheet) forget(sheet); sheet = null; says = []; on = false; owe = null; pushTo = 0; callEl = null; sparking = false; burning = false; glinting = false; timePanel.classList.remove('rush-plus'); beating = false; stageBig = false; stageUp = false; stageTxt = ''; stageN = 0; cHot = false; cText = null; land(); root.className = 'rush-root' + (still ? ' rush-still' : '');
    },
    /** Off, and everything it added taken away. */
    dispose() { ui.hide(); if (ro) ro.disconnect(); root.remove(); },
  };
  return ui;
}
