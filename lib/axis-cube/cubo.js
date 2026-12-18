// Cubo (eva01; Marcos, 17 Dec): Easy Mode's character, in Rush's pixel art. "That very kawaii face, he is two blocks
// at once, on a 3x3 grid, so the rest are like his body, he likes to swap his face places by clacks." A face of a cube
// as a sliding puzzle: nine blocks, his face the width of two of them, the other seven his body. Every so often a
// clack: his face's row slides a block sideways, or the two columns under it slide a block up or down, and his face
// goes with it, the blocks it meets passing under it to where it was. He blinks, and grins after a clack. He cries,
// anime style, when the player gives up: eyes squeezed shut, mouth open, two rivers of tears pouring down his body.
//
// One SVG on a grid of his own pixels (u points each): a block is 10 of them, a gap 1, so he is 32 across. Every move
// is in steps, as the rest of Rush moves, and done here, by the clock, so nothing depends on how a browser animates an
// SVG. Colours are rush.css's --rush-cubo- tokens, by class. It makes no sound and keeps nothing.

const NS = 'http://www.w3.org/2000/svg';
const B = 10, G = 1, S = B + G, N = 3 * B + 2 * G;      // a block, the gap, a slot, the whole of him

// A block (w by h) in stairs: a ring a pixel wide with its corners stepped in, the fill inside it, a glint.
function blockRects(w, h, fill, shine, ring = 'ring') {
  const r = [
    [1, 0, w - 2, 1, ring], [1, h - 1, w - 2, 1, ring], [0, 1, 1, h - 2, ring], [w - 1, 1, 1, h - 2, ring],
    [1, 1, 1, 1, ring], [w - 2, 1, 1, 1, ring], [1, h - 2, 1, 1, ring], [w - 2, h - 2, 1, 1, ring],
    [2, 1, w - 4, 1, fill], [1, 2, w - 2, h - 4, fill], [2, h - 2, w - 4, 1, fill],
  ];
  if (shine) r.push([2, 2, 2, 1, 'shine'], [2, 3, 1, 1, 'shine']);
  return r;
}

// His faces, on the face block (21 by 10; the middle is x 10). Each a list of [x, y, w, h, colour].
const ink = (x, y, w = 1, h = 1) => [x, y, w, h, 'ink'];
const FACES = {
  // • ‿ •
  smile: [ink(4, 3, 2, 2), ink(15, 3, 2, 2), ink(8, 6), ink(12, 6), ink(9, 7, 3, 1)],
  // ^ ▽ ^, blushing
  happy: [ink(3, 4), ink(4, 3, 2, 1), ink(6, 4), ink(14, 4), ink(15, 3, 2, 1), ink(17, 4),
    ink(7, 6, 7, 1), ink(7, 7), [8, 7, 5, 1, 'mouth'], ink(13, 7), ink(8, 8, 5, 1),
    [2, 6, 2, 1, 'blush'], [17, 6, 2, 1, 'blush']],
  // - ‿ -
  blink: [ink(4, 4, 2, 1), ink(15, 4, 2, 1), ink(8, 6), ink(12, 6), ink(9, 7, 3, 1)],
  // big glossy eyes welling up, a wobbly mouth (the pause: are you going to give up?)
  worried: [ink(3, 2, 3, 3), [3, 2, 1, 1, 'face'], ink(15, 2, 3, 3), [15, 2, 1, 1, 'face'],
    [5, 5, 1, 1, 'tear'], [15, 5, 1, 1, 'tear'], ink(8, 7), ink(9, 6), ink(10, 7), ink(11, 6), ink(12, 7)],
  // > ◇ < wailing (😭)
  cry: [ink(3, 2, 2, 1), ink(5, 3), ink(3, 4, 2, 1), ink(16, 2, 2, 1), ink(15, 3), ink(16, 4, 2, 1),
    ink(8, 5, 5, 1), ink(7, 6), [8, 6, 5, 1, 'mouth'], ink(13, 6), ink(7, 7), [8, 7, 1, 1, 'mouth'], [9, 7, 3, 1, 'tongue'], [12, 7, 1, 1, 'mouth'], ink(13, 7), ink(8, 8, 5, 1)],
};
// where the tears leave his eyes when he cries (on the face block): under each squeezed eye
const SPRING = [[3, 5], [16, 5]];
let CLIPS = 0;                                           // (each Cubo's square, by its own id)

/**
 * Cubo, in `doc`, u points to his pixel. Returns { el, mood(name), idle(on), cry(on), size }. Put el anywhere; it is
 * 32u square, and his tears run on past its foot.
 */
// tones: blocks of his body in other colours, by 'row,col' (Babychain, 18 Dec: "a few of the blocks ... should be
// greenish"); each names a fill class, and a block whose fill is `leaf...` takes the `leaf-ring`.
export function makeCubo(doc = document, { u = 4, still = false, mono = false, tones = {} } = {}) {
  const el = doc.createElement('div'); el.className = 'cubo' + (mono ? ' cubo-mono' : '');
  el.style.setProperty('--cu', u + 'px');
  const svg = doc.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', `0 0 ${N} ${N}`); svg.setAttribute('width', N * u); svg.setAttribute('height', N * u);
  svg.setAttribute('shape-rendering', 'crispEdges'); svg.setAttribute('aria-hidden', 'true');
  // his whole body moves in two holders: the bop he keeps up while he waits, and the lean and hop of each clack
  const bop = doc.createElement('div'); bop.className = 'cubo-bop'; const sway = doc.createElement('div'); sway.className = 'cubo-sway';
  bop.append(sway); sway.append(svg); el.append(bop);
  const body = doc.createElementNS(NS, 'g'); svg.append(body);
  // his face is a face of a cube: what turns off one edge comes back on at the other, so his body is cut to its square
  const cid = 'cubo-' + (++CLIPS), defs = doc.createElementNS(NS, 'defs'), clip = doc.createElementNS(NS, 'clipPath'), box = doc.createElementNS(NS, 'rect');
  clip.setAttribute('id', cid); box.setAttribute('width', N); box.setAttribute('height', N); clip.append(box); defs.append(clip); svg.prepend(defs);
  body.setAttribute('clip-path', `url(#${cid})`);
  // mono (Marcos, 17 Dec: "on what's new ... a pixel monochrome version of cubo"): ink and paper only, his blues as
  // dithers of the two, a pixel of his own each: the pale one an ink dot in four, the blue a checker, the deep one
  // a paper dot in four. rush.css's .cubo-mono gives the rest of him the card's ink and paper.
  const DITHER = { pale: [[0, 0]], body: [[0, 0], [1, 1]], deep: [[0, 0], [1, 1], [1, 0]] };
  if (mono) for (const [k, dots] of Object.entries(DITHER)) {
    const pt = doc.createElementNS(NS, 'pattern'); pt.setAttribute('id', `${cid}-${k}`); pt.setAttribute('patternUnits', 'userSpaceOnUse'); pt.setAttribute('width', 2); pt.setAttribute('height', 2);
    const bg = doc.createElementNS(NS, 'rect'); bg.setAttribute('width', 2); bg.setAttribute('height', 2); bg.setAttribute('class', 'cubo-mono-paper'); pt.append(bg);
    for (const [x, y] of dots) { const d = doc.createElementNS(NS, 'rect'); d.setAttribute('x', x); d.setAttribute('y', y); d.setAttribute('width', 1); d.setAttribute('height', 1); d.setAttribute('class', 'cubo-mono-ink'); pt.append(d); }
    defs.append(pt);
  }
  const g = (into) => { const e = doc.createElementNS(NS, 'g'); into.append(e); return e; };
  const paint = (into, rects) => { for (const [x, y, w, h, c] of rects) { const r = doc.createElementNS(NS, 'rect'); r.setAttribute('x', x); r.setAttribute('y', y); r.setAttribute('width', w); r.setAttribute('height', h); r.setAttribute('class', 'cubo-' + c); if (mono && DITHER[c]) r.style.fill = `url(#${cid}-${c})`; into.append(r); } };
  const put = (it) => it.g.setAttribute('transform', `translate(${it.x} ${it.y})`);

  // the seven blocks of his body, then his face over them (so a block that passes his face goes under it)
  let fr = 1, fc = 0;                                    // his face: its row, and the first of its two columns
  const blocks = [];
  // his body a scrambled face of whites and blues (Marcos, 17 Dec: two white blocks at first, then "Don't restrict
  // yourself to two white cubes. It was a ref point."): three white like his face, and the rest in three blues
  const TONE = { '0,0': 'face', '0,1': 'body', '0,2': 'face', '1,2': 'deep', '2,0': 'pale', '2,1': 'face', '2,2': 'body', ...tones };
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    if (r === fr && (c === fc || c === fc + 1)) continue;
    const it = { g: g(body), r, c, x: c * S, y: r * S }; const tone = TONE[r + ',' + c] || 'body'; paint(it.g, blockRects(B, B, tone, true, tone.startsWith('leaf') ? 'leaf-ring' : 'ring')); put(it); blocks.push(it);
  }
  const face = { g: g(body), x: fc * S, y: fr * S }; paint(face.g, blockRects(2 * B + G, B, 'face', true)); put(face);
  // his tears in a sheet of their own over him, out of the line drawn round him (it boxed every drop in dark)
  const wet = doc.createElementNS(NS, 'svg'); wet.setAttribute('viewBox', `0 0 ${N} ${N}`); wet.setAttribute('width', N * u); wet.setAttribute('height', N * u);
  wet.setAttribute('shape-rendering', 'crispEdges'); wet.setAttribute('aria-hidden', 'true'); wet.setAttribute('class', 'cubo-wet'); sway.append(wet);
  const look = g(face.g), tears = g(wet);
  let now = '';
  function mood(m) { if (m === now || !FACES[m]) return; now = m; look.replaceChildren(); paint(look, FACES[m]); }
  mood('smile');

  // ---- what waits, so that it can all be stopped
  const waits = new Set();
  const after = (ms, fn) => { const id = setTimeout(() => { waits.delete(id); fn(); }, ms); waits.add(id); return id; };
  const stopAll = () => { for (const id of waits) clearTimeout(id); waits.clear(); };

  // ---- a clack: one move of his face, everything it moves in 6 steps over 0.3 s
  let moving = false, last = null, crying = false, idling = false;
  // Every line of him turns, as a Rubik's does (Marcos, 17 Dec: "When cubo clacks not only his face, the other cubes
  // clack as well. The ought to clack like a rubik"): a row slides a slot sideways or a column a slot up or down, all
  // of it at once, and the block pushed off the edge comes round onto the other. His face, two blocks wide, turns
  // with his row, and his two columns turn together; it never goes round an edge itself, a block does.
  function moves() {
    const out = [];
    for (let r = 0; r < 3; r++) {
      if (r === fr) out.push({ k: 'row', i: r, d: fc === 0 ? 1 : -1 });
      else out.push({ k: 'row', i: r, d: 1 }, { k: 'row', i: r, d: -1 });
    }
    const other = fc === 0 ? 2 : 0;                      // the column his face isn't on
    out.push({ k: 'col', i: other, d: 1 }, { k: 'col', i: other, d: -1 });
    if (fr < 2) out.push({ k: 'face', d: 1 });          // his two columns, his face a row down or up
    if (fr > 0) out.push({ k: 'face', d: -1 });
    return out;
  }
  const same = (a, b) => a && b && a.k === b.k && a.i === b.i;
  // Marcos, 17 Dec: "make him clack faster, it's like clack clack clack clack and whole body bouncy sway. He gotta
  // feel like an energetic character". A move is 4 steps over 88 ms; a clack is a burst of three to five of them, his
  // body leaning the other way and hopping on each one, then landing with a squash.
  let lean = 1;
  function pose(t, ms, ease = 'cubic-bezier(.3,1.9,.5,1)') { if (still) return; sway.style.transition = `transform ${ms}ms ${ease}`; sway.style.transform = t; }
  function move(done) {
    const all = moves(), pick = all.filter((m) => !(same(m, last) && m.d === -last.d));   // (never straight back)
    const face1 = (pick.length ? pick : all).filter((m) => m.k !== 'col' && (m.k === 'face' || m.i === fr));
    const pool = Math.random() < 0.45 && face1.length ? face1 : (pick.length ? pick : all);   // (his face in a good share of them)
    const m = pool[Math.floor(Math.random() * pool.length)];
    last = m;
    const go = [], twins = [];                           // [thing, from x, from y, to x, to y]; the copies coming round
    const slide = (b, dr, dc) => {
      const r = b.r + dr, c = b.c + dc, x0 = b.x, y0 = b.y;
      if (r < 0 || r > 2 || c < 0 || c > 2) {            // off the edge: out that way, and round onto the other side
        const wr = (r + 3) % 3, wc = (c + 3) % 3, tw = { g: b.g.cloneNode(true), x: wc * S - dc * S, y: wr * S - dr * S };
        body.insertBefore(tw.g, face.g); put(tw); twins.push(tw);
        go.push([b, x0, y0, x0 + dc * S, y0 + dr * S], [tw, tw.x, tw.y, wc * S, wr * S]);
        b.r = wr; b.c = wc; b.land = [wc * S, wr * S];
      } else { go.push([b, x0, y0, c * S, r * S]); b.r = r; b.c = c; }
    };
    if (m.k === 'row') {
      for (const b of blocks.filter((b) => b.r === m.i)) slide(b, 0, m.d);
      if (m.i === fr) { go.push([face, face.x, face.y, face.x + m.d * S, face.y]); fc += m.d; }
    } else if (m.k === 'col') {
      for (const b of blocks.filter((b) => b.c === m.i)) slide(b, m.d, 0);
    } else {
      for (const b of blocks.filter((b) => b.c === fc || b.c === fc + 1)) slide(b, m.d, 0);
      go.push([face, face.x, face.y, face.x, face.y + m.d * S]); fr += m.d;
    }
    lean = -lean;
    pose(`translateY(${-2 * u}px) rotate(${lean * 6}deg) scale(0.97, 1.05)`, 90);
    const STEPS = still ? 1 : 4;
    for (let i = 1; i <= STEPS; i++) after(i * 22, () => {
      const k = i / STEPS;
      for (const [it, x0, y0, x1, y1] of go) { it.x = Math.round(x0 + (x1 - x0) * k); it.y = Math.round(y0 + (y1 - y0) * k); put(it); }
      if (i === STEPS) {                                 // the copies go, the blocks that went round take their places
        for (const tw of twins) tw.g.remove();
        for (const b of blocks) if (b.land) { [b.x, b.y] = b.land; b.land = null; put(b); }
        after(40, done);
      }
    });
  }
  function clack(n = 3 + Math.floor(Math.random() * 3), look = 'happy') {   // (look: the face he clacks with; sad, worried)
    if (moving || crying) return;
    moving = true; el.classList.add('cubo-busy'); mood(look);
    const one = (left) => {
      if (crying) { moving = false; el.classList.remove('cubo-busy'); pose('', 1); return; }
      if (left === 0) {                                  // he lands: a squash, then back up on a spring
        pose(`translateY(0) rotate(0) scale(1.08, 0.9)`, 70, 'ease-out');
        after(80, () => { pose('', 320); moving = false; el.classList.remove('cubo-busy'); });
        after(900, () => { if (!crying && now === 'happy') mood('smile'); });
        return;
      }
      move(() => one(left - 1));
    };
    one(n);
  }
  // ---- by himself: a clack every couple of seconds, a blink now and then
  let chain = 0;                                         // (one chain of them at a time: a stale one stops)
  function tickIdle(c = chain) {
    if (!idling || crying || c !== chain) return;
    if (Math.random() < 0.7) clack();
    else if (now === 'smile') { mood('blink'); after(140, () => { if (!crying && now === 'blink') mood('smile'); }); }
    after(1100 + Math.random() * 1300, () => tickIdle(c));
  }
  function idle(on) {
    if (on === idling) return;
    idling = on; el.classList.toggle('cubo-idle', on && !still);
    chain += 1; const c = chain;
    if (on && !still) after(900, () => tickIdle(c));
  }

  // ---- crying: two rivers from his eyes, down over his body and on past his foot, flowing in steps; drops thrown
  // off to the sides; and he sobs, a pixel up and down
  let flow = 0;
  function river() {
    tears.replaceChildren();
    if (!crying) return;
    const foot = N + 8;
    for (const [sx, sy] of SPRING) {
      const x = face.x + sx, y0 = face.y + sy;
      paint(tears, [[x, y0, 2, foot - y0, 'tear']]);
      for (let y = y0 + ((flow + (sx > 10 ? 1 : 0)) % 3); y < foot; y += 3) paint(tears, [[x, y, 2, 1, 'tear2']]);
      const s = flow % 2;                                // the splash where it leaves him
      paint(tears, [[x - 1 - s, foot - 1, 1, 1, 'tear'], [x + 2 + s, foot - 1, 1, 1, 'tear'], [x - 2 - s, foot - 2 - s, 1, 1, 'tear2'], [x + 3 + s, foot - 2 - s, 1, 1, 'tear2']]);
      const d = flow % 4;                                // and a drop thrown off at the eye
      paint(tears, [[sx < 10 ? x - 2 - d : x + 3 + d, y0 - 1 + d, 1, 1, 'tear2']]);
    }
  }
  function sob() {
    if (!crying) return;
    flow += 1; river();
    svg.style.transform = wet.style.transform = flow % 4 < 2 ? 'translateY(0)' : `translateY(${-u}px)`;
    after(still ? 400 : 90, sob);
  }
  function cry(on) {
    if (on === crying) return;
    crying = on;
    el.classList.toggle('cubo-crying', on);
    if (on) { pose('', 1); mood('cry'); flow = 0; sob(); }
    else { river(); svg.style.transform = wet.style.transform = ''; mood('smile'); if (idling) { chain += 1; const c = chain; after(900, () => tickIdle(c)); } }
  }

  return {
    el, mood, idle, cry, clack,
    get size() { return N * u; },
    dispose() { stopAll(); idling = false; crying = false; el.remove(); },
  };
}

// Sr. Cubo's tower (lib/sr-cubo) draws its pixel skin from the same blocks and faces.
export { FACES, blockRects };
