// The remix's show (the Sidebar, for now): what a hold kept on past two seconds sets off round the cube, drawn flat
// over the room in a canvas of its own, on twelves as anime effects are. From the moment the remix is caught:
//   0 → 0.7 s   smears: crescents whipping round the cube, faster and faster, as the mix speeds up
//   0.4 → 1 s   lightning: bolts crackling out of it, new ones every frame, a blue glow behind them, sparks
//   1 s         a flash as it lands mixed
//   1 → 2.5 s   smoke: puffs bursting out of it and drifting off, getting smaller until they are gone
// It draws round wherever the cube is on the screen (x, y, and r, how far a touch on it reaches), and only while it runs.
//
//   const fx = makeRemixFx(host, canvas, sheetUrl);   fx.start(now, dir);   fx.frame(now, x, y, r);   fx.stop();
//
// With a sheet (fx/remix.webp: frames of an anime effects animation made in Weave, keyed from black, see its
// CREDITS.md) it plays those frames instead, on twelves, a picture a twelfth of a second, as SHEET lays them out:
// the smear as a spinning ring, the lightning, the flash as it lands, then a burst of smoke that hides the cube and
// opens from the middle, puffing away fast. Until the sheet has loaded, it draws its own.

const TAU = Math.PI * 2, FPS = 12, END = 2.5;
// the sheet: its frames, in a grid; a frame's side in the sheet, and drawn on screen as a share of the cube's size
const SHEET = { frames: 28, cols: 6, size: 512, scale: 6.2 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const span = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const out = (k) => 1 - Math.pow(1 - k, 3);

export function makeRemixFx(host, under, sheetUrl) {
  const c = document.createElement('canvas'); c.className = 'fx'; c.setAttribute('aria-hidden', 'true');
  under.after(c);
  const cs = getComputedStyle(host), tok = (n) => cs.getPropertyValue(n).trim();
  const C = {
    bolt: tok('--fx-bolt'), core: tok('--fx-core'), glow: tok('--fx-glow'), spark: tok('--fx-spark'), flash: tok('--fx-flash'),
    smear: tok('--fx-smear'), smearEdge: tok('--fx-smear-edge'), smoke: tok('--fx-smoke'), smokeShade: tok('--fx-smoke-shade'),
  };
  let t0 = -1, last = -1, seed = 1, dir = 1, w = 0, h = 0, dpr = 1, sheet = null;
  if (sheetUrl) { const im = new Image(); im.decoding = 'async'; im.onload = () => { sheet = im; }; im.src = sheetUrl; }   // fetched now, so it is there by the first remix
  const g = c.getContext('2d');
  const rng = (s) => { let x = s >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };

  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = c.clientWidth, ch = c.clientHeight;
    if (cw !== w || ch !== h) { w = cw; h = ch; c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
  }
  function clear() { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); }

  // a crescent: from a0 to a1 round (x, y) at radius R, thickest in its middle, sharp at both ends
  function crescent(x, y, R, a0, a1, th) {
    g.beginPath();
    const N = 18;
    for (let i = 0; i <= N; i++) { const s = i / N, a = a0 + (a1 - a0) * s, rr = R + th * Math.sin(Math.PI * s) * 0.5; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    for (let i = N; i >= 0; i--) { const s = i / N, a = a0 + (a1 - a0) * s, rr = R - th * Math.sin(Math.PI * s) * 0.35; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    g.closePath();
  }
  function smears(x, y, R, k, rnd) {
    const a = span(k, 0, 0.08) * (1 - span(k, 0.55, 0.7));
    if (a <= 0) return;
    const spin = dir * (k * 7 + k * k * 16);            // faster and faster
    g.save(); g.globalAlpha = a;
    for (let i = 0; i < 6; i++) {
      const base = spin + i * TAU / 6 + (rnd() - 0.5) * 0.25, rad = R * (1.1 + (i % 2) * 0.28 + rnd() * 0.08), len = 1.0 + rnd() * 0.6, th = R * (0.22 + rnd() * 0.1);
      const a0 = dir > 0 ? base - len : base, a1 = dir > 0 ? base : base + len;
      crescent(x, y, rad, a0, a1, th); g.fillStyle = C.smear; g.fill(); g.strokeStyle = C.smearEdge; g.lineWidth = 1.6; g.stroke();
      crescent(x, y, rad + th * 0.12, a0 + (a1 - a0) * 0.3, a1 - (a1 - a0) * 0.12, th * 0.35); g.fillStyle = C.core; g.fill();   // its shine
    }
    g.restore();
  }
  // a bolt: jagged from one point to another, each half bent aside by a share of its length, three times over
  function boltPath(x0, y0, x1, y1, rnd, depth) {
    let pts = [[x0, y0], [x1, y1]];
    for (let d = 0; d < depth; d++) {
      const next = [pts[0]];
      for (let i = 1; i < pts.length; i++) {
        const [ax, ay] = pts[i - 1], [bx, by] = pts[i], l = Math.hypot(bx - ax, by - ay), off = (rnd() - 0.5) * l * 0.55;
        next.push([(ax + bx) / 2 - (by - ay) / l * off, (ay + by) / 2 + (bx - ax) / l * off], pts[i]);
      }
      pts = next;
    }
    return pts;
  }
  function strokePath(pts, width, col) { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const p of pts) g.lineTo(p[0], p[1]); g.lineWidth = width; g.strokeStyle = col; g.stroke(); }
  function lightning(x, y, R, k, rnd) {
    const a = span(k, 0.4, 0.46) * (1 - span(k, 1.0, 1.08));
    if (a <= 0) return;
    g.save(); g.globalAlpha = a;
    const glow = g.createRadialGradient(x, y, R * 0.5, x, y, R * 2.1);   // the air round it, lit blue
    glow.addColorStop(0, C.glow); glow.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = glow; g.beginPath(); g.arc(x, y, R * 2.1, 0, TAU); g.fill();
    g.lineCap = 'round'; g.lineJoin = 'round';
    const n = k > 0.7 ? 6 : 4;
    for (let i = 0; i < n; i++) {
      const an = rnd() * TAU, r0 = R * (0.55 + rnd() * 0.25), an1 = an + (rnd() - 0.5) * 1.3, r1 = R * (1.45 + rnd() * 0.6);
      const pts = boltPath(x + Math.cos(an) * r0, y + Math.sin(an) * r0, x + Math.cos(an1) * r1, y + Math.sin(an1) * r1, rnd, 4);
      strokePath(pts, 9, C.glow); strokePath(pts, 4, C.bolt); strokePath(pts, 1.4, C.core);
      const j = 2 + Math.floor(rnd() * (pts.length - 4)), [bx, by] = pts[j], ba = Math.atan2(by - y, bx - x) + (rnd() - 0.5) * 1.6, bl = R * (0.3 + rnd() * 0.3);   // a fork
      const fork = boltPath(bx, by, bx + Math.cos(ba) * bl, by + Math.sin(ba) * bl, rnd, 3);
      strokePath(fork, 2.6, C.bolt); strokePath(fork, 1, C.core);
    }
    for (let i = 0; i < 7; i++) {                        // sparks: little orange zigzags flying off
      const an = rnd() * TAU, rr = R * (1.0 + rnd() * 0.9), sx = x + Math.cos(an) * rr, sy = y + Math.sin(an) * rr, l = 5 + rnd() * 8;
      g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + Math.cos(an + 0.6) * l, sy + Math.sin(an + 0.6) * l); g.lineTo(sx + Math.cos(an - 0.3) * l * 1.6, sy + Math.sin(an - 0.3) * l * 1.6);
      g.lineWidth = 2.2; g.strokeStyle = C.spark; g.stroke();
    }
    g.restore();
  }
  function flash(x, y, R, k, rnd) {
    const f = span(k, 0.98, 1.2);
    if (f <= 0 || f >= 1) return;
    g.save(); g.globalAlpha = 1 - f;
    g.fillStyle = C.flash;
    const n = 12, r0 = R * (0.5 + f * 0.4), r1 = R * (1.4 + f * 0.9);
    g.beginPath();
    for (let i = 0; i < n; i++) {                        // a starburst of spikes
      const a = i / n * TAU + rnd() * 0.15, wdt = 0.09;
      g.moveTo(x + Math.cos(a - wdt) * r0, y + Math.sin(a - wdt) * r0);
      g.lineTo(x + Math.cos(a) * r1 * (0.8 + rnd() * 0.4), y + Math.sin(a) * r1 * (0.8 + rnd() * 0.4));
      g.lineTo(x + Math.cos(a + wdt) * r0, y + Math.sin(a + wdt) * r0);
    }
    g.fill();
    g.lineWidth = 3; g.strokeStyle = C.core; g.beginPath(); g.arc(x, y, R * (0.9 + f * 0.8), 0, TAU); g.stroke();
    g.restore();
  }
  // smoke: puffs of round lumps, a lavender side under a white one, each bursting out, drifting off and shrinking away
  function smoke(x, y, R, k) {
    if (k < 0.96) return;
    for (let i = 0; i < 10; i++) {
      const pr = rng(seed + 977 * (i + 1)), st = 0.96 + (i % 5) * 0.04, t = k - st;
      if (t < 0) continue;
      const life = 1.25 + pr() * 0.25, s = t / life;
      if (s >= 1) continue;
      const an = i / 10 * TAU + pr() * 0.4, d = R * (0.9 + out(span(t, 0, 0.6)) * (0.6 + pr() * 0.5));
      const px = x + Math.cos(an) * d, py = y + Math.sin(an) * d - out(s) * R * 0.25;   // and rising a little
      const scale = R * (0.36 + pr() * 0.14) * (s < 0.08 ? 0.45 + s * 6.9 : 1 - (s - 0.08) / 0.92 * 0.9);   // a pop, then smaller and smaller
      const lumps = [[0, 0, 0.95]];
      for (let j = 0; j < 6; j++) { const la = pr() * TAU, ld = 0.45 + pr() * 0.45; lumps.push([Math.cos(la) * ld, Math.sin(la) * ld * 0.8, 0.45 + pr() * 0.4]); }
      g.save(); g.globalAlpha = 1 - span(s, 0.7, 1);
      g.fillStyle = C.smokeShade;
      for (const [lx, ly, lr] of lumps) { g.beginPath(); g.arc(px + (lx + 0.12) * scale, py + (ly + 0.14) * scale, lr * scale, 0, TAU); g.fill(); }
      g.fillStyle = C.smoke;
      for (const [lx, ly, lr] of lumps) { g.beginPath(); g.arc(px + (lx - 0.05) * scale, py + (ly - 0.07) * scale, lr * scale * 0.86, 0, TAU); g.fill(); }
      g.restore();
    }
  }

  function start(now, spin) { t0 = now; last = -1; dir = spin < 0 ? -1 : 1; seed = 1 + Math.floor(Math.random() * 1e9); }
  function stop() { if (t0 < 0) return; t0 = -1; clear(); }
  function frame(now, x, y, r) {
    if (t0 < 0) return;
    const k = (now - t0) / 1000;
    if (k > (sheet ? SHEET.frames / FPS : END)) { stop(); return; }
    const step = Math.floor(k * FPS);
    if (step === last) return;                          // on twelves: a new picture only every twelfth of a second
    last = step; size(); clear();
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const kq = step / FPS, R = r * 0.62, rnd = rng(seed + step * 7919);
    if (sheet) {                                        // the frames from the sheet, round the cube
      const i = Math.min(SHEET.frames - 1, step), sz = SHEET.size, S = R * SHEET.scale;
      g.save(); if (dir < 0) { g.translate(x * 2, 0); g.scale(-1, 1); }   // the other way round, now and then
      g.drawImage(sheet, (i % SHEET.cols) * sz, Math.floor(i / SHEET.cols) * sz, sz, sz, x - S / 2, y - S / 2, S, S);
      g.restore();
      return;
    }
    smears(x, y, R, kq, rnd);
    lightning(x, y, R, kq, rnd);
    flash(x, y, R, kq, rnd);
    smoke(x, y, R, kq);
  }
  return { start, stop, frame, running: () => t0 >= 0, el: c };
}
