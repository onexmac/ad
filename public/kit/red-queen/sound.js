// Red Queen's music and sounds (Marcos, 18 Dec: "a beatbox of sort but for classic music, happier like the cubes,
// flute, piano, and the board should sound like they are part of the same song ... The game has to feel like you are
// making a symphony"). Nothing is recorded: every note is made here with Web Audio, as The Cubes' are.
//
// Second pass (Marcos, 18 Dec: "the notes a piece makes has to change a bit the pitch but same instrument in a rhythmic
// way when you move a piece ... then it calms down if the user doesn't move anything, if they keep moving the app tries
// to make the song work with it, swoosh also has to be more melodic ... it has to be adaptive"): the conductor below.
//
// One clock for everything. A little piece in G major for flute and piano (an allegretto, A A' B A', 32 bars, round and
// round) runs on it; every sound the board makes is drawn from the chord of the bar it falls in, and the ones that land
// (a piece set down, the fanfare) land on the next sixteenth, so a game is a line played over the piece:
//   pick        a finger on a piece: a plucked string, a note of the chord, at once
//   woosh       the piece lifted into the hand: three pitched shushes up the chord
//   shhh        while it moves over the board: a shush on each beat, walking the chord, up as it rises up the board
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
export const bench = () => ({E: +E.toFixed(2), Ev: +Ev.toFixed(2), bpm: Math.round(bpm), w: voice.w.m, b: voice.b.m, i: voice.w.i});   // for the bench

const LEVEL = {music: .30, fx: .85, verb: .22};
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

// ---- the conductor -------------------------------------------------------------------------------------------------
// Energy: every move lifts it, and it sinks back on its own (a ~6 s fall) toward a floor, the box's lower than a
// puzzle's. The piece is played from it: calm, a held chord and the tune's long notes; awake, the Alberti eighths;
// busy, sixteenths, a pizzicato answer, a shaker and the celesta doubling the tune. The tempo leans with it, 100 to 120.
let E = 0, Ev = 0, bpm = 104, S16 = 60 / bpm / 4, last = 0;
const floor = () => scene === 'play' ? .12 : 0;
const bump = x => {E = Math.min(1, E + x)};
// The lead: the moves are a melody. White's voice walks a phrase over the chord sounding (a rising sequence that falls
// back, eight moves to a cadence), the same instrument every time, the pitch one step on; black's answers it an octave
// and a half down. Left alone a few seconds, a voice goes home and the next move starts a new phrase. While a voice
// speaks the tune steps back, so the move takes the tune's place in the piece instead of landing on top of it.
const GM = [7, 9, 11, 0, 2, 4, 6], inKey = m => GM.includes(((m % 12) + 12) % 12);
const walk = (m, n) => {const d = Math.sign(n); for (let k = 0; k < Math.abs(n);) {m += d; if (inKey(m)) k++} return m};
const CONTOUR = [2, 1, -1, 2, 1, 2, -3, -1];
const voice = {w: {home: 74, lo: 67, hi: 88, m: 74, i: 0, t: -9, hist: []}, b: {home: 55, lo: 48, hi: 64, m: 55, i: 0, t: -9, hist: []}};
let duck0 = 0, duck1 = 0;
const nearest = (c, m, lo, hi) => tones(c, lo, hi).reduce((a, b) => Math.abs(b - m) < Math.abs(a - m) ? b : a);
function next(v, t) {
  if (t - v.t > 5) {v.m = v.home; v.i = 0; v.hist.length = 0}
  let m = walk(v.m, CONTOUR[v.i % CONTOUR.length]);
  if (m > v.hi) m = walk(m, -5); if (m < v.lo) m = walk(m, 5);
  const c = chordAt(t);
  // the eighth move of a phrase closes it on the chord's root, the others on the chord tone nearest the step
  return v.i % 8 === 7 ? nearest([c[0]], m, v.lo, v.hi) : nearest(c, m, v.lo, v.hi);
}
// the drag: while a piece is in the hand its shushes walk the chord, up as it rises up the board, on the beat
const drag = {on: false, v: 0, dir: 0, m: 83};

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
let stepT = 0, step = 0, bar = 0, prev = 0, barT = 0, jump = -1, scene = 'home';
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
      stepT = last = ctx.currentTime + .08; step = 0; barT = stepT;
      timer = setInterval(pump, 25);
    }
    if (ctx.state === 'suspended') ctx.resume();
  } catch {return null}
  return ctx;
}
for (const ev of ['pointerdown', 'touchend', 'keydown']) addEventListener(ev, () => wake(), {capture: true, passive: true});
document.addEventListener('visibilitychange', () => {
  if (!ctx) return;
  if (document.hidden) ctx.suspend(); else {ctx.resume(); if (stepT < ctx.currentTime) {const k = Math.ceil((ctx.currentTime + .05 - stepT) / S16); step += k; stepT += k * S16; last = ctx.currentTime}}
});
const noise = () => {
  if (nbuf) return nbuf;
  nbuf = ctx.createBuffer(1, ctx.sampleRate * 1.5 | 0, ctx.sampleRate); const d = nbuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return nbuf;
};
// the next sixteenth (or eighth, div 2) from now, counted on the clock as it stands: where a sound that lands is put
function grid(div = 1, from = 0) {
  const x = ctx.currentTime + from + .012; if (!musOn) return x;
  let k = Math.ceil((x - stepT) / S16); while ((((step + k) % div) + div) % div) k++;
  return stepT + k * S16;
}
// the chord sounding at a time: the bar the score is on, the one before it, or the one it goes to next
const chordAt = t => CH[FORM[t < barT ? prev : t >= barT + 16 * S16 ? (jump >= 0 ? jump : bar + 1) % FORM.length : bar].c];
// a chord's tones from low to high, each pitch class taken in every octave from lo to hi
const tones = (c, lo, hi) => {const pcs = c.map(m => m % 12), r = []; for (let m = lo; m <= hi; m++) if (pcs.includes(m % 12)) r.push(m); return r};

// the score, read a little ahead of the clock; the energy and the tempo move here too
function pump() {
  if (!ctx || ctx.state !== 'running') return;
  const now = ctx.currentTime, dt = Math.min(.25, Math.max(0, now - last)); last = now;
  const f = floor(); E = f + (E - f) * Math.exp(-dt / 6); Ev += (E - Ev) * (1 - Math.exp(-dt / .7));
  const want = 100 + 20 * Ev; bpm += (want - bpm) * (1 - Math.exp(-dt / 2.5)); S16 = 60 / bpm / 4;
  while (stepT < now + .12) {
    const s = step % 16;
    if (s === 0 && step > 0) {prev = bar; bar = jump >= 0 ? jump % FORM.length : (bar + 1) % FORM.length; jump = -1; barT = stepT}
    if (musOn) play(FORM[bar], s, stepT);
    if (drag.on && sfxOn) shushStep(s, stepT);
    step++; stepT += S16;
  }
}
function play(b, s, t) {
  const c = CH[b.c], r = c[0] % 12, root = 43 + ((r - 43 % 12 + 12) % 12), lv = .6 + .4 * Ev;   // root between G2 and F#3
  const lh = tones(c, root, root + 16), fig = [lh[0], lh[2] ?? lh[1], lh[1], lh[2] ?? lh[1]];
  if (s === 0) piano(t, root - 12 < 31 ? root : root - 12, .22 * lv, 1.8, musBus);
  if (Ev < .25) {
    // calm: the chord held, rolled softly on the bar and again at its middle
    if (s === 0 || s === 8) lh.slice(0, 3).forEach((m, i) => piano(t + i * .03, m, (s ? .05 : .07) * lv, 2.4, musBus));
  } else {
    // awake: the Alberti figure in eighths; busy: in sixteenths, the off ones lighter
    if (s % 2 === 0) piano(t, fig[(s / 2) % 4], (s === 0 ? .14 : .1) * lv, .9, musBus);
    else if (Ev > .55) piano(t, fig[((s - 1) / 2 + 1) % 4], .055 * lv, .5, musBus);
  }
  if (Ev > .55) {
    // the pizzicato's answer on two and four, and a shaker on the eighths
    if (s === 4 || s === 12) pluck(t, tones(c, 62, 74)[s === 4 ? 1 : 2] ?? c[0] + 24, .1 * lv, musBus, .3);
    if (s % 2 === 0) hiss(t, 'highpass', 7000, .7, (s % 4 ? .018 : .03) * Ev, .05, musBus);
  }
  // the right hand: the tune, the flute's in a puzzle, the piano's in the box; calm keeps only its long notes and the
  // beats, and it steps back while a voice is speaking
  const n = b.on.get(s);
  if (n) {
    const [m, l] = n;
    if (Ev < .2 && l < 4 && s % 4) return;
    const vel = .2 * lv * (t > duck0 && t < duck1 ? .3 : 1);
    if (scene === 'home') piano(t, m - 12, vel, Math.max(.6, l * S16 * 1.6), musBus);
    else flute(t, m, l * S16 * .96, vel, musBus);
    if (Ev > .8) celesta(t, m + 12, .045, .6, musBus);
  }
}
function shushStep(s, t) {
  if (drag.v < .1 || (Ev < .5 && s % 2)) return;
  const c = chordAt(t), d = drag.dir > 0 || (drag.dir === 0 && drag.v > .5) ? 1 : drag.dir < 0 ? -1 : (Math.random() < .5 ? -1 : 1);
  let m = walk(drag.m, d); if (m > 96) m = walk(m, -4); if (m < 76) m = walk(m, 4);
  drag.m = nearest(c, m, 76, 96); shush(t, drag.m, .05 + .12 * drag.v, .12 + .08 * (1 - drag.v));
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
function hiss(t, kind, f, q, vel, dec, bus = fxBus) {
  const n = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
  n.buffer = noise(); fl.type = kind; fl.frequency.value = f; fl.Q.value = q; env(g, t, .002, vel, dec);
  n.connect(fl).connect(g).connect(bus); n.start(t, Math.random()); n.stop(t + dec + .05);
}
function woosh(t, f0, f1, dur, vel) {
  const n = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
  n.buffer = noise(); bp.type = 'bandpass'; bp.Q.value = 1.3;
  bp.frequency.setValueAtTime(f0, t); bp.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + dur * .45); g.gain.linearRampToValueAtTime(0, t + dur);
  n.connect(bp).connect(g).connect(fxBus); n.start(t, Math.random() * .5); n.stop(t + dur + .05);
}

// a shush with a note in it: breath through a narrow band at the pitch and its octave, a whistle more than a hiss
function shush(t, m, vel, dec, bus = fxBus) {
  const f = mtof(m), n = ctx.createBufferSource(), b1 = ctx.createBiquadFilter(), b2 = ctx.createBiquadFilter(), g = ctx.createGain(), g2 = ctx.createGain();
  n.buffer = noise(); b1.type = b2.type = 'bandpass'; b1.frequency.value = f; b1.Q.value = 14; b2.frequency.value = f * 2; b2.Q.value = 9; g2.gain.value = .5;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel * 5, t + .014); g.gain.exponentialRampToValueAtTime(.0001, t + .014 + dec);
  n.connect(b1).connect(g); n.connect(b2).connect(g2).connect(g); g.connect(bus);
  n.start(t, Math.random()); n.stop(t + dec + .05);
}
// a run of shushes along the chord: up or down, n of them, d apart
function shushRun(t, from, n, dir, d, vel, dec = .14) {
  let m = from; for (let i = 0; i < n; i++) {const c = chordAt(t + i * d); m = i ? nearest(c, walk(m, dir * 2), 60, 100) : m; shush(t + i * d, m, vel * (1 - i * .08), dec)}
  return m;
}

// ---- what the game calls -----------------------------------------------------------------------------------------
const go = () => sfxOn && wake() && ctx.state !== 'closed';
const now = () => ctx.currentTime + .005;
export function setScene(s) {scene = s}
// a finger on a piece: the voice's lead-in, a step from its last note toward its next, on the next sixteenth
export function pick() {
  if (!go()) return; const v = voice.w, t = grid(), m = walk(v.m, Math.sign(CONTOUR[v.i % CONTOUR.length]) || 1);
  pluck(t, Math.min(v.hi, Math.max(v.lo, m)), .2 + .08 * Ev); bump(.04);
}
// into the hand: three shushes up the chord, a breath of flute on the last, and the drag's stream starts from there
export function hold() {
  if (!go()) return; const t = grid(), c = chordAt(t), a = nearest(c, voice.w.m + 2, 72, 90);
  drag.m = shushRun(t, a, 3, 1, S16 / 2, .14); flute(t + S16, drag.m, .16, .05, fxBus);
  drag.on = true; drag.v = 0; drag.dir = 0; bump(.04);
}
export function slide(speed, dir = 0) {   // px per ms of the finger; dir +1 up the board, -1 down
  const v = Math.min(1, speed / 1.4); drag.v += (v - drag.v) * .35; if (dir) drag.dir = dir;
}
export function slideEnd() {drag.on = false; drag.v = 0}
// a piece sliding by itself (a tap move, black's move, a push): two quick shushes down the chord
export function brush(dur = .25) {if (!go()) return; shushRun(now(), nearest(chordAt(now()), drag.m, 76, 93), dur > .3 ? 3 : 2, -1, Math.min(.09, dur / 3), .1)}
// set down: ba-dam, the voice's next note. "ba" a step above it, light; "dam" the note itself, struck, on the beat,
// with its octave plucked for the brighter tone of the move. Busy, a third note answers. Black's voice is lower and
// darker, the same instrument.
export function down(black = false, delay = 0) {
  if (!go()) return; const v = voice[black ? 'b' : 'w'], t = grid(Ev > .55 ? 1 : 2, delay), m = next(v, t + S16), acc = .8 + .4 * Ev;
  pluck(t, walk(m, 1), (black ? .22 : .2) * acc, fxBus, .25);
  piano(t + S16, m, (black ? .3 : .32) * acc, black ? 1.1 : 1.5, fxBus);
  if (!black) pluck(t + S16, m + 12, .14 * acc, fxBus, .5);
  if (v.i % 8 === 7) piano(t + S16, m - 12, .2 * acc, 2, fxBus);   // the cadence, with its octave below
  else if (Ev > .6) pluck(t + 3 * S16, nearest(chordAt(t + 3 * S16), walk(m, 2), v.lo, v.hi + 5), .12, fxBus, .3);
  hiss(t + S16, 'bandpass', 900, 1.5, .1, .05);
  duck0 = t - S16; duck1 = t + 5 * S16; v.hist.push(v.m); v.m = m; v.i++; v.t = t + S16; bump(black ? .08 : .14);
}
// a piece let go where it was: no step for the voice, its note again, softly
export function back() {if (!go()) return; const t = grid(); pluck(t, voice.w.m, .16, fxBus, .4); hiss(t, 'bandpass', 900, 1.5, .07, .05)}
// knocked off the board: tukutootoo from above the voice, down the scale, then its shushes falling away
export function kick(delay = 0) {
  if (!go()) return; const t = grid(1, delay), d = S16 / 2; let m = nearest(chordAt(t), voice.w.m + 12, 79, 98);
  for (let i = 0; i < 4; i++) {flute(t + i * d, m, d * .7, .14, fxBus); m = walk(m, i === 1 ? -2 : -1)}
  shushRun(t + 4 * d, m, 4, -1, d, .12, .16); bump(.2);
}
// a block bursting up: the timpani, with a roll into it
export function rise() {
  if (!go()) return; const t = grid(), c = chordAt(t), r = tones(c, 36, 47)[0];
  for (let i = 0; i < 3; i++) timpani(t + i * .045, r, .12 + i * .06); timpani(t + .14, r, .6); bump(.12);
}
// the pawn spinning into the red queen: bilibilibiluu, timed to the spin (its height at swap seconds)
export function promote(swap = 1) {
  if (!go()) return; const t = grid(), c = chordAt(t), run = tones(c, 60, 96), d = Math.max(.035, (swap * .7) / run.length);
  run.forEach((m, i) => piano(t + i * d, m, .14 + .14 * i / run.length, .7, fxBus));
  const top = run[run.length - 1], tr = t + run.length * d;
  for (let i = 0; i < 8; i++) piano(tr + i * .05, i % 2 ? top + 2 : top, .12, .3, fxBus);
  celesta(tr + .4, top + 12, .2, 1.6); piano(tr + .4, top, .24, 2.2, fxBus);
  duck0 = t; duck1 = tr + 1; bump(.3);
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
  duck0 = t; duck1 = T + S16 * 12; jump = 0; E = 1;   // the piece starts over from its top at the next bar, full
  for (const v of Object.values(voice)) {v.m = v.home; v.i = 0; v.hist.length = 0}
}
// no way on: the flute sighs down, and the piece goes quiet with it
export function resign() {
  if (!go()) return; const t = now(); E = Math.min(E, .05);
  [[71, .22], [70, .22], [69, .22], [68, .7]].reduce((s, [m, l]) => (flute(s, m, l, .16, fxBus), s + l + .04), t);
  duck0 = t; duck1 = t + 1.6;
}
// the pieces floating in to set up: a harp up the chord
export function gather() {
  if (!go()) return; const t = grid(), run = tones(chordAt(t), 55, 84); run.forEach((m, i) => pluck(t + i * .045, m, .2, fxBus, .6));
  for (const v of Object.values(voice)) {v.m = v.home; v.i = 0; v.hist.length = 0}
}
// a move taken back: the voice steps back to the note it had, its shushes going down
export function undo() {
  if (!go()) return; const t = grid(), v = voice.w, was = v.m; v.m = v.hist.pop() ?? v.home; v.i = Math.max(0, v.i - 1);
  shushRun(t, nearest(chordAt(t), was + 12, 76, 96), 3, -1, S16 / 2, .1); pluck(t + S16 * 1.5, was, .18); pluck(t + S16 * 2.5, v.m, .24);
}
export function eva() {if (!go()) return; const t = grid(), ts = tones(chordAt(t), 72, 96); ts.slice(0, 6).forEach((m, i) => celesta(t + i * .05, m, .1, .8)); bump(.05)}
export function fly() {if (!go()) return; const t = now(); shushRun(t, nearest(chordAt(t), 72, 67, 80), 5, 1, .07, .11, .2); bump(.06)}
// the keys: a note or two of the chord on the next sixteenth, up to open or turn on, down to close or turn off
export function key(kind = 'tap') {
  if (!go()) return; const t = grid(), ts = tones(chordAt(t), 72, 88);
  const seq = {open: [0, 1, 2], close: [2, 1, 0], on: [1, 3], off: [3, 1], tap: [1], lang: [0, 2, 4, 3]}[kind] || [1];
  seq.forEach((i, k) => celesta(t + k * S16 / 2, ts[i] ?? ts[0], .13, .7)); bump(.02);
}
// the reset slider's notches, a step up the chord each, and its slam
export function notch(i) {if (!go()) return; const ts = tones(chordAt(now()), 60, 84); pluck(now(), ts[Math.min(ts.length - 1, i * 2)], .26)}
export function slam() {
  if (!go()) return; const t = grid(), c = chordAt(t); timpani(t, tones(c, 36, 47)[0], .5);
  for (const m of tones(c, 55, 72).slice(0, 4)) piano(t, m, .14, 1.4, fxBus);
  for (const v of Object.values(voice)) {v.m = v.home; v.i = 0; v.hist.length = 0}
}
