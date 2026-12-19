// Sr. Cubo's music (Marcos, 19 Dec: "Let's build a calm chiptune, it changes when he starts to get anxious, and then it
// goes frenzy ... when is 10 seconds away. Chiptune changes for each cargo that gets shipped. Use the engine if it works
// from red queen, adapt it for sr. Cubo and let's make at least 100 songs with its three variants. Jingle for cargo sent
// too"). From Red Queen's engine (public/kit/red-queen/sound.js) it keeps the bones: one clock read a little ahead in
// sixteenths, songs made from a seed so every one is its own and the same each time, everything drawn from the chord of
// the bar it falls in. The sound is an old console's: two pulse waves (the tune, and an arpeggio or an answer), a
// triangle for the bass, noise for the drums. Nothing is recorded.
//
// A song is 16 bars, A A' B A', its chords and its tune written as steps of its scale. Its three variants are the same
// song played three ways, so the player hears it turn rather than change:
//   calm     its own scale, an easy tempo, a swing on some; the tune soft, an echo after it, the bass in long notes
//   anxious  the same tune in a darker scale (major goes minor), a little faster; a ticking arpeggio, the bass in
//            eighths, a snare on two and four
//   frenzy   that darker tune, much faster; everything in sixteenths, the kick on every beat, a fill every fourth bar
// A mood comes in on the next beat; a new song, after the jingle a shipped cargo gets, on its first bar.
import { feel } from "./prefs";
import { audio } from "./sound";

export type Tension = "calm" | "anxious" | "frenzy";

// ---- the songs ------------------------------------------------------------------------------------------------------
const MAJOR = [0, 2, 4, 5, 7, 9, 11], MINOR = [0, 2, 3, 5, 7, 8, 10], DORIAN = [0, 2, 3, 5, 7, 9, 10];
const MIXO = [0, 2, 4, 5, 7, 9, 10], HARMONIC = [0, 2, 3, 5, 7, 8, 11];
// the darker scale a song turns to when time runs short
const DARK = new Map<number[], number[]>([[MAJOR, MINOR], [MIXO, DORIAN], [DORIAN, MINOR], [MINOR, HARMONIC]]);
// four bars of chords, as the scale's steps (0 its home): the A section's and the B section's (B leans to the fifth)
const PROG_A = [[0, 4, 5, 3], [0, 5, 3, 4], [0, 3, 4, 4], [0, 3, 0, 4], [5, 3, 0, 4], [0, 2, 5, 4], [0, 4, 3, 4], [0, 5, 1, 4], [0, 0, 3, 4], [0, 1, 3, 4]];
const PROG_B = [[3, 4, 2, 5], [5, 3, 4, 4], [3, 0, 3, 4], [1, 4, 0, 5], [5, 1, 4, 4], [3, 4, 5, 4], [2, 5, 3, 4], [3, 3, 0, 4]];
// a bar's rhythm, in sixteenths: the tune's motif bars, its answers, and the long note a phrase ends on
const RHY = [[4, 2, 2, 4, 4], [2, 2, 2, 2, 4, 4], [3, 3, 2, 4, 4], [6, 2, 4, 4], [2, 2, 4, 2, 2, 4], [4, 4, 2, 2, 4], [3, 1, 2, 2, 4, 4], [2, 4, 2, 4, 4], [4, 2, 4, 2, 4]];
const END = [[4, 4, 8], [2, 2, 4, 8], [6, 2, 8], [4, 12], [3, 3, 2, 8]];

type Note = { s: number; i: number; l: number };            // its sixteenth in the bar, its scale step, its length
export type Song = {
  n: number; pc: number; scale: number[]; bpm: number; swing: number;
  chords: number[]; tune: Note[][];                       // 16 bars
  lead: number; arpDuty: number; echo: boolean; arp: "up" | "updown" | "broken"; bassWalk: boolean;
  title?: boolean;                                        // the title's theme: no drums, all of it softer (play)
};
const rng = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const songs = new Map<number, Song>();
/** Song n (any whole number; 0 is the title's): the same song every time it is asked for. */
export function song(n: number): Song {
  const hit = songs.get(n);
  if (hit) return hit;
  if (n === 0) { songs.set(0, TITLE); return TITLE; }
  const r = rng(n * 7919 + 101), pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  const u = r(), scale = n === 0 ? MAJOR : u < 0.5 ? MAJOR : u < 0.65 ? MIXO : u < 0.85 ? DORIAN : MINOR;
  const pa = pick(PROG_A), pb = pick(PROG_B);
  // A ends on the fifth, asking; A' ends at home, answering; B wanders and leads back
  const a2 = [...pa.slice(0, 3), 0];
  const chords = [...pa, ...a2, ...pb, ...a2];
  // the tune: a motif in bar one, sung again over bar three's chord; bars two and four answer; a phrase closes long
  const rm = pick(RHY), ra = pick(RHY.filter((x) => x !== rm)), rb = pick(RHY), re = pick(END);
  const tone = (c: number, near: number) => {
    let best = c, d = 99;
    for (let o = -14; o <= 14; o += 7) for (const k of [0, 2, 4]) { const x = c + k + o; if (x >= -3 && x <= 9 && Math.abs(x - near) < d) { d = Math.abs(x - near); best = x; } }
    return best;
  };
  const clamp = (x: number) => Math.max(-3, Math.min(9, x));
  const phrase = (rh: number[], c: number, from: number, lift: number, end: boolean): Note[] => {
    const out: Note[] = []; let s = 0, i = from;
    rh.forEach((l, k) => {
      if (k === 0 || s % 4 === 0) i = tone(c, k === 0 ? from : i + lift);
      else i = clamp(i + (r() < 0.75 ? Math.sign(lift || 1) : -Math.sign(lift || 1)) * (r() < 0.8 ? 1 : 2));
      if (end && k === rh.length - 1) i = tone(c, Math.min(i, 4));
      // now and then a rest where the motif breathes
      if (!(k > 0 && l <= 2 && r() < 0.08)) out.push({ s, i, l });
      s += l;
    });
    return out;
  };
  const section = (cs: number[], m: number[], an: number[], start: number, closeHome: boolean) => {
    const up = r() < 0.5 ? 1 : -1;
    const b1 = phrase(m, cs[0], start, up, false);
    const b2 = phrase(an, cs[1], b1[b1.length - 1].i, -up, false);
    // bar three: the motif again, moved to its chord
    const shift = tone(cs[2], b1[0].i + (r() < 0.5 ? 2 : 1)) - b1[0].i;
    const b3 = b1.map((x) => ({ ...x, i: x.s % 4 === 0 ? tone(cs[2], x.i + shift) : clamp(x.i + shift) }));
    const b4 = phrase(re, cs[3], b3[b3.length - 1].i, -1, true);
    if (closeHome) { const last = b4[b4.length - 1]; last.i = Math.abs(last.i - 7) < Math.abs(last.i) ? 7 : 0; }
    return [b1, b2, b3, b4];
  };
  const A = section(pa, rm, ra, tone(pa[0], 4), false), A2 = section(a2, rm, ra, A[0][0].i, true), B = section(pb, rb, ra, tone(pb[0], 6), false);
  A2[0] = A[0]; A2[1] = A[1];                              // A' is A until its close
  const s: Song = {
    n, pc: n === 0 ? 0 : Math.floor(r() * 12), scale, bpm: n === 0 ? 100 : 92 + Math.floor(r() * 24), swing: r() < 0.35 ? 0.12 + r() * 0.08 : 0,
    chords, tune: [...A, ...A2, ...B, ...A2],
    lead: pick([0.5, 0.5, 0.25, 0.25, 0.125]), arpDuty: pick([0.125, 0.25]), echo: r() < 0.7, arp: pick(["up", "updown", "broken"] as const), bassWalk: r() < 0.5,
  };
  songs.set(n, s);
  return s;
}

// the title's theme, written by hand (Marcos, 19 Dec: "We need a calm title screen theme"): a lullaby in F, slow, a
// gentle swing; I vi IV V, then home; its B climbs to the top and walks back down. No drums: a soft tune with its
// echo, a slow arpeggio under it, the bass in whole bars
const mb = (...ns: [number, number][]) => { let s = 0; return ns.map(([i, l]) => { const x = { s, i, l }; s += l; return x; }); };
const T_A = [mb([4, 6], [2, 2], [4, 4], [7, 4]), mb([5, 8], [4, 4], [2, 4]), mb([3, 6], [5, 2], [7, 4], [5, 4]), mb([4, 4], [1, 4], [4, 8])];
const T_A2 = [T_A[0], T_A[1], T_A[2], mb([2, 4], [1, 4], [0, 8])];
const T_B = [mb([5, 4], [7, 4], [8, 8]), mb([8, 4], [7, 4], [6, 4], [4, 4]), mb([4, 6], [6, 2], [4, 4], [2, 4]), mb([5, 8], [4, 8])];
const TITLE: Song = {
  n: 0, pc: 5, scale: MAJOR, bpm: 76, swing: 0.08,
  chords: [0, 5, 3, 4, 0, 5, 3, 0, 3, 4, 2, 5, 0, 5, 3, 0],
  tune: [...T_A, ...T_A2, ...T_B, ...T_A2],
  lead: 0.5, arpDuty: 0.25, echo: true, arp: "broken", bassWalk: true, title: true,
};

// ---- the voices -----------------------------------------------------------------------------------------------------
const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
const semis = (sc: number[], i: number) => 12 * Math.floor(i / 7) + sc[((i % 7) + 7) % 7];
let ctx: AudioContext | null = null, bus: GainNode | null = null, fx: GainNode | null = null, lead: GainNode | null = null, echo: DelayNode | null = null;
let noiseBuf: AudioBuffer | null = null;
const waves = new Map<number, PeriodicWave>();
// a pulse wave of a duty (an old console's 12.5, 25 and 50 per cent), its harmonics summed once
function pulse(d: number) {
  const hit = waves.get(d);
  if (hit || !ctx) return hit!;
  const N = 40, re = new Float32Array(N), im = new Float32Array(N);
  for (let n = 1; n < N; n++) { re[n] = Math.sin(2 * Math.PI * n * d) / (Math.PI * n); im[n] = (1 - Math.cos(2 * Math.PI * n * d)) / (Math.PI * n); }
  const w = ctx.createPeriodicWave(re, im);
  waves.set(d, w);
  return w;
}
function rig() {
  if (ctx) return ctx;
  const a = audio();
  if (!a) return null;
  ctx = a;
  const glue = a.createDynamicsCompressor(); glue.threshold.value = -16; glue.ratio.value = 3;
  bus = a.createGain(); bus.gain.value = 0;
  glue.connect(a.destination); bus.connect(glue);
  // the jingle's own way out: it plays with the music off too, as long as the sound is on
  fx = a.createGain(); fx.gain.value = LEVEL; fx.connect(glue);
  // the tune's echo: a dotted eighth, dulled each time round
  lead = a.createGain(); lead.connect(bus);
  echo = a.createDelay(1); const fb = a.createGain(), lp = a.createBiquadFilter(), wet = a.createGain();
  fb.gain.value = 0.32; lp.type = "lowpass"; lp.frequency.value = 2600; wet.gain.value = 0.28;
  lead.connect(echo); echo.connect(lp).connect(fb).connect(echo); lp.connect(wet).connect(bus);
  noiseBuf = a.createBuffer(1, a.sampleRate, a.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // away from the page, still; back, the clock picks up from now
  document.addEventListener("visibilitychange", () => {
    if (!ctx) return;
    if (document.hidden) void ctx.suspend(); else { void ctx.resume(); t16 = Math.max(t16, ctx.currentTime + 0.05); }
  });
  return ctx;
}
type V = { wave: PeriodicWave | OscillatorType; vol: number; to?: AudioNode; decay?: number; vib?: number; slide?: number };
function note(t: number, m: number, dur: number, v: V) {
  if (!ctx || !bus) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  if (typeof v.wave === "string") o.type = v.wave as OscillatorType; else o.setPeriodicWave(v.wave);
  o.frequency.setValueAtTime(mtof(m + (v.slide ?? 0)), t);
  if (v.slide) o.frequency.exponentialRampToValueAtTime(mtof(m), t + 0.05);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(v.vol, t + 0.004);
  if (v.decay) g.gain.setTargetAtTime(v.vol * 0.55, t + 0.01, v.decay);
  g.gain.setTargetAtTime(0, t + Math.max(0.02, dur - 0.01), 0.012);
  if (v.vib && dur > 0.3) {
    const lfo = ctx.createOscillator(), lg = ctx.createGain();
    lfo.frequency.value = 5.6; lg.gain.value = v.vib;
    lfo.connect(lg).connect(o.detune);
    lfo.start(t + 0.18); lfo.stop(t + dur + 0.1);
  }
  o.connect(g).connect(v.to ?? bus);
  o.start(t); o.stop(t + dur + 0.12);
}
function drum(t: number, kind: "kick" | "snare" | "hat" | "open" | "crash", vol: number, to: AudioNode | null = bus) {
  if (!ctx || !to || !noiseBuf) return;
  if (kind === "kick") {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "triangle"; o.frequency.setValueAtTime(170, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.1);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    o.connect(g).connect(to); o.start(t); o.stop(t + 0.18);
    return;
  }
  const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  n.buffer = noiseBuf;
  const len = kind === "snare" ? 0.13 : kind === "hat" ? 0.035 : kind === "open" ? 0.14 : 0.7;
  f.type = kind === "snare" ? "bandpass" : "highpass";
  f.frequency.value = kind === "snare" ? 1900 : kind === "crash" ? 5000 : 7600; f.Q.value = kind === "snare" ? 0.8 : 0.7;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
  n.connect(f).connect(g).connect(to);
  n.start(t, Math.random() * 0.2); n.stop(t + len + 0.02);
  if (kind === "snare") note(t, 55, 0.05, { wave: "triangle", vol: vol * 0.9, slide: 7, to });
}

// ---- the player -----------------------------------------------------------------------------------------------------
let cur: Song = song(0), want: Tension = "calm", now: Tension = "calm", playing = false, held = false;
let step = 0, bar = 0, t16 = 0, timer = 0, quietTill = 0, nextSong: Song | null = null;
const LEVEL = 0.34;
const tempo = () => cur.bpm * (now === "calm" ? 1 : now === "anxious" ? 1.12 : 1.4);
const s16 = () => 60 / tempo() / 4;
const scaleNow = () => (now === "calm" ? cur.scale : DARK.get(cur.scale) ?? cur.scale);
const level = () => (feel.music && playing ? (held ? LEVEL * 0.3 : LEVEL) : 0);
function fade() { if (ctx && bus) bus.gain.setTargetAtTime(level(), ctx.currentTime, 0.12); }

function pump() {
  if (!ctx || ctx.state !== "running" || !playing) return;
  const T = ctx.currentTime;
  if (t16 < T) { t16 = T + 0.05; }
  while (t16 < T + 0.12) {
    if (t16 < quietTill) { t16 = quietTill; step = 0; bar = 0; if (nextSong) { cur = nextSong; nextSong = null; } continue; }
    const s = step % 16;
    if (s % 4 === 0 && want !== now) { now = want; if (echo) echo.delayTime.setValueAtTime(s16() * 3, t16); }
    if (s === 0 && step > 0) bar = (bar + 1) % 16;
    play(s, t16);
    // a swing pushes the off sixteenths late (calm only)
    const sw = now === "calm" ? cur.swing : 0, d = s16();
    t16 += s % 2 === 0 ? d * (1 + sw) : d * (1 - sw);
    step++;
  }
}
function play(s: number, t: number) {
  const sc = scaleNow(), c = cur.chords[bar], d = s16(), tonic = 60 + cur.pc - (cur.pc > 5 ? 12 : 0);
  const tri = [c, c + 2, c + 4].map((i) => tonic + semis(sc, i));
  const bass = 36 + cur.pc + (cur.pc > 7 ? -12 : 0) + semis(sc, c) - (semis(sc, c) > 9 ? 12 : 0);
  // the tune
  const lt = tonic + 12;
  for (const x of cur.tune[bar]) if (x.s === s) {
    const m = lt + semis(sc, x.i);
    const len = x.l * d * (now === "frenzy" ? 0.8 : 0.92);
    note(t, m, len, { wave: pulse(now === "calm" ? cur.lead : now === "anxious" ? 0.25 : 0.125), vol: cur.title ? 0.07 : now === "calm" ? 0.085 : 0.1, to: cur.echo && now === "calm" ? lead! : bus!, vib: cur.title ? 10 : 14, decay: cur.title ? 0.6 : now === "calm" ? 0.35 : 0 });
  }
  // the arpeggio, the second pulse
  const arpSeq = (k: number) => {
    const up = [...tri, tri[0] + 12];
    if (cur.arp === "up") return up[k % 4];
    if (cur.arp === "updown") return [up[0], up[1], up[2], up[3], up[2], up[1]][k % 6];
    return [up[0], up[2], up[1], up[3]][k % 4];
  };
  if (cur.title) { if (s % 2 === 0) note(t, arpSeq(s / 2), d * 1.8, { wave: pulse(cur.arpDuty), vol: 0.02, decay: 0.12 }); }
  else if (now === "calm") { if (s % 4 === 2) note(t, arpSeq(s / 2), d * 1.6, { wave: pulse(cur.arpDuty), vol: 0.03 }); }
  else if (now === "anxious") note(t, arpSeq(s), d * 0.7, { wave: pulse(cur.arpDuty), vol: 0.028 });
  else note(t, arpSeq(s) + 12, d * 0.6, { wave: pulse(0.125), vol: 0.03 });
  // the bass, the triangle
  if (cur.title) {
    if (s === 0) note(t, bass, d * 11.5, { wave: "triangle", vol: 0.16 });
    if (s === 12) note(t, bass + 7, d * 3.6, { wave: "triangle", vol: 0.1 });
    return;                                                 // (and no drums)
  }
  if (now === "calm") {
    if (s === 0) note(t, bass, d * 7.5, { wave: "triangle", vol: 0.2 });
    if (s === 8) note(t, cur.bassWalk ? bass + 7 : bass, d * 7.5, { wave: "triangle", vol: 0.17 });
  } else if (now === "anxious") {
    if (s % 2 === 0) note(t, s % 4 === 0 ? bass : bass + 12, d * 1.7, { wave: "triangle", vol: 0.19 });
  } else note(t, s % 2 === 0 ? bass : bass + 12, d * 0.85, { wave: "triangle", vol: 0.2 });
  // the drums
  if (now === "calm") {
    if (s === 0) drum(t, "kick", 0.32);
    if (s % 4 === 2) drum(t, "hat", 0.035);
  } else if (now === "anxious") {
    if (s === 0 || s === 8 || s === 10) drum(t, "kick", 0.36);
    if (s === 4 || s === 12) drum(t, "snare", 0.13);
    if (s % 2 === 0) drum(t, "hat", s % 4 === 2 ? 0.05 : 0.03);
  } else {
    if (s % 4 === 0) drum(t, "kick", 0.4);
    const fill = bar % 4 === 3 && s >= 12;
    if (s === 4 || s === 12 || fill) drum(t, "snare", fill ? 0.1 : 0.15);
    drum(t, s % 4 === 2 ? "open" : "hat", s % 4 === 2 ? 0.045 : 0.035);
    if (bar % 4 === 0 && s === 0) drum(t, "crash", 0.06);
  }
}

/** The music on, from song n's top (0 the title's), in the given mood. */
export function start(n: number, mood: Tension = "calm") {
  if (!rig() || !ctx) return;
  cur = song(n); nextSong = null; want = now = mood; playing = true; step = 0; bar = 0; quietTill = 0;
  t16 = ctx.currentTime + 0.06;
  if (echo) echo.delayTime.value = s16() * 3;
  if (!timer) timer = window.setInterval(pump, 25);
  fade();
}
/** The music off, faded. */
export function stop() { playing = false; fade(); }
/** How things stand on the clock: the mood comes in on the next beat. */
export function mood(m: Tension) { want = m; }
/** Softer under a pop-up, as the game holds still. */
export function hold(on: boolean) { if (on !== held) { held = on; fade(); } }
/** The Music switch moved. */
export function setOn() { fade(); }

/** A cargo shipped: its jingle, then song n from the top. */
export function shipped(n: number) {
  if (!rig() || !ctx) return;
  const t = ctx.currentTime + 0.03, base = 72 + cur.pc - (cur.pc > 5 ? 12 : 0), q = 0.075;
  jingle(t, base, q);
  quietTill = t + q * 16;
  nextSong = song(n);
  // the song's tail cut short under the jingle
  t16 = quietTill;
}
// the cargo-sent jingle: a coin's ching, up the major chord in sixteenths, a turn, and a held top with a crash under it
function jingle(t: number, b: number, q: number) {
  if ((!feel.music && !feel.sound) || !fx) return;
  const to = fx, v = 0.1;
  note(t, b + 23, q * 0.9, { wave: pulse(0.125), vol: v * 0.8, to });
  note(t + q, b + 28, q * 2, { wave: pulse(0.125), vol: v * 0.8, to });
  [0, 4, 7, 12, 16, 19].forEach((k, i) => note(t + q * (3 + i), b + k, q * 0.9, { wave: pulse(0.25), vol: v, to }));
  note(t + q * 9, b + 17, q * 0.9, { wave: pulse(0.25), vol: v, to });
  note(t + q * 10, b + 19, q * 6, { wave: pulse(0.5), vol: v * 1.1, to, vib: 18 });
  note(t + q * 10, b + 16, q * 6, { wave: pulse(0.25), vol: v * 0.5, to });
  note(t + q * 3, b - 24, q * 3, { wave: "triangle", vol: 0.22, to });
  note(t + q * 6, b - 17, q * 3, { wave: "triangle", vol: 0.22, to });
  note(t + q * 10, b - 12, q * 6, { wave: "triangle", vol: 0.24, to });
  drum(t + q * 10, "crash", 0.09, to); drum(t + q * 10, "kick", 0.35, to);
}

/** For the bench: what is playing. */
export const playingNow = () => ({ n: cur.n, mood: now, bpm: Math.round(tempo()), on: playing });
