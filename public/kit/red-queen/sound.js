// Red Queen's music and sounds (Marcos, 17 Dec: "a beatbox of sort but for classic music, happier like the cubes,
// flute, piano, and the board should sound like they are part of the same song ... The game has to feel like you are
// making a symphony"). Nothing is recorded: every note is made here with Web Audio, as The Cubes' are.
//
// Second pass (Marcos, 17 Dec: "the notes a piece makes has to change a bit the pitch but same instrument in a rhythmic
// way when you move a piece ... then it calms down if the user doesn't move anything, if they keep moving the app tries
// to make the song work with it, swoosh also has to be more melodic ... it has to be adaptive"): the conductor below.
// Third (Marcos, 17 Dec: "after a piece sounds that instrument doesn't [go] down again trying to make a melody? Also each
// puzzle tries to make its own song, slightly different flutes and blips, and pianos"): a move's note carries on down
// the scale on the beat until the next move, and every puzzle has its own song, made from the box's by a seed.
// Fourth (Marcos, 18 Dec: "Slower tempo the songs, too upbeat. And let's redo it with your new learnings, step move should
// be a jingle that can jump into it if player moves fast, know that the melody has to work with black pieces immediate
// reply"): one line of notes that both sides write into, below; the songs an andante.
//
// One clock for everything. A little allegretto for flute and piano (32 bars, round and round) runs on it; every sound
// the board makes is drawn from the chord of the bar it falls in and lands on the beat, so a game is a line played over
// the piece:
//   pick        a finger on a piece: the move's voice, softly, a step toward its next note
//   woosh       the piece lifted into the hand: three pitched shushes up the chord
//   shhh        while it moves over the board: a shush on each beat, walking the chord, up as it rises up the board
//   badam       set down: the voice's next note, then the line it starts, stepping down the scale until the next move
//   tukutootoo  a piece knocked off the board: four flute notes falling, and its shushes away
//   bilibilibiluu  the pawn spinning into the red queen: the piano running up the chord, a trill, a held top note
//   fanfare     the red square reached: celesta sparkle (Tinkerbell), then flute and piano: ta-ta-ta TAAA, home
//   and the keys: each a note or two of the chord, up to open, down to close
// In the box the piano carries the box's tune; in a puzzle the flute carries that puzzle's. Sound (the board and keys)
// and Music (the piece) are two switches, remembered. iOS opens sound only from a touch and follows the silent switch.
const P = k => {try {return localStorage.getItem(k) !== 'off'} catch {return true}};
const KS = 'red-queen-sound', KM = 'red-queen-music';
let sfxOn = P(KS), musOn = P(KM);
export const soundOn = () => sfxOn, musicOn = () => musOn;
export function setSound(v) {sfxOn = v; try {localStorage.setItem(KS, v ? 'on' : 'off')} catch {} if (v) wake()}
export function setMusic(v) {musOn = v; try {localStorage.setItem(KM, v ? 'on' : 'off')} catch {} if (wake()) musBus.gain.setTargetAtTime(v ? LEVEL.music : 0, ctx.currentTime, .3)}
export const bench = () => ({E: +E.toFixed(2), Ev: +Ev.toFixed(2), bpm: Math.round(bpm), song: songId, key: song.key, lh: song.lh, w: voice.w.m + song.key, i: voice.w.i, line: line.length, notes: heard.splice(0), away, tense, queen, chord: ctx ? chordAt(ctx.currentTime) : null});   // for the bench

const LEVEL = {music: .30, fx: .85, verb: .22};
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
const tones = (c, lo, hi) => {const pcs = c.map(m => ((m % 12) + 12) % 12), r = []; for (let m = lo; m <= hi; m++) if (pcs.includes(m % 12)) r.push(m); return r};
const nearest = (c, m, lo, hi) => {const ts = tones(c, lo, hi); return ts.length ? ts.reduce((a, b) => Math.abs(b - m) < Math.abs(a - m) ? b : a) : m};

// ---- the songs -----------------------------------------------------------------------------------------------------
// Written in G; a song is played in its own key, so everything here is moved by song.key when it sounds.
const CH = {G: [43, 47, 50], Em: [40, 43, 47], C: [48, 52, 55], D: [50, 54, 57], Am: [45, 48, 52], D7: [50, 54, 57, 60], Bm: [47, 50, 54]};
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
// three more pieces in the same hand, so the puzzles have four times the tunes to draw from (Marcos, 18 Dec: "Let's
// quadruple the pool it can choose from"): a minuet's dotted steps, a gavotte's repeated notes and rests, and a
// barcarolle's long rocking notes. Each, like the first, has its opening (A, ending open on D), its close (A2, home on
// G) and its middle (B, ending on D7).
const M = {
  A: [['G', [[79, 6], [78, 2], [76, 4], [74, 4]]], ['C', [[72, 6], [74, 2], [76, 4], [79, 4]]], ['Am', [[81, 6], [79, 2], [76, 4], [72, 4]]], ['D', [[74, 4], [78, 4], [81, 8]]],
      ['G', [[83, 6], [81, 2], [79, 4], [74, 4]]], ['Em', [[76, 6], [78, 2], [79, 4], [71, 4]]], ['Am', [[72, 4], [76, 4], [74, 4], [72, 4]]], ['D', [[69, 4], [74, 4], [78, 8]]]],
  end: [['D', [[78, 4], [81, 4], [76, 4], [72, 4]]], ['G', [[71, 6], [74, 2], [79, 8]]]],
  B: [['Em', [[71, 2], [74, 2], [76, 2], [79, 2], [78, 2], [76, 2], [74, 2], [71, 2]]], ['Am', [[72, 2], [76, 2], [81, 2], [79, 2], [76, 4], [72, 4]]], ['D', [[74, 2], [78, 2], [81, 2], [78, 2], [74, 8]]], ['G', [[79, 4], [74, 4], [71, 8]]],
      ['C', [[76, 2], [79, 2], [84, 2], [83, 2], [81, 4], [79, 4]]], ['Bm', [[78, 4], [74, 4], [71, 4], [74, 4]]], ['Am', [[72, 4], [76, 4], [81, 4], [79, 4]]], ['D7', [[78, 4], [76, 4], [74, 4], [72, 4]]]],
};
const Gv = {
  A: [['G', [[0, 4], [74, 2], [74, 2], [79, 4], [74, 4]]], ['C', [[76, 2], [76, 2], [79, 4], [72, 4], [76, 4]]], ['G', [[74, 2], [76, 2], [74, 2], [71, 2], [67, 4], [71, 4]]], ['D', [[69, 4], [74, 2], [78, 2], [81, 8]]],
      ['Em', [[79, 2], [79, 2], [83, 4], [79, 4], [76, 4]]], ['Am', [[76, 2], [72, 2], [76, 2], [81, 2], [79, 4], [76, 4]]], ['C', [[72, 4], [79, 4], [76, 4], [74, 4]]], ['D', [[78, 4], [74, 4], [69, 8]]]],
  end: [['D', [[74, 2], [78, 2], [81, 2], [78, 2], [72, 4], [78, 4]]], ['G', [[79, 4], [71, 4], [67, 8]]]],
  B: [['Am', [[81, 4], [0, 2], [81, 2], [84, 4], [81, 4]]], ['Em', [[79, 4], [0, 2], [79, 2], [83, 4], [79, 4]]], ['C', [[76, 2], [79, 2], [84, 4], [83, 2], [81, 2], [79, 4]]], ['G', [[79, 4], [74, 4], [71, 4], [0, 4]]],
      ['Am', [[72, 4], [76, 4], [81, 4], [76, 4]]], ['D', [[78, 2], [81, 2], [78, 2], [74, 2], [78, 8]]], ['Em', [[79, 4], [76, 4], [71, 4], [76, 4]]], ['D7', [[74, 2], [72, 2], [71, 2], [72, 2], [74, 2], [78, 2], [81, 4]]]],
};
const Ba = {
  A: [['G', [[71, 6], [74, 2], [79, 6], [78, 2]]], ['Em', [[76, 6], [71, 2], [79, 8]]], ['C', [[76, 6], [79, 2], [84, 6], [83, 2]]], ['D', [[81, 8], [78, 8]]],
      ['G', [[79, 6], [78, 2], [76, 6], [74, 2]]], ['Bm', [[74, 6], [71, 2], [78, 8]]], ['C', [[76, 6], [72, 2], [79, 6], [76, 2]]], ['D', [[74, 16]]]],
  end: [['Am', [[72, 6], [76, 2], [81, 6], [78, 2]]], ['G', [[79, 16]]]],
  B: [['C', [[84, 6], [83, 2], [81, 6], [79, 2]]], ['G', [[79, 6], [78, 2], [74, 8]]], ['Am', [[76, 6], [79, 2], [81, 6], [76, 2]]], ['Em', [[79, 8], [71, 8]]],
      ['C', [[72, 6], [76, 2], [79, 6], [84, 2]]], ['D', [[81, 6], [78, 2], [74, 8]]], ['Em', [[76, 6], [79, 2], [83, 6], [81, 2]]], ['D7', [[78, 8], [72, 8]]]],
};
// the scale, and a step along it
const GM = [7, 9, 11, 0, 2, 4, 6];
const inKey = (m, key = song.key) => GM.includes((((m - key) % 12) + 12) % 12);
const walk = (m, n, key) => {const d = Math.sign(n); for (let k = 0; k < Math.abs(n);) {m += d; if (inKey(m, key)) k++} return m};
// new sections from the box's: a tune turned over (mirrored, read backwards, moved up the scale) and laid on another
// run of chords, its notes on the beat pulled to the new chord, the others to the scale; all of them end at home
const PROG = {
  P2: ['G', 'C', 'G', 'D', 'Em', 'C', 'D', 'G'],
  P4: ['C', 'D', 'G', 'Em', 'Am', 'D', 'G', 'G'],
  P5: ['G', 'D', 'Em', 'Bm', 'C', 'Am', 'D', 'G'],
};
function vary(src, prog, how) {
  return src.map(([, tune], i) => {
    const c = CH[prog[i]], notes = how === 'retro' ? [...tune].reverse() : tune; let s = 0;
    return [prog[i], notes.map(([m, l]) => {
      if (!m) {s += l; return [0, l]}
      let x = how === 'inv' ? 152 - m : how === 'shift' ? walk(m, 2, 0) : m;
      while (x > 88) x -= 12; while (x < 64) x += 12;
      x = s % 4 === 0 || i === 7 ? nearest(c, x, x - 5, x + 5) : inKey(x, 0) ? x : x + 1; s += l; return [x, l];
    })];
  });
}
// the four pieces, each with its five variations: 28 sections to open and middle a song with, 24 to close one
const BASES = [{A, A2, B}, ...[M, Gv, Ba].map(x => ({A: x.A, A2: [...x.A.slice(0, 6), ...x.end], B: x.B}))].map(({A, A2, B}) => ({
  pool: [A, B, vary(A, PROG.P4, 'inv'), vary(B, PROG.P5, 'shift'), vary(A2, PROG.P2, 'retro'), vary(A, PROG.P5, 'retro'), vary(B, PROG.P2, 'inv')],
  ends: [A2, vary(A, PROG.P4, 'inv'), vary(B, PROG.P5, 'shift'), vary(A2, PROG.P2, 'retro'), vary(A, PROG.P5, 'retro'), vary(B, PROG.P2, 'inv')],
}));
// the instruments' colours, the box's first
const FL0 = {vr: 5.3, vd: .007, o2: .1, br: .5, oct: 0}, PN0 = {br: 1, dec: 1, det: 0}, BL0 = {wave: 'triangle', cut: 9, dec: 1};
const rng = seed => () => {seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296};
const KEYS = [-2, 2, -5, 3, -4, 5, -1, 4, 1];
const songs = new Map();
function makeSong(i) {
  if (songs.has(i)) return songs.get(i);
  let sp;
  if (i < 0) sp = {key: 0, bpm0: 84, lh: 'alberti', form: [A, A2, B, A2], fl: FL0, pn: PN0, bl: BL0};
  else {
    const r = rng(i * 7919 + 13), pick = a => a[r() * a.length | 0];
    const base = pick(BASES), pool = BASES.flatMap(b => b.pool), x = pick(base.pool); let y = pick(pool); while (y === x) y = pick(pool);
    const ends = base.ends;   // a song opens and closes in one piece, its middle may come from any
    sp = {
      key: KEYS[i % KEYS.length], bpm0: 74 + (r() * 14 | 0), lh: ['arp', 'waltz', 'alberti', 'chorale'][i % 4],   // each of the left hand's ways, in turn
      form: [x, y, x, pick(ends.filter(e => e !== x))],
      fl: {vr: 4.6 + r() * 1.6, vd: .004 + r() * .008, o2: .04 + r() * .16, br: .3 + r() * .5, oct: r() < .3 ? 12 : 0},
      pn: {br: .6 + r() * .8, dec: .75 + r() * .6, det: r() < .35 ? .002 + r() * .004 : 0},
      bl: {wave: pick(['triangle', 'triangle', 'square', 'sine']), cut: 5 + r() * 8, dec: .7 + r() * .7},
    };
  }
  sp.form = sp.form.flat().map(([c, tune]) => {
    const on = new Map(); let s = 0; for (const [m, l] of tune) {if (m) on.set(s, [m + sp.key, l]); s += l}
    return {c: CH[c].map(m => m + sp.key), on};
  });
  songs.set(i, sp); return sp;
}
let songId = -1, song = makeSong(-1), pending = null;
// a puzzle's song comes in on the next beat, from its first bar
export function setSong(i) {if (i === songId) return; songId = i; if (!ctx) song = makeSong(i); else pending = makeSong(i)}

// ---- the conductor -------------------------------------------------------------------------------------------------
// Energy: every move lifts it, and it sinks back on its own (a ~6 s fall) toward a floor, the box's lower than a
// puzzle's. The piece is played from it: calm, a held chord and the tune's long notes; awake, the left hand's figure;
// busy, in sixteenths, with a pizzicato answer, a shaker and the celesta doubling the tune. The tempo leans with it,
// a little: an andante, never a gallop.
let E = 0, Ev = 0, bpm = 104, S16 = 60 / bpm / 4, last = 0;
const floor = () => scene === 'play' ? .12 : 0;
const bump = x => {E = Math.min(1, E + x)};
// The lead: the moves are a melody, one line that both sides write into. White's move is a jingle: its note (a step
// on from its last, over the chord sounding: a rising sequence that falls back, eight moves to a cadence), then a little
// figure that asks or answers. Moving again before it ends, the new move jumps into the line on its next eighth, from
// the note it had reached, so fast play is one longer tune and not a pile of starts. Black's immediate reply is the
// answer to it: where black lands, white's figure gives way, black's voice (the same instrument, lower) moves against
// white's last step and comes home on the root, and white rings the chord's note over it, so call and reply close as
// one phrase. Left alone a few seconds, a voice goes home and the next move starts a new phrase. While the line sings,
// the tune steps back, so the moves take the tune's place in the piece.
const CONTOUR = [2, 1, -1, 2, 1, 2, -3, -1];
const voice = {w: {home: 74, lo: 67, hi: 88, m: 74, i: 0, t: -9, hist: []}, b: {home: 55, lo: 48, hi: 64, m: 55, i: 0, t: -9, hist: []}};
const homeAll = () => {for (const v of Object.values(voice)) {v.m = v.home; v.i = 0; v.hist.length = 0} hush()};
let duck0 = 0, duck1 = 0;
// the line: notes waiting for their step, each a pitch or a figure's step to work out when it sounds
const line = [], sung = {w: 74, b: 55, dir: 1};
const hush = () => {line.length = 0};
function lay(from, notes) {
  for (let i = line.length - 1; i >= 0; i--) if (line[i].at >= from) line.splice(i, 1);
  line.push(...notes); line.sort((a, b) => a.at - b.at);
}
const heard = [];
function next(v, t) {
  if (t - v.t > 5) {v.m = v.home; v.i = 0; v.hist.length = 0}
  const k = song.key; let m = walk(v.m + k, CONTOUR[v.i % CONTOUR.length]);
  if (m > v.hi + k) m = walk(m, -5); if (m < v.lo + k) m = walk(m, 5);
  const c = chordAt(t);
  // the eighth move of a phrase closes it on the chord's root, the others on the chord tone nearest the step
  return (v.i % 8 === 7 ? nearest([c[0]], m, v.lo + k, v.hi + k) : nearest(c, m, v.lo + k, v.hi + k)) - k;
}
// the drag: while a piece is in the hand its shushes walk the chord, up as it rises up the board, on the beat
const drag = {on: false, v: 0, dir: 0, m: 83};

// ---- the room -----------------------------------------------------------------------------------------------------
let ctx = null, out = null, musBus = null, fxBus = null, verb = null, nbuf = null, timer = 0;
let stepT = 0, step = 0, bar = 0, prev = 0, barT = 0, jump = -1, scene = 'home', gk = 0;
function wake(gesture) {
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
      stepT = last = ctx.currentTime + .08; step = 0; barT = stepT; bpm = song.bpm0; S16 = 60 / bpm / 4;
      timer = setInterval(pump, 25);
    }
    // iOS keeps a context 'suspended' until a gesture, and 'interrupted' after a call or another app's sound: either way
    // it is asked to run again on every touch until it does
    if (ctx.state !== 'running' && ctx.state !== 'closed') ctx.resume()?.catch?.(() => {});
    // and some iOS versions open the speaker only once a sound starts inside the gesture itself: a silent sample, until
    // the room is running
    if (gesture && ctx.state !== 'running') {const s = ctx.createBufferSource(); s.buffer = ctx.createBuffer(1, 1, ctx.sampleRate); s.connect(ctx.destination); s.start(0)}
  } catch {return null}
  return ctx;
}
// the first touch anywhere starts the sound, a puzzle's included (Marcos, 19 Dec: "First touch or press and hold from a
// puzzle should start the audio on iOS"). iOS lets audio start only from certain events: a finger lifted, a tap's
// click, a key. A finger set down is not one of them, so a touch that becomes a hold or a drag starts it as it ends. Every
// one of those events is listened for, before the page's own handlers can stop it, so whichever comes first starts it.
for (const ev of ['touchstart', 'touchend', 'pointerdown', 'pointerup', 'mousedown', 'click', 'keydown']) addEventListener(ev, () => wake(true), {capture: true, passive: true});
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
// the next sixteenth (or eighth, div 2) from now, counted on the clock as it stands: where a sound that lands is put;
// gk is its step, for what follows it on the beat
function grid(div = 1, from = 0) {
  const x = ctx.currentTime + from + .012; let k = Math.ceil((x - stepT) / S16);
  if (!musOn) {gk = step + Math.max(0, k); return x}
  while ((((step + k) % div) + div) % div) k++;
  gk = step + k; return stepT + k * S16;
}
// the chord sounding at a time: the bar the score is on, the one before it, or the one it goes to next
const chordAt = t => {const F = song.form; return tint(F[t < barT ? prev % F.length : t >= barT + 16 * S16 ? (jump >= 0 ? jump : bar + 1) % F.length : bar % F.length].c)};

// ---- the mood -----------------------------------------------------------------------------------------------------
// The tune lives on the pawn's path (Marcos, 18 Dec: "Main tune lives on the pawn path, we should mixed it up when action
// happens on other squares, when a black threatens a square for the pawn or a block is about to burst the tune should
// switch up a little bit into a slightly tense melody (not too much, more like mild suspense)"). The game says where the
// play is (mood): on the pawn's way the song plays as written; with the action elsewhere the tune wanders, a third
// higher over the same chords, its notes on the beat pulled to the chord; with a square of the pawn's way under a black
// piece's eye, or a block cracking to burst, the song turns to its minor (the third and the sixth of the key go down a
// half step, the leading tone stays, so the chords darken and the dominant still pulls home), the tune a little softer
// over a quiet heartbeat in the bass. Mild suspense: the same song, a cloud over it. Each comes in on the next beat.
// Once the pawn is the red queen the song relaxes into its own reprise (Marcos, 18 Dec: "mood should feel calmer, slower
// joyful version of the main puzzle melody after we have a red queen"): the tempo eases down a fifth over a few
// seconds, the clouds go (no wandering, no minor), the left hand keeps its gait but never gets busy, the tune is
// sung longer and the celesta rings its beats an octave up, softly. She has made it; the song knows.
let away = false, tense = false, queen = false, wantAway = false, wantTense = false, wantQueen = false;
export function mood({tense: t = false, away: a = false, queen: q = false} = {}) {wantTense = !!t && !q; wantAway = !!a && !q; wantQueen = !!q}
// the key's tonic is G (7) moved by the song's key: B is its third (4 over it) and E its sixth (9)
const tint = c => tense ? c.map(m => {const r = (((m - song.key - 7) % 12) + 12) % 12; return r === 4 || r === 9 ? m - 1 : m}) : c;
const dark = m => {if (!tense) return m; const r = (((m - song.key - 7) % 12) + 12) % 12; return r === 4 || r === 9 ? m - 1 : m};
const wander = (m, c, s) => {if (!away) return m; let x = walk(m, 2, song.key); while (x > 88 + song.key) x -= 12; return s % 4 === 0 ? nearest(c, x, x - 5, x + 5) : x};

// the score, read a little ahead of the clock; the energy, the tempo, the voice's line and a new song come in here
function pump() {
  if (!ctx || ctx.state !== 'running') return;
  const now = ctx.currentTime, dt = Math.min(.25, Math.max(0, now - last)); last = now;
  const f = floor(); E = f + (E - f) * Math.exp(-dt / 6); Ev += (E - Ev) * (1 - Math.exp(-dt / .7));
  const want = queen ? song.bpm0 * .8 : song.bpm0 + 8 * Ev; bpm += (want - bpm) * (1 - Math.exp(-dt / 2.5)); S16 = 60 / bpm / 4;
  while (stepT < now + .12) {
    let s = step % 16;
    if (pending && s % 4 === 0) {song = pending; pending = null; step += (16 - s) % 16; s = 0; bar = -1; jump = 0; homeAll()}
    if (s === 0 && (step > 0 || bar < 0)) {prev = Math.max(0, bar); bar = jump >= 0 ? jump % song.form.length : (bar + 1) % song.form.length; jump = -1; barT = stepT}
    if (s % 4 === 0) {away = scene === 'play' && wantAway; tense = scene === 'play' && wantTense; queen = scene === 'play' && wantQueen}
    if (musOn) play(song.form[bar], s, stepT);
    while (line.length && line[0].at <= step) {const n = line.shift(); if (n.at === step) sing(n, s, stepT)}
    if (drag.on && sfxOn) shushStep(s, stepT);
    step++; stepT += S16;
  }
}
function play(b, s, t) {
  const c = tint(b.c), r = c[0] % 12, root = 43 + ((r - 43 % 12 + 12) % 12), lv = .6 + .4 * (queen ? Math.min(Ev, .4) : Ev), busy = Ev > .65 && !queen;   // root G2..F#3
  const lh = tones(c, root, root + 16), L = song.lh;
  if (s === 0) piano(t, root - 12 < 31 ? root : root - 12, .22 * lv, 1.8, musBus);
  if (Ev < .25) {
    // calm: the chord held, rolled softly on the bar and again at its middle
    if (s === 0 || s === 8) lh.slice(0, 3).forEach((m, i) => piano(t + i * .03, m, (s ? .05 : .07) * lv, 2.4, musBus));
  } else if (L === 'alberti') {
    // root, fifth, third, fifth in eighths; busy, in sixteenths with the off ones lighter
    const fig = [lh[0], lh[2] ?? lh[1], lh[1], lh[2] ?? lh[1]];
    if (s % 2 === 0) piano(t, fig[(s / 2) % 4], (s === 0 ? .14 : .1) * lv, .9, musBus);
    else if (busy) piano(t, fig[((s - 1) / 2 + 1) % 4], .055 * lv, .5, musBus);
  } else if (L === 'waltz') {
    // oom-pah: the bass on one and three, the chord's top answering off the beat
    if (s === 8) piano(t, (lh[2] ?? lh[1]) - 12 >= 31 ? (lh[2] ?? lh[1]) - 12 : lh[2] ?? lh[1], .13 * lv, .9, musBus);
    if (s % 4 === 2 || (busy && s % 4 === 3)) lh.slice(1, 3).forEach(m => piano(t, m + 12, (s % 4 === 2 ? .06 : .035) * lv, .35, musBus));
  } else if (L === 'arp') {
    // the chord broken up and down in eighths, the sixteenths between them when busy
    const up = tones(c, root, root + 26), seq = [0, 1, 2, 3, 4, 3, 2, 1];
    if (s % 2 === 0) piano(t, up[seq[(s / 2) % 8]] ?? up[0], .09 * lv, .7, musBus);
    else if (busy) piano(t, up[seq[((s - 1) / 2) % 8] + 1] ?? up[1], .045 * lv, .4, musBus);
  } else {
    // chorale: the chord on every beat, a passing note between when busy
    if (s % 4 === 0) [...lh, lh[0] + 12].forEach((m, i) => piano(t + i * .012, m + 12, .04 * lv, 1, musBus));
    else if (busy && s % 4 === 2) piano(t, lh[1] + 12, .04 * lv, .4, musBus);
  }
  if (busy) {
    // the pizzicato's answer on two and four, and a shaker on the eighths
    if (s === 4 || s === 12) pluck(t, tones(c, 62, 74)[s === 4 ? 1 : 2] ?? c[0] + 24, .1 * lv, musBus, .3);
    if (s % 2 === 0) hiss(t, 'highpass', 7000, .7, (s % 4 ? .018 : .03) * Ev, .05, musBus);
  }
  // the heartbeat under a tense moment: the root, low and soft, on one and just after it, twice a bar
  if (tense && (s === 0 || s === 3 || s === 8 || s === 11)) timpani(t, root - 12 >= 31 ? root - 12 : root, s % 8 ? .05 : .08);
  // the right hand: the tune, the flute's in a puzzle, the piano's in the box; calm keeps only its long notes and the
  // beats, and it steps back while a voice is speaking
  const n = b.on.get(s);
  if (n) {
    const [m0, l] = n, m = dark(wander(m0, c, s));
    if (Ev < .2 && l < 4 && s % 4) return;
    const vel = .2 * lv * (t > duck0 && t < duck1 ? .3 : 1) * (tense ? .8 : 1);
    if (scene === 'home') piano(t, m - 12, vel, Math.max(.6, l * S16 * 1.6), musBus);
    else flute(t, m + song.fl.oct, l * S16 * (queen ? 1.25 : .96), vel * (song.fl.oct ? .8 : 1) * (queen ? .85 : 1), musBus);
    if (queen ? s % 4 === 0 : Ev > .8 && !tense) celesta(t, m + 12, queen ? .035 : .045, queen ? 1.2 : .6, musBus);
  }
}
// The voice's line after its note (Marcos, 17 Dec: "the after tune always seems to just go down after a move no melody
// in its downturn, not always straight to down. Jingle more"): a little figure, not a staircase. Each is scale steps
// from the move's note (cN: the chord tone N above, or below, the one at the note; pN: the same from the note before;
// r: the chord's root), with lengths in sixteenths: a jingle, at its own pace however calm the game; calm only shortens it. Moves take turns: the first asks (it ends up, open), the next answers (it comes home),
// and the eighth closes on the root. Now and then the voice quotes what the tune is about to play instead, from its own
// note, so the move is the song answering itself. Notes on the beat are pulled to the chord and ring a bell an octave up.
const ASK = [
  [[-1, 2], [0, 2], [2, 2], ['p1', 4]],                    // a step back, then up into the chord
  [[2, 3], [1, 1], [2, 2], [4, 2], ['p1', 4]],             // a dotted climb
  [[1, 1], [0, 1], [-1, 1], [0, 1], [2, 2], ['p1', 4]],    // a turn, then up
  [['c1', 2], ['c2', 2], [5, 2], ['p0', 4]],               // up the chord, a neighbour, back
];
const ANSWER = [
  [[2, 2], [4, 2], [3, 2], [1, 2], ['p0', 4]],             // an arch
  [[1, 1], [0, 1], [-1, 1], [0, 1], [-2, 2], ['p0', 4]],   // a turn, then home
  [['c1', 2], ['c2', 2], ['c1', 2], ['c0', 4]],            // the chord bounced
  [[1, 3], [2, 1], [4, 3], [2, 1], ['p0', 4]],             // a dotted jingle
  [[3, 1], [2, 3], [1, 1], [0, 3], ['p-1', 4]],            // sighs, each leaning on the note above
  [[5, 2], [4, 1], [3, 1], [2, 2], ['p0', 4]],             // a leap, then filled back down
];
const CLOSE = [[[2, 2], [1, 2], [-1, 2], ['r', 6]], [[4, 2], [2, 1], [1, 1], [-1, 2], ['r', 6]], [['c2', 2], ['c1', 2], [1, 2], ['r', 6]]];
let lastFig = '';
// scale steps from a to b, signed
const degs = (a, b) => {let d = 0, m = a; const dir = Math.sign(b - a); while (m !== b) {m += dir; if (inKey(m)) d += dir} return d};
// the tune's next notes from here, as steps from the first, with their lengths
function quote(s, n) {
  const out = []; let b = bar, at = s;
  while (out.length < n + 1 && b < bar + 3) {
    const row = song.form[b % song.form.length].on;
    for (let x = at; x < 16 && out.length < n + 1; x++) {const q = row.get(x); if (q) out.push(q)}
    b++; at = 0;
  }
  if (out.length < 3) return null;
  const q0 = out[0][0], up = out[1][0] >= q0 ? 1 : -1;
  return out.slice(0, n).map(([m, l], i) => [degs(q0, m) + up, Math.max(1, Math.min(4, l))]);
}
function figure(v, cad, black, s, base) {
  let f, name; const k = song.key, high = base > v.hi + k - 5, low = base < v.lo + k + 4;   // near its top a voice answers, near its bottom it asks
  if (cad) {const i = Math.random() * CLOSE.length | 0; f = CLOSE[i]; name = 'close' + i}
  else if (!black && Math.random() < .35 && (f = quote(s, 4 + (Ev > .5)))) name = 'quote';
  else {
    const set = high ? ANSWER : low ? ASK : v.i % 2 === 0 ? ASK : ANSWER, tag = set === ASK ? 'ask' : 'ans';
    let i = Math.random() * set.length | 0; if (tag + i === lastFig) i = (i + 1) % set.length;
    f = set[i]; name = tag + i;
  }
  lastFig = name;
  if (black) f = [f[0], f[f.length - 1]];                       // black answers in two notes
  else if (Ev < .3 && f.length > 4) f = [...f.slice(0, 3), f[f.length - 1]];
  return f;
}
function pitch(d, base, prev, t, s, v) {
  const c = chordAt(t), k = song.key;
  let m;
  if (d === 'r') m = nearest([c[0]], base, base - 7, base + 7);
  else if (typeof d === 'string') {
    const from = d[0] === 'p' ? prev : base, ts = tones(c, from - 24, from + 24); let i0 = 0;
    ts.forEach((x, i) => {if (x < from || (x === from && d[0] === 'c')) i0 = i});
    if (d[0] === 'p' && +d.slice(1) > 0) i0 = ts.findIndex(x => x > from) - 1;
    m = ts[Math.max(0, Math.min(ts.length - 1, i0 + +d.slice(1)))];
  } else {m = walk(base, d); if (s % 4 === 0) m = nearest(c, m, m - 2, m + 2)}
  while (m > v.hi + k + 3) m -= 12; while (m < v.lo + k - 3) m += 12;
  return m;
}
function sing(n, s, t) {
  const v = voice[n.black ? 'b' : 'w'], key = n.black ? 'b' : 'w';
  let m = n.m;
  if (m == null) m = n.d === 'h' ? nearest(chordAt(t), sung.w, sung.w - 4, sung.w + 3) : pitch(n.d, n.base, sung[key], t, s, v);
  m = dark(m);
  const prev = sung[key]; if (!n.black && n.d !== 'h') {sung.dir = Math.sign(m - prev) || sung.dir; sung.w = m} else if (n.black) sung.b = m;
  mv(t, m, n.vel, n.black, n.len ?? .8); heard.push(m);
  if (n.cad) piano(t, m - 12, n.vel * .6, 2, fxBus);   // the cadence, with its octave below
  if (!n.black && (s % 4 === 0 || n.bell)) celesta(t, m + 12, n.vel * .3, .9);
  duck1 = Math.max(duck1, t + 3 * S16);
}
function shushStep(s, t) {
  if (drag.v < .1 || (Ev < .5 && s % 2)) return;
  const c = chordAt(t), k = song.key, d = drag.dir > 0 || (drag.dir === 0 && drag.v > .5) ? 1 : drag.dir < 0 ? -1 : (Math.random() < .5 ? -1 : 1);
  let m = walk(drag.m, d); if (m > 96 + k) m = walk(m, -4); if (m < 76 + k) m = walk(m, 4);
  drag.m = nearest(c, m, 74 + k, 98 + k); shush(t, drag.m, .05 + .12 * drag.v, .12 + .08 * (1 - drag.v));
}

// ---- the instruments ----------------------------------------------------------------------------------------------
// each takes its colour from the song: how bright and long the piano rings and whether it is a touch out (a parlour
// upright), the flute's vibrato, breath and octave, the blip's wave and how fast it closes
function env(g, t, a, peak, dec) {g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + dec)}
function piano(t, m, vel, dur, bus) {
  const pn = song.pn, f = mtof(m), g = ctx.createGain(), lp = ctx.createBiquadFilter(); dur *= pn.dec;
  lp.type = 'lowpass'; lp.frequency.setValueAtTime(Math.min(12000, f * (6 + vel * 20) * (.7 + .3 * pn.br)), t); lp.frequency.exponentialRampToValueAtTime(Math.max(f * 2, 300), t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + .004); g.gain.exponentialRampToValueAtTime(vel * .3, t + .3);
  g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  lp.connect(g).connect(bus);
  const parts = [[1, 1], [2, .45 * pn.br], [3, .22 * pn.br], [4, .12 * pn.br], [5, .06 * pn.br]];
  if (pn.det) parts.push([1 + pn.det, .6]);
  parts.forEach(([k, a]) => {
    const o = ctx.createOscillator(), pg = ctx.createGain(); o.frequency.value = f * k * (1 + .0003 * k * k);
    pg.gain.setValueAtTime(a, t); pg.gain.exponentialRampToValueAtTime(.0001, t + dur / Math.pow(Math.max(1, k), .7));
    o.connect(pg).connect(lp); o.start(t); o.stop(t + dur + .05);
  });
}
function flute(t, m, dur, vel, bus) {
  const fl = song.fl, f = mtof(m), g = ctx.createGain(), o = ctx.createOscillator(), o2 = ctx.createOscillator(), g2 = ctx.createGain();
  const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = fl.vr; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * fl.vd, t + Math.min(.35, dur));
  lfo.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency);
  o.type = 'sine'; o.frequency.value = f; o2.type = 'triangle'; o2.frequency.value = f * 2; g2.gain.value = fl.o2;
  const end = t + Math.max(.08, dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + .045); g.gain.setTargetAtTime(vel * .82, t + .05, .12);
  g.gain.setValueAtTime(vel * .82, end - .03); g.gain.linearRampToValueAtTime(0, end + .09);
  o.connect(g); o2.connect(g2).connect(g); g.connect(bus);
  // the breath: a little noise tuned to the note, a chiff at the start
  const n = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), ng = ctx.createGain();
  n.buffer = noise(); bp.type = 'bandpass'; bp.frequency.value = f * 2; bp.Q.value = 6;
  ng.gain.setValueAtTime(0, t); ng.gain.linearRampToValueAtTime(vel * fl.br, t + .02); ng.gain.setTargetAtTime(vel * fl.br * .2, t + .03, .05); ng.gain.linearRampToValueAtTime(0, end + .09);
  n.connect(bp).connect(ng).connect(bus);
  for (const x of [o, o2, lfo]) {x.start(t); x.stop(end + .12)} n.start(t, Math.random()); n.stop(end + .12);
}
function pluck(t, m, vel, bus = fxBus, dec = .35) {
  const bl = song.bl, f = mtof(m), o = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = ctx.createGain(); dec *= bl.dec;
  o.type = bl.wave; o.frequency.value = f; lp.type = 'lowpass'; lp.Q.value = 2;
  lp.frequency.setValueAtTime(f * bl.cut, t); lp.frequency.exponentialRampToValueAtTime(f * 1.4, t + .14);
  env(g, t, .003, vel * (bl.wave === 'square' ? .55 : bl.wave === 'sine' ? 1.2 : 1), dec); o.connect(lp).connect(g).connect(bus); o.start(t); o.stop(t + dec + .05);
}
// the move's instrument: a piano note with its octave plucked over it (black's without, and darker)
function mv(t, m, vel, black, len = 1) {
  piano(t, m, vel, (black ? 1.1 : 1.5) * len, fxBus);
  if (!black) pluck(t, m + 12, vel * .45, fxBus, .5 * len);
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
// wood on wood: a tuned knock that dies at once, an off partial for the block's body and a click of its grain
function clack(t, m, vel) {
  const f = mtof(m), o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), g2 = ctx.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(f * 1.06, t); o.frequency.exponentialRampToValueAtTime(f, t + .012);
  o2.type = 'sine'; o2.frequency.value = f * 2.76;
  env(g, t, .001, vel, .085); env(g2, t, .001, vel * .45, .03);
  o.connect(g).connect(fxBus); o2.connect(g2).connect(fxBus);
  for (const x of [o, o2]) {x.start(t); x.stop(t + .12)}
  hiss(t, 'bandpass', Math.min(6000, f * 3), 2.5, vel * .7, .02);
}
function hiss(t, kind, f, q, vel, dec, bus = fxBus) {
  const n = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
  n.buffer = noise(); fl.type = kind; fl.frequency.value = f; fl.Q.value = q; env(g, t, .002, vel, dec);
  n.connect(fl).connect(g).connect(bus); n.start(t, Math.random()); n.stop(t + dec + .05);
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
  let m = from; for (let i = 0; i < n; i++) {const c = chordAt(t + i * d); m = i ? nearest(c, walk(m, dir * 2), 60, 104) : m; shush(t + i * d, m, vel * (1 - i * .08), dec)}
  return m;
}

// ---- what the game calls -----------------------------------------------------------------------------------------
const go = () => sfxOn && wake() && ctx.state !== 'closed';
const now = () => ctx.currentTime + .005;
export function setScene(s) {scene = s}
// a finger on a piece: the voice's lead-in, softly, on the next sixteenth; nothing while the line is singing
export function pick() {
  if (!go()) return; bump(.04); if (line.length) return;
  const v = voice.w, k = song.key, t = grid();
  const m = Math.min(v.hi + k, Math.max(v.lo + k, walk(v.m + k, Math.sign(CONTOUR[v.i % CONTOUR.length]) || 1)));
  mv(t, m, .1 + .05 * Ev, false, .6);
}
// into the hand: three shushes up the chord, a breath of flute on the last, and the drag's stream starts from there
export function hold() {
  if (!go()) return; const t = grid(), c = chordAt(t), k = song.key, a = nearest(c, voice.w.m + k + 2, 72 + k, 90 + k);
  drag.m = shushRun(t, a, 3, 1, S16 / 2, .14); flute(t + S16, drag.m, .16, .05, fxBus);
  drag.on = true; drag.v = 0; drag.dir = 0; bump(.04);
}
export function slide(speed, dir = 0) {   // px per ms of the finger; dir +1 up the board, -1 down
  const v = Math.min(1, speed / 1.4); drag.v += (v - drag.v) * .35; if (dir) drag.dir = dir;
}
export function slideEnd() {drag.on = false; drag.v = 0}
// a piece sliding by itself (a tap move, black's move, a push): two quick shushes down the chord
export function brush(dur = .25) {if (!go()) return; shushRun(now(), nearest(chordAt(now()), drag.m, 76 + song.key, 93 + song.key), dur > .3 ? 3 : 2, -1, Math.min(.09, dur / 3), .1)}
// set down. White: ba-dam, the voice's next note ("ba" a step above it, light, "dam" the note, struck) on an eighth,
// then its figure; or, with the line still singing, the note jumps into it on its next eighth, no "ba", from where the
// line had got to. Black: its reply lands where black's piece does; white's figure gives way there, black moves against
// white's last step and comes home on the root, and white rings the chord's note over it.
export function down(black = false, delay = 0) {
  if (!go()) return; const k = song.key, t0 = grid(2, delay), at0 = gk, acc = .8 + .4 * Ev;
  if (black) {
    const v = voice.b, m = next(v, t0) + k, dir = -sung.dir || -1;
    lay(at0, [
      {at: at0, m, vel: .34 * acc, black: true, len: 1},
      {at: at0 + 2, d: dir, base: m, vel: .18 * acc, black: true, len: .8},
      {at: at0 + 4, d: 'r', base: m, vel: .18 * acc, black: true, len: 1.6},
      {at: at0 + 4, d: 'h', vel: .12 * acc, bell: true, len: 1.4},
    ]);
    v.hist.push(v.m); v.m = m - k; v.i++; v.t = t0; hiss(t0, 'bandpass', 900, 1.5, .1, .05); bump(.08);
    return;
  }
  const v = voice.w, jumping = line.length > 0;
  if (jumping) {v.m = sung.w - k; v.t = t0}   // carry on from where the line had got to
  const m = next(v, t0 + S16) + k, cad = v.i % 8 === 7, notes = [];
  let a = at0;
  if (!jumping) {notes.push({at: a, m: walk(m, 1), vel: .12 * acc, len: .6}); a += 1}
  notes.push({at: a, m, vel: .34 * acc, len: 1.2, cad, bell: true});   // the move's own note stands out of its line (Marcos, 18 Dec)
  let at = a + 2;
  figure(v, cad, false, at % 16, m).forEach(([d, l], i, f) => {
    notes.push({at, d, base: m, vel: .2 * acc * Math.pow(.88, i) * (at % 4 === 0 ? 1.12 : 1), len: i === f.length - 1 ? 1.4 : .8, bell: i === f.length - 1});
    at += l;
  });
  lay(at0, notes); duck0 = t0 - S16;
  hiss(t0 + (jumping ? 0 : S16), 'bandpass', 900, 1.5, .1, .05);
  v.hist.push(v.m); v.m = m - k; v.i++; v.t = t0 + S16; bump(.14);
}
// a piece let go where it was: no step for the voice, its note again, softly, if the line is quiet
export function back() {if (!go()) return; const t = grid(); if (!line.length) mv(t, voice.w.m + song.key, .1, false, .5); hiss(t, 'bandpass', 900, 1.5, .07, .05)}
// knocked off the board (Marcos, 18 Dec: "Defeated piece percussion wood on wood clack and swoosh should also add to the
// tune"): a fill in the bar, every sound on the grid and on the chord. The hit, wood on wood, a clack tuned to the
// chord's top; tukutootoo, the flute running down from above the voice; then the piece tumbling off, its clacks a
// chord tone lower each bounce and closer together (an eighth, then sixteenths), a pitched swoosh between them
// falling with it.
export function kick(delay = 0) {
  if (!go()) return; const t = grid(1, delay), k = song.key, c = chordAt(t);
  let top = nearest(c, voice.w.m + k + 12, 79 + k, 96 + k);
  clack(t, top, .42);
  let m = top, d = S16 / 2;
  for (let i = 0; i < 4; i++) {flute(t + S16 + i * d, m, d * .7, .13, fxBus); m = walk(m, i === 1 ? -2 : -1)}
  // the tumble: clacks at 3, 5, 6 and 7 sixteenths after the hit, a swoosh on the sixteenths between and after
  const cs = tones(chordAt(t + 3 * S16), top - 26, top - 2).reverse();
  [[3, .26], [5, .2], [6, .15], [7, .11]].forEach(([at, v], i) => clack(t + at * S16, cs[i] ?? cs[cs.length - 1], v));
  let w = nearest(chordAt(t + 4 * S16), m, 72 + k, 96 + k);
  for (const at of [4, 8, 9]) {shush(t + at * S16, w, .1 - (at - 4) * .012, .18); w = nearest(chordAt(t + (at + 1) * S16), walk(w, -2), 64 + k, 96 + k)}
  bump(.2);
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
  for (let i = 0; i < 8; i++) piano(tr + i * .05, i % 2 ? walk(top, 1) : top, .12, .3, fxBus);
  celesta(tr + .4, top + 12, .2, 1.6); piano(tr + .4, top, .24, 2.2, fxBus);
  hush(); duck0 = t; duck1 = tr + 1; bump(.3);
}
// the red square: Tinkerbell's sparkle, then ta-ta-ta TAAA on the song's home chord, and the piece goes to its first bar
export function fanfare() {
  if (!go()) return; const t = now(), k = song.key, sp = [79, 81, 83, 86, 88, 91, 93, 95, 98, 100, 103].map(m => m + k);
  for (let i = 0; i < 16; i++) celesta(t + i * .042 + Math.random() * .012, sp[Math.min(sp.length - 1, (i * .7 + Math.random() * 3) | 0)], .1 + .05 * Math.random(), .9);
  let b = grid(2); while (b < t + .5) b += S16 * 2; const d = S16;
  for (let i = 0; i < 3; i++) {flute(b + i * d, 86 + k, d * .7, .26, fxBus); piano(b + i * d, 74 + k, .16, .4, fxBus)}
  const T = b + 3 * d; flute(T, 91 + k, S16 * 10, .28, fxBus);
  for (const [i, m] of [31, 43, 50, 55, 59, 62, 67, 71].entries()) piano(T + i * .012, m + k, .1, 3, fxBus);   // rolled, not struck
  timpani(T, 43 + k, .5); celesta(T + .02, 98 + k, .2, 2);
  duck0 = t; duck1 = T + S16 * 12; jump = 0; E = 1; homeAll();   // the piece starts over from its top at the next bar, full
}
// no way on: the flute sighs down, and the piece goes quiet with it. The sigh keeps the puzzle's time: it starts on
// the next beat and walks in its tempo, in the gait of its left hand (Marcos, 18 Dec: "The losing jingle should match
// the rythm of each puzzle"): the waltz's long-short-short, the arpeggio's lilt, the Alberti's even eighths, the
// chorale's quarters, always ending on a long note held over the chord's root
const SIGH = {waltz: [4, 2, 2, 12], arp: [3, 3, 2, 8], alberti: [2, 2, 2, 10], chorale: [4, 4, 4, 8]};
export function resign() {
  if (!go()) return; const k = song.key, t = grid(4), g = SIGH[song.lh] || SIGH.alberti; E = Math.min(E, .05); hush();
  let m = nearest(chordAt(t), 71 + k, 66 + k, 78 + k), s = t;
  g.forEach((n, i) => {const last = i === g.length - 1, l = n * S16;
    flute(s, m, last ? l : l * .85, last ? .17 : .15, fxBus);
    if (last) {const r = tones(chordAt(s), 36 + k, 48 + k)[0] ?? 43 + k; piano(s, r, .1, l * 1.4, fxBus); piano(s, r + 12, .06, l * 1.2, fxBus)}
    s += l; m -= 1});
  duck0 = t; duck1 = s + S16 * 2;
}
// the pieces floating in to set up: a harp up the chord
export function gather() {if (!go()) return; const t = grid(), run = tones(chordAt(t), 55, 84); run.forEach((m, i) => pluck(t + i * .045, m, .2, fxBus, .6)); homeAll()}
// a move taken back: the voice steps back to the note it had, its shushes going down
export function undo() {
  if (!go()) return; const t = grid(), v = voice.w, k = song.key, was = v.m + k; v.m = v.hist.pop() ?? v.home; v.i = Math.max(0, v.i - 1); hush();
  shushRun(t, nearest(chordAt(t), was + 12, 76 + k, 96 + k), 3, -1, S16 / 2, .1); mv(t + S16 * 2, was, .12, false, .5); mv(t + S16 * 3, v.m + k, .18, false, .8);
}
export function eva() {if (!go()) return; const t = grid(), ts = tones(chordAt(t), 72, 96); ts.slice(0, 6).forEach((m, i) => celesta(t + i * .05, m, .1, .8)); bump(.05)}
export function fly() {if (!go()) return; const t = now(), k = song.key; shushRun(t, nearest(chordAt(t), 72 + k, 67 + k, 80 + k), 5, 1, .07, .11, .2); bump(.06)}
// the keys: a note or two of the chord on the next sixteenth, up to open or turn on, down to close or turn off
export function key(kind = 'tap') {
  if (!go()) return; const t = grid(), ts = tones(chordAt(t), 72, 88);
  const seq = {open: [0, 1, 2], close: [2, 1, 0], on: [1, 3], off: [3, 1], tap: [1], lang: [0, 2, 4, 3], nope: [1, 0]}[kind] || [1];
  seq.forEach((i, k) => celesta(t + k * S16 / 2, ts[i] ?? ts[0], .13, .7)); bump(.02);
}
// the reset slider's notches, a step up the chord each, and its slam
export function notch(i) {if (!go()) return; const ts = tones(chordAt(now()), 60, 84); pluck(now(), ts[Math.min(ts.length - 1, i * 2)], .26)}
export function slam() {
  if (!go()) return; const t = grid(), c = chordAt(t); timpani(t, tones(c, 36, 47)[0], .5);
  for (const m of tones(c, 55, 72).slice(0, 4)) piano(t, m, .14, 1.4, fxBus);
  homeAll();
}
