// Sr. Cubo's clack: a short tick of plastic, made on the spot (no file to load). A slide is a clack; a square that
// pops round the end comes back on with a higher tock. The pixel looks (B, C) play it as a square-wave blip, as an
// old machine would. Quiet on purpose; the first touch wakes the audio (iOS won't before one).
import { feel } from "./prefs";

let ctx: AudioContext | null = null;
let noise: AudioBuffer | null = null;

/** The one audio context, the clacks' and the music's (./music.ts). */
export function audio(): AudioContext | null {
  if (ctx) return ctx;
  try {
    const A = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new A();
  } catch { return null; }
  const len = Math.floor(ctx.sampleRate * 0.035);
  noise = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 5);
  return ctx;
}

/** Wake the audio on a touch (iOS needs one before it plays anything). */
export function wake() {
  const a = audio();
  if (!a || a.state === "running") return;
  void a.resume();
  // (and a silent sample played inside the touch: some iOS builds open the audio only once something plays in one)
  try { const s = a.createBufferSource(); s.buffer = a.createBuffer(1, 1, a.sampleRate); s.connect(a.destination); s.start(0); } catch { /* no sound here */ }
}

/** A clack. pitch 1 for a slide, about 1.5 for the pop back on; chip for the pixel skin. */
export function clack(pitch = 1, chip = false) {
  if (!feel.sound) return;
  const a = audio();
  if (!a || a.state !== "running") return;
  const t = a.currentTime;
  const out = a.createGain();
  out.gain.value = 0.22;
  out.connect(a.destination);
  if (chip) {
    const o = a.createOscillator(), g = a.createGain();
    o.type = "square";
    o.frequency.setValueAtTime(660 * pitch, t);
    o.frequency.setValueAtTime(440 * pitch, t + 0.025);
    g.gain.setValueAtTime(0.25, t);
    g.gain.setValueAtTime(0, t + 0.05);
    o.connect(g).connect(out);
    o.start(t); o.stop(t + 0.06);
    return;
  }
  // the tick: a burst of noise through a narrow band
  const n = a.createBufferSource(), bp = a.createBiquadFilter(), ng = a.createGain();
  n.buffer = noise;
  bp.type = "bandpass"; bp.frequency.value = 2600 * pitch; bp.Q.value = 2.5;
  ng.gain.value = 0.9;
  n.connect(bp).connect(ng).connect(out);
  n.start(t);
  // the body: a short drop in pitch, the thock under the tick
  const o = a.createOscillator(), g = a.createGain();
  o.type = "sine";
  o.frequency.setValueAtTime(620 * pitch, t);
  o.frequency.exponentialRampToValueAtTime(190 * pitch, t + 0.045);
  g.gain.setValueAtTime(0.5, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
  o.connect(g).connect(out);
  o.start(t); o.stop(t + 0.07);
}

/** A set changing channel, cartoon style: a chip voice sliding down and back up, "bwip", over the snow's crackle. */
export function bwip() {
  if (!feel.sound) return;
  const a = audio();
  if (!a || a.state !== "running") return;
  const t = a.currentTime, o = a.createOscillator(), g = a.createGain();
  o.type = "square";
  o.frequency.setValueAtTime(880, t);
  o.frequency.exponentialRampToValueAtTime(220, t + 0.17);
  o.frequency.exponentialRampToValueAtTime(990, t + 0.36);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(0.06, t + 0.015);
  g.gain.setValueAtTime(0.06, t + 0.3);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
  o.connect(g).connect(a.destination);
  o.start(t); o.stop(t + 0.42);
  // under it, the snow's crackle: noise, loud at once, gone with the picture settling
  const len = Math.floor(a.sampleRate * 0.4), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < 0.3 ? 1 : 0.35);
  const n = a.createBufferSource(), hp = a.createBiquadFilter(), ng = a.createGain();
  n.buffer = buf; hp.type = "highpass"; hp.frequency.value = 900;
  ng.gain.setValueAtTime(0.0001, t);
  ng.gain.linearRampToValueAtTime(0.12, t + 0.01);
  ng.gain.setValueAtTime(0.12, t + 0.24);
  ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
  n.connect(hp).connect(ng).connect(a.destination);
  n.start(t); n.stop(t + 0.4);
}
