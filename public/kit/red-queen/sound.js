// Red Queen's music and sounds (Marcos, 18 Dec: "a beatbox of sort but for classic music, happier like the cubes,
// flute, piano, and the board should sound like they are part of the same song ... The game has to feel like you are
// making a symphony"). Nothing is recorded: every note is made here with Web Audio, as The Cubes' are.
//
// One clock for everything. A little piece in G major for flute and piano (an allegretto, A A' B A', 32 bars, round and
// round) runs on it; every sound the board makes is drawn from the chord of the bar it falls in, and the ones that land
// (a piece set down, the fanfare) land on the next sixteenth, so a game is a line played over the piece:
//   pick        a finger on a piece: a plucked string, a note of the chord, at once
//   woosh       the piece lifted into the hand: breath rising
//   shhh        while it moves over the board: a brush on the felt, louder the faster it goes
//   badam       set down: a pluck and a piano note on the beat (black's are low and dark)
//   tukutootoo  a piece knocked off the board: four piccolo notes falling, and a woosh away
//   bilibilibiluu  the pawn spinning into the red queen: the piano running up the chord, a trill, a held top note
//   fanfare     the red square reached: celesta sparkle (Tinkerbell), then flute and piano: ta-ta-ta TAAA, home on G
//   and the keys: each a note or two of the chord, up to open, down to close
// In the box the piano carries the tune alone; in a puzzle the flute takes it. Sound (the board and keys) and Music (the
// piece) are two switches, remembered. iOS opens sound only from a touch and follows the ring/silent switch.
const P = k => {try {return localStorage.getItem(k) !== 'off'} catch {return true}};
const KS = 'red-queen-sound', KM = 'red-queen-music';
let sfxOn = P(KS), musOn = P(KM);
export const soundOn = () => sfxOn, musicOn = () => musOn;
export function setSound(v) {sfxOn = v; try {localStorage.setItem(KS, v ? 'on' : 'off')} catch {} if (v) wake()}
export function setMusic(v) {musOn = v; try {localStorage.setItem(KM, v ? 'on' : 'off')} catch {} if (wake()) musBus.gain.setTargetAtTime(v ? LEVEL.music : 0, ctx.currentTime, .3)}

const LEVEL = {music: .30, fx: .85, verb: .22};
const BPM = 112, S16 = 60 / BPM / 4;
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

// ---- the piece ---------------------------------------------------------------------------------------------------
const CH = {G: [43, 47, 50], Em: [40, 43, 47], C: [48, 52, 55], D: [50, 54, 57], Am: [45, 48, 52], D7: [50, 54, 57, 60]};
// each bar: its chord and the tune, as [midi or 0 for a rest, sixteenths]
const A = [
  ['G', [[74, 4], [71, 2], [74, 2], [79, 4], [78, 2], [76, 2]]],
  ['Em', [[76, 4], [79, 2], [76, 2], [71, 6], [0, 2]]],
  ['C', [[72, 2], [76, 2], [79, 2], [76, 2], [81, 4], [79, 4]]],
  ['D', [[78, 2], [76, 2], [74, 2], [72, 2], [71, 2], [69, 2], [74, 4]]],
  ['G', [[71, 4], [74, 2], [79, 2], [83, 4], [81, 2], [79, 2]]],
  ['C', [[76, 4], [79, 2], [76, 2], [72, 4], [76, 4]]],
  ['Am', [[69, 2], [72, 2], [76, 2], [81, 2], [79, 2], [76, 2], [72, 4]]],
  ['D', [[74, 4], [78, 2], [81, 2], [74, 8]]],
];
const A2 = [...A.slice(0, 6),
  ['D', [[81, 2], [78, 2], [74, 2], [78, 2], [76, 2], [74, 2], [72, 2], [71, 2]]],
  ['G', [[79, 4], [74, 2], [71, 2], [67, 8]]],
];
const B = [
  ['Em', [[79, 8], [78, 4], [76, 4]]],
  ['C', [[76, 8], [74, 4], [72, 4]]],
  ['G', [[74, 4], [71, 4], [67, 4], [71, 4]]],
  ['D', [[69, 8], [66, 4], [69, 4]]],
  ['Em', [[71, 4], [76, 4], [79, 4], [83, 4]]],
  ['Am', [[81, 8], [79, 4], [76, 4]]],
  ['D', [[78, 4], [81, 4], [86, 4], [84, 4]]],
  ['D7', [[83, 2], [81, 2], [79, 2], [78, 2], [76, 2], [74, 2], [72, 2], [69, 2]]],
];
const FORM = [...A, ...A2, ...B, ...A2].map(([c, tune]) => {
  const on = new Map(); let s = 0; for (const [m, l] of tune) {if (m) on.set(s, [m, l]); s += l} return {c, on};
});

// ---- the room -----------------------------------------------------------------------------------------------------
let ctx = null, out = null, musBus = null, fxBus = null, verb = null, nbuf = null, timer = 0;
let t0 = 0, step = 0, bar = 0, prev = 0, barT = 0, jump = -1, scene = 'home';
let shh = null;
function wake() {
  if (!sfxOn && !musOn) return null;
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
      ctx = new AC();
      out = ctx.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 3;
      // a brick wall after the glue, so the final chord never cracks the phone's speaker
      const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -4; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = .002; lim.release.value = .12;
      out.connect(lim).connect(ctx.destination);
      // a small hall: a decaying noise as its echo
      verb = ctx.createConvolver(); const len = ctx.sampleRate * 2.2 | 0, ir = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let c = 0; c < 2; c++) {const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2)}
      verb.buffer = ir; const vg = ctx.createGain(); vg.gain.value = LEVEL.verb; verb.connect(vg).connect(out);
      musBus = ctx.createGain(); musBus.gain.value = musOn ? LEVEL.music : 0; musBus.connect(out); musBus.connect(verb);
      fxBus = ctx.createGain(); fxBus.gain.value = LEVEL.fx; fxBus.connect(out); fxBus.connect(verb);
      t0 = ctx.currentTime + .08; step = 0; barT = t0;
      timer = setInterval(pump, 25);
    }
    if (ctx.state === 'suspended') ctx.resume();
  } catch {return null}
  return ctx;
}
for (const ev of ['pointerdown', 'touchend', 'keydown']) addEventListener(ev, () => wake(), {capture: true, passive: true});
document.addEventListener('visibilitychange', () => {
  if (!ctx) return;
  if (document.hidden) ctx.suspend(); else {ctx.resume(); const k = Math.ceil((ctx.currentTime + .05 - t0) / S16); if (k > step) step = k}
});
const noise = () => {
  if (nbuf) return nbuf;
  nbuf = ctx.createBuffer(1, ctx.sampleRate * 1.5 | 0, ctx.sampleRate); const d = nbuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return nbuf;
};
const at = k => t0 + k * S16;
// the next sixteenth (or eighth, div 2) from now: where a sound that lands is put
function grid(div = 1, from = 0) {
  if (!musOn) return ctx.currentTime + .005 + from;
  const k = Math.ceil((ctx.currentTime + from + .015 - t0) / (S16 * div)) * div; return at(k);
}
// the chord sounding at a time: the bar the score is on, the one before it, or the one it goes to next
const chordAt = t => CH[FORM[t < barT ? prev : t >= barT + 16 * S16 ? (jump >= 0 ? jump : bar + 1) % FORM.length : bar].c];
// a chord's tones from low to high, each pitch class taken in every octave from lo to hi
const tones = (c, lo, hi) => {const pcs = c.map(m => m % 12), r = []; for (let m = lo; m <= hi; m++) if (pcs.includes(m % 12)) r.push(m); return r};

// the score, read a little ahead of the clock
function pump() {
  if (!ctx || ctx.state !== 'running') return;
  while (at(step) < ctx.currentTime + .12) {
    const s = step % 16;
    if (s === 0 && step > 0) {prev = bar; bar = jump >= 0 ? jump % FORM.length : (bar + 1) % FORM.length; jump = -1; barT = at(step)}
    if (musOn) play(FORM[bar], s, at(step));
    step++;
  }
}
function play(b, s, t) {
  const c = CH[b.c], r = c[0] % 12, root = 43 + ((r - 43 % 12 + 12) % 12);   // the chord's root between G2 and F#3
  // the left hand: the root on the bar, then an Alberti figure in eighths (root, fifth, third, fifth)
  if (s === 0) piano(t, root - 12 < 31 ? root : root - 12, .22, 1.8, musBus);
  if (s % 2 === 0) {
    const lh = tones(c, root, root + 16), fig = [lh[0], lh[2] ?? lh[1], lh[1], lh[2] ?? lh[1]];
    piano(t, fig[(s / 2) % 4], s === 0 ? .14 : .1, .9, musBus);
  }
  // the right hand: the tune, the flute's in a puzzle, the piano's in the box
  const n = b.on.get(s);
  if (n) {
    const [m, l] = n;
    if (scene === 'home') piano(t, m - 12, .2, Math.max(.6, l * S16 * 1.6), musBus);
    else flute(t, m, l * S16 * .96, .2, musBus);
  }
}

// ---- the instruments ----------------------------------------------------------------------------------------------
function env(g, t, a, peak, dec) {g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + dec)}
function piano(t, m, vel, dur, bus) {
  const f = mtof(m), g = ctx.createGain(), lp = ctx.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.setValueAtTime(Math.min(12000, f * (6 + vel * 20)), t); lp.frequency.exponentialRampToValueAtTime(Math.max(f * 2, 300), t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + .004); g.gain.exponentialRampToValueAtTime(vel * .3, t + .3);
  g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  lp.connect(g).connect(bus);
  [[1, 1], [2, .45], [3, .22], [4, .12], [5, .06]].forEach(([k, a]) => {
    const o = ctx.createOscillator(), pg = ctx.createGain(); o.frequency.value = f * k * (1 + .0003 * k * k);
    pg.gain.setValueAtTime(a, t); pg.gain.exponentialRampToValueAtTime(.0001, t + dur / Math.pow(k, .7));
    o.connect(pg).connect(lp); o.start(t); o.stop(t + dur + .05);
  });
}
function flute(t, m, dur, vel, bus) {
  const f = mtof(m), g = ctx.createGain(), o = ctx.createOscillator(), o2 = ctx.createOscillator(), g2 = ctx.createGain();
  const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 5.3; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * .007, t + Math.min(.35, dur));
  lfo.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency);
  o.type = 'sine'; o.frequency.value = f; o2.type = 'triangle'; o2.frequency.value = f * 2; g2.gain.value = .1;
  const end = t + Math.max(.08, dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + .045); g.gain.setTargetAtTime(vel * .82, t + .05, .12);
  g.gain.setValueAtTime(vel * .82, end - .03); g.gain.linearRampToValueAtTime(0, end + .09);
  o.connect(g); o2.connect(g2).connect(g); g.connect(bus);
  // the breath: a little noise tuned to the note, a chiff at the start
  const n = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), ng = ctx.createGain();
  n.buffer = noise(); bp.type = 'bandpass'; bp.frequency.value = f * 2; bp.Q.value = 6;
  ng.gain.setValueAtTime(0, t); ng.gain.linearRampToValueAtTime(vel * .5, t + .02); ng.gain.setTargetAtTime(vel * .1, t + .03, .05); ng.gain.linearRampToValueAtTime(0, end + .09);
  n.connect(bp).connect(ng).connect(bus);
  for (const x of [o, o2, lfo]) {x.start(t); x.stop(end + .12)} n.start(t, Math.random()); n.stop(end + .12);
}
function pluck(t, m, vel, bus = fxBus, dec = .35) {
  const f = mtof(m), o = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
  o.type = 'triangle'; o.frequency.value = f; lp.type = 'lowpass'; lp.Q.value = 2;
  lp.frequency.setValueAtTime(f * 9, t); lp.frequency.exponentialRampToValueAtTime(f * 1.4, t + .14);
  env(g, t, .003, vel, dec); o.connect(lp).connect(g).connect(bus); o.start(t); o.stop(t + dec + .05);
}
function celesta(t, m, vel, dec = 1.1, bus = fxBus) {
  const f = mtof(m), g = ctx.createGain(); env(g, t, .002, vel, dec); g.connect(bus);
  for (const [k, a] of [[1, 1], [4, .28], [2.01, .12]]) {
    const o = ctx.createOscillator(), pg = ctx.createGain(); o.frequency.value = f * k; pg.gain.setValueAtTime(a, t);
    if (k > 1) pg.gain.exponentialRampToValueAtTime(.0001, t + dec * .35);
    o.connect(pg).connect(g); o.start(t); o.stop(t + dec + .05);
  }
}
function timpani(t, m, vel) {
  const f = mtof(m), o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.setValueAtTime(f * 1.18, t); o.frequency.exponentialRampToValueAtTime(f, t + .07);
  env(g, t, .004, vel, 1.3); o.connect(g).connect(fxBus); o.start(t); o.stop(t + 1.4);
  hiss(t, 'lowpass', 380, .8, vel * .7, .16);
}
function hiss(t, kind, f, q, vel, dec) {
  const n = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
  n.buffer = noise(); fl.type = kind; fl.frequency.value = f; fl.Q.value = q; env(g, t, .002, vel, dec);
  n.connect(fl).connect(g).connect(fxBus); n.start(t, Math.random()); n.stop(t + dec + .05);
}
function woosh(t, f0, f1, dur, vel) {
  const n = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
  n.buffer = noise(); bp.type = 'bandpass'; bp.Q.value = 1.3;
  bp.frequency.setValueAtTime(f0, t); bp.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + dur * .45); g.gain.linearRampToValueAtTime(0, t + dur);
  n.connect(bp).connect(g).connect(fxBus); n.start(t, Math.random() * .5); n.stop(t + dur + .05);
}

// ---- what the game calls -----------------------------------------------------------------------------------------
const go = () => sfxOn && wake() && ctx.state !== 'closed';
const now = () => ctx.currentTime + .005;
export function setScene(s) {scene = s}
// a finger on a piece
export function pick() {if (!go()) return; const c = chordAt(now()), ts = tones(c, 72, 84); pluck(now(), ts[Math.random() * ts.length | 0], .32)}
// into the hand, then the felt under it as it moves
export function hold() {
  if (!go()) return; const t = now(); woosh(t, 500, 2600, .32, .22);
  const c = chordAt(t); flute(t + .05, tones(c, 79, 91)[0], .18, .06, fxBus);
  slideStart();
}
function slideStart() {
  if (shh) return;
  const n = ctx.createBufferSource(), hp = ctx.createBiquadFilter(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
  n.buffer = noise(); n.loop = true; hp.type = 'highpass'; hp.frequency.value = 1800; bp.type = 'bandpass'; bp.frequency.value = 4200; bp.Q.value = .6;
  g.gain.value = 0; n.connect(hp).connect(bp).connect(g).connect(fxBus); n.start(); shh = {n, g, bp};
}
export function slide(speed) {   // px per ms of the finger
  if (!shh || !ctx) return; const v = Math.min(1, speed / 1.6);
  shh.g.gain.setTargetAtTime(v * .16, ctx.currentTime, .05); shh.bp.frequency.setTargetAtTime(2600 + 3200 * v, ctx.currentTime, .08);
}
export function slideEnd() {
  if (!shh || !ctx) return; const s = shh; shh = null; s.g.gain.setTargetAtTime(0, ctx.currentTime, .06); s.n.stop(ctx.currentTime + .4);
}
// a short brush for a piece sliding by itself (a tap move, black's move, a push)
export function brush(dur = .25) {if (!go()) return; woosh(now(), 3800, 2400, dur, .09)}
// set down: ba-dam on the beat
export function down(black = false, delay = 0) {
  if (!go()) return; const t = grid(1, delay), c = chordAt(t);
  if (black) {const lo = tones(c, 36, 50); pluck(t, lo[0], .5, fxBus, .5); piano(t + S16, lo[1] ?? lo[0] + 7, .32, 1, fxBus)}
  else {const mid = tones(c, 55, 72); pluck(t, mid[0], .42); piano(t + S16, mid[2] ?? mid[1], .34, 1.2, fxBus)}
  hiss(t, 'bandpass', 900, 1.5, .14, .05);
}
// knocked off the board: tukutootoo, woosh
export function kick(delay = 0) {
  if (!go()) return; const t = now() + delay, c = chordAt(t), hi = tones(c, 79, 98).reverse(), d = S16 / 2;
  for (let i = 0; i < 4; i++) flute(t + i * d, hi[i] ?? hi[0] - 12, d * .7, .14, fxBus);
  woosh(t + 4 * d, 3200, 260, .5, .2);
}
// a block bursting up: the timpani, with a roll into it
export function rise() {
  if (!go()) return; const t = now(), c = chordAt(t), r = tones(c, 36, 47)[0];
  for (let i = 0; i < 3; i++) timpani(t + i * .045, r, .12 + i * .06); timpani(t + .14, r, .6);
}
// the pawn spinning into the red queen: bilibilibiluu, timed to the spin (its height at swap seconds)
export function promote(swap = 1) {
  if (!go()) return; const t = grid(), c = chordAt(t), run = tones(c, 60, 96), d = Math.max(.035, (swap * .7) / run.length);
  run.forEach((m, i) => piano(t + i * d, m, .14 + .14 * i / run.length, .7, fxBus));
  const top = run[run.length - 1], tr = t + run.length * d;
  for (let i = 0; i < 8; i++) piano(tr + i * .05, i % 2 ? top + 2 : top, .12, .3, fxBus);
  celesta(tr + .4, top + 12, .2, 1.6); piano(tr + .4, top, .24, 2.2, fxBus);
}
// the red square: Tinkerbell's sparkle, then ta-ta-ta TAAA on G, and the piece goes home to its first bar
export function fanfare() {
  if (!go()) return; const t = now(), sp = [79, 81, 83, 86, 88, 91, 93, 95, 98, 100, 103];
  for (let i = 0; i < 16; i++) celesta(t + i * .042 + Math.random() * .012, sp[Math.min(sp.length - 1, (i * .7 + Math.random() * 3) | 0)], .1 + .05 * Math.random(), .9);
  let b = grid(2); while (b < t + .5) b += S16 * 2; const d = S16;
  for (let i = 0; i < 3; i++) {flute(b + i * d, 86, d * .7, .26, fxBus); piano(b + i * d, 74, .16, .4, fxBus)}
  const T = b + 3 * d; flute(T, 91, S16 * 10, .28, fxBus);
  for (const [i, m] of [31, 43, 50, 55, 59, 62, 67, 71].entries()) piano(T + i * .012, m, .1, 3, fxBus);   // rolled, not struck
  timpani(T, 43, .5); celesta(T + .02, 98, .2, 2);
  jump = 0;   // the piece starts over from its top at the next bar
}
// no way on: the flute sighs down
export function resign() {
  if (!go()) return; const t = now();
  [[71, .22], [70, .22], [69, .22], [68, .7]].reduce((s, [m, l]) => (flute(s, m, l, .16, fxBus), s + l + .04), t);
}
// the pieces floating in to set up: a harp up the chord
export function gather() {if (!go()) return; const t = now(), run = tones(chordAt(t), 55, 84); run.forEach((m, i) => pluck(t + i * .045, m, .2, fxBus, .6))}
export function undo() {if (!go()) return; const t = now(), ts = tones(chordAt(t), 64, 79).reverse(); woosh(t, 2600, 500, .3, .14); pluck(t + .05, ts[0], .26); pluck(t + .12, ts[2] ?? ts[1], .26)}
export function eva() {if (!go()) return; const t = now(), ts = tones(chordAt(t), 72, 96); ts.slice(0, 6).forEach((m, i) => celesta(t + i * .05, m, .1, .8))}
export function fly() {if (!go()) return; woosh(now(), 380, 1500, .55, .16)}
// the keys: up to open or turn on, down to close or turn off
export function key(kind = 'tap') {
  if (!go()) return; const t = now(), ts = tones(chordAt(t), 72, 88);
  const seq = {open: [0, 1, 2], close: [2, 1, 0], on: [1, 3], off: [3, 1], tap: [1], lang: [0, 2, 4, 3]}[kind] || [1];
  seq.forEach((i, k) => celesta(t + k * .06, ts[i] ?? ts[0], .13, .7));
}
// the reset slider's notches, a step up the chord each, and its slam
export function notch(i) {if (!go()) return; const ts = tones(chordAt(now()), 60, 84); pluck(now(), ts[Math.min(ts.length - 1, i * 2)], .26)}
export function slam() {if (!go()) return; const t = now(), c = chordAt(t); timpani(t, tones(c, 36, 47)[0], .5); for (const m of tones(c, 55, 72).slice(0, 4)) piano(t, m, .14, 1.4, fxBus)}
