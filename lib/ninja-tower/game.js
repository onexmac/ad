// Ninja Tower: an endless drop down a tower's shaft. The ninja slides down one wall; spikes come up from below, each
// on one wall, and a tap on the left or right half of the screen puts the ninja on that wall. The spikes keep to one
// wall for a run, then switch. The fall gets faster the deeper it goes, and every 200 m the tower changes its light.
//
// Everything is drawn in a small canvas, a few pixels to the screen pixel (about 130 across on a phone), and scaled up
// by a whole number so every pixel stays square. World y runs up from the ground floor; 10 px are a metre.
import { drawText, textWidth, FLAP } from "./font.js";
import { makeSound } from "./sound.js";

const M = 10;                 // pixels per metre
const NW = 8, NH = 11;        // the ninja's body (its hitbox), in pixels
const ZONE_M = 200;           // metres per zone
const ZONE_BLEND_M = 24;      // metres over which one zone's light gives way to the next
const BEST_KEY = "ninja-tower:best";
const RUNS_KEY = "ninja-tower:runs";
const BEST_M_KEY = "ninja-tower:best-m";
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

// the five lights of the tower, in the order they come, then round again
const ZONES = [
  { name: "DUSK SHAFT", sky0: "#f6c6a0", sky1: "#5b4c80", glow: "#ffe7a6", far: "#3d3656", far2: "#7a6690", lit: "#ff9d86",
    mid: "#2b2742", wall: "#25223a", wallDk: "#17152a", wallHi: "#6a5a8c", fog: "#8b77ad", rain: "#d6c6f0", rim: "#9a89c4", rainN: 26 },
  { name: "GREY MONOLITHS", sky0: "#cdd5d4", sky1: "#5c6a6d", glow: "#ffffff", far: "#4a5759", far2: "#8a9899", lit: "#eef6f4",
    mid: "#344040", wall: "#283133", wallDk: "#192022", wallHi: "#74888a", fog: "#9aaaaa", rain: "#e4ecec", rim: "#a9bcbc", rainN: 14 },
  { name: "RED SUN", sky0: "#dcd8d0", sky1: "#a7a198", glow: "#f2efe8", far: "#2c2930", far2: "#8e8890", lit: "#e24a3f",
    mid: "#211e26", wall: "#1f1d24", wallDk: "#131217", wallHi: "#726c78", fog: "#c4bfb6", rain: "#ffffff", rim: "#b7b0bc", rainN: 8,
    sun: "#e24a3f" },
  { name: "RAIN WORKS", sky0: "#d3e8e4", sky1: "#7a9f9b", glow: "#ffffff", far: "#5a7a76", far2: "#9cbdb8", lit: "#ffd24a",
    mid: "#3a5350", wall: "#263735", wallDk: "#172320", wallHi: "#729591", fog: "#afcec9", rain: "#ffffff", rim: "#acd2cc", rainN: 70 },
  { name: "NIGHT GATE", sky0: "#40468a", sky1: "#131430", glow: "#a6dcff", far: "#24264e", far2: "#3c4180", lit: "#ff6ad5",
    mid: "#1b1c3a", wall: "#15152a", wallDk: "#0c0c1a", wallHi: "#4b4e96", fog: "#30347a", rain: "#8a90e0", rim: "#7a7fd4", rainN: 34 },
];
// the ninja on the wall, facing up the tower, hands and feet on the stones at the left
const CLIMB = [
  [
    "k..kkk..",
    ".k.kkkk.",
    "..kkkkee",
    "...kkkk.",
    "...kkk..",
    "kk.kkk..",
    "..kkkk..",
    "...ccc..",
    "k..kkk..",
    ".kk..k..",
    ".....k..",
    "....kk..",
  ],
  [
    "...kkk..",
    "..kkkkk.",
    "..kkkkee",
    "k..kkkk.",
    ".k.kkk..",
    "..kkkk..",
    "...kkk..",
    "...ccc..",
    "...kkkk.",
    "k.k...k.",
    ".k....k.",
    "......kk",
  ],
  [
    "...kkk..",
    "..kkkkk.",
    "..kkkkee",
    "...kkkk.",
    "k..kkk..",
    ".kkkkk..",
    "...kkk..",
    "...ccc..",
    "..kkkk..",
    ".k...k..",
    "k....k..",
    "....kk..",
  ],
];
const INK = {
  body: "#0d0c13", cloth: "#2c2939", eye: "#62f4e8", scarf: "#ff4f4f", blade: "#f4f2ff",
  spirit: "#2b2046", spiritHi: "#4a3a72", spiritEye: "#ff5cf0", lantern: "#62f4e8", lanternCore: "#ffffff",
  iron: "#0c0b11", danger: "#ff4f4f", panel: "#0d0c14", panelLine: "#3b3752", text: "#f4f1ff", dim: "#8f89ad",
};

// ---------- small helpers ----------
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const rand = (a, b) => a + Math.random() * (b - a);
function hash(n) { n = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); n ^= n >>> 13; n = Math.imul(n, 0xc2b2ae35); n ^= n >>> 16; return (n >>> 0) / 4294967296; }
const hexRgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const rgbHex = (c) => "#" + c.map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0")).join("");
const mixHex = (a, b, t) => { const A = hexRgb(a), B = hexRgb(b); return rgbHex([lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t)]); };
function mixZone(a, b, t) {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const o = { name: b.name, rainN: Math.round(lerp(a.rainN, b.rainN, t)), sun: a.sun || b.sun, sunK: (a.sun ? 1 - t : 0) + (b.sun ? t : 0) };
  for (const k of Object.keys(a)) if (typeof a[k] === "string" && a[k][0] === "#" && b[k]) o[k] = mixHex(a[k], b[k], t);
  o.sun = b.sun || a.sun;
  return o;
}

export function mountNinjaTower(root, opts = {}) {
  const canvas = document.createElement("canvas");
  canvas.className = "nt-canvas";
  canvas.setAttribute("aria-label", "Ninja Tower");
  canvas.tabIndex = 0;
  root.appendChild(canvas);
  const out = canvas.getContext("2d");
  const buf = document.createElement("canvas");
  const g = buf.getContext("2d");
  const skyCan = document.createElement("canvas");
  const skyG = skyCan.getContext("2d");
  const sfx = makeSound();

  let W = 168, H = 320, S = 2, WALL = 22;
  let pal = ZONES[0], skyKey = "";
  let best = 0, bestM = 0, runs = 0;
  try {
    best = Number(localStorage.getItem(BEST_KEY)) || 0;
    bestM = Number(localStorage.getItem(BEST_M_KEY)) || 0;
    runs = Number(localStorage.getItem(RUNS_KEY)) || 0;
  } catch { /* not kept */ }

  // ---------- state ----------
  let state = "title";           // title | play | dead | paused
  let pausedFrom = "play";
  let time = 0, freeze = 0, slowmo = 0, shake = 0;
  let camY = 0;
  let ents = [], parts = [], floats = [], trail = [];
  let score = 0, maxY = 0, combo = 0, comboT = 0;
  let deadT = 0, cardK = 0, cardV = 0, newBest = false, bestAtStart = 0;
  let wipe = 0, wipeDir = 0, wipeThen = null;
  let zoneIdx = 0, banner = null;
  let gen = null;
  let hints = {};
  let rain = [];
  const n = { side: 0, x: 0, y: 8, st: "wall", p: 0, from: 0, to: 1, flipped: false, phase: 0, squash: 0, vx: 0, vy: 0, rot: 0, blink: 0 };
  let scarf = [];

  const wallX = (side) => (side === 0 ? WALL : W - WALL - NW);
  const sy = (wy) => Math.round(H - (wy - camY));

  // ---------- sizing ----------
  function resize() {
    const r = root.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const bw = Math.max(1, Math.round(r.width * dpr)), bh = Math.max(1, Math.round(r.height * dpr));
    canvas.width = bw; canvas.height = bh;
    S = Math.max(2, Math.round(bw / 132));
    W = Math.ceil(bw / S); H = Math.ceil(bh / S);
    buf.width = W; buf.height = H;
    skyCan.width = W; skyCan.height = H;
    WALL = Math.round(W * 0.13);
    skyKey = "";
    out.imageSmoothingEnabled = false;
    if (state === "title") n.x = wallX(n.side);
    else if (n.st === "wall") n.x = wallX(n.side);
    rain = Array.from({ length: 90 }, () => ({ x: rand(0, W), y: rand(0, H), l: rand(3, 7), v: rand(160, 260) }));
  }
  const ro = new ResizeObserver(resize);
  ro.observe(root);
  resize();

  // ---------- the zone's light ----------
  function zoneAt(m) {
    const z = Math.max(0, Math.floor(m / ZONE_M));
    const local = m - z * ZONE_M;
    const cur = ZONES[z % ZONES.length];
    if (z === 0) return { z, P: cur, k: 1 };
    const prev = ZONES[(z - 1) % ZONES.length];
    const k = smooth(local / ZONE_BLEND_M);
    return { z, P: mixZone(prev, cur, Math.round(k * 16) / 16), k: Math.round(k * 16) / 16 };
  }
  function buildSky(P, key) {
    if (key === skyKey) return;
    skyKey = key;
    const img = skyG.createImageData(W, H);
    const d = img.data;
    const c0 = hexRgb(P.sky0), c1 = hexRgb(P.sky1), gl = hexRgb(P.glow);
    const sunC = P.sun ? hexRgb(P.sun) : null;
    const sunK = P.sunK ?? (P.sun ? 1 : 0);
    const scx = W / 2, scy = H * 0.3, sr = W * 0.21;
    const STEP = 9;
    for (let y = 0; y < H; y++) {
      const t = y / (H - 1);
      for (let x = 0; x < W; x++) {
        const dx = (x - W / 2) / (W * 0.19);
        const gi = Math.exp(-dx * dx) * Math.pow(1 - t, 1.6) * 0.9;
        let r = lerp(c0[0], c1[0], t), gg = lerp(c0[1], c1[1], t), b = lerp(c0[2], c1[2], t);
        r = lerp(r, gl[0], gi); gg = lerp(gg, gl[1], gi); b = lerp(b, gl[2], gi);
        if (sunC && sunK > 0) {
          const ddx = x - scx, ddy = y - scy;
          if (ddx * ddx + ddy * ddy < sr * sr) {
            const below = ddy > 0 ? ddy / sr : 0;          // the lower half breaks into lines, as a sun on water
            const gap = below > 0.15 && ((y - Math.round(scy)) % 4) < Math.round(below * 3.2);
            if (!gap) { r = lerp(r, sunC[0], sunK); gg = lerp(gg, sunC[1], sunK); b = lerp(b, sunC[2], sunK); }
          }
        }
        const th = (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16 - 0.5;
        const i = (y * W + x) * 4;
        d[i] = Math.round(r / STEP + th) * STEP;
        d[i + 1] = Math.round(gg / STEP + th) * STEP;
        d[i + 2] = Math.round(b / STEP + th) * STEP;
        d[i + 3] = 255;
      }
    }
    skyG.putImageData(img, 0, 0);
  }

  // ---------- the tower, made ahead of the fall ----------
  // The ninja drops down the shaft, sliding on one wall; the spikes come up from below, each on one wall. A tap on the
  // left half of the screen puts the ninja on the left wall, on the right half on the right wall. The spikes keep to
  // one wall for a run, so a rhythm forms, then they switch; deeper down the runs get shorter and now and then they
  // zigzag, one wall then the other.
  const DASH_T = 0.085;                                       // seconds from wall to wall
  const fallSpeed = (m) => 105 + 150 * (1 - Math.exp(-m / 400));
  const depthOf = (wy) => Math.max(0, -wy / M);

  function resetWorld() {
    ents = []; parts = []; floats = []; trail = [];
    score = 0; maxY = 0; combo = 0; comboT = 0;
    zoneIdx = 0; banner = null; newBest = false;
    Object.assign(n, { side: 0, y: 0, st: "wall", p: 0, from: 0, to: 1, flipped: false, phase: 0, squash: 0, rot: 0 });
    n.x = wallX(0);
    camY = n.y - H * 0.7;
    scarf = Array.from({ length: 6 }, (_, i) => ({ x: n.x + 2, y: n.y + 9 + i * 2, px: n.x + 2, py: n.y + 9 + i * 2 }));
    gen = { y: -H * 0.75, side: Math.random() < 0.5 ? 0 : 1, run: 5, zig: false, k: 0 };
    hints = runs < 3 ? { first: true } : {};
    bestAtStart = best;
  }

  function addRow() {
    const m = depthOf(gen.y);
    const d = clamp(m / 500, 0, 1);
    const v = fallSpeed(m);
    if (gen.run <= 0) {
      // a new run: usually the other wall, held for a while; deeper down, shorter runs and zigzags
      gen.zig = d > 0.2 && Math.random() < lerp(0.1, 0.35, d);
      gen.side = Math.random() < 0.8 ? 1 - gen.side : gen.side;
      gen.run = gen.zig ? Math.round(rand(3, 6)) : Math.round(rand(lerp(5, 2, d), lerp(9, 5, d)));
    }
    const side = gen.zig ? (gen.k % 2 === 0 ? gen.side : 1 - gen.side) : gen.side;
    const len = Math.round(rand(12, lerp(20, 26, d)));
    // the gap after it: always time enough to cross, less the deeper it goes
    const gap = Math.max(v * (DASH_T + lerp(0.26, 0.15, d)), lerp(26, 14, d) * rand(0.9, 1.25));
    ents.push({ t: "spikes", side, y1: gen.y, y0: gen.y - len, passed: false });
    if (hints.first && gen.k === 0) ents.push({ t: "hint", y: gen.y + 18, text: side === 0 ? "TAP RIGHT" : "TAP LEFT", key: "first" });
    gen.k++;
    gen.run--;
    gen.y -= len + gap;
  }

  // ---------- particles and words ----------
  function burstAt(x, y, count, color, spd = 60, life = 0.5, grav = -120) {
    for (let i = 0; i < count; i++) {
      const a = rand(0, Math.PI * 2), s = rand(spd * 0.3, spd);
      parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(life * 0.5, life), max: life, c: color, g: grav });
    }
  }
  function floatText(x, y, text, color) { floats.push({ x, y, text, c: color, t: 0 }); }

  // ---------- input ----------
  function hudHit(x, y) {
    if (y > H - 22) {
      if (x < 24 && (state === "play" || state === "paused")) return "pause";
      if (x > W - 24) return "sound";
    }
    return null;
  }
  function tap(x, y) {
    sfx.start();
    const h = hudHit(x, y);
    if (h === "sound") { sfx.toggle(); sfx.tap(); return; }
    if (h === "pause") { togglePause(); return; }
    if (wipeDir) return;
    const side = x < W / 2 ? 0 : 1;
    if (state === "paused") { togglePause(); return; }
    if (state === "title") { begin(); go(side); return; }
    if (state === "dead") {
      if (deadT < 0.9) return;
      sfx.tap();
      wipeDir = 1; wipe = 0;
      wipeThen = () => { resetWorld(); state = "title"; };
      return;
    }
    if (state === "play" && freeze <= 0) go(side);
  }
  function begin() {
    state = "play";
    runs++;
    try { localStorage.setItem(RUNS_KEY, String(runs)); } catch { /* not kept */ }
  }
  /** Puts the ninja on a wall: a dash across if it is the other one, a little press into it if it is the same. */
  function go(side) {
    const at = n.st === "dash" ? n.to : n.side;
    if (side === at) { if (n.st === "wall") n.squash = 0.08; return; }
    if (n.st === "dash") { const f = n.from; n.from = n.to; n.to = f; n.p = 1 - n.p; }
    else { n.st = "dash"; n.p = 0; n.from = n.side; n.to = side; }
    sfx.leap();
  }
  function togglePause() {
    if (state === "paused") { state = pausedFrom; last = performance.now(); }
    else if (state === "play") { pausedFrom = state; state = "paused"; }
  }
  const toLocal = (e) => {
    const r = canvas.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * (canvas.width / S), ((e.clientY - r.top) / r.height) * (canvas.height / S)];
  };
  const onDown = (e) => { e.preventDefault(); canvas.focus({ preventScroll: true }); const [x, y] = toLocal(e); tap(x, y); };
  const onKey = (e) => {
    if (e.repeat) return;
    if (e.code === "ArrowLeft" || e.code === "KeyA") { e.preventDefault(); tap(W * 0.25, H / 2); }
    else if (e.code === "ArrowRight" || e.code === "KeyD") { e.preventDefault(); tap(W * 0.75, H / 2); }
    else if (e.code === "Space" || e.code === "Enter") { e.preventDefault(); tap(n.side === 0 ? W * 0.75 : W * 0.25, H / 2); }
    else if (e.code === "KeyP" || e.code === "Escape") togglePause();
    else if (e.code === "KeyM") sfx.toggle();
  };
  const onVis = () => { if (document.hidden && state === "play") { pausedFrom = "play"; state = "paused"; } };
  canvas.addEventListener("pointerdown", onDown);
  const stopTouch = (e) => e.preventDefault();
  canvas.addEventListener("touchstart", stopTouch, { passive: false });
  canvas.addEventListener("touchmove", stopTouch, { passive: false });
  window.addEventListener("keydown", onKey);
  document.addEventListener("visibilitychange", onVis);

  // ---------- the fall ----------
  let god = false;
  function die() {
    if (n.st === "dead" || god) return;
    n.st = "dead";
    state = "dead";
    deadT = 0; cardK = 0; cardV = 0;
    n.vx = n.x < W / 2 ? 80 : -80;
    n.vy = 150;
    freeze = 0.16; slowmo = 0.7; shake = 5;
    burstAt(n.x + NW / 2, n.y + NH / 2, 22, INK.scarf, 90, 0.8);
    burstAt(n.x + NW / 2, n.y + NH / 2, 10, INK.blade, 70, 0.5);
    sfx.die();
    try { navigator.vibrate?.(40); } catch { /* no vibration */ }
    if (score > best) { best = score; newBest = true; try { localStorage.setItem(BEST_KEY, String(best)); } catch { /* not kept */ } }
    const mm = Math.floor(maxY / M);
    if (mm > bestM) { bestM = mm; try { localStorage.setItem(BEST_M_KEY, String(bestM)); } catch { /* not kept */ } }
  }

  function step(dt) {
    time += dt;
    const m = depthOf(n.y);
    const v = fallSpeed(m);

    if (state === "play") {
      n.y -= v * dt;
      if (n.st === "wall") {
        n.x = wallX(n.side);
        n.phase += dt * 3;
        // the hand on the wall throws up a few sparks as it slides
        if (Math.random() < dt * 22) parts.push({ x: n.side === 0 ? WALL + 1 : W - WALL - 2, y: n.y + rand(2, 9), vx: (n.side === 0 ? 1 : -1) * rand(5, 25), vy: rand(30, 70), life: rand(0.15, 0.35), max: 0.35, c: pal.rim, g: 0 });
      } else if (n.st === "dash") {
        n.p += dt / DASH_T;
        const p = Math.min(1, n.p);
        n.x = lerp(wallX(n.from), wallX(n.to), easeInOut(p));
        n.rot += dt * 30 * (n.to === 1 ? 1 : -1);
        trail.push({ x: n.x, y: n.y, rot: n.rot, a: 1 });
        if (n.p >= 1) {
          n.st = "wall"; n.side = n.to; n.x = wallX(n.side); n.squash = 0.1;
          sfx.land();
          burstAt(n.side === 0 ? WALL + 1 : W - WALL - 1, n.y + 4, 5, pal.rim, 30, 0.3, 40);
        }
      }
      if (n.squash > 0) n.squash -= dt;
      maxY = Math.max(maxY, -n.y);
      sfx.speed(clamp((v - 105) / 150, 0, 1));

      // the camera keeps the ninja high on the screen, so the spikes are seen coming from below
      const target = n.y - H * 0.7;
      camY += (target - camY) * Math.min(1, dt * 9);

      // the zone
      const zi = Math.floor(depthOf(camY + H * 0.4) / ZONE_M);
      if (zi > zoneIdx) {
        zoneIdx = zi;
        banner = { text: ZONES[zi % ZONES.length].name + (zi >= ZONES.length ? " " + roman(Math.floor(zi / ZONES.length) + 1) : ""), t: 0 };
        sfx.zone();
      }

      // make the tower below
      while (gen.y > camY - H * 1.2) addRow();

      const nx0 = n.x + 1, nx1 = n.x + NW - 1, ny0 = n.y, ny1 = n.y + NH - 1;
      for (const e of ents) {
        if (e.t === "spikes") {
          const x0 = e.side === 0 ? WALL : W - WALL - 6, x1 = x0 + 6;
          if (nx1 > x0 && nx0 < x1 && ny1 > e.y0 && ny0 < e.y1) { die(); break; }
          if (!e.passed && ny1 < e.y0) {
            e.passed = true;
            score++;
            if (score % 25 === 0) { sfx.lantern(Math.floor(score / 25) - 1); floatText(W / 2, n.y - 8, String(score), INK.eye); }
            if (best > 0 && !newBest && score > bestAtStart) { newBest = true; sfx.best(); floatText(W / 2, n.y - 18, "NEW BEST!", INK.eye); }
          }
        } else if (e.t === "hint") {
          if (!e.done && n.y < e.y - 30) e.done = true;
        }
      }
      ents = ents.filter((e) => (e.t === "spikes" ? e.y0 : e.y) < camY + H + 60);
    } else if (state === "dead") {
      deadT += dt;
      n.vy -= 420 * dt;
      n.x += n.vx * dt; n.y += n.vy * dt;
      n.rot += dt * 14;
      if (n.x < WALL) { n.x = WALL; n.vx = -n.vx * 0.4; }
      if (n.x > W - WALL - NW) { n.x = W - WALL - NW; n.vx = -n.vx * 0.4; }
      if (deadT > 0.75) {
        const k = 170, c = 17;
        cardV += (k * (1 - cardK) - c * cardV) * dt;
        cardK += cardV * dt;
      }
    } else if (state === "title") {
      n.phase += dt * 0.6;
      n.blink -= dt;
      if (n.blink < -3.2) n.blink = 0.12;
    }

    // scarf: a short chain from the hood, streaming up as the ninja drops
    const ax = n.st === "dash" || n.st === "dead" ? n.x + NW / 2 : n.side === 0 ? n.x + 2 : n.x + NW - 3;
    const ay = n.st === "dash" || n.st === "dead" ? n.y + NH / 2 : n.y + 9;
    scarf[0].x = ax; scarf[0].y = ay;
    for (let i = 1; i < scarf.length; i++) {
      const p = scarf[i];
      const vx = (p.x - p.px) * 0.86, vy = (p.y - p.py) * 0.86;
      p.px = p.x; p.py = p.y;
      p.x += vx + Math.sin(time * 9 + i) * 0.12 + (n.side === 0 ? 0.05 : -0.05);
      p.y += vy - 18 * dt;
    }
    for (let it = 0; it < 3; it++) {
      for (let i = 1; i < scarf.length; i++) {
        const a = scarf[i - 1], b = scarf[i];
        const dx = b.x - a.x, dy = b.y - a.y, dd = Math.hypot(dx, dy) || 1;
        const k = (dd - 2.2) / dd;
        b.x -= dx * k; b.y -= dy * k;
      }
    }

    for (const p of parts) { p.life -= dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.98; }
    parts = parts.filter((p) => p.life > 0);
    for (const f of floats) f.t += dt;
    floats = floats.filter((f) => f.t < 1);
    for (const t of trail) t.a -= dt * 12;
    trail = trail.filter((t) => t.a > 0);
    if (banner) { banner.t += dt; if (banner.t > 3.4) banner = null; }
    shake = Math.max(0, shake - dt * 18);
    // the rain falls past slower as the ninja falls with it
    const fall = state === "play" ? -v * 0.45 : 0;
    for (const r of rain) {
      r.y += (r.v + fall) * dt; r.x -= r.v * 0.18 * dt;
      if (r.y > H + 8) { r.y = -8; r.x = rand(0, W + 20); }
      if (r.y < -10) { r.y = H + 6; r.x = rand(0, W + 20); }
      if (r.x < -4) r.x = W + 4;
    }
  }
  const roman = (k) => ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"][k] || String(k);

  // ---------- drawing ----------
  function px(x, y, c) { g.fillStyle = c; g.fillRect(x, y, 1, 1); }
  function line(x0, y0, x1, y1, c, set) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy2 = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      if (set) set(x0, y0, c); else px(x0, y0, c);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy2; }
    }
  }

  // a sprite drawn as a set of pixels, then outlined in the zone's rim light so it reads against anything
  function sprite(pixels, rimColor, alpha = 1) {
    const map = new Map();
    for (const [x, y, c] of pixels) map.set(x + "," + y, c);
    g.globalAlpha = alpha;
    if (rimColor) {
      g.fillStyle = rimColor;
      for (const [x, y] of pixels) {
        for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const k = x + ox + "," + (y + oy);
          if (!map.has(k)) { map.set(k, null); g.fillRect(x + ox, y + oy, 1, 1); }
        }
      }
    }
    for (const [x, y, c] of pixels) { g.fillStyle = c; g.fillRect(x, y, 1, 1); }
    g.globalAlpha = 1;
  }

  // the ninja: a little puppet of pixels, hands and feet on the wall, or curled into a spinning ball in the air
  function ninjaPixels(x0, y0) {
    const P = [];
    const facing = n.st === "dash" || n.st === "dead" ? 1 : n.side === 0 ? 1 : -1;
    const ox = Math.round(x0), oyb = Math.round(sy(y0));   // screen x of the hitbox's left, screen y of its bottom
    const put = (lx, ly, c) => {
      const X = facing === 1 ? ox + lx : ox + NW - 1 - lx;
      P.push([X, oyb - ly, c]);
    };
    if (n.st === "dash" || n.st === "dead") {
      const cx = 3.5, cy = 5;
      for (let ly = 0; ly <= 10; ly++) for (let lx = -1; lx <= 8; lx++) {
        const dx = lx - cx, dy = ly - cy;
        if (dx * dx + dy * dy <= 13) put(lx, ly, INK.body);
      }
      const ang = n.rot;
      const ex = cx + Math.cos(ang) * 2.2, ey = cy + Math.sin(ang) * 2.2;
      put(Math.round(ex), Math.round(ey), n.st === "dead" ? INK.dim : INK.eye);
      put(Math.round(ex + Math.cos(ang + 1.57)), Math.round(ey + Math.sin(ang + 1.57)), n.st === "dead" ? INK.dim : INK.eye);
      const bx = cx + Math.cos(ang + 2.6) * 3, by = cy + Math.sin(ang + 2.6) * 3;
      put(Math.round(bx), Math.round(by), INK.cloth);
      return P;
    }
    // on the wall: two hand-drawn frames, limbs swapping, rows top to bottom; the wall is at the left
    const fr = state === "title" ? CLIMB[2] : CLIMB[0];          // sliding down: a hand up on the wall, feet braced
    const sq = n.squash > 0 ? 1 : 0;
    const eyeOpen = !(state === "title" && n.blink > 0);
    for (let r = 0; r < fr.length; r++) {
      const ly = fr.length - 1 - r;
      const row = fr[r];
      for (let lx = 0; lx < row.length; lx++) {
        const ch = row[lx];
        if (ch === ".") continue;
        const c = ch === "e" ? (eyeOpen ? INK.eye : INK.body) : ch === "c" ? INK.cloth : INK.body;
        put(lx, ly >= 7 ? ly - sq : ly, c);
      }
    }
    return P;
  }

  function drawNinja() {
    // afterimages of the dash, in the eyes' light
    for (const t of trail) {
      const sx = Math.round(t.x + NW / 2), syy = sy(t.y + NH / 2);
      g.globalAlpha = t.a * 0.3;
      g.fillStyle = INK.eye;
      g.fillRect(sx - 2, syy - 1, 5, 3);
      g.fillRect(sx - 1, syy - 2, 3, 5);
      g.globalAlpha = 1;
    }
    // the scarf, behind
    for (let i = 1; i < scarf.length; i++) {
      const a = scarf[i - 1], b = scarf[i];
      line(a.x, sy(a.y), b.x, sy(b.y), i % 3 === 2 ? "#c93a3a" : INK.scarf);
    }
    if (n.st === "dead" && deadT > 1.6) return;
    sprite(ninjaPixels(n.x, n.y), pal.rim);
  }

  function drawFar(P) {
    // two layers of structures far up the shaft, moving slower than the walls
    const layers = [{ p: 0.1, c: mixHex(P.far2, P.sky1, 0.35), seed: 11, th: 30, k: 0.5 }, { p: 0.26, c: P.far, seed: 23, th: 30, k: 0.42 }];
    for (const L of layers) {
      const o = camY * L.p;
      const r0 = Math.floor(o / L.th) - 2, r1 = r0 + Math.ceil(H / L.th) + 4;
      for (let r = r0; r <= r1; r++) {
        const h1 = hash(r * 31 + L.seed), h2 = hash(r * 17 + L.seed * 3), h3 = hash(r * 7 + L.seed * 5), h4 = hash(r * 13 + L.seed * 7);
        if (hash(r * 3 + L.seed * 11) > L.k + 0.3) continue;
        const cx = W / 2 + (h1 - 0.5) * W * 0.5;
        const w = Math.round(8 + h2 * 22);
        const hgt = Math.round(L.th + h3 * L.th * 0.9);
        const base = H - (r * L.th - o);
        const x0 = Math.round(cx - w / 2), y0 = Math.round(base - hgt);
        g.fillStyle = L.c;
        g.fillRect(x0, y0, w, hgt);
        if (h4 > 0.55) g.fillRect(Math.round(cx + (h1 - 0.5) * w * 0.6), y0 - Math.round(4 + h3 * 12), 1, Math.round(4 + h3 * 12));
        if (h4 > 0.8) g.fillRect(Math.round(cx - w * 0.3), y0 - 3, Math.round(w * 0.3), 3);
        if (L.p > 0.2) {
          for (let wy = y0 + 3; wy < y0 + hgt - 2; wy += 4) for (let wx = x0 + 2; wx < x0 + w - 2; wx += 3) {
            if (hash(wx * 9 + wy * 131 + r) > 0.93) px(wx, wy, P.lit);
          }
        }
      }
    }
    // wires across the shaft, with signs hanging from some
    const o = camY * 0.55;
    const sp = 74;
    const r0 = Math.floor(o / sp) - 1, r1 = r0 + Math.ceil(H / sp) + 2;
    for (let r = r0; r <= r1; r++) {
      const h1 = hash(r * 41 + 3), h2 = hash(r * 29 + 9);
      const y0 = H - (r * sp - o) - Math.round(h1 * 22);
      const sag = 3 + Math.round(h2 * 6);
      g.fillStyle = P.mid;
      for (let x = 0; x < W; x++) {
        const t = (x - W / 2) / (W / 2);
        g.fillRect(x, Math.round(y0 + sag * (1 - t * t)), 1, 1);
      }
      if (h2 > 0.45) {
        const sx = Math.round(W * (0.3 + h1 * 0.4));
        const t = (sx - W / 2) / (W / 2);
        const yy = Math.round(y0 + sag * (1 - t * t));
        g.fillRect(sx, yy, 1, 3);
        g.fillRect(sx - 2, yy + 3, 5, 8);
        px(sx, yy + 5, P.lit);
      }
    }
  }

  function drawFog(P) {
    // drifting banks of fog between the far shapes and the walls
    for (let i = 0; i < 5; i++) {
      const o = camY * (0.4 + i * 0.08);
      const yy = ((i * 97 - o) % (H + 80) + H + 80) % (H + 80) - 40;
      const xx = ((time * (4 + i * 2) + i * 53) % (W + 80)) - 40;
      g.globalAlpha = 0.09;
      g.fillStyle = P.fog;
      g.fillRect(Math.round(xx - 26), Math.round(yy - 4), 52, 8);
      g.fillRect(Math.round(xx - 18), Math.round(yy - 8), 36, 16);
      g.fillRect(Math.round(xx - 8), Math.round(yy - 11), 20, 22);
    }
    g.globalAlpha = 1;
  }

  function drawWalls(P) {
    const BH = 6;
    const r0 = Math.floor(camY / BH) - 1, r1 = r0 + Math.ceil(H / BH) + 2;
    for (const side of [0, 1]) {
      const x0 = side === 0 ? 0 : W - WALL;
      g.fillStyle = P.wall;
      g.fillRect(x0, 0, WALL, H);
      for (let r = r0; r <= r1; r++) {
        const yb = sy(r * BH);                 // the row's bottom on screen
        const off = (r & 1) * 5 + side * 3;
        g.fillStyle = P.wallDk;
        g.fillRect(x0, yb, WALL, 1);
        for (let x = off % 10; x < WALL; x += 10) g.fillRect(x0 + x, yb - BH + 1, 1, BH - 1);
        // some stones catch a little more light
        for (let x = off % 10; x < WALL; x += 10) {
          const hh = hash(r * 97 + x * 13 + side * 7);
          if (hh > 0.78) { g.fillStyle = mixHex(P.wall, P.wallHi, 0.22); g.fillRect(x0 + x + 1, yb - BH + 1, Math.min(9, WALL - x - 1), BH - 1); }
          else if (hh < 0.08) { g.fillStyle = P.wallDk; g.fillRect(x0 + x + 3, yb - 3, 2, 1); }
        }
        // a lit window now and then, deep in the wall
        if (r % 8 === 0 && hash(r * 53 + side) > 0.62) {
          const wx = side === 0 ? 5 : W - WALL + WALL - 9;
          g.fillStyle = INK.iron; g.fillRect(wx, yb - 13, 4, 7);
          g.fillStyle = P.lit; g.fillRect(wx + 1, yb - 12, 2, 2);
          g.globalAlpha = 0.5; g.fillRect(wx + 1, yb - 10, 2, 3); g.globalAlpha = 1;
        }
      }
      // the edge facing the shaft takes the light; the shaft side of it a thin shadow
      const ex = side === 0 ? WALL - 1 : W - WALL;
      g.fillStyle = P.wallHi; g.fillRect(ex, 0, 1, H);
      g.globalAlpha = 0.25; g.fillStyle = "#000"; g.fillRect(side === 0 ? WALL : W - WALL - 1, 0, 1, H); g.globalAlpha = 1;
    }
    // every 50 m a plaque with the depth, on the left wall
    const m0 = Math.floor(depthOf(camY + H) / 50) * 50, m1 = depthOf(camY);
    for (let mm = Math.max(50, m0); mm <= m1 + 50; mm += 50) {
      const yy = sy(-mm * M);
      const label = String(mm);
      const tw = textWidth(label);
      g.fillStyle = INK.iron;
      g.fillRect(2, yy - 4, tw + 4, 9);
      drawText(g, label, 4, yy - 2, 1, P.rim);
    }
    // the best depth: a line across the shaft
    if (bestM > 0) {
      const yy = sy(-bestM * M);
      if (yy > -10 && yy < H + 10 && state !== "title") {
        g.fillStyle = INK.eye;
        for (let x = WALL; x < W - WALL; x += 4) g.fillRect(x, yy, 2, 1);
        drawText(g, "BEST", W - WALL - 2, yy - 7, 1, INK.eye, "right");
      }
    }
  }

  function drawSpikes(e) {
    const y0 = sy(e.y1), y1 = sy(e.y0);
    const inner = e.side === 0 ? WALL : W - WALL - 1;
    const dir = e.side === 0 ? 1 : -1;
    const steel = mixHex(pal.rim, "#ffffff", 0.35);
    // the rail they are set in, with a red line down it
    g.fillStyle = INK.iron;
    g.fillRect(e.side === 0 ? WALL - 2 : W - WALL, y0 - 1, 2, y1 - y0 + 2);
    g.fillStyle = INK.danger;
    g.fillRect(e.side === 0 ? WALL - 2 : W - WALL + 1, y0 - 1, 1, y1 - y0 + 2);
    for (let y = y0; y < y1 - 3; y += 5) {
      // one tooth: five pixels at its base, a point six out; lit on its upper face, dark on its lower
      for (let d = 0; d < 6; d++) {
        const half = d < 2 ? 2 : d < 4 ? 1 : 0;
        const x = inner + dir * d;
        g.fillStyle = steel;
        g.fillRect(x, y + 2 - half, 1, 1 + half);
        g.fillStyle = INK.iron;
        g.fillRect(x, y + 3, 1, half);
      }
    }
  }

  function drawWorldText(P) {
    // the roof the ninja drops from, and the title painted in the shaft below it
    const roofY = sy(NH + 6);
    if (roofY > 0) {
      g.fillStyle = INK.iron;
      g.fillRect(0, 0, W, roofY);
      g.fillStyle = P.wallHi;
      g.fillRect(0, roofY - 1, W, 1);
      for (let x = 3; x < W; x += 9) { g.fillStyle = P.wallDk; g.fillRect(x, roofY - 5, 5, 1); }
    }
    const ty = sy(-H * 0.14);
    if (ty > -60 && ty < H + 60) {
      drawText(g, "NINJA", W / 2 + 1, ty + 1, 4, INK.iron, "center");
      drawText(g, "NINJA", W / 2, ty, 4, INK.text, "center");
      drawText(g, "TOWER", W / 2 + 1, ty + 25, 4, INK.iron, "center");
      drawText(g, "TOWER", W / 2, ty + 24, 4, INK.text, "center");
      g.fillStyle = INK.scarf;
      g.fillRect(Math.round(W / 2 - 10), ty + 47, 20, 1);
      if (state === "title") {
        if (Math.floor(time * 1.6) % 2 === 0) {
          drawText(g, "TAP LEFT", WALL + 4, ty + 58, 1, INK.text, "left");
          drawText(g, "TAP RIGHT", W - WALL - 4, ty + 58, 1, INK.text, "right");
        }
        drawText(g, "MISS THE SPIKES", W / 2, ty + 70, 1, INK.dim, "center");
        if (best > 0) drawText(g, "BEST " + best, W / 2, ty + 82, 1, INK.eye, "center");
      }
    }
    for (const e of ents) {
      if (e.t !== "hint" || e.done) continue;
      const yy = sy(e.y);
      if (yy < -10 || yy > H + 10) continue;
      const tw = textWidth(e.text);
      g.globalAlpha = 0.85;
      g.fillStyle = INK.panel;
      g.fillRect(Math.round(W / 2 - tw / 2 - 3), yy - 3, tw + 6, 11);
      g.globalAlpha = 1;
      drawText(g, e.text, W / 2, yy, 1, INK.text, "center");
    }
  }

  function drawRain(P) {
    g.fillStyle = P.rain;
    g.globalAlpha = 0.32;
    const N = Math.min(rain.length, P.rainN);
    for (let i = 0; i < N; i++) {
      const r = rain[i];
      const x = Math.round(r.x), y = Math.round(r.y);
      for (let k = 0; k < r.l; k++) g.fillRect(x + Math.floor(k / 5), y - k, 1, 1);
    }
    g.globalAlpha = 1;
  }

  function drawBottomFog(P) {
    const h = Math.round(H * 0.22);
    g.fillStyle = P.fog;
    for (let i = 0; i < h; i++) {
      const k = i / h;
      g.globalAlpha = k * k * 0.42;
      g.fillRect(0, H - h + i, W, 1);
    }
    g.globalAlpha = 1;
  }

  function drawHud(P) {
    // the score at the top, the combo under it
    if (state === "play" || state === "paused" || (state === "dead" && cardK < 0.2)) {
      const s = String(score);
      drawText(g, s, W / 2 + 1, 11, 2, INK.iron, "center");
      drawText(g, s, W / 2, 10, 2, INK.text, "center");
      if (combo > 1 && comboT > 0) {
        const pulse = comboT > 2.2 ? 1 : 0;
        drawText(g, "x" + combo, W / 2, 24 - pulse, 1, INK.spiritEye, "center");
        g.fillStyle = INK.spiritEye;
        const bw = Math.round(16 * (comboT / 2.4));
        g.fillRect(Math.round(W / 2 - bw / 2), 31, bw, 1);
      }
    }
    // the zone's name, flapping in like a station board
    if (banner) {
      const t = banner.t;
      const str = banner.text;
      const y = Math.round(H * 0.24);
      const map = (i, ch) => {
        if (ch === " ") return ch;
        const land = 0.12 + i * 0.05;
        const leave = 2.6 + i * 0.04;
        if (t < land - 0.2) return "";
        if (t < land) return FLAP[Math.floor((t * 40 + i * 7) % FLAP.length)];
        if (t > leave) return "";
        return ch;
      };
      const tw = textWidth(str);
      g.globalAlpha = 0.75;
      g.fillStyle = INK.panel;
      const fade = t > 2.6 + str.length * 0.04 ? 0 : 1;
      if (fade) g.fillRect(Math.round(W / 2 - tw / 2 - 4), y - 4, tw + 8, 13);
      g.globalAlpha = 1;
      drawText(g, str, W / 2, y, 1, INK.text, "center", map);
      if (fade) drawText(g, "ZONE " + (zoneIdx + 1), W / 2, y - 12, 1, P.rim, "center", (i, ch) => (t < 0.1 + i * 0.03 ? "" : ch));
    }
    // floating points
    for (const f of floats) {
      const y = sy(f.y) - Math.round(f.t * 14);
      g.globalAlpha = 1 - f.t * f.t;
      drawText(g, f.text, f.x, y, 1, f.c, "center");
      g.globalAlpha = 1;
    }
    // keys at the bottom corners: pause on the left while climbing, sound on the right
    const by = H - 13;
    if (state === "play" || state === "paused") {
      g.fillStyle = INK.text; g.globalAlpha = 0.75;
      if (state === "paused") { g.fillRect(9, by, 1, 7); g.fillRect(10, by + 1, 1, 5); g.fillRect(11, by + 2, 1, 3); g.fillRect(12, by + 3, 1, 1); }
      else { g.fillRect(9, by, 2, 7); g.fillRect(13, by, 2, 7); }
      g.globalAlpha = 1;
    }
    g.fillStyle = INK.text; g.globalAlpha = 0.75;
    const sx = W - 16;
    g.fillRect(sx, by + 2, 2, 3); g.fillRect(sx + 2, by + 1, 1, 5); g.fillRect(sx + 3, by, 1, 7);
    if (sfx.muted) { px(sx + 5, by + 2, INK.text); px(sx + 6, by + 3, INK.text); px(sx + 7, by + 4, INK.text); px(sx + 7, by + 2, INK.text); px(sx + 5, by + 4, INK.text); }
    else { g.fillRect(sx + 5, by + 2, 1, 3); g.fillRect(sx + 7, by + 1, 1, 5); }
    g.globalAlpha = 1;

    if (state === "paused") {
      g.globalAlpha = 0.6; g.fillStyle = INK.panel; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
      drawText(g, "PAUSED", W / 2, H / 2 - 10, 2, INK.text, "center");
      if (Math.floor(time * 1.6) % 2 === 0) drawText(g, "TAP TO CARRY ON", W / 2, H / 2 + 6, 1, INK.dim, "center");
    }
    if (state === "dead" && cardK > 0.01) drawCard();
  }

  function roundPanel(x, y, w, h, fill, lineC) {
    // a pixel-rounded panel: corners cut by two pixels, a hairline inside
    g.fillStyle = fill;
    g.fillRect(x + 2, y, w - 4, h); g.fillRect(x, y + 2, w, h - 4); g.fillRect(x + 1, y + 1, w - 2, h - 2);
    g.fillStyle = lineC;
    g.fillRect(x + 3, y + 1, w - 6, 1); g.fillRect(x + 3, y + h - 2, w - 6, 1);
    g.fillRect(x + 1, y + 3, 1, h - 6); g.fillRect(x + w - 2, y + 3, 1, h - 6);
    px(x + 2, y + 2, lineC); px(x + w - 3, y + 2, lineC); px(x + 2, y + h - 3, lineC); px(x + w - 3, y + h - 3, lineC);
  }

  function drawCard() {
    const w = Math.min(W - 24, 132), h = 92;
    const x = Math.round((W - w) / 2);
    const y = Math.round(lerp(H + 10, H / 2 - h / 2 - 6, cardK));
    g.globalAlpha = 0.5 * clamp(cardK, 0, 1); g.fillStyle = "#000"; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
    roundPanel(x, y, w, h, INK.panel, INK.panelLine);
    const m = Math.floor(maxY / M);
    drawText(g, "DOWN " + m + "M", W / 2, y + 9, 1, INK.dim, "center");
    drawText(g, String(score), W / 2, y + 21, 3, INK.text, "center");
    if (newBest) {
      if (Math.floor(time * 5) % 2 === 0) drawText(g, "NEW BEST!", W / 2, y + 43, 1, INK.eye, "center");
    } else drawText(g, "BEST " + best, W / 2, y + 43, 1, INK.eye, "center");
    g.fillStyle = INK.panelLine;
    g.fillRect(x + 10, y + 54, w - 20, 1);
    drawText(g, "DEEPEST", x + 10, y + 60, 1, INK.dim);
    drawText(g, bestM + "M", x + w - 10, y + 60, 1, INK.text, "right");
    if (deadT > 0.9 && Math.floor(time * 1.6) % 2 === 0) drawText(g, "TAP TO GO AGAIN", W / 2, y + 76, 1, INK.text, "center");
  }

  function drawWipe() {
    if (!wipeDir) return;
    const k = clamp(wipe, 0, 1);
    g.fillStyle = "#000";
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x += 1) {
      if ((BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16 < k) g.fillRect(x, y, 1, 1);
    }
  }

  function render() {
    const { z, P, k } = zoneAt(depthOf(camY + H * 0.4));
    pal = P;
    buildSky(P, z + ":" + k + ":" + W + "x" + H);
    const shx = shake > 0 ? Math.round(rand(-shake, shake)) : 0, shy = shake > 0 ? Math.round(rand(-shake, shake)) : 0;
    g.setTransform(1, 0, 0, 1, shx, shy);
    g.drawImage(skyCan, 0, 0);
    drawFar(P);
    drawFog(P);
    drawRain(P);
    drawWalls(P);
    for (const e of ents) if (e.t === "spikes") drawSpikes(e);
    drawWorldText(P);
    drawNinja();
    for (const p of parts) { g.globalAlpha = clamp(p.life / p.max, 0, 1); px(Math.round(p.x), sy(p.y), p.c); }
    g.globalAlpha = 1;
    drawBottomFog(P);
    g.setTransform(1, 0, 0, 1, 0, 0);
    drawHud(P);
    drawWipe();
    out.drawImage(buf, 0, 0, W * S, H * S);
  }

  // ---------- the loop ----------
  let last = performance.now(), raf = 0;
  function frame(t) {
    raf = requestAnimationFrame(frame);
    let dt = Math.min(0.05, (t - last) / 1000);
    last = t;
    if (wipeDir) {
      wipe += dt * 3.2 * wipeDir;
      if (wipeDir === 1 && wipe >= 1) { wipeThen?.(); wipeThen = null; wipeDir = -1; }
      else if (wipeDir === -1 && wipe <= 0) { wipeDir = 0; wipe = 0; }
    }
    if (state !== "paused") {
      if (freeze > 0) { freeze -= dt; dt = 0; }
      if (slowmo > 0) { slowmo -= dt; dt *= 0.4; }
      const steps = Math.max(1, Math.ceil(dt / (1 / 120)));
      for (let i = 0; i < steps; i++) step(dt / steps);
    } else time += dt;
    render();
  }
  resetWorld();
  if (opts.autostart) begin();
  raf = requestAnimationFrame(frame);

  return {
    destroy() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("touchstart", stopTouch);
      canvas.removeEventListener("touchmove", stopTouch);
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("visibilitychange", onVis);
      sfx.destroy();
      canvas.remove();
    },
    /** For checks: the state of the run. */
    debug: () => ({ state, score, y: n.y, st: n.st, side: n.side, W, H, S, ents: ents.length, zone: zoneIdx, sx: n.x, sy: sy(n.y) }),
    tap: (side) => tap(side === 0 ? W * 0.25 : W * 0.75, H / 2),
    /** For checks: the spikes near the ninja, as [side, top, bottom] in world pixels, and the ninja's y. */
    near: () => ({ y: n.y, side: n.side, st: n.st, spikes: ents.filter((e) => e.t === "spikes" && e.y1 < n.y + 20 && e.y0 > n.y - 140).map((e) => [e.side, e.y1, e.y0]) }),
    /** For checks: jump the run to a height, in metres, with the tower made ahead of it. */
    warp(m) {
      if (state === "title") begin();
      ents = []; n.y = -m * M; maxY = -n.y; camY = n.y - H * 0.7; gen.y = n.y - 60; gen.run = 0; gen.k = 3;
      zoneIdx = Math.floor(depthOf(camY + H * 0.4) / ZONE_M);
    },
    /** For checks: no death. */
    god(on) { god = on; },
  };
}
