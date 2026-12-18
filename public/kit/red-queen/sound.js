// Sound (Marcos, 18 Dec: the menu's "sound"): wood on wood, made on the spot with Web Audio, no files. A piece set down
// knocks; a capture knocks twice, sharper; a block coming up thuds; the crowning rings; the win plays four notes up.
// Quiet by design: a tray on a table, not a game show. Off is remembered. iOS opens the sound only from a touch, so the
// first touch anywhere wakes it.
const KEY = 'red-queen-sound';
let on = (() => {try {return localStorage.getItem(KEY) !== 'off'} catch {return true}})(), ctx = null, master = null, buf = null;
export const soundOn = () => on;
export function setSound(v) {on = v; try {localStorage.setItem(KEY, v ? 'on' : 'off')} catch {} if (v) wake()}
function wake() {
  if (!on) return null;
  try {
    if (!ctx) {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return null;
      ctx = new A(); master = ctx.createGain(); master.gain.value = .55; master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
  } catch {return null}
  return ctx;
}
for (const ev of ['pointerdown', 'touchend', 'keydown']) addEventListener(ev, () => {if (on) wake()}, {capture: true, passive: true});
const noise = c => {
  if (buf) return buf;
  buf = c.createBuffer(1, c.sampleRate * .3 | 0, c.sampleRate); const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return buf;
};
const env = (g, t, a, peak, dec) => {g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + dec)};
function tone(c, t, type, f0, f1, peak, dec, a = .004) {
  const o = c.createOscillator(), g = c.createGain(); o.type = type;
  o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dec);
  env(g, t, a, peak, dec); o.connect(g).connect(master); o.start(t); o.stop(t + a + dec + .05);
}
function hiss(c, t, kind, f, q, peak, dec) {
  const n = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
  n.buffer = noise(c); fl.type = kind; fl.frequency.value = f; fl.Q.value = q; env(g, t, .002, peak, dec);
  n.connect(fl).connect(g).connect(master); n.start(t); n.stop(t + dec + .05);
}
// a piece set down: the click of its felt-less foot and the hollow of the tray under it
export function knock(pitch = 1, vol = 1, delay = 0) {
  const c = on && wake(); if (!c) return; const t = c.currentTime + delay;
  hiss(c, t, 'bandpass', 1700 * pitch, 2.2, .5 * vol, .045);
  tone(c, t, 'sine', 430 * pitch, 300 * pitch, .3 * vol, .09);
}
export const take = (delay = 0) => {knock(1.35, 1, delay); knock(.85, .75, delay + .075)};
// a block bursting up out of its slot
export function thud(delay = 0) {
  const c = on && wake(); if (!c) return; const t = c.currentTime + delay;
  tone(c, t, 'sine', 120, 58, .55, .3, .01); hiss(c, t, 'lowpass', 420, .7, .35, .18);
}
// the pawn spun into the red queen
export function crown(delay = 0) {
  const c = on && wake(); if (!c) return; const t = c.currentTime + delay;
  for (const [f, k] of [[880, 1], [1318.5, .55], [1760, .3]]) tone(c, t, 'sine', f * .8, f, .16 * k, .9, .02);
}
// the red square won: four notes up
export function win(delay = 0) {
  const c = on && wake(); if (!c) return; const t = c.currentTime + delay;
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(c, t + i * .09, 'triangle', f, f, .14, .75, .006));
}
// a key in the menu
export const tick = () => knock(2.4, .35);
