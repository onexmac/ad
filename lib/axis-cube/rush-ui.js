// Rush Mode's interface (eva01): a cartridge's title screen and its poster, laid over the room (I · Cartridge on the
// HUD board, Marcos's pick, 5 Dec). The rest of the app is paper and ink; this is the one place that goes full colour,
// on purpose.
//
// A word is slanted pixel letters (Jersey 25) in sunset bands, cut by scanlines, with a dark thickness down and to the
// right. Its edges split red and blue like a picture on an old set, and every few seconds it jumps; a white shine runs
// through it now and then. Over a big word, its call in green katakana (DotGothic16), as on a Japanese cartridge;
// behind it a halftone starburst in stairs that pops with it and turns. The HUD sits in green poster panels with a
// tag on their top line. Both faces are the app's own files (public/kit/axis-cube), cut down to what Rush says.
//
// What is on the screen, and when (the scene says when; see makeRushUI's methods):
//   the title          ラッシュモード, RUSH hopping a letter at a time on its starburst, the best run, a START key
//   the HUD            top left the stage's panel (STAGE 03 on its tag, the goal in it), top right TIME and the clock
//   between stages     STAGE 03 above the cube and what to make below it, big, while the cube mixes itself
//   START!             across the middle for 0.7 s; STAGE 03 goes to its tag (the same words, carried there)
//   a stage made       the praise on its starburst, chips thrown, TIME EXTENDED!, and +20 flying to the clock
//   ten seconds left   HURRY UP! sliding through, the clock's panel red and its digits beating
//   the end            TIME'S UP!, which then sits over the results panel; or YOU BEAT RUSH MODE!
//
// It makes no sound and keeps nothing: the scene does those. Colours are not written here: they are the --rush-
// tokens of rush.css, by class. While a stage is played nothing moves but the stage's small diamond, and the clock
// once it is time to hurry. A move is one animation on one element.

const STEP = 4;                                    // a shape's stairs, in points
const LEAN = Math.tan((10 * Math.PI) / 180);       // the letters' slant (rush.css: skewX(-10deg))
const TAG = 20, PANEL_TOP = 28, PANEL_H = 82;      // the HUD: a tag's letters; where the panels sit and how tall

// A shape in stairs, as a clip-path: f gives half its width at each height (0 to 1 down, 0 to 0.5 across).
const shapes = new Map();
function stairs(w, h, f, name) {
  const id = name + w + 'x' + h; let s = shapes.get(id); if (s) return s;
  const cx = w / 2, R = [], L = [];
  for (let y = 0; y < h - 0.5; y += STEP) {
    const d = Math.min(STEP, h - y), hw = Math.round((f((y + d / 2) / h) * w) / STEP) * STEP;
    R.push(`${cx + hw}px ${y}px`, `${cx + hw}px ${y + d}px`); L.unshift(`${cx - hw}px ${y + d}px`, `${cx - hw}px ${y}px`);
  }
  s = 'polygon(' + R.concat(L).join(',') + ')'; shapes.set(id, s); return s;
}
const DIA = (v) => 0.5 - Math.abs(v - 0.5);
const diamond = (s) => stairs(s, s, DIA, 'dia');

// Each word's call in katakana, by the English the code says it in. In Spanish the word changes and the call stays:
// it is the cartridge's art, not its text (the face holds only these, rush-kana.woff2).
const KANA = {
  'RUSH MODE': 'ラッシュモード', 'START!': 'スタート!', 'STAGE': 'ステージ',
  'ONE FACE!': 'ひとつのめん', 'TWO FACES!': 'ふたつのめん', 'THINK...': 'かんがえて…',
  'ONE FACE': 'ひとつのめん', 'TWO FACES': 'ふたつのめん', 'THREE FACES': 'みっつのめん', 'WHOLE CUBE': 'ぜんぶのめん',
  'NICE!': 'ナイス!', 'GREAT!': 'グレート!', 'AWESOME!': 'オーサム!', 'UNREAL!': 'アンリアル!',
  'TIME EXTENDED!': 'じかんえんちょう!', 'HURRY UP!': 'いそげ!', "TIME'S UP!": 'タイムアップ',
  'NEW RECORD!': 'しんきろく!', 'YOU BEAT RUSH MODE!': 'ぜんクリア!',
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
export function makeRushUI(host, { tr = (s) => s, reduceMotion = false, onStart, onDone } = {}) {
  const doc = host.ownerDocument || document, still = !!reduceMotion;
  const div = (cls, into) => { const e = doc.createElement('div'); if (cls) e.className = cls; if (into) into.append(e); return e; };
  const say = (s, holes) => { let t = String(tr(s)); if (holes) for (const h in holes) t = t.split('{' + h + '}').join(holes[h]); return t.toUpperCase(); };
  const root = div('rush-root' + (still ? ' rush-still' : ''));
  div('rush-veil', root);                                       // the dark behind a card (rush.css brings it up)
  const hud = div('rush-hud', root), fx = div('rush-fx', root);
  div('rush-alarm', hud);                                       // the red at the frame's edge, in a hurry
  fx.setAttribute('aria-live', 'polite');
  host.append(root);
  // the two faces: asked for now, so they are in before the first word (they are a few kilobytes each)
  if (doc.fonts && doc.fonts.load) { doc.fonts.load('40px "Rush Jersey"').catch(() => {}); doc.fonts.load('20px "Rush Kana"', 'ラ').catch(() => {}); }

  // ---- measuring: a line of the letters at a size, slant and split included. Before the face is in, the fallback
  // measures wider, so a word only ever comes out smaller than it could.
  const pen = doc.createElement('canvas').getContext('2d');
  function wide(text, size) { if (!pen) return text.length * size * 0.5; pen.font = `${size}px "Rush Jersey", monospace`; return pen.measureText(text).width + size * LEAN + 8; }
  // the largest of some sizes at which a line fits a width, broken into as few lines as it takes; with few, as few
  // lines as can be, at the largest size that fits them
  function fit(text, maxW, sizes, maxLines, few, maxH = Infinity, kana = false) {
    const words = text.split(' ').filter(Boolean), most = Math.min(maxLines, words.length);
    const tries = few ? [...Array(most).keys()].flatMap((i) => sizes.map((sz) => [sz, i + 1])) : sizes.flatMap((sz) => [...Array(most).keys()].map((i) => [sz, i + 1]));
    for (const [sz, n] of tries) {
      if (n * sz * 0.88 + (kana ? Math.max(18, sz * 0.3) * 1.1 + 4 : 0) > maxH) continue;
      const br = breaks(words, n, (s) => wide(s, sz)); if (br.w <= maxW) return { size: sz, lines: br.lines };
    }
    const sz = sizes[sizes.length - 1]; return { size: sz, lines: breaks(words, Math.min(maxLines, words.length), (s) => wide(s, sz)).lines };
  }

  // ---- the pieces
  // a word: one element; set() writes it again in place (another text, size or heat), and only what changed
  function word(text, size, { hot = false, shine = true } = {}) {
    const el = div('rush-w' + (shine ? ' rush-shine' : '')), sp = div('rush-sp', el), ex = div('rush-ex', sp), t = doc.createElement('span');
    t.className = 'rush-t'; ex.append(t);
    const w = {
      el, text: null, size: 0, hot: null,
      set(tx = w.text, sz = w.size, h = w.hot) {
        if (tx !== w.text) { t.textContent = tx; w.text = tx; }
        if (sz !== w.size) { el.style.fontSize = sz + 'px'; w.size = sz; }
        if (h !== w.hot) { el.classList.toggle('rush-hot', !!h); w.hot = h; }
        return w;
      },
    };
    return w.set(text, size, !!hot);
  }
  // a call in katakana: decoration, the word under it says the same
  const kana = (text, size, hot) => { const e = div('rush-kana' + (hot ? ' rush-hot' : '')); e.textContent = text; e.style.fontSize = size + 'px'; e.setAttribute('aria-hidden', 'true'); return e; };
  // a starburst: a square and a diamond in stairs, halftone, turning; centred on whatever holds it
  function burst(s, tone) {
    const b = div('rush-burst' + (tone ? ' rush-' + tone : '')), turn = div('rush-turn', b), sq = div('rush-ht', turn), d = div('rush-ht', turn), i = Math.round(s * 0.135);
    sq.style.inset = i + 'px'; d.style.inset = '0'; d.style.clipPath = diamond(s);
    b.style.width = b.style.height = s + 'px'; b.style.margin = -s / 2 + 'px 0 0 ' + -s / 2 + 'px'; b.setAttribute('aria-hidden', 'true');
    return b;
  }
  // a pill: small words on a shape of their own (STREAK ×2, TIME EXTENDED!, NEW RECORD!)
  const pill = (text, tone) => { const e = div('rush-pill' + (tone ? ' rush-pill-' + tone : '')); e.textContent = text; return e; };
  // a block: the call in katakana over the lines, centred on one another, a starburst behind
  function block(text, { k, sizes, maxLines = 1, few = false, maxW = W - 40, maxH, hot = false, tone, shape = true, burstMax = W - 40, kSize }) {
    const f = fit(text, maxW, sizes, maxLines, few, maxH, !!k), el = div('rush-block'), col = div('rush-lines', el), words = [];
    if (k) col.append(kana(k, kSize || Math.max(18, Math.round(f.size * 0.3)), hot));
    for (const l of f.lines) { const w = word(l, f.size, { hot }); words.push(w); col.append(w.el); }
    if (shape) {                                                // as tall as the block, or most of a long line's width
      const tall = f.lines.length * f.size * 0.9 + (k ? f.size * 0.36 : 0), long = Math.max(...f.lines.map((l) => wide(l, f.size)));
      el.prepend(burst(Math.round(Math.min(burstMax, Math.max(130, tall * 1.55, long * 0.62))), tone || (hot ? 'hot' : '')));
    }
    return { el, col, words, f };
  }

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

  // ---- chips thrown out of a point: small diamonds, turning as they fly
  const CHIPS = ['gold', 'green', 'pink', 'cream'];
  function throwChips(x, y, n, reach, group) {
    if (still) return;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.5, r = reach * (0.7 + Math.random() * 0.5), s = i % 3 === 1 ? 16 : 24;
      const c = div('rush-chip rush-chip-' + CHIPS[i % CHIPS.length]); c.style.width = c.style.height = s + 'px'; c.style.clipPath = diamond(s);
      c.style.setProperty('--rush-dx', Math.round(Math.cos(a) * r) + 'px'); c.style.setProperty('--rush-dy', Math.round(Math.sin(a) * r * 0.8) + 'px');
      c.style.setProperty('--rush-turn', (i % 2 ? -1 : 1) * (90 + Math.round(Math.random() * 180)) + 'deg'); c.style.animationDelay = Math.round(Math.random() * 60) + 'ms';
      place(c, x - s / 2, y - s / 2); fx.append(c); temp(c, group, 800);
    }
  }

  // ---- the frame's size, and what hangs on it
  let W = 390, H = 832, on = false;
  const clockSize = () => (W >= 360 ? 60 : 50);
  let diaSize = 0;
  function measure() {
    W = host.clientWidth || 390; H = host.clientHeight || 832;
    root.classList.toggle('rush-narrow', W < 360);
    const d = W >= 360 ? 44 : 36; if (d !== diaSize) { diaSize = d; pdiaHt.style.clipPath = diamond(d); }
    if (cText != null) inkClock();
    if (stageBig) stageBox.style.transform = bigAt();
    fitGoal();
  }
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => { if (on) measure(); }) : null;
  if (ro) ro.observe(host);
  function show() { if (on) return; on = true; root.classList.add('rush-on'); measure(); }

  // ---- the HUD: two poster panels. The stage's holds a small diamond turning and the goal; its tag is STAGE 03,
  // which is an element of its own (below), carried. The clock's holds TIME on its tag and three digits.
  const stagePanel = div('rush-panel rush-panel-l', hud), pdia = div('rush-pdia', stagePanel), pturn = div('rush-turn', pdia);
  const pdiaHt = div('rush-ht', pturn);
  const goalCol = div('rush-goal', stagePanel), goalK = kana('', 14), goalT = div('rush-goal-t'); goalCol.append(goalK, goalT);
  const timePanel = div('rush-panel rush-panel-r', hud), timeTag = div('rush-tag', timePanel), beatBox = div('rush-clock-beat', timePanel);
  timeTag.textContent = say('TIME');
  const clockW = word('000', 60, { shine: false }), stageBox = div('rush-stage rush-tagged', hud), stageW = word(' ', TAG, { shine: false });
  beatBox.append(clockW.el); clockW.el.classList.add('rush-clock'); clockW.el.setAttribute('role', 'timer'); stageBox.append(stageW.el);
  let cText = null, cHot = false, beating = false, stageN = 0, stageTxt = '', stageBig = false, stageUp = false, stageAnim = null, landing = false, says = [], goalTxt = '';
  let kept = null;                                              // the best run the title was told of: a run that clears more is a record
  function inkClock() { clockW.set(cText, clockSize(), cHot); }
  // the goal fits the room the clock leaves it
  function fitGoal() {
    if (!goalTxt) return;
    // the frame less the clock's panel and the gaps, the panel's lines and padding, the diamond and its gap
    const room = W - 14 - (W >= 360 ? 150 : 118) - 10 - 14 - 6 - 10 - (W >= 360 ? 44 : 36) - 8 - 14;
    const sz = [24, 21, 18, 16].find((s) => wide(goalTxt, s) - s * LEAN - 8 <= room) || 16;
    goalT.style.fontSize = sz + 'px';
  }
  // STAGE 03 is one element. Between stages it is large, banded, and stands over the cube; at START! it shrinks to
  // the panel's top line and becomes its tag there. Nothing stands in for it on the way.
  const HUD_FOOT = PANEL_TOP + PANEL_H;                         // where the panels end
  const big = () => (H < 760 ? 40 : 52), small = () => 'translate(0px, 0px) scale(' + TAG / big() + ')';
  const callOver = () => H >= 760;                              // room over it for its call (ステージ 03), on a tall screen
  const bigTop = () => Math.max(HUD_FOOT + 6 + (callOver() ? 20 : 0), Math.round(H * 0.25) - 18 - stageBox.offsetHeight);
  const bigAt = () => 'translate(' + (Math.round((W - stageBox.offsetWidth) / 2) - stageBox.offsetLeft) + 'px, ' + (bigTop() - stageBox.offsetTop) + 'px) scale(1)';
  const land = () => { landing = false; stageBox.classList.add('rush-tagged'); stageW.set(stageTxt || ' ', TAG); stageBox.style.transform = ''; };
  function stageStop() { if (stageAnim) { stageAnim.cancel(); stageAnim = null; } drop('stage'); if (landing) land(); }
  function stageOut(move) {                                     // to the middle, large
    stageStop(); stageBox.classList.remove('rush-tagged'); stageW.set(stageTxt, big()); stageBig = true; stageBox.style.transform = bigAt();
    if (still || !stageBox.animate) return;
    stageAnim = move ? stageBox.animate([{ transform: small() }, { transform: bigAt() }], { duration: 420, easing: 'cubic-bezier(0.3, 1.3, 0.5, 1)' })
      : stageBox.animate([{ transform: bigAt().replace('scale(1)', 'scale(0.3)'), opacity: 0 }, { transform: bigAt(), opacity: 1 }], { duration: 300, easing: 'cubic-bezier(0.3, 1.4, 0.5, 1)' });
  }
  function stageHome(move) {                                    // to its tag, small
    stageStop();
    if (!stageBig || !move || still || !stageBox.animate) { stageBig = false; land(); return; }
    const from = stageBox.style.transform; stageBig = false; landing = true; stageBox.style.transform = small();
    stageAnim = stageBox.animate([{ transform: from }, { transform: small() }], { duration: 380, easing: 'cubic-bezier(0.5, 0, 0.3, 1)' });
    after(380, land, 'stage');
  }
  function setStage(stage) {
    stageN = stage.n; stageTxt = say('STAGE {n}', { n: String(stage.n).padStart(2, '0') });
    goalTxt = say(stage.goal || ''); goalT.textContent = goalTxt; goalK.textContent = KANA[stage.goal] || ''; fitGoal();
  }

  // ---- the cards: a sheet over the room, its things in a column in the middle
  let sheet = null;
  function key(cls, text, fn) {
    const b = doc.createElement('button'); b.type = 'button'; b.className = 'rush-key ' + cls; b.setAttribute('aria-label', text);
    div('rush-tri' + (still ? '' : ' rush-blink-slow'), b); b.append(word(text, 40).el);
    b.addEventListener('click', fn);                            // every tap is passed on: the scene decides whether it is ready for it
    return b;
  }
  function dropCard() { if (!sheet) return; const c = sheet.querySelector('.rush-card, .rush-title'); const sh = sheet; sheet = null; for (const t of [...temps]) if (t.el === sh) temps.delete(t); drop('card'); if (c && !still && on) { c.classList.add('rush-leave'); temp(sh, 'gone', 190); } else sh.remove(); }

  const ui = {
    el: root,
    /** The title: ラッシュモード, RUSH MODE on its starburst, the best run on this device (stages cleared, or null), START. */
    title({ best = null } = {}) {
      drop(); stageStop(); show(); kept = best; stageBig = false; stageUp = false; land(); says = [];
      root.classList.add('rush-veiled'); root.classList.remove('rush-hud-on', 'rush-goal-on', 'rush-hot');
      const sh = div('rush-sheet', root), t = div('rush-title rush-rise', sh); temp(sh, 'card'); sheet = sh;
      const logo = div('rush-block', t), col = div('rush-lines', logo), names = say('RUSH MODE').split(' ');
      const big = [140, 120, 104, 88].find((s) => wide('RUSH', s) <= W - 60) || 88;
      col.append(kana(KANA['RUSH MODE'], Math.round(big * 0.23)));
      for (const n of names) {
        if (n === 'RUSH') {                                     // RUSH, a letter at a time, each hopping after the one before
          const row = div('rush-hops', col);
          [...n].forEach((ch, i) => { const h = div(still ? '' : 'rush-hop', row); h.style.animationDelay = i * 110 + 'ms'; h.append(word(ch, big).el); });
        } else col.append(word(n, Math.round(big * 0.36)).el);
      }
      logo.prepend(burst(Math.round(Math.min(W - 60, big * 1.75))));
      div('rush-plain rush-best', t).textContent = say('BEST') + ' ' + (best == null ? '--' : String(best).padStart(2, '0')) + ' ' + say('STAGES');
      t.append(key('rush-key-go', say('START'), () => { if (onStart) onStart(); }));
    },
    /** Between stages, the clock stopped: STAGE 03 and what the stage says, big, while the cube mixes. */
    intro(stage) {
      show(); dropCard(); drop('moment'); drop('say'); says = [];
      root.classList.remove('rush-veiled', 'rush-goal-on'); root.classList.add('rush-hud-on');
      const moved = stageUp && !stageBig; setStage(stage); stageOut(moved); stageUp = true;
      after(still ? 0 : 140, () => {
        // the stage's call over it, ステージ 03 (the number as it is said)
        if (callOver()) {
          const ka = div('rush-at rush-across'), km = div('rush-pop', ka); km.append(kana(KANA.STAGE + ' ' + String(stage.n).padStart(2, '0'), 22));
          ka.style.width = W + 'px'; ka.style.top = bigTop() - 21 + 'px'; fx.append(ka); temp(ka, 'say'); says.push(ka);
        }
        const text = say(stage.say || ''), dots = /\.\.\.$/.test(text);
        const b = banner(dots ? text.replace(/\.\.\.$/, '') : text, { k: KANA[stage.say], sizes: [80, 68, 56, 46], maxLines: 2, few: true, top: H * 0.55 + 16, group: 'say' });
        if (dots) {                                             // THINK...: its dots come up one after another
          const last = b.b.words[b.b.words.length - 1], row = div('rush-dots'); last.el.replaceWith(row); row.append(last.el);
          for (let i = 1; i <= 3; i++) { const d = word('.', last.size); d.el.classList.add('rush-dot-' + i); row.append(d.el); }
        }
        says.push(b.at);
      }, 'say');
    },
    /** START! (in with a bounce, about 0.7 s, then gone); the HUD is live: clock, stage on its tag, goal. */
    go(stage) {
      show(); dropCard(); drop('moment'); const was = says; drop('say'); says = []; if (!still) for (const e of was) { fx.append(e); leave(e, 'moment'); }
      root.classList.remove('rush-veiled'); root.classList.add('rush-hud-on', 'rush-goal-on');
      if (stage && (stage.n !== stageN || !stageTxt)) setStage(stage);
      stageHome(stageUp); stageUp = true;
      banner(say('START!'), { k: KANA['START!'], sizes: [104, 88, 72], cy: H * 0.4, anim: 'rush-word', ms: 700 }).mv.style.setProperty('--rush-t', '0.7s');
      throwChips(W / 2, H * 0.4, 10, Math.min(W * 0.46, 190), 'moment');
      if (!still) temp(div('rush-flash', fx), 'moment', 300);
    },
    /** Every frame, with clockText(run.time): nothing is done unless the text (or its heat) changed. */
    clock(text, hurry) {
      const hot = hurry == null ? beating : !!hurry;
      if (text === cText && hot === cHot) return;
      cText = text; cHot = hot; inkClock();
    },
    /** A stage made: the word of praise pops on its starburst, TIME EXTENDED!, and "+20" flies to the clock. */
    clear({ bonus = 20, praise = '', streak = 1 } = {}) {
      show(); drop('moment'); drop('say'); says = [];
      const cy = H * 0.4;
      const p = banner(say(praise), { k: KANA[praise], sizes: [104, 88, 72, 60], maxLines: 2, cy, anim: 'rush-word', ms: 1100, tone: streak >= 3 ? 'gold' : '' });
      p.mv.style.setProperty('--rush-t', '1.1s');
      throwChips(W / 2, cy, 12, Math.min(W * 0.48, 200), 'moment');
      const foot = cy + p.h / 2;
      if (streak >= 2) { const at = div('rush-at rush-across'), mv = div('rush-word', at); mv.append(pill(say('STREAK ×{n}', { n: streak }))); mv.style.setProperty('--rush-t', '1.1s'); at.style.width = W + 'px'; at.style.top = Math.round(foot + 6) + 'px'; fx.append(at); temp(at, 'moment', 1100); }
      const ext = div('rush-at rush-across'), em = div('rush-pop', ext), ep = pill(say('TIME EXTENDED!'), 'gold'); em.append(kana(KANA['TIME EXTENDED!'], 15), ep);
      em.className = 'rush-pop rush-lines'; if (!still) ep.classList.add('rush-blink-5');
      ext.style.width = W + 'px'; ext.style.top = Math.round(Math.max(H * 0.55 + 16, foot + 52)) + 'px'; fx.append(ext); temp(ext, 'moment', 1500);
      // +20: it pops over the praise and flies to the clock, to land under its panel, never on the digits
      const S = 92, at = div('rush-at'), fxEl = div('rush-fly-x', at), fy = div('rush-fly-y', fxEl), pop = div('rush-bonus', fy), badge = div('rush-badge', pop);
      const bb = burst(S, 'solid'); bb.firstChild.firstChild.style.inset = Math.round(S * 0.152) + 'px'; badge.append(bb); div('rush-badge-t', badge).textContent = '+' + bonus; badge.style.width = badge.style.height = S + 'px';
      const under = PANEL_TOP + PANEL_H + 8, xEnd = W - 14 - 75 - S / 2, x0 = (W - S) / 2, y0 = cy - p.h / 2 - 8 - S;
      if (still) place(at, xEnd, under); else { place(at, x0, Math.max(under, y0)); at.style.setProperty('--rush-dx', Math.round(xEnd - x0) + 'px'); at.style.setProperty('--rush-dy', Math.round(under - Math.max(under, y0)) + 'px'); }
      fx.append(at); temp(at, 'bonus', 1000);
      // and the clock's panel takes it: a gold flash on its line as it lands
      timePanel.classList.remove('rush-plus'); after(still ? 0 : 950, () => { void timePanel.offsetWidth; timePanel.classList.add('rush-plus'); }, 'bonus');
    },
    /** HURRY UP! sliding through once, the clock's panel red and beating; off: back to calm. */
    hurry(flag) {
      const to = !!flag; if (to === beating) return; beating = to; show();
      root.classList.toggle('rush-hot', to);
      if (cText != null && cHot !== to) { cHot = to; inkClock(); }
      if (!to) return;
      const b = banner(say('HURRY UP!'), { k: KANA['HURRY UP!'], kSize: 24, sizes: [60, 52, 44], hot: true, burstMax: 120, bottom: H * 0.25 - 10, anim: 'rush-slide', ms: 1500 });
      const t = Math.max(HUD_FOOT + 8, HUD_FOOT + 64 - b.h / 2); if (parseFloat(b.at.style.top) < t) b.at.style.top = Math.round(t) + 'px';   // (its starburst, 120 round its middle, clear of the clock)
      b.mv.style.setProperty('--rush-far', W + 'px'); if (!still) b.b.col.classList.add('rush-blink');
    },
    /** TIME'S UP! and then the results: stages cleared, best streak, the time each stage took, NEW RECORD!, OK. */
    over(result) {
      const res = result || {}, log = res.log || [];
      show(); dropCard(); drop(); stageStop(); says = []; beating = false;
      root.classList.remove('rush-hot'); root.classList.add('rush-veiled');
      if (cText != null && !cHot) { cHot = true; inkClock(); }    // out of time: the clock stays red under the words, and still
      const record = res.record != null ? !!res.record : (res.cleared || 0) > (kept || 0);
      const sh = div('rush-sheet', root); temp(sh, 'card'); sheet = sh;
      // the crown: TIME'S UP! on its starburst, large in the middle, then small over the card. One element: the
      // same block, carried there and kept at the smaller scale.
      const crown = block(say("TIME'S UP!"), { k: KANA["TIME'S UP!"], sizes: [96, 84, 72], maxLines: 2 });
      const slot = div('rush-crown', sh), mover = div('rush-crown-move', slot), slam = div('rush-slam', mover); slam.append(crown.el);
      const c = div('rush-card rush-wait', sh); div('rush-tag', c).textContent = say('RESULT');
      if (record) { const row = div('rush-row rush-row-mid', c); row.append(kana(KANA['NEW RECORD!'], 15), pill(say('NEW RECORD!'), 'gold')); if (!still) row.lastChild.classList.add('rush-blink-slow'); }
      const stat = (name, n) => { const row = div('rush-row', c); div('rush-plain', row).textContent = say(name); div('rush-lead', row); row.append(word(String(n).padStart(2, '0'), 48).el); };
      stat('STAGES', res.cleared || 0); stat('BEST STREAK', res.bestStreak || 0);
      const ok = key('rush-key-ok', say('OK'), () => { if (onDone) onDone(); }); c.append(ok);
      const bw = crown.el.offsetWidth, bh = crown.el.offsetHeight, k = Math.min(1, 60 / crown.f.size), hw = Math.round(bw * k), hh = Math.round(bh * k);
      slot.style.width = hw + 'px'; slot.style.height = hh + 'px';
      if (log.length) {
        // the time each stage took, as many rows of three as the screen has room for (the last ones)
        const rule = div('rush-rule'), grid = div('rush-grid'); c.insertBefore(rule, ok); c.insertBefore(grid, ok);
        const room = H - 32 - hh - 22 - c.offsetHeight, rowsMax = Math.max(2, Math.floor((room - 12) / 26)), shown = log.slice(-rowsMax * 3);
        for (const e of shown) {
          const cell = div('rush-cell', grid), t = e.took >= 99.95 ? String(Math.round(e.took)) : (Math.round(e.took * 10) / 10).toFixed(1);
          div('rush-cell-n', cell).textContent = String(e.n).padStart(2, '0'); div('rush-cell-t' + (e.how === 'timeup' ? ' rush-cell-out' : ''), cell).textContent = t;
        }
      }
      // large, in the middle of the screen
      const sr = slot.getBoundingClientRect(), rr = root.getBoundingClientRect(), dy = Math.round(H * 0.4 - (sr.top - rr.top + hh / 2));
      const far = 'translate(' + Math.round((hw - bw) / 2) + 'px, ' + Math.round((hh - bh) / 2 + dy) + 'px) scale(1)', near = 'translate(0px, 0px) scale(' + k + ')';
      mover.style.transform = far;
      if (!still) temp(div('rush-flash', fx), 'card', 300);
      after(still ? 900 : 1300, () => {
        if (still || !mover.animate) mover.style.transform = near; else { mover.style.transform = near; mover.animate([{ transform: far }, { transform: near }], { duration: 360, easing: 'cubic-bezier(0.5, 0, 0.3, 1)' }); }
        c.className = 'rush-card rush-rise'; root.classList.remove('rush-hud-on', 'rush-goal-on');
      }, 'card');
    },
    /** YOU BEAT RUSH MODE!: the whole screen, about three seconds, then it lifts by itself. */
    beat() {
      show(); dropCard(); drop('moment'); drop('say'); says = [];
      root.classList.add('rush-veiled');
      const lay = div('rush-at rush-beat'); root.insertBefore(lay, fx); temp(lay, 'card'); sheet = lay;
      [[0.18, 0.16, 120, 'gold', 5], [0.84, 0.74, 140, '', 7], [0.12, 0.82, 96, 'hot', 4], [0.88, 0.2, 84, '', 6]].forEach(([x, y, s, tone, d]) => {
        const at = div('rush-at'), mv = div('rush-pop', at), b = burst(s, tone); b.firstChild.style.animationDuration = d + 's'; mv.append(b); place(at, x * W, Math.max(y * H, HUD_FOOT + s / 2 + 4)); lay.append(at);
      });
      const b = banner(say('YOU BEAT RUSH MODE!'), { k: KANA['YOU BEAT RUSH MODE!'], sizes: [96, 80, 68, 56, 48], maxLines: 4, maxH: H - HUD_FOOT - 48, cy: H * 0.42, minTop: HUD_FOOT + 12, group: 'card' });
      lay.append(b.at);
      throwChips(W / 2, H * 0.42, 14, Math.min(W * 0.5, 210), 'card');
      if (!still) temp(div('rush-flash', fx), 'card', 300);
      after(3200, () => { root.classList.remove('rush-veiled'); dropCard(); }, 'card');
    },
    /** Everything off: nothing left waiting. */
    hide() {
      drop(); stageStop(); sheet = null; says = []; on = false; timePanel.classList.remove('rush-plus'); beating = false; stageBig = false; stageUp = false; stageTxt = ''; stageN = 0; cHot = false; cText = null; land(); root.className = 'rush-root' + (still ? ' rush-still' : '');
    },
    /** Off, and everything it added taken away. */
    dispose() { ui.hide(); if (ro) ro.disconnect(); root.remove(); },
  };
  return ui;
}
