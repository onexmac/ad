// Ninja Tower's sound: every effect synthesised with Web Audio at the moment it plays, so the page carries no audio
// files. The context starts inside the first tap (iOS allows it nowhere else). Muting is kept on the device.
const KEY = "ninja-tower:muted";
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];

export function makeSound() {
  let ctx = null;
  let master = null;
  let noise = null;
  let wind = null;
  let muted = false;
  try { muted = localStorage.getItem(KEY) === "1"; } catch { /* private mode: not kept */ }

  function start() {
    if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.9;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 4;
    master.connect(comp).connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // the shaft's wind: filtered noise, very low, breathing slowly
    const src = ctx.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 380;
    const g = ctx.createGain();
    g.gain.value = 0.05;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.13;
    const lfoG = ctx.createGain();
    lfoG.gain.value = 0.025;
    lfo.connect(lfoG).connect(g.gain);
    src.connect(lp).connect(g).connect(master);
    src.start();
    lfo.start();
    wind = { lp, g };
  }

  const now = () => ctx.currentTime;
  function env(gainNode, t, a, peak, decay) {
    gainNode.gain.setValueAtTime(0.0001, t);
    gainNode.gain.exponentialRampToValueAtTime(peak, t + a);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, t + a + decay);
  }
  function burst({ type = "bandpass", f0 = 800, f1 = 2400, q = 1.2, peak = 0.3, a = 0.005, decay = 0.18, delay = 0 }) {
    if (!ctx || muted) return;
    const t = now() + delay;
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(f1, t + a + decay);
    const g = ctx.createGain();
    env(g, t, a, peak, decay);
    src.connect(f).connect(g).connect(master);
    src.start(t, Math.random() * 1.5);
    src.stop(t + a + decay + 0.05);
  }
  function tone({ type = "sine", f0 = 440, f1 = f0, peak = 0.2, a = 0.004, decay = 0.2, delay = 0, detune = 0 }) {
    if (!ctx || muted) return;
    const t = now() + delay;
    const o = ctx.createOscillator();
    o.type = type;
    o.detune.value = detune;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + a + decay);
    const g = ctx.createGain();
    env(g, t, a, peak, decay);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + a + decay + 0.05);
  }
  const note = (semi, base = 523.25) => base * Math.pow(2, semi / 12);

  return {
    start,
    get muted() { return muted; },
    toggle() {
      muted = !muted;
      try { localStorage.setItem(KEY, muted ? "1" : "0"); } catch { /* not kept */ }
      if (master) master.gain.setTargetAtTime(muted ? 0 : 0.9, now(), 0.02);
      return muted;
    },
    /** How fast the climb is, 0..1: the wind opens up with it. */
    speed(k) {
      if (!wind) return;
      wind.lp.frequency.setTargetAtTime(380 + k * 900, now(), 0.5);
      wind.g.gain.setTargetAtTime(0.04 + k * 0.05, now(), 0.5);
    },
    leap() { burst({ f0: 500, f1: 2600, q: 0.9, peak: 0.16, decay: 0.16 }); },
    flip() { burst({ f0: 2600, f1: 700, q: 1.4, peak: 0.14, decay: 0.12 }); tone({ type: "triangle", f0: 660, f1: 990, peak: 0.04, decay: 0.08 }); },
    land() { tone({ f0: 140, f1: 60, peak: 0.22, decay: 0.09 }); burst({ type: "lowpass", f0: 900, f1: 300, peak: 0.08, decay: 0.05 }); },
    slash(combo) {
      burst({ type: "highpass", f0: 3000, f1: 6000, q: 0.7, peak: 0.22, decay: 0.09 });
      const s = PENTA[Math.min(combo - 1, PENTA.length - 1)];
      tone({ type: "triangle", f0: note(s, 880), peak: 0.1, decay: 0.32 });
      tone({ type: "sine", f0: note(s + 12, 880), peak: 0.04, decay: 0.2, delay: 0.02 });
    },
    deflect() { tone({ type: "square", f0: 2400, f1: 1800, peak: 0.05, decay: 0.12 }); burst({ type: "highpass", f0: 4000, f1: 5000, peak: 0.12, decay: 0.05 }); },
    lantern(step) {
      const s = PENTA[step % PENTA.length];
      tone({ f0: note(s), peak: 0.12, decay: 0.45 });
      tone({ f0: note(s), peak: 0.04, decay: 0.45, delay: 0.12, detune: 6 });
    },
    zone() { [0, 7, 12].forEach((s, i) => tone({ type: "triangle", f0: note(s, 392), peak: 0.07, decay: 0.9, delay: i * 0.11 })); },
    best() { [0, 4, 7, 12].forEach((s, i) => tone({ type: "square", f0: note(s, 784), peak: 0.035, decay: 0.25, delay: i * 0.07 })); },
    die() {
      tone({ type: "sawtooth", f0: 220, f1: 55, peak: 0.16, decay: 0.7 });
      burst({ type: "lowpass", f0: 1800, f1: 120, q: 0.8, peak: 0.3, decay: 0.6 });
    },
    tap() { tone({ type: "square", f0: 1200, peak: 0.025, decay: 0.03 }); },
    destroy() { try { ctx?.close(); } catch { /* already closed */ } },
  };
}
